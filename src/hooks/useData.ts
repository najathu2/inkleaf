import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useDb } from '@/app/DbProvider';
import { defaultSettings } from '@/db/seed/defaults';
import type { Book, Challenge, Quote, ReadLog, Settings } from '@/db/types';

export function useSettings(): Settings {
  const db = useDb();
  const s = useLiveQuery(() => db.settings.get('home'), [db]);
  // Same object until the row changes, so effects that depend on it don't re-run on every render.
  return useMemo(() => (s ? { ...defaultSettings(), ...s } : defaultSettings()), [s]);
}
export const useBooks = (): Book[] | undefined => {
  const db = useDb();
  return useLiveQuery(() => db.books.toArray().then((a) => a.sort((x, y) => y.createdAt - x.createdAt)), [db]);
};
export const useLogs = (): ReadLog[] | undefined => {
  const db = useDb();
  return useLiveQuery(() => db.logs.toArray(), [db]);
};
export const useQuotes = (bookId: string): Quote[] | undefined => {
  const db = useDb();
  return useLiveQuery(() => db.quotes.where('bookId').equals(bookId).toArray().then((a) => a.sort((x, y) => x.createdAt - y.createdAt)), [db, bookId]);
};
export const useChallenges = (): Challenge[] | undefined => {
  const db = useDb();
  return useLiveQuery(() => db.challenges.toArray().then((a) => a.sort((x, y) => y.to.localeCompare(x.to) || y.createdAt - x.createdAt)), [db]);
};
