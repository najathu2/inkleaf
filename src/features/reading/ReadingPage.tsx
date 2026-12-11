import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Flame, Plus } from 'lucide-react';
import { useDb, usePath } from '@/app/DbProvider';
import { useBooks, useChallenges, useLogs, useSettings } from '@/hooks/useData';
import { Avatar, Cover, PageLine, ReaderPill } from '@/components/ui/Book';
import { Bar } from '@/components/ui/Controls';
import { challengeProgress, finishedIn, goalPace, level, monthGrid, pagesByDay, progress, streak } from '@/lib/reading';
import { niceDate, parseDate, todayStr } from '@/lib/format';
import { useAccount } from '@/features/auth/account';
import { blankBook } from '@/db/seed/defaults';
import type { Book } from '@/db/types';
import { LogSheet } from './LogSheet';
import { startBook } from './actions';
import { BookSheet } from '@/features/library/BookSheet';
import { toast } from '@/app/toastStore';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

const SHADE = ['bg-line', 'bg-reading/35', 'bg-reading/65', 'bg-reading'];

export function MonthPixels({ days, year, month, today }: { days: Map<string, number>; year: number; month: number; today: string }) {
  const grid = monthGrid(year, month);
  return (
    <div className="grid max-w-[300px] grid-cols-7 gap-1.5" role="img"
      aria-label={`${[...days.keys()].filter((d) => d.startsWith(`${year}-${String(month + 1).padStart(2, '0')}`)).length} reading days this month`}>
      {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={i} className="text-center text-[10px] font-semibold text-muted" aria-hidden>{d}</span>)}
      {grid.map((d, i) => d
        ? <span key={d} title={`${niceDate(d, { month: 'short', day: 'numeric' })}: ${days.get(d) ?? 0} pages`}
          className={`aspect-square rounded-[5px] ${d > today ? 'border border-dashed border-line bg-transparent' : SHADE[level(days.get(d) ?? 0)]} ${d === today ? 'ring-2 ring-reading ring-offset-1 ring-offset-surface' : ''}`} />
        : <span key={`b${i}`} />)}
    </div>
  );
}

