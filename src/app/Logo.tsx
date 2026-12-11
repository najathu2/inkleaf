/** A cream leaf on library green, and the name. */
export function Logo({ size = 34, withName = true }: { size?: number; withName?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
        <rect width="64" height="64" rx="16" fill="#2F6B4F" />
        <path d="M16 48 C16 28 28 16 48 16 C48 36 36 48 16 48 Z" fill="#F3E9D2" />
        <path d="M16 48 L38 26" stroke="#2F6B4F" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M27 37 L27 30 M32 32 L38 32" stroke="#2F6B4F" strokeWidth="2.6" strokeLinecap="round" />
      </svg>
      {withName ? <span className="font-display text-[26px] font-semibold leading-none tracking-tight text-ink">Inkleaf</span> : <span className="sr-only">Inkleaf</span>}
    </span>
  );
}
