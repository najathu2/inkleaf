import type { ReadDB } from '@/db/schema';
import type { Book, DateStr } from '@/db/types';
import { moveToPage } from '@/lib/reading';

/** Log reading: move the book to a page, and add the pages to today's log for that book. */
export async function logToPage(db: ReadDB, b: Book, to: number, today: DateStr): Promise<{ done: boolean; delta: number }> {
  const { book, delta, done } = moveToPage(b, to, today);
  await db.transaction('rw', [db.books, db.logs], async () => {
    await db.books.put(book);
    if (delta) {
      const id = `${b.id}|${today}`;
      const prev = await db.logs.get(id);
      const pages = (prev?.pages ?? 0) + delta;
      await db.logs.put({ id, bookId: b.id, date: today, pages, reader: book.reader, at: Date.now() });
    }
  });
  return { done, delta };
}

export async function finishBook(db: ReadDB, b: Book, today: DateStr, rating = b.rating): Promise<void> {
  // read it again: the sheet may hold the book from before the last page was logged
  const now = (await db.books.get(b.id)) ?? b;
  if (now.pages > 0 && now.page < now.pages) await logToPage(db, now, now.pages, today);
  const fresh = (await db.books.get(b.id)) ?? now;
  await db.books.put({ ...fresh, status: 'finished', finishedOn: today, startedOn: fresh.startedOn ?? today, rating });
}

export async function startBook(db: ReadDB, b: Book, today: DateStr): Promise<void> {
  await db.books.put({ ...b, status: 'reading', startedOn: b.startedOn ?? today, finishedOn: null });
}

/** Delete a book with its quotes (its reading log stays, so past pages still count in your stats). */
export async function deleteBook(db: ReadDB, id: string): Promise<void> {
  await db.transaction('rw', [db.books, db.quotes], async () => {
    await db.quotes.where('bookId').equals(id).delete();
    await db.books.delete(id);
  });
}
