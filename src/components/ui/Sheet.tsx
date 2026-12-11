import { useEffect, useRef, type FormEvent, type ReactNode } from 'react';
import { X } from 'lucide-react';

/**
 * A modal sheet built on <dialog>: bottom sheet on phones, centred card on larger screens.
 * With `onSubmit`, the body and footer are one form (Enter saves).
 */
export function Sheet({ open, onClose, title, children, footer, onSubmit, wide }: {
  open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; onSubmit?: () => void; wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const inner = (
    <>
      <div className="overflow-y-auto px-5 pb-5 pt-2 sm:px-6">{children}</div>
      {footer && <div className="border-t border-line px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">{footer}</div>}
    </>
  );
  return (
    <dialog ref={ref} onClose={onClose} onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === ref.current) onClose(); }} aria-label={title}
      className={`m-0 top-auto bottom-0 sm:top-0 max-h-[92dvh] w-full max-w-none rounded-t-[28px] bg-surface p-0 text-ink shadow-lift backdrop:bg-black/30 sm:m-auto sm:rounded-[28px] ${wide ? 'sm:max-w-2xl' : 'sm:max-w-lg'}`}>
      {open && (
        <div className="flex max-h-[92dvh] flex-col">
          <div className="flex items-center justify-between px-5 pt-4 sm:px-6">
            <h2 className="text-xl font-semibold">{title}</h2>
            <button type="button" className="btn-ghost -mr-3 px-3" onClick={onClose} aria-label="Close"><X size={20} /></button>
          </div>
          {onSubmit
            ? <form className="flex min-h-0 flex-col" onSubmit={(e: FormEvent) => { e.preventDefault(); onSubmit(); }}>{inner}</form>
            : inner}
        </div>
      )}
    </dialog>
  );
}

export function ConfirmSheet({ open, onClose, title, children, confirmLabel, onConfirm, danger }: {
  open: boolean; onClose: () => void; title: string; children: ReactNode; confirmLabel: string; onConfirm: () => void; danger?: boolean;
}) {
  return (
    <Sheet open={open} onClose={onClose} title={title}
      footer={
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button type="button" className={danger ? 'btn-danger' : 'btn-primary'} onClick={onConfirm}>{confirmLabel}</button>
        </div>
      }>
      {children}
    </Sheet>
  );
}
