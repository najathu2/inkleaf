import { Star } from 'lucide-react';
import type { Book } from '@/db/types';
import { COVER_COLORS, progress } from '@/lib/reading';
import { initials } from '@/lib/format';

/** A made-up cover: the book's colour with its title, like a cloth-bound spine. */
export function Cover({ book, size = 'md' }: { book: Pick<Book, 'title' | 'author' | 'color'>; size?: 'sm' | 'md' | 'lg' }) {
  const [a, b] = COVER_COLORS[book.color % COVER_COLORS.length] ?? COVER_COLORS[0];
  const dims = { sm: 'h-[60px] w-10 p-1', md: 'h-24 w-16 py-2 pl-2 pr-1', lg: 'h-36 w-24 py-2.5 pl-2.5 pr-1.5' }[size];
  // shrink the title so its longest word fits on the cover
  const longest = Math.max(1, ...(book.title || 'Untitled').split(/\s+/).map((w) => w.length));
  const base = size === 'lg' ? 13 : 10;
  const fontSize = Math.max(size === 'lg' ? 9 : 7, Math.min(base, (base * 7.5) / longest));
  return (
    <span aria-hidden className={`relative flex shrink-0 flex-col justify-end overflow-hidden rounded-[4px_10px_10px_4px] font-display font-semibold leading-tight text-white shadow-[0_2px_6px_rgb(0_0_0/0.18)] ${dims}`}
      style={{ background: `linear-gradient(160deg, ${a}, ${b})` }}>
      <span className="absolute inset-y-0 left-[5px] w-[2px] bg-white/30" />
      {size !== 'sm' && <span className="line-clamp-4 pl-1 [overflow-wrap:break-word]" style={{ fontSize }}>{book.title || 'Untitled'}</span>}
    </span>
  );
}

export function Stars({ value, onChange, size = 18 }: { value: number; onChange?: (v: number) => void; size?: number }) {
  if (!onChange) {
    if (!value) return null;
    return (
      <span className="inline-flex items-center gap-0.5 text-library" aria-label={`${value} out of 5 stars`} role="img">
        {[1, 2, 3, 4, 5].map((n) => <Star key={n} size={size} strokeWidth={1.8} className={n <= value ? 'fill-current' : 'opacity-35'} aria-hidden />)}
      </span>
    );
  }
  return (
    <div role="radiogroup" aria-label="Rating" className="inline-flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} star${n > 1 ? 's' : ''}`}
          onClick={() => onChange(value === n ? 0 : n)} className="grid min-h-tap min-w-[40px] place-items-center rounded-full text-library">
          <Star size={26} strokeWidth={1.8} className={n <= value ? 'fill-current' : 'opacity-40'} aria-hidden />
        </button>
      ))}
    </div>
  );
}

const PILL = ['bg-reading-soft text-reading', 'bg-stats-soft text-stats', 'bg-library-soft text-library', 'bg-challenge-soft text-challenge'];
export const readerTone = (people: string[], name: string) => PILL[Math.max(0, people.indexOf(name)) % PILL.length];

export function ReaderPill({ name, people }: { name: string; people: string[] }) {
  if (!name || people.length < 2) return null;
  return <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${readerTone(people, name)}`}>{name}</span>;
}

const DOT = ['bg-reading', 'bg-stats', 'bg-library', 'bg-challenge'];
export function Avatar({ name, people }: { name: string; people: string[] }) {
  return (
    <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 border-surface text-sm font-semibold text-surface ${DOT[Math.max(0, people.indexOf(name)) % DOT.length]}`} aria-hidden>
      {initials(name)}
    </span>
  );
}

export function PageLine({ book }: { book: Book }) {
  if (book.pages <= 0) return <span className="text-sm text-muted">Page {book.page}</span>;
  return <span className="num text-sm text-muted"><strong className="font-semibold text-ink">Page {book.page}</strong> of {book.pages} · {progress(book)}%</span>;
}
