import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, Loader2, Mail } from 'lucide-react';
import type { AuthError } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { store } from '@/lib/storage';
import { Logo } from '@/app/Logo';
import { Loading } from '@/app/DbProvider';
import { AccountContext, type Account, type Member } from './account';

const SIGNED_IN_KEY = 'inkleaf-signed-in';
const WEDDING_KEY = 'inkleaf-planner';
const PENDING_JOIN_KEY = 'inkleaf-pending-join';
const MIN_PASSWORD = 8;
/** This app's product in the shared account service: its own purchase codes and its own plan. */
const PRODUCT = 'inkleaf';
const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Phone keyboards can slip in spaces or invisible marks that make a correct address fail. */
const cleanEmail = (raw: string) => raw.replace(/[\s­؜᠎​-‏‪-‮⁠-⁤⁦-⁩﻿]/g, '').toLowerCase();
const cleanCode = (raw: string) => raw.trim().toUpperCase().replace(/\s+/g, '');

type User = { email: string; id: string };
type Status = { kind: 'loading' } | { kind: 'out' } | { kind: 'in'; user: User } | { kind: 'recover'; user: User };

function remembered(): User | null {
  try { const u = JSON.parse(store.get(SIGNED_IN_KEY) ?? 'null') as User | null; return u?.email && u.id ? u : null; } catch { return null; }
}
function linkParam(name: string): string {
  try { return cleanCode(new URLSearchParams(window.location.search).get(name) ?? ''); } catch { return ''; }
}

