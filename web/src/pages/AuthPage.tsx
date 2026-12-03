import { useState, type FormEvent } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ApiError } from '../lib/api';
import { useAuth } from '../lib/AuthContext';

export default function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const isRegister = mode === 'register';
  const { user, loading, login, register, googleLogin } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!loading && user) return <Navigate to="/" replace />;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (isRegister) await register(name, email, password);
      else await login(email, password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogle(credential?: string) {
    if (!credential) {
      setError('Google sign-in did not return a credential. Please try again.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      await googleLogin(credential);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Google sign-in failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-bg px-5 py-12 text-fg">
      <div className="mx-auto max-w-md">
        <div className="mb-10 flex items-center justify-center gap-2">
          <span className="grid h-7 w-7 place-items-center rounded bg-fg text-xs font-bold text-bg">V</span>
          <span className="text-sm font-semibold tracking-[0.2em]">VERIQ</span>
        </div>
        <section className="rounded-xl border border-line bg-panel p-7 shadow-xl">
          <h1 className="text-xl font-semibold">{isRegister ? 'Create your account' : 'Welcome back'}</h1>
          <p className="mt-2 text-sm text-muted">
            {isRegister ? 'Start testing your AI agent integrations in your own workspace.' : 'Sign in to open your personal Veriq workspace.'}
          </p>

          {error && <div role="alert" className="mt-5 rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</div>}

          <form onSubmit={submit} className="mt-6 space-y-4">
            {isRegister && (
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-muted">Name (optional)</span>
                <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name"
                  className="w-full rounded-md border border-line bg-bg px-3 py-2.5 outline-none focus:border-fg" placeholder="Your name" maxLength={80} />
              </label>
            )}
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-muted">Email</span>
              <input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email"
                className="w-full rounded-md border border-line bg-bg px-3 py-2.5 outline-none focus:border-fg" placeholder="you@example.com" />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-muted">Password</span>
              <input type="password" required minLength={isRegister ? 8 : 1} value={password} onChange={(event) => setPassword(event.target.value)}
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                className="w-full rounded-md border border-line bg-bg px-3 py-2.5 outline-none focus:border-fg" placeholder={isRegister ? 'At least 8 characters' : 'Your password'} />
            </label>
            <button disabled={busy} className="w-full rounded-md bg-fg px-4 py-2.5 font-medium text-bg transition-opacity hover:opacity-90 disabled:opacity-50">
              {busy ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3 text-xs text-dim"><span className="h-px flex-1 bg-line" />OR<span className="h-px flex-1 bg-line" /></div>
          {import.meta.env.VITE_GOOGLE_CLIENT_ID ? (
            <div className="flex justify-center">
              <GoogleLogin onSuccess={(response) => void handleGoogle(response.credential)} onError={() => setError('Google sign-in failed. Please try again.')} />
            </div>
          ) : (
            <p className="rounded-md border border-line px-3 py-2 text-center text-xs text-muted">
              Google sign-in will appear after VITE_GOOGLE_CLIENT_ID is configured.
            </p>
          )}
          <p className="mt-6 text-center text-sm text-muted">
            {isRegister ? 'Already have an account? ' : "Don't have an account? "}
            <Link className="font-medium text-fg underline underline-offset-4" to={isRegister ? '/login' : '/register'}>
              {isRegister ? 'Sign in' : 'Create account'}
            </Link>
          </p>
        </section>
        <p className="mt-5 text-center text-xs text-dim">Each Veriq account has its own private workspace.</p>
      </div>
    </main>
  );
}
