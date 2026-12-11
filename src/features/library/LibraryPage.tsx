import { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { useBooks, useSettings } from '@/hooks/useData';
import { Empty, PageHeader } from '@/components/ui/Controls';
import { Cover, ReaderPill, Stars } from '@/components/ui/Book';
import { Bar } from '@/components/ui/Controls';
import { blankBook } from '@/db/seed/defaults';
import type { Book, Status } from '@/db/types';
import { STATUS, genreEmoji, progress } from '@/lib/reading';
import { niceDate } from '@/lib/format';
import { BookSheet } from './BookSheet';

const TABS: Status[] = ['reading', 'want', 'finished', 'dnf'];

function sortFor(tab: Status) {
  return (a: Book, b: Book) => {
    if (tab === 'finished') return (b.finishedOn ?? '').localeCompare(a.finishedOn ?? '') || b.createdAt - a.createdAt;
    if (tab === 'reading') return (b.startedOn ?? '').localeCompare(a.startedOn ?? '');
    return (a.series && a.series === b.series ? a.seriesNo - b.seriesNo : 0) || a.createdAt - b.createdAt;
  };
}

export function LibraryPage() {
  const s = useSettings();
  const books = useBooks();
  const [tab, setTab] = useState<Status>('reading');
  const [q, setQ] = useState('');
  const [reader, setReader] = useState('');
  const [open, setOpen] = useState<{ book: Book; isNew: boolean } | null>(null);

  const counts = useMemo(() => Object.fromEntries(TABS.map((t) => [t, (books ?? []).filter((b) => b.status === t && (!reader || b.reader === reader)).length])) as Record<Status, number>, [books, reader]);
  if (!books) return null;
  const needle = q.trim().toLowerCase();
  const list = books
    .filter((b) => (needle ? true : b.status === tab))
    .filter((b) => !reader || b.reader === reader)
    .filter((b) => !needle || `${b.title} ${b.author} ${b.series}`.toLowerCase().includes(needle))
    .sort(sortFor(tab));

  return (
    <div>
      <PageHeader eyebrow="📚 Library" title="Your library" tone="text-library">
        <button type="button" className="btn-primary" onClick={() => setOpen({ book: blankBook({ status: tab === 'dnf' ? 'want' : tab, reader: reader || (s.people.length > 1 ? s.people[0] : '') }), isNew: true })}>
          <Plus size={18} aria-hidden /> Add book
        </button>
      </PageHeader>

      <div className="no-print mb-4 space-y-3">
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="tablist" aria-label="Shelf">
          {TABS.map((t) => (
            <button key={t} type="button" role="tab" aria-selected={tab === t && !needle} onClick={() => { setTab(t); setQ(''); }}
              className={`chip shrink-0 ${tab === t && !needle ? 'border-library bg-library text-surface' : ''}`}>
              <span aria-hidden>{STATUS[t].emoji}</span> {STATUS[t].label} <span className={`num text-xs ${tab === t && !needle ? '' : 'text-muted'}`}>{counts[t]}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
            <label htmlFor="lib-search" className="sr-only">Search your library</label>
            <input id="lib-search" type="search" className="input pl-10" placeholder="Search title, author or series" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          {s.people.length > 1 && (
            <select className="input w-auto" aria-label="Show books for" value={reader} onChange={(e) => setReader(e.target.value)}>
              <option value="">Everyone</option>
              {s.people.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          )}
        </div>
      </div>

      {list.length === 0 ? (
        <Empty emoji={needle ? '🔍' : STATUS[tab].emoji} title={needle ? 'No books found' : tab === 'want' ? 'Nothing on your list yet' : tab === 'finished' ? 'No finished books yet' : tab === 'dnf' ? 'No stopped books' : 'Nothing on the go'}>
          {needle ? 'Try another word.' : tab === 'want' ? 'Add the books you want to read next. They show up on the Reading page.' : tab === 'finished' ? 'Books you finish land here, with your rating and review.' : tab === 'dnf' ? 'Books you put down stay here, in case you go back.' : 'Add the book you\'re reading now.'}
        </Empty>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {list.map((b) => (
            <li key={b.id}>
              <button type="button" onClick={() => setOpen({ book: b, isNew: false })} className="card flex w-full items-center gap-4 p-4 text-left hover:border-library/40 sm:p-4">
                <Cover book={b} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-display text-lg leading-tight">{b.title}</span>
                  <span className="block truncate text-sm text-muted">{b.author}</span>
                  {b.series && <span className="mt-0.5 block truncate text-xs text-library">{b.series}{b.seriesNo ? ` · Book ${b.seriesNo}` : ''}</span>}
                  <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                    <span><span aria-hidden>{genreEmoji(b.genre)}</span> {b.genre}</span>
                    {b.status === 'finished' && b.finishedOn && <span>· {niceDate(b.finishedOn, { month: 'short', day: 'numeric', year: 'numeric' })}</span>}
                    <ReaderPill name={b.reader} people={s.people} />
                  </span>
                  {b.status === 'finished' && <span className="mt-1 block"><Stars value={b.rating} size={15} /></span>}
                  {(b.status === 'reading' || b.status === 'dnf') && b.pages > 0 && (
                    <span className="mt-2 flex items-center gap-2"><Bar value={progress(b)} max={100} label={`${b.title} progress`} fill="bg-reading" track="bg-reading-soft" /><span className="num text-xs text-muted">{progress(b)}%</span></span>
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {open && <BookSheet book={open.book} isNew={open.isNew} onClose={() => setOpen(null)} />}
    </div>
  );
}
