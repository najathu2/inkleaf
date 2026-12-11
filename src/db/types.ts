/** Calendar dates are 'YYYY-MM-DD' strings (no time zone surprises). */
export type DateStr = string;

export interface Settings {
  id: 'home';
  /** Names of the people reading in this planner (first one is the main reader). */
  people: string[];
  /** Yearly goal in books, by year: { "2027": 24 }. */
  goals: Record<string, number>;
  onboarded: boolean;
}

export type Status = 'want' | 'reading' | 'finished' | 'dnf';
export type BookFormat = 'print' | 'ebook' | 'audio';

export interface Book {
  id: string;
  title: string;
  author: string;
  status: Status;
  /** Who is reading it ('' = shared / anyone). */
  reader: string;
  genre: string;
  format: BookFormat;
  /** Total pages (0 when unknown). */
  pages: number;
  /** The page the reader is on. */
  page: number;
  /** 0 = not rated, 1–5 stars. */
  rating: number;
  review: string;
  series: string;
  /** Number in the series (0 = none). */
  seriesNo: number;
  /** Index into COVER_COLORS. */
  color: number;
  startedOn: DateStr | null;
  finishedOn: DateStr | null;
  createdAt: number;
}

/** Pages read on one day for one book. id is "bookId|date" so a day adds up into one row. */
export interface ReadLog {
  id: string;
  bookId: string;
  date: DateStr;
  pages: number;
  reader: string;
  at: number;
}

export interface Quote {
  id: string;
  bookId: string;
  text: string;
  page: number;
  createdAt: number;
}

export type ChallengeKind = 'books' | 'pages';
export interface Challenge {
  id: string;
  title: string;
  kind: ChallengeKind;
  target: number;
  from: DateStr;
  to: DateStr;
  emoji: string;
  createdAt: number;
}

export const SYNCED_TABLES = ['settings', 'books', 'logs', 'quotes', 'challenges'] as const;
export type SyncedTable = (typeof SYNCED_TABLES)[number];