export default function AuthGate({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>({ kind: 'loading' });

  useEffect(() => {
    const join = linkParam('join');
    if (join) store.set(PENDING_JOIN_KEY, join);
    const sb = supabase();
    let alive = true;
    const signedIn = (user: User) => {
      store.set(SIGNED_IN_KEY, JSON.stringify(user));
      setStatus((s) => (s.kind === 'recover' ? s : { kind: 'in', user }));
    };
    sb.auth.getSession().then(({ data, error }) => {
      if (!alive) return;
      const u = data.session?.user;
      if (u?.email) return signedIn({ email: u.email, id: u.id });
      const known = remembered();
      if (known && (error || !navigator.onLine)) setStatus({ kind: 'in', user: known });
      else setStatus({ kind: 'out' });
    });
    const { data: sub } = sb.auth.onAuthStateChange((event, session) => {
      const u = session?.user;
      if (event === 'PASSWORD_RECOVERY' && u) setStatus({ kind: 'recover', user: { email: u.email ?? '', id: u.id } });
      else if (event === 'SIGNED_IN' && u?.email) signedIn({ email: u.email, id: u.id });
      else if (event === 'SIGNED_OUT') { store.remove(SIGNED_IN_KEY); setStatus({ kind: 'out' }); }
    });
    return () => { alive = false; sub.subscription.unsubscribe(); };
  }, []);

  const signOut = useCallback(async () => {
    store.remove(SIGNED_IN_KEY);
    store.remove(WEDDING_KEY);
    await supabase().auth.signOut({ scope: 'local' }).catch(() => {});
    setStatus({ kind: 'out' });
  }, []);

  if (status.kind === 'loading') return <Loading label="Opening…" />;
  if (status.kind === 'out') return <AuthScreen />;
  if (status.kind === 'recover') return <NewPasswordScreen onDone={() => setStatus({ kind: 'in', user: status.user })} />;
  return <WeddingGate user={status.user} signOut={signOut}>{children}</WeddingGate>;
}

interface WeddingInfo { wedding_id: string | null; can_create?: boolean; role?: 'owner' | 'partner'; invite_code?: string; members?: Member[] }

/** After sign-in: find this person's shared planner, join the one they were invited to, or start one. */
function WeddingGate({ user, signOut, children }: { user: User; signOut: () => Promise<void>; children: ReactNode }) {
  const [info, setInfo] = useState<WeddingInfo | null>(() => {
    try { const c = JSON.parse(store.get(WEDDING_KEY) ?? 'null') as (WeddingInfo & { user: string }) | null; return c?.user === user.id ? c : null; } catch { return null; }
  });
  const [state, setState] = useState<'loading' | 'ready' | 'needCode' | 'error'>(info?.wedding_id ? 'ready' : 'loading');
  const [joinError, setJoinError] = useState('');

  const load = useCallback(async () => {
    const sb = supabase();
    const pending = store.get(PENDING_JOIN_KEY);
    try {
      if (pending) {
        store.remove(PENDING_JOIN_KEY);
        const { error } = await sb.rpc('join_wedding', { code: pending });
        if (error) setJoinError(/FULL/.test(error.message) ? 'That reading group already has 4 people in it.' : 'That invite link didn\'t work. Ask for a new one.');
      }
      let { data, error } = await sb.rpc('my_wedding', { p: PRODUCT });
      if (error) throw error;
      let w = data as WeddingInfo;
      if (!w.wedding_id && w.can_create) {
        const made = await sb.rpc('create_wedding', { p: PRODUCT });
        if (made.error) throw made.error;
        ({ data, error } = await sb.rpc('my_wedding', { p: PRODUCT }));
        if (error) throw error;
        w = data as WeddingInfo;
      }
      if (!w.wedding_id) { setState('needCode'); return; }
      store.set(WEDDING_KEY, JSON.stringify({ ...w, user: user.id }));
      setInfo(w);
      setState('ready');
    } catch (e) {
      console.warn('Could not load planner', e);
      setState((s) => (s === 'ready' ? s : 'error'));
    }
  }, [user.id]);

  useEffect(() => { void load(); }, [load]);

  if (state === 'loading') return <Loading label="Finding your library…" />;
  if (state === 'error') {
    return (
      <AuthFrame title="Can't reach your library" subtitle="Check your connection, then try again.">
        <button type="button" className="btn-primary w-full" onClick={() => { setState('loading'); void load(); }}>Try again</button>
        <button type="button" className="btn-ghost mt-2 w-full" onClick={() => signOut()}>Sign out</button>
      </AuthFrame>
    );
  }
  if (state === 'needCode' || !info?.wedding_id) {
    return <JoinScreen email={user.email} error={joinError} signOut={signOut} onJoined={() => { setState('loading'); void load(); }} />;
  }
  const account: Account = {
    email: user.email, userId: user.id, weddingId: info.wedding_id, role: info.role ?? 'partner', inviteCode: info.invite_code ?? '',
    members: info.members ?? [], refresh: load, signOut,
  };
  return <AccountContext.Provider key={account.weddingId} value={account}>{children}</AccountContext.Provider>;
}

function JoinScreen({ email, error, signOut, onJoined }: { email: string; error: string; signOut: () => Promise<void>; onJoined: () => void }) {
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState(error);
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    const c = cleanCode(code);
    if (!c) return;
    setBusy(true);
    setMsg('');
    if (c.startsWith('JOIN-')) {
      const { error: err } = await supabase().rpc('join_wedding', { code: c });
      setBusy(false);
      if (err) setMsg(/FULL/.test(err.message) ? 'That reading group already has 4 people in it.' : 'That invite code didn\'t work. Ask for a new link from the person who invited you.');
      else onJoined();
    } else {
      const { error: err } = await supabase().rpc('redeem_code', { code: c });
      setBusy(false);
      if (err) setMsg('That code didn\'t work. Check it against your Inkleaf PDF, or use an invite link from someone in your reading group.');
      else onJoined();
    }
  }
  return (
    <AuthFrame title="Add Inkleaf to your account" subtitle={`You're signed in as ${email}. Enter your Inkleaf access code, or an invite code from your family or friends.`}>
      <form onSubmit={submit}>
        <label htmlFor="join-code" className="label">Access code or invite code</label>
        <input id="join-code" className="input mb-4 font-mono uppercase" placeholder="READ-XXXX-XXXX" value={code} onChange={(e) => setCode(e.target.value)} autoCapitalize="characters" spellCheck={false} />
        {msg && <p role="alert" className="mb-4 rounded-2xl bg-soft p-3 text-sm">{msg}</p>}
        <button type="submit" className="btn-primary w-full" disabled={busy}>{busy && <Loader2 size={18} className="animate-spin" />} Continue</button>
      </form>
      <button type="button" className="btn-ghost mt-2 w-full" onClick={() => signOut()}>Sign out</button>
    </AuthFrame>
  );
}

function friendly(error: AuthError | Error): string {
  const code = 'code' in error ? String(error.code ?? '') : '';
  const msg = error.message.toLowerCase();
  if (msg.includes('invite_code_invalid')) return 'That invite link or code didn\'t work. Ask them to send a new one from Settings.';
  if (msg.includes('access_code_invalid') || msg.includes('database error')) return 'That code didn\'t work. Check it against your purchase PDF, or message the shop for help.';
  if (code === 'invalid_credentials' || msg.includes('invalid login')) return 'That email and password don\'t match. Try again, or reset your password.';
  if (code === 'user_already_exists' || msg.includes('already registered')) return 'There\'s already an account with that email (maybe from another of our apps). Sign in, then enter your Inkleaf code.';
  if (code === 'weak_password' || msg.includes('password should')) return `Please choose a stronger password (at least ${MIN_PASSWORD} characters).`;
  if (code === 'email_address_invalid') return 'Please check your email address.';
  if (code.includes('rate_limit') || msg.includes('rate limit') || msg.includes('too many')) return 'Too many tries for now. Wait a minute, then try again.';
  if (msg.includes('fetch') || msg.includes('network') || !navigator.onLine) return 'Can\'t reach the sign-in service. Check your connection and try again.';
  return 'Something went wrong. Please try again.';
}

