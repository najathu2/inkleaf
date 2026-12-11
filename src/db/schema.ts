import Dexie, { type Table } from 'dexie';
import type { Book, Challenge, Quote, ReadLog, Settings } from './types';
import { outboxMiddleware } from '@/sync/outbox';

export interface OutboxEntry { key: string; tbl: string; id: string; at: number }
export interface SyncMeta { key: string; value: unknown }

export class ReadDB extends Dexie {
  settings!: Table<Settings, string>;
  books!: Table<Book, string>;
  logs!: Table<ReadLog, string>;
  quotes!: Table<Quote, string>;
  challenges!: Table<Challenge, string>;
  outbox!: Table<OutboxEntry, string>;
  syncMeta!: Table<SyncMeta, string>;

  constructor(name: string, sync: boolean) {
    super(name);
    this.version(1).stores({
      settings: 'id',
      books: 'id, status',
      logs: 'id, date, bookId',
      quotes: 'id, bookId',
      challenges: 'id',
      outbox: 'key',
      syncMeta: 'key',
    });
    if (sync) this.use(outboxMiddleware());
  }
}
/** Kept so shared modules read the same. */
export type VowDB = ReadDB;

export const DEMO_DB_NAME = 'inkleaf-demo';
export const createDb = (name: string, opts: { sync: boolean }) => new ReadDB(name, opts.sync);
export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`);
