import Dexie from 'dexie';
import type { VowDB } from '@/db/schema';
import { SYNCED_TABLES } from '@/db/types';
import { markFromAccount } from './outbox';

const SYNCED = new Set<string>(SYNCED_TABLES);
const PUSH_BATCH = 200;
const PULL_PAGE = 1000;

export interface RemoteRow { tbl: string; id: string; data: Record<string, unknown> | null; deleted: boolean; seq: number }
export interface OutgoingRow { tbl: string; id: string; data: Record<string, unknown> | null; deleted: boolean; updated_at: string }

/** Where the shared planner lives. The real one is Supabase; tests use an in-memory one. */
export interface Cloud {
  push(rows: OutgoingRow[]): Promise<void>;
  pull(afterSeq: number, limit: number): Promise<RemoteRow[]>;
}

export function supabaseCloud(weddingId: string): Cloud {
  return {
    async push(rows) {
      const { supabase } = await import('@/lib/supabase');
      const { error } = await supabase().rpc('push_rows', { w: weddingId, rows });
      if (error) throw error;
    },
    async pull(afterSeq, limit) {
      const { supabase } = await import('@/lib/supabase');
      const { data, error } = await supabase().from('wedding_rows').select('tbl,id,data,deleted,seq')
        .eq('wedding_id', weddingId).gt('seq', afterSeq).order('seq', { ascending: true }).limit(limit);
      if (error) throw error;
      return (data ?? []) as RemoteRow[];
    },
  };
}

/** Send every queued change. A change made while sending stays queued for the next round. */
export async function pushChanges(db: VowDB, cloud: Cloud): Promise<number> {
  let sent = 0;
  for (;;) {
    const batch = await db.outbox.limit(PUSH_BATCH).toArray();
    if (!batch.length) return sent;
    const now = new Date().toISOString();
    const rows: OutgoingRow[] = await Promise.all(batch.map(async (e) => {
      const row = (await db.table(e.tbl).get(e.id)) as Record<string, unknown> | undefined;
      return row
        ? { tbl: e.tbl, id: String(e.id), data: row, deleted: false, updated_at: now }
        : { tbl: e.tbl, id: String(e.id), data: null, deleted: true, updated_at: now };
    }));
    await cloud.push(rows);
    await db.transaction('rw', db.outbox, async () => {
      for (const e of batch) {
        const still = await db.outbox.get(e.key);
        if (still && still.at === e.at) await db.outbox.delete(e.key);
      }
    });
    sent += batch.length;
  }
}

/** Bring in every change the shared planner has that this device hasn't seen. Local unsent changes win. */
export async function pullChanges(db: VowDB, cloud: Cloud): Promise<number> {
  let got = 0;
  for (;;) {
    const cursor = Number((await db.syncMeta.get('cursor'))?.value ?? 0);
    const rows = await cloud.pull(cursor, PULL_PAGE);
    if (!rows.length) return got;
    const tables = [...SYNCED_TABLES.map((t) => db.table(t)), db.outbox, db.syncMeta];
    await db.transaction('rw', tables, async () => {
      markFromAccount(Dexie.currentTransaction!.idbtrans);
      for (const r of rows) {
        if (!SYNCED.has(r.tbl)) continue;
        if (await db.outbox.get(`${r.tbl}|${r.id}`)) continue;
        if (r.deleted || !r.data) await db.table(r.tbl).delete(r.id);
        else await db.table(r.tbl).put(r.data);
      }
      await db.syncMeta.put({ key: 'cursor', value: Math.max(cursor, ...rows.map((r) => Number(r.seq))) });
    });
    got += rows.length;
    if (rows.length < PULL_PAGE) return got;
  }
}

export async function syncOnce(db: VowDB, cloud: Cloud): Promise<void> {
  await pushChanges(db, cloud);
  await pullChanges(db, cloud);
}

/** Thrown when a device with no planner yet can't reach the account (so it shouldn't start an empty one). */
export class FirstLoadOffline extends Error {}

/** Before the planner opens: get the shared planner onto this device. */
export async function loadAccount(db: VowDB, cloud: Cloud): Promise<void> {
  try {
    await syncOnce(db, cloud);
  } catch (e) {
    if (!(await db.settings.get('home'))) throw new FirstLoadOffline(String(e));
    console.warn('Sync will retry', e);
  }
}