export function ReadingPage() {
  const db = useDb();
  const path = usePath();
  const s = useSettings();
  const account = useAccount();
  const books = useBooks();
  const logs = useLogs();
  const challenges = useChallenges() ?? [];
  const [logging, setLogging] = useState<{ book: Book; finish: boolean } | null>(null);
  const [adding, setAdding] = useState<Book | null>(null);
  const today = todayStr();
  const year = parseDate(today).getFullYear();
  const month = parseDate(today).getMonth();

  const days = useMemo(() => pagesByDay(logs ?? []), [logs]);
  if (!books || !logs) return null;

  const rank = (r: string) => { const i = s.people.indexOf(r); return i < 0 ? 99 : i; };
  const reading = books.filter((b) => b.status === 'reading').sort((a, b) => rank(a.reader) - rank(b.reader) || (b.startedOn ?? '').localeCompare(a.startedOn ?? '') || b.createdAt - a.createdAt);
  const next = books.filter((b) => b.status === 'want').sort((a, b) => a.createdAt - b.createdAt).slice(0, 3);
  const doneYear = finishedIn(books, year).length;
  const goal = s.goals[String(year)] ?? 0;
  const pace = goal ? goalPace(goal, doneYear, today) : null;
  const run = streak(days, today);
  const monthKey = today.slice(0, 7);
  const monthPages = [...days].filter(([d]) => d.startsWith(monthKey)).reduce((a, [, p]) => a + p, 0);
  const monthDays = [...days.keys()].filter((d) => d.startsWith(monthKey)).length;
  const active = challenges.find((c) => c.from <= today && c.to >= today);
  const cp = active ? challengeProgress(active, books, logs, s.people) : null;

  return (
    <div className="space-y-5">
      <header>
        <p className="eyebrow mb-1">{niceDate(today, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
        <h1 className="text-[28px] leading-tight sm:text-4xl">{greeting()}{s.people[0] ? `, ${s.people[0]}` : ''}</h1>
        {(days.get(today) ?? 0) > 0 && <p className="mt-1 text-muted">{days.get(today)} pages read today.</p>}
      </header>

      {account && account.members.length < 2 && (
        <Link to={path('settings')} className="flex items-center gap-3 rounded-card border border-primary/30 bg-soft px-5 py-4 hover:brightness-[0.98]">
          <span className="flex-1"><strong className="font-semibold">Read together.</strong> <span className="text-muted">Invite family or friends to share challenges and stats.</span></span>
          <ArrowRight size={18} aria-hidden />
        </Link>
      )}

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <section aria-labelledby="now" className="space-y-3">
          <h2 id="now" className="sr-only">Reading now</h2>
          {reading.length === 0 && (
            <div className="card text-center">
              <p className="mb-1 text-3xl" aria-hidden>📖</p>
              <p className="font-display text-xl">Nothing on the go</p>
              <p className="mb-4 text-muted">Add the book you're reading, or start one from your list.</p>
              <button type="button" className="btn-primary" onClick={() => setAdding(blankBook({ reader: s.people[0] ?? '' }))}><Plus size={18} aria-hidden /> Add a book</button>
            </div>
          )}
          {reading.map((b) => (
            <article key={b.id} className="card">
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-reading-soft px-2.5 py-1 text-xs font-bold text-reading">📖 Reading now</span>
                <ReaderPill name={b.reader} people={s.people} />
              </div>
              <div className="flex items-center gap-4">
                <button type="button" onClick={() => setAdding(b)} aria-label={`Details: ${b.title}`}><Cover book={b} /></button>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-xl leading-tight">{b.title}</h3>
                  <p className="truncate text-sm text-muted">{b.author}{b.series ? ` · ${b.series}${b.seriesNo ? ` #${b.seriesNo}` : ''}` : ''}</p>
                  {b.pages > 0 && <Bar value={progress(b)} max={100} label={`${b.title} progress`} fill="bg-reading" track="bg-reading-soft" className="mb-1.5 mt-3" />}
                  <PageLine book={b} />
                </div>
              </div>
              <div className="mt-4 flex gap-2">
                <button type="button" className="btn-primary flex-1" onClick={() => setLogging({ book: b, finish: false })}><Plus size={18} aria-hidden /> Log pages</button>
                <button type="button" className="btn-soft px-4" onClick={() => setLogging({ book: b, finish: true })}><Check size={18} aria-hidden /> Finished</button>
              </div>
            </article>
          ))}
        </section>

        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <Link to={path('stats')} className="rounded-card bg-stats-soft p-4">
              <span className="inline-flex rounded-full bg-surface px-2.5 py-1 text-xs font-bold text-stats">🎯 {year} goal</span>
              <p className="num mt-2 font-display text-[32px] leading-none text-stats">{doneYear}{goal > 0 && <span className="text-lg"> / {goal}</span>}</p>
              <p className="mt-1 text-sm">{goal && doneYear >= goal ? 'Goal reached 🎉' : pace ? (pace.diff > 0 ? `${pace.diff} ahead of pace` : pace.diff === 0 ? 'Right on pace' : `${-pace.diff} behind pace`) : 'books read'}</p>
            </Link>
            <div className="rounded-card bg-challenge-soft p-4">
              <span className="inline-flex items-center gap-1 rounded-full bg-surface px-2.5 py-1 text-xs font-bold text-challenge"><Flame size={13} aria-hidden /> Streak</span>
              <p className="num mt-2 font-display text-[32px] leading-none text-challenge">{run}<span className="text-lg"> {run === 1 ? 'day' : 'days'}</span></p>
              <p className="mt-1 text-sm">{(days.get(today) ?? 0) > 0 ? 'Read today ✓' : run ? 'Read today to keep it' : 'Log pages to start one'}</p>
            </div>
          </div>

          <section className="card">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <span className="inline-flex rounded-full bg-reading-soft px-2.5 py-1 text-xs font-bold text-reading">🟩 {niceDate(today, { month: 'long' })} in pixels</span>
              <span className="num text-sm text-muted">{monthPages} pages · {monthDays} {monthDays === 1 ? 'day' : 'days'}</span>
            </div>
            <MonthPixels days={days} year={year} month={month} today={today} />
          </section>

          {active && cp && (
            <Link to={path('challenge')} className="block rounded-card bg-challenge-soft p-5">
              <span className="inline-flex rounded-full bg-surface px-2.5 py-1 text-xs font-bold text-challenge">{active.emoji} Challenge</span>
              <h2 className="mb-2 mt-2 text-xl">{active.title}</h2>
              <Bar value={cp.total} max={active.target} label="Challenge progress" fill="bg-challenge" track="bg-surface" />
              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="flex -space-x-1.5">{s.people.slice(0, 4).map((p) => <Avatar key={p} name={p} people={s.people} />)}</span>
                <span className="num text-sm"><strong>{cp.total.toLocaleString()}</strong> of {active.target.toLocaleString()} {active.kind}</span>
              </div>
            </Link>
          )}

          <section className="card">
            <div className="mb-2 flex items-baseline justify-between">
              <h2 className="text-xl">📚 Up next</h2>
              <Link to={path('library')} className="text-sm text-primary underline underline-offset-4">Library</Link>
            </div>
            {next.length === 0 && <p className="text-muted">Your want-to-read list is empty. <Link to={path('library')} className="text-primary underline underline-offset-4">Add books</Link></p>}
            <ul className="divide-y divide-line">
              {next.map((b) => (
                <li key={b.id} className="flex items-center gap-3 py-2.5">
                  <Cover book={b} size="sm" />
                  <span className="min-w-0 flex-1"><span className="block truncate font-medium">{b.title}</span><span className="block truncate text-sm text-muted">{b.author}</span></span>
                  <button type="button" className="btn-soft min-h-[38px] px-3 text-sm" onClick={async () => { await startBook(db, b, today); toast(`Started “${b.title}”`); }}>Start</button>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      {logging && <LogSheet book={logging.book} finish={logging.finish} onClose={() => setLogging(null)} />}
      {adding && <BookSheet book={adding} isNew={!books.some((x) => x.id === adding.id)} onClose={() => setAdding(null)} />}
    </div>
  );
}
