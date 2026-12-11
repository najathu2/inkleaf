import { useEffect, useState } from 'react';
import { PartyPopper } from 'lucide-react';
import { useDb } from '@/app/DbProvider';
import { Sheet } from '@/components/ui/Sheet';
import { Cover, Stars } from '@/components/ui/Book';
import type { Book } from '@/db/types';
import { todayStr } from '@/lib/format';
import { toast } from '@/app/toastStore';
import { finishBook, logToPage } from './actions';

/** "I'm on page …": the two-second way to log reading, with a little celebration at the end of a book. */
export function LogSheet({ book, finish = false, onClose }: { book: Book | null; finish?: boolean; onClose: () => void }) {
  const db = useDb();
  const [page, setPage] = useState('');
  const [done, setDone] = useState<Book | null>(null);
  const [rating, setRating] = useState(0);
  useEffect(() => { if (book) { setPage(String(book.page || '')); setDone(finish ? book : null); setRating(book.rating); } }, [book, finish]);
  if (!book) return <Sheet open={false} onClose={onClose} title="Log pages">{null}</Sheet>;

  const n = Number(page);
  const valid = page !== '' && Number.isFinite(n) && n >= 0;
  const delta = valid ? (book.pages > 0 ? Math.min(n, book.pages) : n) - book.page : 0;
  const bump = (k: number) => setPage(String(Math.min(book.pages || Infinity, (valid ? n : book.page) + k)));

  async function save() {
    if (!valid) return;
    const today = todayStr();
    const r = await logToPage(db, book!, n, today);
    if (r.done) { setDone(book); return; }
    toast(r.delta > 0 ? `+${r.delta} pages today. Nice reading!` : 'Saved');
    onClose();
  }

  if (done) {
    return (
      <Sheet open onClose={onClose} title={finish ? 'Finished this book?' : 'You finished it!'}
        footer={<div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onClose}>Keep reading</button>
          <button type="button" className="btn-primary" onClick={async () => { await finishBook(db, done, todayStr(), rating); toast(`"${done.title}" is on your finished shelf`); onClose(); }}>Mark as finished</button>
        </div>}>
        <div className="flex flex-col items-center py-2 text-center">
          <PartyPopper size={32} className="mb-2 text-library" aria-hidden />
          <p className="font-display text-2xl">{done.title}</p>
          <p className="mb-4 text-muted">How was it?</p>
          <Stars value={rating} onChange={setRating} />
        </div>
      </Sheet>
    );
  }

  return (
    <Sheet open onClose={onClose} title="Log pages" onSubmit={save}
      footer={<div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={onClose}>Cancel</button><button type="submit" className="btn-primary" disabled={!valid}>Save</button></div>}>
      <div className="mb-4 flex items-center gap-3">
        <Cover book={book} size="sm" />
        <div className="min-w-0"><p className="truncate font-display text-lg leading-tight">{book.title}</p><p className="truncate text-sm text-muted">{book.author}</p></div>
      </div>
      <label htmlFor="log-page" className="label">I'm on page</label>
      <div className="flex items-center gap-2">
        <input id="log-page" className="input num text-2xl font-semibold" inputMode="numeric" type="number" min={0} max={book.pages || undefined} value={page}
          onChange={(e) => setPage(e.target.value)} onFocus={(e) => e.target.select()} autoFocus />
        {book.pages > 0 && <span className="shrink-0 text-muted">of {book.pages}</span>}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {[10, 25, 50].map((k) => <button key={k} type="button" className="chip" onClick={() => bump(k)}>+{k}</button>)}
        {book.pages > 0 && <button type="button" className="chip" onClick={() => setPage(String(book.pages))}>Last page</button>}
      </div>
      <p className="mt-3 min-h-[1.5em] text-sm text-muted" aria-live="polite">{delta > 0 ? `+${delta} pages today` : delta < 0 ? `${delta} pages (going back)` : ''}</p>
    </Sheet>
  );
}
