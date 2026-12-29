import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, HelpCircle, ShieldCheck, Swords, UserPlus, LogIn } from 'lucide-react';
import {
  loginGuestAccount,
  registerGuestAccount,
  type GuestAuthSession,
} from '../game/guestAuth';
import { GuideBenModal } from './GuideBenModal';

interface GuestAuthModalProps {
  onAuthenticated: (session: GuestAuthSession) => void;
}

export function GuestAuthModal({ onAuthenticated }: GuestAuthModalProps) {
  const [mode, setMode] = useState<'create' | 'login'>('create');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [guideOpen, setGuideOpen] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError('');
    const cleanUser = username.trim();
    if (!/^[a-zA-Z0-9_]{3,24}$/.test(cleanUser)) {
      setError('Username must be 3–24 characters using letters, numbers, or underscores.');
      return;
    }
    if (password.length < 4) {
      setError('Password must be at least 4 characters.');
      return;
    }

    setBusy(true);
    try {
      const session =
        mode === 'create'
          ? await registerGuestAccount(cleanUser, password)
          : await loginGuestAccount(cleanUser, password);
      onAuthenticated(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not complete guest login.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/92 p-4"
      data-testid="guest-auth-gate"
    >
      <div className="w-full max-w-md rounded-2xl border border-amber-400/35 bg-slate-950/96 p-6 text-white shadow-[0_24px_80px_rgba(0,0,0,0.85)]">
        <div className="flex items-center gap-3 pb-4 border-b border-white/10">
          <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-400/45 flex items-center justify-center shrink-0">
            <Swords className="w-6 h-6 text-amber-300" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold tracking-wide text-amber-200 leading-tight">
              Blade Arena 3D
            </h1>
            <p className="text-xs text-slate-300">
              Create or sign in to a Guest Account (works online &amp; offline)
            </p>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-2 mt-4 p-1 rounded-xl bg-slate-900 border border-white/10">
          <button
            type="button"
            data-testid="guest-tab-create"
            onClick={() => {
              setMode('create');
              setError('');
            }}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              mode === 'create'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>New Guest</span>
          </button>
          <button
            type="button"
            data-testid="guest-tab-login"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              mode === 'login'
                ? 'bg-sky-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Sign In</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-slate-200">Guest Username</span>
            <input
              type="text"
              autoFocus
              autoComplete="username"
              maxLength={24}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. BladeNinja_99"
              data-testid="guest-username-input"
              className="px-3.5 py-2.5 rounded-xl bg-slate-900 border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-slate-200">Password</span>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'create' ? 'new-password' : 'current-password'}
                maxLength={128}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 4 characters"
                data-testid="guest-password-input"
                className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-slate-900 border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-white cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </label>

          {error && (
            <div
              className="px-3 py-2 rounded-lg bg-red-950/80 border border-red-400/50 text-xs text-red-200"
              role="alert"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            data-testid="guest-submit-btn"
            className={`mt-1 w-full py-2.5 rounded-xl font-display text-sm font-bold tracking-wide transition-colors cursor-pointer disabled:opacity-60 ${
              mode === 'create'
                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
            }`}
          >
            {busy
              ? 'Loading Save...'
              : mode === 'create'
                ? 'Create Guest Account & Play'
                : 'Sign In & Load Progress'}
          </button>
        </form>

        <button
          type="button"
          data-testid="guest-open-guide-btn"
          onClick={() => setGuideOpen(true)}
          className="mt-3 w-full flex items-center justify-center gap-2 py-2 rounded-xl bg-cyan-950/60 hover:bg-cyan-900/70 border border-cyan-400/40 text-xs font-bold text-cyan-200 transition-colors cursor-pointer"
        >
          <HelpCircle className="w-4 h-4 text-cyan-300" />
          <span>Guide Ben · Controls &amp; Tips (All Devices)</span>
        </button>

        <div className="mt-3 pt-3 border-t border-white/10 flex items-start gap-2 text-[11px] text-slate-400 leading-snug">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <span>
            Each guest username saves coins, knife skins, crates, upgrades, and skill evolutions both offline on your device and synced online whenever connected.
          </span>
        </div>
      </div>

      {guideOpen && <GuideBenModal onClose={() => setGuideOpen(false)} />}
    </div>
  );
}
