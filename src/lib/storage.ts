/** localStorage that never throws (private modes and sandboxed viewers can block it). */
export const store = {
  get(key: string): string | null {
    try { return localStorage.getItem(key); } catch { return null; }
  },
  set(key: string, value: string): void {
    try { localStorage.setItem(key, value); } catch { /* not available: fine */ }
  },
  remove(key: string): void {
    try { localStorage.removeItem(key); } catch { /* not available: fine */ }
  },
};
