import React, { useState } from 'react';
import { Eye, EyeOff, LockKeyhole, Mail, X } from 'lucide-react';
import { useLuxora } from '../context/LuxoraContext.tsx';
import { validateEmailPassword } from '../lib/email-password-auth.ts';

type AuthMode = 'signin' | 'signup';

export const AuthDialog: React.FC = () => {
  const { authDialogOpen, closeAuthDialog, signInWithEmail, signUpWithEmail } = useLuxora();
  const [mode, setMode] = useState<AuthMode>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!authDialogOpen) return null;

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    if (mode === 'signup' && name.trim().length < 2) {
      setError('Please enter your name (at least 2 characters).');
      return;
    }
    const validation = validateEmailPassword(email, password);
    if (validation.error) {
      setError(validation.error);
      return;
    }
    setBusy(true);
    try {
      if (mode === 'signup') await signUpWithEmail(name, validation.email, password);
      else await signInWithEmail(validation.email, password);
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : 'Authentication failed. Please try again.');
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/65 backdrop-blur-sm p-4" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !busy) closeAuthDialog();
    }}>
      <section role="dialog" aria-modal="true" aria-labelledby="luxora-auth-title" className="relative w-full max-w-md rounded-2xl border border-[#D6B779]/30 bg-[#F8F5EF] p-7 text-[#171717] shadow-2xl dark:bg-[#171717] dark:text-[#F8F5EF]">
        <button type="button" onClick={closeAuthDialog} disabled={busy} aria-label="Close sign in dialog" className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border border-black/10 dark:border-white/10 disabled:opacity-40">
          <X className="h-4 w-4" />
        </button>
        <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#9A7B3E] dark:text-[#D6B779]">LUXORA · Guest Account</p>
        <h2 id="luxora-auth-title" className="mt-3 font-display text-3xl font-semibold">{mode === 'signup' ? 'Create your account' : 'Welcome back'}</h2>
        <p className="mt-2 text-sm leading-relaxed text-[#6B655C] dark:text-[#A9A295]">
          {mode === 'signup' ? 'Create an account to save your preferences, orders and reservations.' : 'Sign in to access your dining profile, orders and reservations.'}
        </p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          {mode === 'signup' && (
            <label className="block text-xs font-medium">
              Full name
              <input autoComplete="name" required minLength={2} maxLength={100} value={name} onChange={(event) => setName(event.target.value)} className="mt-1.5 w-full rounded-xl border border-black/15 bg-white px-4 py-3 text-sm outline-none focus:border-[#9A7B3E] dark:border-white/15 dark:bg-[#101010]" placeholder="Your name" />
            </label>
          )}
          <label className="block text-xs font-medium">
            Email address
            <span className="relative mt-1.5 block">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A7B3E]" />
              <input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="w-full rounded-xl border border-black/15 bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-[#9A7B3E] dark:border-white/15 dark:bg-[#101010]" placeholder="you@example.com" />
            </span>
          </label>
          <label className="block text-xs font-medium">
            Password
            <span className="relative mt-1.5 block">
              <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A7B3E]" />
              <input type={showPassword ? 'text' : 'password'} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} required minLength={8} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-xl border border-black/15 bg-white py-3 pl-10 pr-12 text-sm outline-none focus:border-[#9A7B3E] dark:border-white/15 dark:bg-[#101010]" placeholder="At least 8 characters" />
              <button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B655C]">
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </span>
          </label>
          {error && <p role="alert" className="rounded-lg border border-red-500/25 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-300">{error}</p>}
          <button type="submit" disabled={busy} className="w-full rounded-xl bg-[#101010] px-4 py-3.5 text-sm font-semibold text-[#F8F5EF] transition-opacity hover:opacity-90 disabled:cursor-wait disabled:opacity-60 dark:bg-[#D6B779] dark:text-[#101010]">
            {busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Sign in'}
          </button>
        </form>
        <p className="mt-5 text-center text-xs text-[#6B655C] dark:text-[#A9A295]">
          {mode === 'signup' ? 'Already have an account?' : 'New to LUXORA?'}{' '}
          <button type="button" onClick={() => { setError(''); setMode(mode === 'signup' ? 'signin' : 'signup'); }} className="font-semibold text-[#9A7B3E] underline underline-offset-4 dark:text-[#D6B779]">
            {mode === 'signup' ? 'Sign in' : 'Create an account'}
          </button>
        </p>
      </section>
    </div>
  );
};
