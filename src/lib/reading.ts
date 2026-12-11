import type { Book, BookFormat, Challenge, DateStr, ReadLog, Status } from '@/db/types';
import { addDays, daysBetween, parseDate } from './format';

/** Cover colours: deep enough for white titles (all pass 4.5:1 with white text). */
export const COVER_COLORS: [string, string][] = [
  ['#2F6B4F', '#1E4A36'], // green
  ['#3D5A8C', '#2A4068'], // blue
  ['#8A5A1F', '#6A4416'], // brass
  ['#A2463A', '#7C3028'], // brick
  ['#6B4C8A', '#4E3568'], // plum
  ['#2E6E73', '#1F5054'], // teal
  ['#4A4A4A', '#2C2C2C'], // charcoal
  ['#9A3F63', '#74304A'], // rose
];

export const GENRES: { name: string; emoji: string }[] = [
  { name: 'Fiction', emoji: '📖' },
  { name: 'Romance', emoji: '💕' },
  { name: 'Fantasy', emoji: '🐉' },
  { name: 'Mystery', emoji: '🔍' },
  { name: 'Thriller', emoji: '⚡' },
  { name: 'Sci-fi', emoji: '🚀' },
  { name: 'Historical', emoji: '🏛️' },
  { name: 'Classics', emoji: '🎩' },
  { name: 'Non-fiction', emoji: '🧠' },
  { name: 'Self-help', emoji: '🌱' },
  { name: 'Biography', emoji: '👤' },
  { name: 'Poetry', emoji: '✒️' },
  { name: 'Kids', emoji: '🧸' },
  { name: 'Other', emoji: '📚' },
];
export const genreEmoji = (g: string) => GENRES.find((x) => x.name === g)?.emoji ?? '📚';

export const STATUS: Record<Status, { label: string; emoji: string }> = {
  reading: { label: 'Reading', emoji: '📖' },
  want: { label: 'Want to read', emoji: '📚' },
  finished: { label: 'Finished', emoji: '✅' },
  dnf: { label: 'Stopped', emoji: '⏸️' },
};
export const FORMAT: Record<BookFormat, { label: string; emoji: string }> = {
  print: { label: 'Print', emoji: '📕' },
  ebook: { label: 'E-book', emoji: '📱' },
  audio: { label: 'Audiobook', emoji: '🎧' },
};

export const progress = (b: Pick<Book, 'page' | 'pages'>) => (b.pages > 0 ? Math.max(0, Math.min(100, Math.round((b.page / b.pages) * 100))) : 0);

/**
 * Moving a book to a new page: returns the updated book and how many pages that adds to today's log.
 * Going back (a typo fixed) gives a negative number, so the day's total stays true.
 */
export function moveToPage(b: Book, to: number, today: DateStr): { book: Book; delta: number; done: boolean } {
  const page = Math.max(0, b.pages > 0 ? Math.min(Math.round(to), b.pages) : Math.round(to));
  const book: Book = { ...b, page, status: b.status === 'want' ? 'reading' : b.status, startedOn: b.startedOn ?? today };
  return { book, delta: page - b.page, done: b.pages > 0 && page >= b.pages };
}

/** Pages read per day (all books, or one reader's). */
export function pagesByDay(logs: ReadLog[], reader = ''): Map<DateStr, number> {
  const m = new Map<DateStr, number>();
  for (const l of logs) if (!reader || l.reader === reader) m.set(l.date, (m.get(l.date) ?? 0) + l.pages);
  for (const [k, v] of m) if (v <= 0) m.delete(k);
  return m;
}

/** 0 = no reading, then light / medium / a lot, for the "in pixels" grids. */
export const level = (pages: number): 0 | 1 | 2 | 3 => (pages <= 0 ? 0 : pages < 20 ? 1 : pages < 50 ? 2 : 3);

/** Days in a row with some reading, ending today (or yesterday, so the streak isn't lost before you've read today). */
export function streak(days: Map<DateStr, number>, today: DateStr): number {
  let d = days.has(today) ? today : addDays(today, -1);
  let n = 0;
  while ((days.get(d) ?? 0) > 0) { n++; d = addDays(d, -1); }
  return n;
}

