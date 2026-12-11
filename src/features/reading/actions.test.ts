import { describe, expect, it } from 'vitest';
import { createDb } from '@/db/schema';
import { blankBook } from '@/db/seed/defaults';
import { seedDemo } from '@/db/seed/demo';
import { deleteBook, finishBook, logToPage } from './actions';
import { pushChanges, pullChanges, type Cloud, type OutgoingRow, type RemoteRow } from '@/sync/engine';

let n = 0;
const fresh = (sync = false) => createDb(`t-${n++}`, { sync });

describe('logging pages', () => {
  it('adds up a day of reading on one log row', async () => {
    const db = fresh();
    const b = blankBook({ id: 'b1', pages: 300, page: 10, reader: 'Sara' });
    await db.books.put(b);
    await logToPage(db, b, 40, '2027-03-02');
    await logToPage(db, (await db.books.get('b1'))!, 75, '2027-03-02');
    const log = await db.logs.get('b1|2027-03-02');
    expect(log?.pages).toBe(65);
    expect(log?.reader).toBe('Sara');
    expect((await db.books.get('b1'))?.page).toBe(75);
  });

  it('finishing logs the last pages once, even from an old copy of the book', async () => {
    const db = fresh();
    const b = blankBook({ id: 'b2', pages: 100, page: 50 });
    await db.books.put(b);
    const r = await logToPage(db, b, 100, '2027-03-02');
    expect(r.done).toBe(true);
    await finishBook(db, b, '2027-03-02', 5); // b still says page 50
    const after = await db.books.get('b2');
    expect(after?.status).toBe('finished');
    expect(after?.finishedOn).toBe('2027-03-02');
    expect(after?.rating).toBe(5);
    expect((await db.logs.get('b2|2027-03-02'))?.pages).toBe(50);
  });

  it('deleting a book removes its quotes and keeps the pages read', async () => {
    const db = fresh();
    const b = blankBook({ id: 'b3', pages: 100 });
    await db.books.put(b);
    await logToPage(db, b, 30, '2027-03-02');
    await db.quotes.put({ id: 'q', bookId: 'b3', text: 'x', page: 1, createdAt: 0 });
    await deleteBook(db, 'b3');
    expect(await db.books.get('b3')).toBeUndefined();
    expect(await db.quotes.count()).toBe(0);
    expect(await db.logs.count()).toBe(1);
  });
});

describe('demo', () => {
  it('seeds a full library once', async () => {
    const db = fresh();
    await seedDemo(db);
    await seedDemo(db);
    expect(await db.books.count()).toBe(25);
    expect(await db.challenges.count()).toBe(2);
    expect((await db.settings.get('home'))?.people).toEqual(['Sara', 'Adam', 'Lina']);
  });
});

describe('sync', () => {
  it('sends a logged page to the shared library and brings it to another device', async () => {
    const store: RemoteRow[] = [];
    const cloud: Cloud = {
      async push(rows: OutgoingRow[]) { for (const r of rows) store.push({ tbl: r.tbl, id: r.id, data: r.data, deleted: r.deleted, seq: store.length + 1 }); },
      async pull(after, limit) { return store.filter((r) => r.seq > after).slice(0, limit); },
    };
    const phone = fresh(true), laptop = fresh(true);
    const b = blankBook({ id: 'shared', pages: 200 });
    await phone.books.put(b);
    await logToPage(phone, b, 20, '2027-03-02');
    await pushChanges(phone, cloud);
    expect(await phone.outbox.count()).toBe(0);
    await pullChanges(laptop, cloud);
    expect((await laptop.books.get('shared'))?.page).toBe(20);
    expect((await laptop.logs.get('shared|2027-03-02'))?.pages).toBe(20);
    expect(await laptop.outbox.count()).toBe(0);
  });
});
