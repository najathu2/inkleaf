import { useState } from 'react';
import { useDb } from '@/app/DbProvider';
import { useSettings } from '@/hooks/useData';
import { blankBook, seedHome } from '@/db/seed/defaults';
import { Field } from '@/components/ui/Controls';
import { Logo } from '@/app/Logo';
import { todayStr } from '@/lib/format';

export const splitNames = (s: string) => [...new Set(s.split(/[,\n]/).map((x) => x.trim()).filter(Boolean))].slice(0, 8);

/** First open: who reads here, the goal for the year, and the book on the nightstand. */
export function Onboarding() {
  const db = useDb();
  const s = useSettings();
  const year = String(new Date().getFullYear());
  const [me, setMe] = useState('');
  const [others, setOthers] = useState('');
  const [goal, setGoal] = useState('24');
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [pages, setPages] = useState('');
  const [page, setPage] = useState('');
  const [busy, setBusy] = useState(false);

  async function start() {
    setBusy(true);
    const people = splitNames([me, others].join(','));
    const total = Number(pages) || 0;
    const first = title.trim()
      ? blankBook({ title: title.trim(), author: author.trim(), pages: total, page: Math.min(Number(page) || 0, total || Infinity), reader: people.length > 1 ? people[0] : '', startedOn: todayStr() })
      : null;
    const n = Math.max(0, Math.min(1000, Number(goal) || 0));
    await seedHome(db, { ...s, people, goals: n ? { ...s.goals, [year]: n } : s.goals }, first);
  }
  const digits = (v: string) => v.replace(/\D/g, '').slice(0, 5);

  return (
    <main className="min-h-dvh bg-bg px-5 py-10 sm:py-16">
      <div className="mx-auto max-w-md">
        <div className="mb-10 flex justify-center"><Logo size={40} /></div>
        <form className="card" onSubmit={(e) => { e.preventDefault(); void start(); }}>
          <p className="eyebrow mb-2">Set up your library</p>
          <h1 className="mb-2 text-[32px] leading-tight">Welcome to Inkleaf</h1>
          <p className="mb-7 text-muted">One minute, and your books, pages and reading year are in one place. You can change everything later.</p>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Your name">{(id) => <input id={id} className="input" value={me} onChange={(e) => setMe(e.target.value)} placeholder="Sara" />}</Field>
            <Field label="Reading with you" hint="Optional, with commas">{(id) => <input id={id} className="input" value={others} onChange={(e) => setOthers(e.target.value)} placeholder="Adam, Lina" />}</Field>
          </div>
          <Field label={`Books I want to read in ${year}`}>{(id) => <input id={id} className="input num w-32" inputMode="numeric" value={goal} onChange={(e) => setGoal(digits(e.target.value))} />}</Field>
          <div className="my-2 border-t border-line pt-5">
            <p className="mb-3 font-display text-xl">📖 What are you reading now?</p>
            <Field label="Title">{(id) => <input id={id} className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Optional" />}</Field>
            <Field label="Author">{(id) => <input id={id} className="input" value={author} onChange={(e) => setAuthor(e.target.value)} />}</Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Total pages">{(id) => <input id={id} className="input num" inputMode="numeric" value={pages} onChange={(e) => setPages(digits(e.target.value))} />}</Field>
              <Field label="I'm on page">{(id) => <input id={id} className="input num" inputMode="numeric" value={page} onChange={(e) => setPage(digits(e.target.value))} />}</Field>
            </div>
          </div>
          <button type="submit" className="btn-primary mt-2 w-full" disabled={busy}>Open my library</button>
        </form>
      </div>
    </main>
  );
}