export const inYear = (d: DateStr | null, year: number) => !!d && d.startsWith(`${year}-`);
export const finishedIn = (books: Book[], year: number) => books.filter((b) => b.status === 'finished' && inYear(b.finishedOn, year));

export interface YearStats {
  books: number;
  pages: number;
  avgRating: number;
  perMonth: number[];
  pagesPerMonth: number[];
  genres: { name: string; count: number }[];
  formats: Record<BookFormat, number>;
  longest: Book | null;
}

export function yearStats(books: Book[], logs: ReadLog[], year: number, reader = ''): YearStats {
  const mine = (r: string) => !reader || r === reader;
  const done = finishedIn(books, year).filter((b) => mine(b.reader));
  const perMonth = Array(12).fill(0) as number[];
  for (const b of done) perMonth[parseDate(b.finishedOn!).getMonth()]++;
  const pagesPerMonth = Array(12).fill(0) as number[];
  for (const l of logs) if (inYear(l.date, year) && mine(l.reader)) pagesPerMonth[parseDate(l.date).getMonth()] += l.pages;
  const rated = done.filter((b) => b.rating > 0);
  const g = new Map<string, number>();
  for (const b of done) g.set(b.genre || 'Other', (g.get(b.genre || 'Other') ?? 0) + 1);
  const formats: Record<BookFormat, number> = { print: 0, ebook: 0, audio: 0 };
  for (const b of done) formats[b.format]++;
  return {
    books: done.length,
    pages: Math.max(0, pagesPerMonth.reduce((a, b) => a + b, 0)),
    avgRating: rated.length ? Math.round((rated.reduce((a, b) => a + b.rating, 0) / rated.length) * 10) / 10 : 0,
    perMonth,
    pagesPerMonth: pagesPerMonth.map((p) => Math.max(0, p)),
    genres: [...g].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
    formats,
    longest: done.reduce<Book | null>((a, b) => (!a || b.pages > a.pages ? b : a), null),
  };
}

/** Where you should be by today to hit the goal, and how far ahead (+) or behind (−) you are. */
export function goalPace(goal: number, done: number, today: DateStr): { expected: number; diff: number } {
  const year = parseDate(today).getFullYear();
  const day = daysBetween(`${year}-01-01`, today) + 1;
  const total = daysBetween(`${year}-01-01`, `${year + 1}-01-01`);
  const expected = Math.floor((goal * day) / total);
  return { expected, diff: done - expected };
}

export interface ChallengeProgress { total: number; byReader: { reader: string; value: number }[]; books: Book[]; pct: number }

/** Progress on a shared challenge: finished books (or pages read) between its dates, for everyone together. */
export function challengeProgress(c: Challenge, books: Book[], logs: ReadLog[], people: string[]): ChallengeProgress {
  const within = (d: DateStr | null) => !!d && d >= c.from && d <= c.to;
  const done = books.filter((b) => b.status === 'finished' && within(b.finishedOn)).sort((a, b) => (b.finishedOn ?? '').localeCompare(a.finishedOn ?? ''));
  const by = new Map<string, number>(people.map((p) => [p, 0]));
  let total = 0;
  if (c.kind === 'books') {
    for (const b of done) { total++; if (b.reader) by.set(b.reader, (by.get(b.reader) ?? 0) + 1); }
  } else {
    for (const l of logs) if (within(l.date)) { total += l.pages; if (l.reader) by.set(l.reader, (by.get(l.reader) ?? 0) + l.pages); }
    total = Math.max(0, total);
  }
  const byReader = [...by].map(([reader, value]) => ({ reader, value: Math.max(0, value) })).sort((a, b) => b.value - a.value);
  return { total, byReader, books: done, pct: c.target > 0 ? Math.min(100, Math.round((total / c.target) * 100)) : 0 };
}

/** The days of a month as a calendar grid (weeks start Monday), with null for the blanks before day 1. */
export function monthGrid(year: number, month: number): (DateStr | null)[] {
  const first = new Date(year, month, 1);
  const lead = (first.getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  const p = (n: number) => String(n).padStart(2, '0');
  return [...Array<null>(lead).fill(null), ...Array.from({ length: days }, (_, i) => `${year}-${p(month + 1)}-${p(i + 1)}`)];
}
