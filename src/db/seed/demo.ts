import type { ReadDB } from '../schema';
import type { Book, BookFormat, Challenge, Quote, ReadLog, Settings, Status } from '../types';
import { addDays, daysBetween, todayStr } from '@/lib/format';

type Seed = [title: string, author: string, status: Status, reader: string, genre: string, pages: number, rating: number, series?: string, no?: number, format?: BookFormat];

/** Made-up books for a sample family (titles and authors written for this demo). */
const BOOKS: Seed[] = [
  ['The Quiet Harbour', 'M. Ellison', 'reading', 'Sara', 'Fiction', 302, 0],
  ['The Clockmaker’s Map', 'R. Okafor', 'reading', 'Adam', 'Fantasy', 412, 0],
  ['Moonbeam Detectives', 'P. Lark', 'reading', 'Lina', 'Kids', 128, 0, 'Moonbeam Detectives', 3],
  ['A Garden in Winter', 'Noor Bennani', 'finished', 'Sara', 'Fiction', 288, 5],
  ['The Lantern Keeper', 'J. Marlow', 'finished', 'Sara', 'Fantasy', 376, 4, 'The Lantern Isles', 1],
  ['Tides of the Lantern Isles', 'J. Marlow', 'finished', 'Sara', 'Fantasy', 402, 5, 'The Lantern Isles', 2],
  ['Murder at Cedar Lane', 'E. Hart', 'finished', 'Adam', 'Mystery', 320, 4],
  ['Small Steps, Big Year', 'D. Cole', 'finished', 'Sara', 'Self-help', 224, 3, undefined, undefined, 'audio'],
  ['Letters from Rabat', 'S. Amrani', 'finished', 'Sara', 'Historical', 356, 5],
  ['The Last Orbit', 'K. Ivers', 'finished', 'Adam', 'Sci-fi', 448, 4, undefined, undefined, 'ebook'],
  ['Snowfall Café', 'A. Rowe', 'finished', 'Sara', 'Romance', 296, 4, undefined, undefined, 'ebook'],
  ['The Paper Fox', 'T. Wren', 'finished', 'Lina', 'Kids', 96, 5],
  ['Bright Little Owl', 'T. Wren', 'finished', 'Lina', 'Kids', 88, 4],
  ['Moonbeam Detectives: The Lost Kite', 'P. Lark', 'finished', 'Lina', 'Kids', 120, 5, 'Moonbeam Detectives', 1],
  ['Moonbeam Detectives: Midnight Bell', 'P. Lark', 'finished', 'Lina', 'Kids', 124, 5, 'Moonbeam Detectives', 2],
  ['The Silent Ferry', 'O. Brandt', 'finished', 'Adam', 'Thriller', 352, 4],
  ['Honey and Ash', 'C. Delmar', 'finished', 'Sara', 'Fantasy', 418, 5],
  ['Ten Quiet Rules', 'B. Ashby', 'finished', 'Adam', 'Non-fiction', 240, 3, undefined, undefined, 'audio'],
  ['Paper Boats', 'Yasmin Tazi', 'finished', 'Sara', 'Poetry', 112, 4],
  ['Lanterns at Dawn', 'J. Marlow', 'want', 'Sara', 'Fantasy', 430, 0, 'The Lantern Isles', 3],
  ['The Glass Orchard', 'L. Fenwick', 'want', 'Sara', 'Fiction', 310, 0],
  ['Starlight Bakery', 'H. Quinn', 'want', 'Sara', 'Romance', 280, 0],
  ['Under the Fig Tree', 'K. Alaoui', 'want', 'Adam', 'Historical', 365, 0],
  ['Winter of Wolves', 'G. Hale', 'want', 'Adam', 'Thriller', 390, 0],
  ['The Endless Committee', 'V. Pratt', 'dnf', 'Adam', 'Non-fiction', 330, 2],
];

/** A tiny repeatable random, so the demo looks the same every time. */
function rng(seed: number) {
  let x = seed;
  return () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
}

