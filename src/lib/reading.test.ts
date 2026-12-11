import { describe, expect, it } from 'vitest';
import { challengeProgress, goalPace, level, monthGrid, moveToPage, pagesByDay, progress, streak, yearStats } from './reading';
import type { Book, Challenge, ReadLog } from '@/db/types';

const book = (p: Partial<Book>): Book => ({
  id: 'b', title: 'T', author: 'A', status: 'reading', reader: '', genre: 'Fiction', format: 'print', pages: 300, page: 0, rating: 0,
  review: '', series: '', seriesNo: 0, color: 0, startedOn: null, finishedOn: null, createdAt: 0, ...p,
});
const log = (date: string, pages: number, reader = 'Sara', bookId = 'b'): ReadLog => ({ id: `${bookId}|${date}`, bookId, date, pages, reader, at: 0 });

describe('moveToPage', () => {
  it('adds the pages read and starts a book on the list', () => {
    const r = moveToPage(book({ status: 'want', page: 0 }), 40, '2027-03-02');
    expect(r.delta).toBe(40);
    expect(r.book.status).toBe('reading');
    expect(r.book.startedOn).toBe('2027-03-02');
    expect(r.done).toBe(false);
  });
  it('caps at the last page and says the book is done', () => {
    const r = moveToPage(book({ page: 280 }), 999, '2027-03-02');
    expect(r.book.page).toBe(300);
    expect(r.delta).toBe(20);
    expect(r.done).toBe(true);
  });
  it('going back takes pages off', () => {
    expect(moveToPage(book({ page: 120 }), 100, '2027-03-02').delta).toBe(-20);
  });
});

describe('progress and levels', () => {
  it('works out percent', () => {
    expect(progress({ page: 150, pages: 300 })).toBe(50);
    expect(progress({ page: 10, pages: 0 })).toBe(0);
  });
  it('maps pages to pixel shades', () => {
    expect([0, 5, 25, 80].map(level)).toEqual([0, 1, 2, 3]);
  });
});

describe('streak', () => {
  const days = pagesByDay([log('2027-03-01', 10), log('2027-03-02', 30), log('2027-03-03', 5)]);
  it('counts days in a row ending today', () => expect(streak(days, '2027-03-03')).toBe(3));
  it('keeps the streak until the day is over', () => expect(streak(days, '2027-03-04')).toBe(3));
  it('breaks after a missed day', () => expect(streak(days, '2027-03-05')).toBe(0));
  it('filters by reader', () => expect(pagesByDay([log('2027-03-01', 10, 'Sara'), log('2027-03-01', 7, 'Adam', 'c')], 'Adam').get('2027-03-01')).toBe(7));
});

describe('yearStats', () => {
  it('counts books finished in the year, by month, with rating and genres', () => {
    const books = [
      book({ id: '1', status: 'finished', finishedOn: '2027-01-10', rating: 4, genre: 'Fantasy', pages: 400 }),
      book({ id: '2', status: 'finished', finishedOn: '2027-01-25', rating: 5, genre: 'Fantasy' }),
      book({ id: '3', status: 'finished', finishedOn: '2027-03-01', rating: 0, genre: 'Romance', format: 'audio' }),
      book({ id: '4', status: 'finished', finishedOn: '2026-12-30' }),
      book({ id: '5', status: 'reading' }),
    ];
    const s = yearStats(books, [log('2027-01-02', 50), log('2027-02-02', 25), log('2026-12-01', 99)], 2027);
    expect(s.books).toBe(3);
    expect(s.perMonth.slice(0, 3)).toEqual([2, 0, 1]);
    expect(s.avgRating).toBe(4.5);
    expect(s.genres[0]).toEqual({ name: 'Fantasy', count: 2 });
    expect(s.formats.audio).toBe(1);
    expect(s.pages).toBe(75);
    expect(s.longest?.id).toBe('1');
  });
});

describe('goalPace', () => {
  it('is on pace at the middle of the year', () => {
    const r = goalPace(24, 12, '2027-07-02');
    expect(r.expected).toBe(12);
    expect(r.diff).toBe(0);
  });
});

describe('challengeProgress', () => {
  const c: Challenge = { id: 'c', title: '10 books', kind: 'books', target: 10, from: '2027-01-01', to: '2027-03-31', emoji: '🏆', createdAt: 0 };
  it('adds up books finished in the dates, by reader', () => {
    const books = [
      book({ id: '1', status: 'finished', finishedOn: '2027-01-10', reader: 'Sara' }),
      book({ id: '2', status: 'finished', finishedOn: '2027-02-10', reader: 'Adam' }),
      book({ id: '3', status: 'finished', finishedOn: '2027-04-10', reader: 'Adam' }),
      book({ id: '4', status: 'finished', finishedOn: '2027-02-11', reader: 'Sara' }),
    ];
    const p = challengeProgress(c, books, [], ['Sara', 'Adam', 'Lina']);
    expect(p.total).toBe(3);
    expect(p.pct).toBe(30);
    expect(p.byReader).toEqual([{ reader: 'Sara', value: 2 }, { reader: 'Adam', value: 1 }, { reader: 'Lina', value: 0 }]);
  });
  it('counts pages for a pages challenge', () => {
    const p = challengeProgress({ ...c, kind: 'pages', target: 1000 }, [], [log('2027-01-02', 120), log('2027-05-01', 500)], ['Sara']);
    expect(p.total).toBe(120);
  });
});

describe('monthGrid', () => {
  it('starts on Monday', () => {
    const g = monthGrid(2027, 2); // March 2027 starts on a Monday
    expect(g[0]).toBe('2027-03-01');
    expect(g.length).toBe(31);
    const april = monthGrid(2027, 3); // 1 April 2027 is a Thursday
    expect(april.slice(0, 4)).toEqual([null, null, null, '2027-04-01']);
  });
});
