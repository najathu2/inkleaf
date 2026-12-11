import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useBooks, useLogs, useSettings } from '@/hooks/useData';
import { Bar, PageHeader } from '@/components/ui/Controls';
import { Cover, Stars } from '@/components/ui/Book';
import { FORMAT, finishedIn, genreEmoji, level, pagesByDay, streak, yearStats } from '@/lib/reading';
import { parseDate, todayStr } from '@/lib/format';
import type { BookFormat } from '@/db/types';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const SHADE = ['bg-line', 'bg-stats/35', 'bg-stats/65', 'bg-stats'];

function Tile({ emoji, label, value, sub }: { emoji: string; label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-card bg-stats-soft p-4">
      <p className="text-xs font-bold text-stats"><span aria-hidden>{emoji}</span> {label}</p>
      <p className="num mt-1.5 font-display text-[30px] leading-none text-stats">{value}</p>
      {sub && <p className="mt-1 text-sm">{sub}</p>}
    </div>
  );
}

function MonthBars({ values, label, unit }: { values: number[]; label: string; unit: string }) {
  const max = Math.max(1, ...values);
  const now = new Date();
  return (
    <figure>
      <figcaption className="sr-only">{label}: {values.map((v, i) => `${MONTHS[i]} ${v} ${unit}`).join(', ')}</figcaption>
      <div className="flex h-36 items-end gap-1.5" aria-hidden>
        {values.map((v, i) => (
          <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
            {v > 0 && <span className="num text-[10px] font-semibold text-stats">{v >= 1000 ? `${Math.round(v / 100) / 10}k` : v}</span>}
            <span className={`w-full rounded-t-md ${v ? 'bg-stats' : 'bg-line'}`} style={{ height: `${v ? Math.max(6, (v / max) * 100) : 3}%` }} />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-1.5" aria-hidden>
        {MONTHS.map((m, i) => <span key={m} className={`flex-1 text-center text-[10px] ${i === now.getMonth() ? 'font-bold text-ink' : 'text-muted'}`}>{m[0]}</span>)}
      </div>
    </figure>
  );
}

function YearPixels({ year, days, today }: { year: number; days: Map<string, number>; today: string }) {
  const p = (n: number) => String(n).padStart(2, '0');
  return (
    <div className="space-y-[3px]" role="img" aria-label={`${[...days.keys()].filter((d) => d.startsWith(`${year}-`)).length} reading days in ${year}`}>
      {MONTHS.map((m, mi) => {
        const n = new Date(year, mi + 1, 0).getDate();
        return (
          <div key={m} className="flex items-center gap-[3px]">
            <span className="w-7 shrink-0 text-[10px] text-muted" aria-hidden>{m}</span>
            {Array.from({ length: 31 }, (_, di) => {
              const d = `${year}-${p(mi + 1)}-${p(di + 1)}`;
              if (di >= n) return <span key={di} className="aspect-square flex-1" />;
              return <span key={di} title={`${d}: ${days.get(d) ?? 0} pages`} className={`aspect-square flex-1 rounded-[2px] ${d > today ? 'bg-line/50' : SHADE[level(days.get(d) ?? 0)]}`} />;
            })}
          </div>
        );
      })}
    </div>
  );
}

export function StatsPage() {
  const s = useSettings();
  const books = useBooks();
  const logs = useLogs();
  const today = todayStr();
  const [year, setYear] = useState(parseDate(today).getFullYear());
  const [reader, setReader] = useState('');
  const st = useMemo(() => yearStats(books ?? [], logs ?? [], year, reader), [books, logs, year, reader]);
  const days = useMemo(() => pagesByDay(logs ?? [], reader), [logs, reader]);
  if (!books || !logs) return null;

  const goal = s.goals[String(year)] ?? 0;
  const shelf = finishedIn(books, year).filter((b) => !reader || b.reader === reader).sort((a, b) => (b.finishedOn ?? '').localeCompare(a.finishedOn ?? ''));
  const isThisYear = year === parseDate(today).getFullYear();
  const maxGenre = Math.max(1, ...st.genres.map((g) => g.count));

  return (
    <div>
      <PageHeader eyebrow="📊 Stats" title="Your reading year" tone="text-stats">
        <div className="flex items-center gap-1 rounded-full border border-line bg-surface p-1">
          <button type="button" className="btn-ghost min-w-tap px-2" aria-label="Previous year" onClick={() => setYear(year - 1)}><ChevronLeft size={18} aria-hidden /></button>
          <span className="num min-w-[56px] text-center font-semibold">{year}</span>
          <button type="button" className="btn-ghost min-w-tap px-2" aria-label="Next year" onClick={() => setYear(year + 1)}><ChevronRight size={18} aria-hidden /></button>
        </div>
        {s.people.length > 1 && (
          <select className="input w-auto" aria-label="Stats for" value={reader} onChange={(e) => setReader(e.target.value)}>
            <option value="">Everyone</option>
            {s.people.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        )}
      </PageHeader>

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile emoji="📚" label="Books read" value={goal && !reader ? `${st.books} / ${goal}` : String(st.books)} sub={goal && !reader ? `${Math.min(100, Math.round((st.books / goal) * 100))}% of your goal` : undefined} />
        <Tile emoji="📄" label="Pages read" value={st.pages.toLocaleString()} sub={`${[...days.keys()].filter((d) => d.startsWith(`${year}-`)).length} reading days`} />
        <Tile emoji="⭐" label="Average rating" value={st.avgRating ? String(st.avgRating) : '–'} sub={st.avgRating ? 'out of 5' : 'Rate books when you finish'} />
        <Tile emoji="🔥" label="Streak" value={isThisYear ? `${streak(days, today)}` : '–'} sub={isThisYear ? 'days in a row' : 'this year only'} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card">
          <h2 className="mb-4 text-xl">Books finished by month</h2>
          <MonthBars values={st.perMonth} label="Books finished" unit="books" />
        </section>
        <section className="card">
          <h2 className="mb-4 text-xl">Pages by month</h2>
          <MonthBars values={st.pagesPerMonth} label="Pages read" unit="pages" />
        </section>
        <section className="card lg:col-span-2">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xl">{year} in pixels</h2>
            <span className="flex items-center gap-1.5 text-xs text-muted" aria-hidden>Less {SHADE.map((c) => <span key={c} className={`h-3 w-3 rounded-[2px] ${c}`} />)} More</span>
          </div>
          <YearPixels year={year} days={days} today={today} />
        </section>
        <section className="card">
          <h2 className="mb-3 text-xl">Genres</h2>
          {st.genres.length === 0 && <p className="text-muted">Finish a book to see your genres.</p>}
          <ul className="space-y-2.5">
            {st.genres.slice(0, 6).map((g) => (
              <li key={g.name} className="flex items-center gap-3">
                <span className="w-28 shrink-0 truncate text-sm"><span aria-hidden>{genreEmoji(g.name)}</span> {g.name}</span>
                <Bar value={g.count} max={maxGenre} label={`${g.name}: ${g.count}`} fill="bg-stats" track="bg-stats-soft" />
                <span className="num w-6 text-right text-sm font-semibold">{g.count}</span>
              </li>
            ))}
          </ul>
          {st.genres.length > 6 && <p className="mt-2 text-sm text-muted">+ {st.genres.length - 6} more {st.genres.length - 6 === 1 ? 'genre' : 'genres'}</p>}
          {st.books > 0 && (
            <p className="mt-4 flex flex-wrap gap-3 text-sm text-muted">
              {(Object.keys(FORMAT) as BookFormat[]).filter((f) => st.formats[f]).map((f) => <span key={f}><span aria-hidden>{FORMAT[f].emoji}</span> {st.formats[f]} {FORMAT[f].label.toLowerCase()}</span>)}
            </p>
          )}
          {st.longest && st.longest.pages > 0 && <p className="mt-2 text-sm text-muted">Longest: <strong className="text-ink">{st.longest.title}</strong> ({st.longest.pages} pages)</p>}
        </section>
        <section className="card">
          <h2 className="mb-3 text-xl">Your {year} shelf</h2>
          {shelf.length === 0 && <p className="text-muted">Books you finish in {year} show up here.</p>}
          <ul className="grid grid-cols-4 gap-3 sm:grid-cols-5">
            {shelf.map((b) => (
              <li key={b.id} className="flex flex-col items-center gap-1 text-center">
                <Cover book={b} />
                <span className="line-clamp-2 text-[11px] leading-tight">{b.title}</span>
                <Stars value={b.rating} size={10} />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
