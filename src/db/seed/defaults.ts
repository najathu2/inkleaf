import type { ReadDB } from '../schema';
import { uid } from '../schema';
import type { Book, Settings } from '../types';

export function defaultSettings(): Settings {
  return { id: 'home', people: [], goals: {}, onboarded: false };
}

export const blankBook = (p: Partial<Book> = {}): Book => ({
  id: uid(), title: '', author: '', status: 'reading', reader: '', genre: 'Fiction', format: 'print', pages: 0, page: 0, rating: 0,
  review: '', series: '', seriesNo: 0, color: Math.floor(Math.random() * 8), startedOn: null, finishedOn: null, createdAt: Date.now(), ...p,
});

/** First run: settings, the goal, and the book they're reading now (if they gave one). Safe to call twice. */
export async function seedHome(db: ReadDB, s: Settings, first: Book | null): Promise<void> {
  await db.transaction('rw', [db.settings, db.books], async () => {
    if (first && (await db.books.count()) === 0) await db.books.put(first);
    await db.settings.put({ ...s, onboarded: true });
  });
}
