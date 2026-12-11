import { useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { useDb } from '@/app/DbProvider';
import { useBooks, useChallenges, useLogs, useSettings } from '@/hooks/useData';
import { Bar, Empty, Field, PageHeader, Segmented, SheetFooter } from '@/components/ui/Controls';
import { ConfirmSheet, Sheet } from '@/components/ui/Sheet';
import { Avatar, Cover } from '@/components/ui/Book';
import { uid } from '@/db/schema';
import type { Challenge, ChallengeKind } from '@/db/types';
import { challengeProgress } from '@/lib/reading';
import { addDays, daysBetween, niceDate, todayStr } from '@/lib/format';
import { toast } from '@/app/toastStore';

const EMOJIS = ['🏆', '📚', '🔥', '🌸', '☀️', '🍂', '❄️', '🎯', '🌙', '☕'];

const blank = (p: Partial<Challenge> = {}): Challenge => {
  const today = todayStr();
  return { id: uid(), title: '', kind: 'books', target: 10, from: today, to: addDays(today, 90), emoji: '🏆', createdAt: Date.now(), ...p };
};

function ChallengeSheet({ c, isNew, onClose }: { c: Challenge; isNew: boolean; onClose: () => void }) {
  const db = useDb();
  const [x, setX] = useState(c);
  const [confirm, setConfirm] = useState(false);
  const set = (p: Partial<Challenge>) => setX({ ...x, ...p });
  const ok = x.title.trim() && x.target > 0 && x.from && x.to && x.to >= x.from;
  return (
    <Sheet open onClose={onClose} title={isNew ? 'New challenge' : 'Edit challenge'}
      onSubmit={async () => { if (!ok) return; await db.challenges.put({ ...x, title: x.title.trim() }); toast(isNew ? 'Challenge started. Good luck, everyone!' : 'Saved'); onClose(); }}
      footer={<SheetFooter onCancel={onClose} onDelete={isNew ? undefined : () => setConfirm(true)} submitLabel={isNew ? 'Start challenge' : 'Save'} disabled={!ok} />}>
      <Field label="Name">{(id) => <input id={id} className="input" value={x.title} onChange={(e) => set({ title: e.target.value })} placeholder="Read 10 books by spring" autoFocus={isNew} />}</Field>
      <Field label="Icon">{() => (
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Icon">
          {EMOJIS.map((e) => <button key={e} type="button" role="radio" aria-checked={x.emoji === e} onClick={() => set({ emoji: e })}
            className={`grid h-11 w-11 place-items-center rounded-full border text-xl ${x.emoji === e ? 'border-challenge bg-challenge-soft' : 'border-line'}`}>{e}</button>)}
        </div>
      )}</Field>
      <Field label="Count">{() => <Segmented label="Count" value={x.kind} onChange={(kind: ChallengeKind) => set({ kind, target: kind === 'books' ? 10 : 2000 })} options={[{ value: 'books', label: '📚 Books finished' }, { value: 'pages', label: '📄 Pages read' }]} />}</Field>
      <Field label={x.kind === 'books' ? 'Goal (books, all of you together)' : 'Goal (pages, all of you together)'}>{(id) => (
        <input id={id} className="input num" inputMode="numeric" value={x.target || ''} onChange={(e) => set({ target: Math.min(1_000_000, Number(e.target.value.replace(/\D/g, '')) || 0) })} />
      )}</Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="From">{(id) => <input id={id} type="date" className="input" value={x.from} onChange={(e) => set({ from: e.target.value })} />}</Field>
        <Field label="To">{(id) => <input id={id} type="date" className="input" value={x.to} onChange={(e) => set({ to: e.target.value })} />}</Field>
      </div>
      <ConfirmSheet open={confirm} onClose={() => setConfirm(false)} title="Delete this challenge?" confirmLabel="Delete" danger
        onConfirm={async () => { setConfirm(false); await db.challenges.delete(x.id); toast('Challenge deleted'); onClose(); }}>
        <p>Your books and pages stay. Only the challenge goes.</p>
      </ConfirmSheet>
    </Sheet>
  );
}

export function ChallengePage() {
  const s = useSettings();
  const books = useBooks();
  const logs = useLogs();
  const list = useChallenges();
  const [open, setOpen] = useState<{ c: Challenge; isNew: boolean } | null>(null);
  if (!books || !logs || !list) return null;
  const today = todayStr();
  const year = today.slice(0, 4);
  const ideas = [
    blank({ title: 'Read 10 books together', emoji: '📚' }),
    blank({ title: `${year} pages challenge`, kind: 'pages', target: 10000, from: `${year}-01-01`, to: `${year}-12-31`, emoji: '🔥' }),
    blank({ title: 'One book this month', target: Math.max(1, s.people.length), to: addDays(today, 30), emoji: '🌙' }),
  ];

  return (
    <div>
      <PageHeader eyebrow="🏆 Challenge" title="Reading challenges" tone="text-challenge">
        <button type="button" className="btn-primary" onClick={() => setOpen({ c: blank(), isNew: true })}><Plus size={18} aria-hidden /> New challenge</button>
      </PageHeader>
      <p className="-mt-3 mb-5 max-w-xl text-muted">Set a goal for everyone in your reading group. Every finished book and every page logged counts toward it.</p>

      {list.length === 0 && (
        <Empty emoji="🏆" title="No challenges yet">
          Start one in a tap:
          <div className="mt-4 flex flex-col gap-2">
            {ideas.map((c) => <button key={c.title} type="button" className="btn-soft" onClick={() => setOpen({ c, isNew: true })}>{c.emoji} {c.title}</button>)}
          </div>
        </Empty>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        {list.map((c) => {
          const p = challengeProgress(c, books, logs, s.people);
          const ended = c.to < today, upcoming = c.from > today;
          const left = daysBetween(today, c.to);
          return (
            <article key={c.id} className={`card ${ended ? 'opacity-80' : 'border-transparent bg-challenge-soft'}`}>
              <div className="flex items-start gap-3">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-surface text-2xl" aria-hidden>{c.emoji}</span>
                <div className="min-w-0 flex-1">
                  <h2 className="text-xl leading-tight">{c.title}</h2>
                  <p className="text-sm text-muted">{niceDate(c.from, { month: 'short', day: 'numeric' })} – {niceDate(c.to, { month: 'short', day: 'numeric', year: 'numeric' })} · {ended ? 'ended' : upcoming ? 'starts soon' : `${left} ${left === 1 ? 'day' : 'days'} left`}</p>
                </div>
                <button type="button" className="btn-ghost -mr-2 min-w-tap px-2" aria-label={`Edit ${c.title}`} onClick={() => setOpen({ c, isNew: false })}><Pencil size={17} aria-hidden /></button>
              </div>
              <div className="mt-4 flex items-baseline justify-between">
                <span className="num font-display text-3xl text-challenge">{p.total.toLocaleString()}<span className="text-base text-ink"> / {c.target.toLocaleString()} {c.kind}</span></span>
                <span className="num text-sm font-semibold">{p.pct}%{p.pct >= 100 && ' 🎉'}</span>
              </div>
              <Bar value={p.total} max={c.target} label={`${c.title} progress`} fill="bg-challenge" track={ended ? 'bg-line' : 'bg-surface'} className="mt-2" />
              {s.people.length > 0 && (
                <ul className="mt-4 space-y-2">
                  {p.byReader.map((r) => (
                    <li key={r.reader} className="flex items-center gap-3">
                      <Avatar name={r.reader} people={s.people} />
                      <span className="w-20 truncate text-sm font-medium">{r.reader}</span>
                      <Bar value={r.value} max={Math.max(1, ...p.byReader.map((x) => x.value))} label={`${r.reader}: ${r.value}`} fill="bg-challenge/70" track={ended ? 'bg-line' : 'bg-surface'} />
                      <span className="num w-12 text-right text-sm">{r.value.toLocaleString()}</span>
                    </li>
                  ))}
                </ul>
              )}
              {c.kind === 'books' && p.books.length > 0 && (
                <div className="mt-4 flex gap-2 overflow-x-auto pb-1" aria-label="Books finished in this challenge">
                  {p.books.map((b) => <span key={b.id} title={`${b.title}${b.reader ? ` · ${b.reader}` : ''}`}><Cover book={b} size="sm" /></span>)}
                </div>
              )}
            </article>
          );
        })}
      </div>
      {open && <ChallengeSheet c={open.c} isNew={open.isNew} onClose={() => setOpen(null)} />}
    </div>
  );
}
