import type { DBCore, DBCoreMutateRequest, DBCoreTable, DBCoreTransaction, Middleware } from 'dexie';
import { SYNCED_TABLES } from '@/db/types';

const SYNCED = new Set<string>(SYNCED_TABLES);

/** Transactions that apply changes coming *from* the account are marked so they aren't sent back. */
type Marked = DBCoreTransaction & { __fromAccount?: boolean };
export function markFromAccount(idbtrans: unknown) {
  (idbtrans as Marked).__fromAccount = true;
}

let tick = 0;
/** Strictly increasing, so a change made while a push is in flight is never mistaken for the pushed one. */
export const nextStamp = () => Date.now() * 1000 + (tick++ % 1000);

/**
 * Dexie middleware: every add, put, delete or clear on a planner table also writes "table|id" to the outbox,
 * in the same transaction, so nothing changes on the device without being queued for the shared planner.
 */
export function outboxMiddleware(): Middleware<DBCore> {
  return {
    stack: 'dbcore',
    name: 'account-outbox',
    create(down) {
      return {
        ...down,
        transaction(stores, mode, options) {
          const widened = mode === 'readwrite' && stores.some((s) => SYNCED.has(s)) && !stores.includes('outbox') ? [...stores, 'outbox'] : stores;
          return down.transaction(widened, mode, options);
        },
        table(name) {
          const table = down.table(name);
          if (!SYNCED.has(name)) return table;
          const pk = table.schema.primaryKey;
          const wrapped: DBCoreTable = {
            ...table,
            async mutate(req: DBCoreMutateRequest) {
              if ((req.trans as Marked).__fromAccount) return table.mutate(req);
              let keys: unknown[];
              if (req.type === 'add' || req.type === 'put') keys = req.keys ?? req.values.map((v) => pk.extractKey!(v));
              else if (req.type === 'delete') keys = req.keys;
              else keys = (await table.query({ trans: req.trans, values: false, query: { index: pk, range: req.range } })).result;
              const res = await table.mutate(req);
              if (keys.length) {
                const at = nextStamp();
                await down.table('outbox').mutate({
                  trans: req.trans, type: 'put',
                  values: keys.map((id) => ({ key: `${name}|${String(id)}`, tbl: name, id, at })),
                });
              }
              return res;
            },
          };
          return wrapped;
        },
      };
    },
  };
}
