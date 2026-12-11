import { create } from 'zustand';

export interface Toast { id: number; message: string; action?: { label: string; run: () => void } }
interface ToastState { toasts: Toast[]; show: (t: Omit<Toast, 'id'>, ms?: number) => void; dismiss: (id: number) => void }

let nextId = 1;
export const useToasts = create<ToastState>((set, get) => ({
  toasts: [],
  show: (t, ms = 4000) => {
    const id = nextId++;
    set({ toasts: [{ ...t, id }] });
    setTimeout(() => get().dismiss(id), ms);
  },
  dismiss: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
}));
export const toast = (message: string, action?: Toast['action']) => useToasts.getState().show({ message, action });

export function Toaster() {
  const { toasts, dismiss } = useToasts();
  return (
    <div aria-live="polite" className="no-print pointer-events-none fixed inset-x-0 bottom-[calc(92px+env(safe-area-inset-bottom))] z-50 flex flex-col items-center gap-2 px-4 lg:bottom-6">
      {toasts.map((t) => (
        <div key={t.id} role="status" className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl bg-ink px-4 py-2 text-bg shadow-lift">
          <span className="flex-1 py-1.5 text-sm">{t.message}</span>
          {t.action && (
            <button type="button" onClick={() => { dismiss(t.id); t.action!.run(); }} className="min-h-tap rounded-full px-3 font-semibold hover:underline">
              {t.action.label}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
