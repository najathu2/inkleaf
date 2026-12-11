import type { ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { BarChart3, BookOpen, Cloud, CloudOff, Library, Loader2, Settings as Cog, Trophy } from 'lucide-react';
import { usePath, useDbCtx } from './DbProvider';
import { Logo } from './Logo';
import { useSync } from '@/sync/SyncProvider';
import { useSettings } from '@/hooks/useData';

export interface PageDef { key: string; path: string; title: string; short: string; icon: typeof BookOpen; phone: boolean; also?: string; tone: string }
export const PAGES: PageDef[] = [
  { key: 'reading', path: '', title: 'Reading', short: 'Reading', icon: BookOpen, phone: true, tone: 'text-reading' },
  { key: 'library', path: 'library', title: 'Library', short: 'Library', icon: Library, phone: true, tone: 'text-library' },
  { key: 'stats', path: 'stats', title: 'Stats', short: 'Stats', icon: BarChart3, phone: true, tone: 'text-stats' },
  { key: 'challenge', path: 'challenge', title: 'Challenge', short: 'Challenge', icon: Trophy, phone: true, tone: 'text-challenge' },
  { key: 'settings', path: 'settings', title: 'Settings', short: 'Settings', icon: Cog, phone: true, tone: 'text-ink' },
];

function NavItem({ page, compact }: { page: PageDef; compact?: boolean }) {
  const path = usePath();
  const { pathname } = useLocation();
  const Icon = page.icon;
  const alsoActive = compact && page.also ? pathname === path(page.also) : false;
  return (
    <NavLink to={path(page.path)} end={page.path === ''}
      className={({ isActive }) => compact
        ? `flex min-h-[52px] min-w-[58px] flex-col items-center justify-center gap-1 rounded-xl px-1 text-[11px] font-medium ${isActive || alsoActive ? page.tone : 'text-muted'}`
        : `mx-3 flex min-h-tap items-center gap-3 rounded-full px-4 text-[15px] transition-colors ${isActive ? 'bg-soft font-medium text-ink' : 'text-muted hover:text-ink'}`}>
      {({ isActive }) => (
        <>
          <Icon size={compact ? 22 : 18} strokeWidth={isActive || alsoActive ? 2.2 : 1.6} className={isActive || alsoActive ? page.tone : ''} aria-hidden />
          <span>{compact ? page.short : page.title}</span>
        </>
      )}
    </NavLink>
  );
}

export function SyncBadge() {
  const sync = useSync();
  if (!sync) return null;
  const { status } = sync;
  const Icon = status === 'offline' ? CloudOff : status === 'saving' ? Loader2 : Cloud;
  const label = status === 'offline' ? 'Offline · saved on this device' : status === 'saving' ? 'Saving…' : 'Saved & shared';
  return (
    <button type="button" onClick={() => void sync.flush()} title={label}
      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-2 text-xs text-muted hover:text-ink">
      <Icon size={15} strokeWidth={1.5} className={status === 'saving' ? 'animate-spin' : ''} aria-hidden />
      <span className="hidden sm:inline">{label}</span><span className="sr-only sm:hidden">{label}</span>
    </button>
  );
}

export function AppShell({ children, banner }: { children: ReactNode; banner?: ReactNode }) {
  const { isDemo } = useDbCtx();
  const s = useSettings();

  return (
    <div className="relative min-h-dvh lg:flex">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-surface focus:px-4 focus:py-2">Skip to content</a>

      <aside className="no-print sticky top-0 z-10 hidden h-dvh w-60 shrink-0 flex-col border-r border-line bg-surface/70 py-8 lg:flex">
        <div className="mb-2 px-5"><Logo /></div>
        {s.people.length > 0 && <p className="mb-6 truncate px-5 text-sm text-muted">{s.people.join(', ')}</p>}
        <nav aria-label="Main" className="mt-2 flex flex-col gap-0.5">
          {PAGES.map((p) => <NavItem key={p.key} page={p} />)}
        </nav>
        <div className="mt-auto px-4 pt-4"><SyncBadge />{isDemo && <p className="px-2 text-xs text-muted">Demo · sample data</p>}</div>
      </aside>

      <div className="relative z-10 min-w-0 flex-1">
        <div className="no-print flex items-center justify-between border-b border-line px-5 pb-3 pt-[max(0.9rem,env(safe-area-inset-top))] lg:hidden">
          <Logo size={32} withName={false} />
          <SyncBadge />
        </div>
        <main id="main" className="mx-auto w-full max-w-5xl px-4 pb-32 pt-6 sm:px-8 lg:pb-16 lg:pt-12">
          {banner}
          {children}
        </main>
      </div>

      <nav aria-label="Main" className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/95 pb-[max(0.4rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-md items-center justify-around px-2 pt-1">
          {PAGES.filter((p) => p.phone).map((p) => <NavItem key={p.key} page={p} compact />)}
        </div>
      </nav>
    </div>
  );
}