export async function seedDemo(db: ReadDB): Promise<void> {
  if (await db.settings.get('home')) return;
  const today = todayStr();
  const year = Number(today.slice(0, 4));
  const rand = rng(7);

  // finished books spread from early in the year up to a few days ago
  const span = Math.max(20, daysBetween(`${year}-01-01`, today) - 3);
  const finished = BOOKS.filter((b) => b[2] === 'finished');
  // a goal the family is just ahead of, whatever the date
  const goal = Math.min(52, Math.max(12, Math.floor((finished.length * 365) / (span + 3) / 2) * 2));
  const settings: Settings = { id: 'home', people: ['Sara', 'Adam', 'Lina'], goals: { [String(year)]: goal }, onboarded: true };
  const books: Book[] = BOOKS.map(([title, author, status, reader, genre, pages, rating, series, no, format], i) => {
    const fi = finished.findIndex((b) => b[0] === title);
    const finishedOn = status === 'finished' ? addDays(today, -Math.round(3 + ((finished.length - 1 - fi) / finished.length) * span)) : null;
    const page = status === 'reading' ? [186, 141, 74][i] : status === 'dnf' ? 88 : status === 'finished' ? pages : 0;
    return {
      id: `demo-b${i}`, title, author, status, reader, genre, format: format ?? 'print', pages, page, rating, review: '',
      series: series ?? '', seriesNo: no ?? 0, color: (i * 3) % 8,
      startedOn: status === 'reading' ? addDays(today, -[9, 14, 5][i]) : finishedOn ? addDays(finishedOn, -12) : status === 'dnf' ? addDays(today, -40) : null,
      finishedOn, createdAt: i,
    };
  });
  books[3].review = 'Slow and gentle, and the ending made me cry on the bus.';
  books[8].review = 'Beautiful letters. I want to visit every street in it.';

  // pages read: most days for the last ten weeks, with today's reading already logged
  const logs: ReadLog[] = [];
  const readers: [string, string][] = [['Sara', 'demo-b0'], ['Adam', 'demo-b1'], ['Lina', 'demo-b2']];
  for (let back = 70; back >= 0; back--) {
    const d = addDays(today, -back);
    if (d.slice(0, 4) !== String(year) && back > 40) continue;
    readers.forEach(([reader, bookId], r) => {
      const skip = back > 0 && back > 6 && rand() < [0.2, 0.4, 0.35][r];
      if (skip) return;
      const pages = Math.round([12, 8, 4][r] + rand() * [45, 40, 18][r]);
      logs.push({ id: `${bookId}|${d}`, bookId, date: d, pages, reader, at: 0 });
    });
  }
  // and some earlier reading across the year, for the stats
  for (let back = 71; back <= span; back++) {
    const d = addDays(today, -back);
    if (rand() < 0.45) continue;
    const reader = rand() < 0.6 ? 'Sara' : rand() < 0.6 ? 'Adam' : 'Lina';
    logs.push({ id: `demo-old-${reader}|${d}`, bookId: `demo-old-${reader}`, date: d, pages: Math.round(10 + rand() * 50), reader, at: 0 });
  }

  const quotes: Quote[] = [
    { id: 'demo-q1', bookId: 'demo-b0', text: 'Every harbour is quiet if you arrive early enough.', page: 42, createdAt: 1 },
    { id: 'demo-q2', bookId: 'demo-b3', text: 'Winter is just a garden keeping its secrets.', page: 117, createdAt: 2 },
  ];
  const challenges: Challenge[] = [
    { id: 'demo-c1', title: 'Family reading challenge', kind: 'books', target: 8, from: addDays(today, -100), to: addDays(today, 30), emoji: '🏆', createdAt: 1 },
    { id: 'demo-c2', title: `${year} pages challenge`, kind: 'pages', target: 25000, from: `${year}-01-01`, to: `${year}-12-31`, emoji: '🔥', createdAt: 2 },
  ];

  await db.transaction('rw', [db.settings, db.books, db.logs, db.quotes, db.challenges], async () => {
    await db.books.bulkPut(books);
    await db.logs.bulkPut(logs);
    await db.quotes.bulkPut(quotes);
    await db.challenges.bulkPut(challenges);
    await db.settings.put(settings);
  });
}