type Mode = 'signin' | 'signup' | 'forgot';

function AuthScreen() {
  const invite = store.get(PENDING_JOIN_KEY) ?? '';
  const linked = linkParam('code');
  const [mode, setMode] = useState<Mode>(invite || linked ? 'signup' : 'signin');
  const [code, setCode] = useState(invite || linked);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sentTo, setSentTo] = useState<{ email: string; why: 'confirm' | 'reset' } | null>(null);
  const switchTo = (m: Mode) => { setMode(m); setError(''); };
  const isInvite = cleanCode(code).startsWith('JOIN-');

  const titles: Record<Mode, [string, string]> = {
    signin: ['Welcome back', 'Sign in to open your reading tracker.'],
    signup: isInvite ? ['Join the reading group', 'Create your login. You\'ll share the same library, challenges and stats.'] : ['Create your account', 'Use the access code from your Inkleaf PDF.'],
    forgot: ['Reset your password', 'We\'ll email you a link to choose a new one.'],
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    const addr = cleanEmail(email);
    if (!EMAIL_SHAPE.test(addr)) { setError('Please check your email address. It should look like name@example.com.'); return; }
    const c = cleanCode(code);
    if (mode === 'signup' && !c) { setError('Please enter the access code from your purchase PDF.'); return; }
    if (mode === 'signup' && password.length < MIN_PASSWORD) { setError(`Your password needs at least ${MIN_PASSWORD} characters.`); return; }
    setBusy(true);
    try {
      const auth = supabase().auth;
      const redirect = `${window.location.origin}/`;
      if (mode === 'signin') {
        const { error: err } = await auth.signInWithPassword({ email: addr, password });
        if (err) setError(friendly(err));
      } else if (mode === 'signup') {
        if (c.startsWith('JOIN-')) store.remove(PENDING_JOIN_KEY); // the account joins at creation
        const { data, error: err } = await auth.signUp({
          email: addr, password, options: { emailRedirectTo: redirect, data: c.startsWith('JOIN-') ? { invite_code: c } : { access_code: c } },
        });
        if (err) setError(friendly(err));
        else if (!data.session) {
          // New accounts are confirmed at once, so no session means this email already has an account
          // (from this app or from Vowday): no email is sent, so send them to Sign in instead.
          setMode('signin');
          setPassword('');
          setError('You already have an account with this email. Sign in with your password, then enter your Inkleaf code.');
        }
      } else {
        const { error: err } = await auth.resetPasswordForEmail(addr, { redirectTo: redirect });
        if (err) setError(friendly(err)); else setSentTo({ email: addr, why: 'reset' });
      }
    } catch (err) {
      setError(friendly(err as Error));
    } finally {
      setBusy(false);
    }
  }

  if (sentTo) {
    return (
      <AuthFrame title="Check your email" subtitle={null}>
        <div className="flex gap-3 rounded-2xl bg-soft p-4">
          <Mail className="mt-0.5 shrink-0 text-primary" size={20} aria-hidden />
          <p>We sent a link to <strong className="break-all">{sentTo.email}</strong>. {sentTo.why === 'confirm' ? 'Open it to confirm your account, then sign in.' : 'Open it to choose a new password.'}</p>
        </div>
        <p className="mt-3 text-sm text-muted">Nothing after a few minutes? Look in your spam folder.</p>
        <button type="button" className="btn-primary mt-6 w-full" onClick={() => { setSentTo(null); switchTo('signin'); setPassword(''); }}>Back to sign in</button>
      </AuthFrame>
    );
  }

  const [title, subtitle] = titles[mode];
  return (
    <AuthFrame title={title} subtitle={subtitle}>
      <form onSubmit={submit} noValidate>
        <div className="mb-4">
          <label htmlFor="auth-email" className="label">Email</label>
          <input id="auth-email" className="input" type="email" autoComplete="email" inputMode="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        {mode !== 'forgot' && <PasswordField value={password} onChange={setPassword} isNew={mode === 'signup'} />}
        {mode === 'signup' && (
          <div className="mb-4">
            <label htmlFor="auth-code" className="label">{isInvite ? 'Invite code' : 'Access code'}</label>
            <input id="auth-code" className="input font-mono uppercase tracking-wider" autoComplete="off" autoCapitalize="characters" spellCheck={false}
              placeholder="READ-XXXX-XXXX" aria-describedby="auth-code-hint" value={code} onChange={(e) => setCode(e.target.value)} />
            <p id="auth-code-hint" className="mt-1 text-xs text-muted">{isInvite ? 'From the invite link you were sent.' : 'It\'s in the PDF from your purchase. Joining someone? Use their invite link instead.'}</p>
          </div>
        )}
        {error && <p role="alert" className="mb-4 rounded-2xl bg-soft p-3 text-sm">{error}</p>}
        <button type="submit" className="btn-primary w-full" disabled={busy}>
          {busy && <Loader2 size={18} className="animate-spin" aria-hidden />}
          {mode === 'signin' ? 'Sign in' : mode === 'signup' ? (isInvite ? 'Create login & join' : 'Create account') : 'Send reset link'}
        </button>
      </form>
      <div className="mt-6 space-y-2 text-center text-sm">
        {mode === 'signin' && (
          <>
            <p><button type="button" className="font-medium text-primary underline underline-offset-4" onClick={() => switchTo('forgot')}>Forgot your password?</button></p>
            <p className="text-muted">New here? <button type="button" className="font-medium text-primary underline underline-offset-4" onClick={() => switchTo('signup')}>Create an account</button></p>
          </>
        )}
        {mode !== 'signin' && (
          <p className="text-muted">{mode === 'signup' ? 'Already have an account?' : 'Remembered it?'}{' '}
            <button type="button" className="font-medium text-primary underline underline-offset-4" onClick={() => switchTo('signin')}>Sign in</button>
          </p>
        )}
      </div>
    </AuthFrame>
  );
}

