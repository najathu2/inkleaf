import { useId, type ReactNode } from 'react';

export function Field({ label, children, hint, className = 'mb-4' }: { label: string; children: (id: string) => ReactNode; hint?: ReactNode; className?: string }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="label">{label}</label>
      {children(id)}
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function Segmented<T extends string>({ value, onChange, options, label, size = 'md' }: {
  value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]; label: string; size?: 'sm' | 'md';
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex max-w-full flex-wrap gap-1 rounded-full border border-line bg-surface p-1">
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={o.value === value} onClick={() => onChange(o.value)}
          className={`rounded-full px-3.5 text-sm font-medium transition-colors ${size === 'sm' ? 'min-h-[36px]' : 'min-h-tap'} ${
            o.value === value ? 'bg-primary text-on-primary' : 'text-muted hover:text-ink'}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Bar({ value, max, label, fill = 'bg-primary', track = 'bg-line', className = '' }: { value: number; max: number; label: string; fill?: string; track?: string; className?: string }) {
  const pct = max <= 0 ? 0 : Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}
      className={`h-2 w-full overflow-hidden rounded-full ${track} ${className}`}>
      <div className={`h-full rounded-full ${fill} transition-[width]`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function PageHeader({ eyebrow, title, children, tone = 'text-muted' }: { eyebrow?: string; title: string; children?: ReactNode; tone?: string }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow && <p className={`eyebrow mb-1 ${tone}`}>{eyebrow}</p>}
        <h1 className="text-[28px] font-medium leading-tight sm:text-5xl">{title}</h1>
      </div>
      {children && <div className="no-print flex flex-wrap gap-2">{children}</div>}
    </header>
  );
}

export function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode; tint?: string }) {
  return (
    <div className="card p-4 text-center sm:p-4">
      <p className="truncate text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{label}</p>
      <p className="num mt-1.5 font-display text-4xl font-medium leading-none">{value}</p>
      {sub && <p className="mt-1.5 text-xs text-muted">{sub}</p>}
    </div>
  );
}

export function Empty({ emoji, title, children }: { emoji: string; title: string; children?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center py-10 text-center">
      <p className="mb-2 text-4xl" aria-hidden>{emoji}</p>
      <p className="font-display text-2xl font-medium">{title}</p>
      {children && <div className="mt-2 max-w-sm text-muted">{children}</div>}
    </div>
  );
}

export function SheetFooter({ onDelete, onCancel, submitLabel = 'Save', disabled, deleteLabel = 'Delete' }: {
  onDelete?: () => void; onCancel: () => void; submitLabel?: string; disabled?: boolean; deleteLabel?: string;
}) {
  return (
    <div className="flex items-center gap-2">
      {onDelete && <button type="button" className="btn-danger px-4" onClick={onDelete}>{deleteLabel}</button>}
      <span className="flex-1" />
      <button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button>
      <button type="submit" className="btn-primary" disabled={disabled}>{submitLabel}</button>
    </div>
  );
}
