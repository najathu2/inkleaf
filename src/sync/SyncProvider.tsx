import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useDb } from '@/app/DbProvider';
import { syncOnce, type Cloud } from './engine';

export type SyncStatus = 'saved' | 'saving' | 'offline';
interface SyncCtx { status: SyncStatus; pending: number; flush: () => Promise<boolean> }
const Ctx = createContext<SyncCtx | null>(null);
/** Sync state, or null in the demo (which never syncs). */
export const useSync = () => useContext(Ctx);

const PUSH_DELAY_MS = 800;
const PULL_EVERY_MS = 15_000;

/** Keeps this device and the shared planner in step: sends changes quickly, and checks for changes from the rest of the home. */
export function SyncProvider({ cloud, children }: { cloud: Cloud; children: ReactNode }) {
  const db = useDb();
  const counted = useLiveQuery(() => db.outbox.count(), [db]);
  const pending = counted ?? 0;
  const [status, setStatus] = useState<SyncStatus>('saved');
  const running = useRef<Promise<boolean> | null>(null);

  const flush = useCallback((): Promise<boolean> => {
    if (running.current) return running.current;
    const run = (async () => {
      setStatus('saving');
      try {
        await syncOnce(db, cloud);
        setStatus('saved');
        return true;
      } catch (e) {
        console.warn('Sync will retry', e);
        setStatus('offline');
        return false;
      } finally {
        running.current = null;
      }
    })();
    running.current = run;
    return run;
  }, [db, cloud]);

  useEffect(() => {
    if (!pending) return;
    const t = setTimeout(() => void flush(), PUSH_DELAY_MS);
    return () => clearTimeout(t);
  }, [pending, flush]);

  useEffect(() => {
    const kick = () => { if (document.visibilityState === 'visible') void flush(); };
    const timer = setInterval(kick, PULL_EVERY_MS);
    window.addEventListener('online', kick);
    document.addEventListener('visibilitychange', kick);
    return () => {
      clearInterval(timer);
      window.removeEventListener('online', kick);
      document.removeEventListener('visibilitychange', kick);
    };
  }, [flush]);

  return <Ctx.Provider value={{ status: (counted === undefined || pending) && status === 'saved' ? 'saving' : status, pending, flush }}>{children}</Ctx.Provider>;
}