function PasswordField({ value, onChange, isNew, label = 'Password' }: { value: string; onChange: (v: string) => void; isNew: boolean; label?: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="mb-4">
      <label htmlFor="auth-password" className="label">{label}</label>
      <div className="relative">
        <input id="auth-password" className="input pr-14" type={show ? 'text' : 'password'} autoComplete={isNew ? 'new-password' : 'current-password'}
          aria-describedby={isNew ? 'auth-password-hint' : undefined} value={value} onChange={(e) => onChange(e.target.value)} />
        <button type="button" className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-r-2xl text-muted hover:text-ink"
          aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} onClick={() => setShow(!show)}>
          {show ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
        </button>
      </div>
      {isNew && <p id="auth-password-hint" className="mt-1 text-xs text-muted">At least {MIN_PASSWORD} characters.</p>}
    </div>
  );
}

function NewPasswordScreen({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (password.length < MIN_PASSWORD) { setError(`Your password needs at least ${MIN_PASSWORD} characters.`); return; }
    setBusy(true);
    const { error: err } = await supabase().auth.updateUser({ password }).catch((x: Error) => ({ error: x }));
    setBusy(false);
    if (err) setError(friendly(err)); else onDone();
  }
  return (
    <AuthFrame title="Choose a new password" subtitle="Then you're straight back in.">
      <form onSubmit={submit}>
        <PasswordField value={password} onChange={setPassword} isNew label="New password" />
        {error && <p role="alert" className="mb-4 rounded-2xl bg-soft p-3 text-sm">{error}</p>}
        <button type="submit" className="btn-primary w-full" disabled={busy}>{busy && <Loader2 size={18} className="animate-spin" />} Save password</button>
      </form>
    </AuthFrame>
  );
}

export function AuthFrame({ title, subtitle, children }: { title: string; subtitle: ReactNode; children: ReactNode }) {
  return (
    <main className="relative min-h-dvh overflow-hidden bg-bg px-5 py-10 text-ink sm:py-16">
      <div className="relative mx-auto w-full max-w-sm">
        <div className="mb-8 flex justify-center"><Logo size={48} /></div>
        <div className="card">
          <h1 className="text-3xl leading-tight">{title}</h1>
          {subtitle && <p className="mt-1 text-muted">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
        <p className="mt-6 text-center text-sm text-muted">Your books, pages and reading year, shared with family or friends.</p>
        <p className="mt-2 text-center text-sm"><Link to="/demo" className="font-medium text-primary underline underline-offset-4">Just looking? Try the demo</Link></p>
        <p className="mt-6 text-center text-xs"><Link to="/privacy" className="text-muted underline underline-offset-4">Privacy</Link></p>
      </div>
    </main>
  );
}
