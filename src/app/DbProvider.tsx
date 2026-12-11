import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import Dexie from 'dexie';
import { Loader2 } from 'lucide-react';
import { createDb, type VowDB } from '@/db/schema';
import { FirstLoadOffline } from '@/sync/engine';

interface DbCtx { db: VowDB; isDemo: boolean; base: string }
const Ctx = createContext<DbCtx | null>(null);

const cache = new Map<string, VowDB>();
function open(name: string, sync: boolean): VowDB {
  let db = cache.get(name);
  if (!db || !db.isOpen()) {
    db = createDb(name, { sync });
    cache.set(name, db);
  }
  return db;
}

export async function forgetPlanner(name: string): Promise<void> {
  cache.get(name)?.close();
  cache.delete(name);
  await Dexie.delete(name);
}

export type DbPrepare = (db: VowDB) => Promise<void>;

export function Loading({ label }: { label: string }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-bg text-muted" role="status">
      <div className="flex items-center gap-3"><Loader2 className="animate-spin" aria-hidden /> {label}</div>
    </div>
  );
}

export function DbProvider({ name, demo = false, load, prepare, children }: { name: string; demo?: boolean; load?: DbPrepare; prepare?: DbPrepare; children: ReactNode }) {
  const [generation, setGeneration] = useState(0);
  const [state, setState] = useState<{ db: VowDB; ready: boolean } | null>(null);
  const [failed, setFailed] = useState<false | 'storage' | 'offline'>(false);

  useEffect(() => {
    let cancelled = false;
    const db = open(name, !!load);
    setState({ db, ready: false });
    setFailed(false);
    (async () => {
      await db.open();
      if (load) await load(db);
      if (prepare) await prepare(db);
      if (!cancelled) setState({ db, ready: true });
    })().catch((e) => {
      if (cancelled) return;
      if (e instanceof FirstLoadOffline) setFailed('offline');
      else { console.error('Could not open the database', e); setFailed('storage'); }
    });
    return () => { cancelled = true; };
  }, [name, generation, load, prepare]);

  useEffect(() => {
    if (failed !== 'offline') return;
    const retry = () => setGeneration((g) => g + 1);
    window.addEventListener('online', retry);
    return () => window.removeEventListener('online', retry);
  }, [failed]);

  if (failed) {
    const offline = failed === 'offline';
    return (
      <div className="grid min-h-dvh place-items-center p-6 text-center" role="alert">
        <div className="max-w-sm">
          <p className="mb-3 text-4xl" aria-hidden>{offline ? '📶' : '🔒'}</p>
          <h1 className="mb-2 text-2xl font-semibold">{offline ? 'Connect to load your library' : 'This browser won\'t let Inkleaf save'}</h1>
          <p className="mb-5 text-muted">{offline
            ? 'Your library is saved in your account. This device needs the internet once to bring it in. After that it works offline too.'
            : 'Private browsing can block on-device storage. Open the app in a normal browser window.'}</p>
          {offline && <button type="button" className="btn-primary" onClick={() => setGeneration((g) => g + 1)}>Try again</button>}
        </div>
      </div>
    );
  }
  if (!state?.ready) return <Loading label={load ? 'Loading your library…' : 'Opening…'} />;
  return <Ctx.Provider value={{ db: state.db, isDemo: demo, base: demo ? '/demo' : '' }}>{children}</Ctx.Provider>;
}

export function useDbCtx(): DbCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error('useDbCtx outside DbProvider');
  return c;
}
export const useDb = () => useDbCtx().db;
export function usePath(): (p: string) => string {
  const { base } = useDbCtx();
  return (p: string) => `${base}/${p.replace(/^\//, '')}`.replace(/\/$/, '') || '/';
}
