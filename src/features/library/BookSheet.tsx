import { useEffect, useState } from 'react';
import { Quote as QuoteIcon, Trash2 } from 'lucide-react';
import { useDb } from '@/app/DbProvider';
import { Sheet, ConfirmSheet } from '@/components/ui/Sheet';
import { Field, Segmented, SheetFooter } from '@/components/ui/Controls';
import { Cover, Stars } from '@/components/ui/Book';
import { useQuotes, useSettings } from '@/hooks/useData';
import type { Book, BookFormat, Status } from '@/db/types';
import { uid } from '@/db/schema';
import { COVER_COLORS, FORMAT, GENRES, STATUS } from '@/lib/reading';
import { todayStr } from '@/lib/format';
import { toast } from '@/app/toastStore';
import { deleteBook } from '@/features/reading/actions';

function Quotes({ bookId }: { bookId: string }) {
  const db = useDb();
  const quotes = useQuotes(bookId) ?? [];
  const [text, setText] = useState('');
  const [page, setPage] = useState('');
  return (
    <div className="mt-2 border-t border-line pt-4">
      <h3 className="mb-2 flex items-center gap-1.5 font-sans text-sm font-semibold text-muted"><QuoteIcon size={15} aria-hidden /> Favourite quotes</h3>
      <ul className="space-y-2">
        {quotes.map((q) => (
          <li key={q.id} className="flex gap-2 rounded-2xl bg-library-soft/70 p-3">
            <p className="flex-1 font-display text-[17px] italic leading-snug">“{q.text}”{q.page > 0 && <span className="ml-1 font-sans text-xs not-italic text-muted">p. {q.page}</span>}</p>
            <button type="button" className="btn-ghost -my-2 -mr-2 min-w-tap px-2 text-muted" aria-label="Delete quote" onClick={() => db.quotes.delete(q.id)}><Trash2 size={16} aria-hidden /></button>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex gap-2">
        <label htmlFor="q-text" className="sr-only">New quote</label>
        <input id="q-text" className="input flex-1" placeholder="Add a line you loved" value={text} onChange={(e) => setText(e.target.value)} />
        <label htmlFor="q-page" className="sr-only">Page</label>
        <input id="q-page" className="input w-20" placeholder="Page" inputMode="numeric" value={page} onChange={(e) => setPage(e.target.value.replace(/\D/g, ''))} />
        <button type="button" className="btn-soft px-4" disabled={!text.trim()}
          onClick={async () => { await db.quotes.put({ id: uid(), bookId, text: text.trim(), page: Number(page) || 0, createdAt: Date.now() }); setText(''); setPage(''); }}>Add</button>
      </div>
    </div>
  );
}

/** Add or edit a book: everything about it on one sheet. */
export function BookSheet({ book, isNew, onClose }: { book: Book | null; isNew: boolean; onClose: () => void }) {
  const db = useDb();
  const s = useSettings();
  const [b, setB] = useState<Book | null>(book);
  const [confirm, setConfirm] = useState(false);
  useEffect(() => setB(book), [book]);
  if (!b) return <Sheet open={false} onClose={onClose} title="Book">{null}</Sheet>;
  const set = (p: Partial<Book>) => setB({ ...b, ...p });
  const num = (v: string) => Math.max(0, Math.min(99999, Number(v.replace(/\D/g, '')) || 0));

  function setStatus(status: Status) {
    const today = todayStr();
    if (status === 'finished') set({ status, finishedOn: b!.finishedOn ?? today, startedOn: b!.startedOn ?? today, page: b!.pages || b!.page });
    else if (status === 'reading') set({ status, startedOn: b!.startedOn ?? today, finishedOn: null });
    else set({ status, finishedOn: null });
  }

  async function save() {
    if (!b!.title.trim()) return;
    await db.books.put({ ...b!, title: b!.title.trim(), author: b!.author.trim(), series: b!.series.trim(), page: b!.pages ? Math.min(b!.page, b!.pages) : b!.page });
    toast(isNew ? 'Added to your library' : 'Saved');
    onClose();
  }

  return (
    <Sheet open onClose={onClose} title={isNew ? 'Add a book' : 'Book details'} onSubmit={save} wide
      footer={<SheetFooter onCancel={onClose} onDelete={isNew ? undefined : () => setConfirm(true)} submitLabel={isNew ? 'Add book' : 'Save'} disabled={!b.title.trim()} />}>
      <div className="mb-4 flex gap-4">
        <Cover book={b} size="lg" />
        <div className="min-w-0 flex-1">
          <Field label="Title">{(id) => <input id={id} className="input" value={b.title} onChange={(e) => set({ title: e.target.value })} autoFocus={isNew} required />}</Field>
          <Field label="Author" className="mb-0">{(id) => <input id={id} className="input" value={b.author} onChange={(e) => set({ author: e.target.value })} />}</Field>
        </div>
      </div>
      <Field label="Cover colour">{() => (
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Cover colour">
          {COVER_COLORS.map(([c], i) => (
            <button key={c} type="button" role="radio" aria-checked={b.color === i} aria-label={`Colour ${i + 1}`} onClick={() => set({ color: i })}
              className={`h-9 w-9 rounded-full ${b.color === i ? 'ring-2 ring-ink ring-offset-2 ring-offset-surface' : ''}`} style={{ background: c }} />
          ))}
        </div>
      )}</Field>
      <Field label="Shelf">{() => (
        <Segmented label="Shelf" value={b.status} onChange={setStatus} size="sm"
          options={(['reading', 'want', 'finished', 'dnf'] as Status[]).map((v) => ({ value: v, label: `${STATUS[v].emoji} ${STATUS[v].label}` }))} />
      )}</Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Total pages">{(id) => <input id={id} className="input num" inputMode="numeric" value={b.pages || ''} onChange={(e) => set({ pages: num(e.target.value) })} />}</Field>
        {(b.status === 'reading' || b.status === 'dnf') && <Field label="I'm on page">{(id) => <input id={id} className="input num" inputMode="numeric" value={b.page || ''} onChange={(e) => set({ page: num(e.target.value) })} />}</Field>}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Genre">{(id) => (
          <select id={id} className="input" value={b.genre} onChange={(e) => set({ genre: e.target.value })}>
            {GENRES.map((g) => <option key={g.name} value={g.name}>{g.emoji} {g.name}</option>)}
          </select>
        )}</Field>
        <Field label="Format">{(id) => (
          <select id={id} className="input" value={b.format} onChange={(e) => set({ format: e.target.value as BookFormat })}>
            {(Object.keys(FORMAT) as BookFormat[]).map((f) => <option key={f} value={f}>{FORMAT[f].emoji} {FORMAT[f].label}</option>)}
          </select>
        )}</Field>
      </div>
      {s.people.length > 1 && (
        <Field label="Reader">{(id) => (
          <select id={id} className="input" value={b.reader} onChange={(e) => set({ reader: e.target.value })}>
            <option value="">Shared</option>
            {s.people.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        )}</Field>
      )}
      <div className="grid grid-cols-[1fr_96px] gap-3">
        <Field label="Series (optional)">{(id) => <input id={id} className="input" value={b.series} onChange={(e) => set({ series: e.target.value })} placeholder="e.g. The Lantern Isles" />}</Field>
        <Field label="Book no.">{(id) => <input id={id} className="input num" inputMode="numeric" value={b.seriesNo || ''} onChange={(e) => set({ seriesNo: num(e.target.value) })} />}</Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {b.status !== 'want' && <Field label="Started">{(id) => <input id={id} type="date" className="input" value={b.startedOn ?? ''} onChange={(e) => set({ startedOn: e.target.value || null })} />}</Field>}
        {b.status === 'finished' && <Field label="Finished">{(id) => <input id={id} type="date" className="input" value={b.finishedOn ?? ''} onChange={(e) => set({ finishedOn: e.target.value || null })} />}</Field>}
      </div>
      {(b.status === 'finished' || b.status === 'dnf') && (
        <>
          <Field label="My rating">{() => <Stars value={b.rating} onChange={(rating) => set({ rating })} />}</Field>
          <Field label="My review">{(id) => <textarea id={id} rows={3} className="input" value={b.review} onChange={(e) => set({ review: e.target.value })} placeholder="What stayed with you?" />}</Field>
        </>
      )}
      {!isNew && <Quotes bookId={b.id} />}
      <ConfirmSheet open={confirm} onClose={() => setConfirm(false)} title="Delete this book?" confirmLabel="Delete" danger
        onConfirm={async () => { setConfirm(false); await deleteBook(db, b.id); toast('Book deleted'); onClose(); }}>
        <p>“{b.title}” and its quotes will be removed. Pages you already logged still count in your stats.</p>
      </ConfirmSheet>
    </Sheet>
  );
}
