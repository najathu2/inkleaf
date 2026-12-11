import { createContext, useContext } from 'react';

export interface Member { user_id: string; email: string; role: 'owner' | 'partner'; me: boolean }
export interface Account {
  email: string;
  userId: string;
  weddingId: string;
  role: 'owner' | 'partner';
  inviteCode: string;
  members: Member[];
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
}
export const AccountContext = createContext<Account | null>(null);
/** The signed-in account and its shared planner, or null in the demo. */
export const useAccount = () => useContext(AccountContext);

export const inviteLink = (code: string) => `${window.location.origin}/?join=${encodeURIComponent(code)}`;
