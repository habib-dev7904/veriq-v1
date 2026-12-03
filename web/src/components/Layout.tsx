import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../lib/AuthContext';
import { cx } from './ui';

const nav = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/tests', label: 'Tests' },
  { to: '/agents', label: 'Agents' },
  { to: '/runs', label: 'Run history' },
];

const Brand = () => (
  <div className="flex items-center gap-2 px-2">
    <span className="grid h-5 w-5 place-items-center rounded bg-fg text-[11px] font-bold text-bg">V</span>
    <span className="text-[13px] font-semibold tracking-[0.18em]">VERIQ</span>
  </div>
);

const linkClass = ({ isActive }: { isActive: boolean }) =>
  cx('rounded-md px-2.5 py-1.5 text-[13px] transition-colors', isActive ? 'bg-raised text-fg' : 'text-muted hover:text-fg');

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    setSigningOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="min-h-screen md:flex">
      <aside className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col border-r border-line px-3 py-5 md:flex">
        <Brand />
        <nav className="mt-8 flex flex-col gap-0.5">
          {nav.map((item) => <NavLink key={item.to} to={item.to} end={item.end} className={linkClass}>{item.label}</NavLink>)}
        </nav>
        <div className="mt-auto border-t border-line pt-4">
          <p className="truncate px-2 text-xs text-muted" title={user?.email}>{user?.name || user?.email}</p>
          <button onClick={() => void signOut()} disabled={signingOut} className="mt-2 rounded-md px-2 py-1.5 text-xs text-muted hover:bg-raised hover:text-fg disabled:opacity-50">
            {signingOut ? 'Signing out…' : 'Sign out'}
          </button>
          <p className="mt-3 px-2 text-xs text-dim">Private workspace</p>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="flex items-center gap-4 overflow-x-auto border-b border-line px-4 py-3 md:hidden">
          <Brand />
          <nav className="flex gap-1">
            {nav.map((item) => <NavLink key={item.to} to={item.to} end={item.end} className={linkClass}>{item.label}</NavLink>)}
          </nav>
        </header>
        <main className="min-w-0 flex-1">
          <div className="mx-auto max-w-5xl px-5 py-8 md:px-10 md:py-10">
            <div className="mb-5 flex items-center justify-between gap-3 md:hidden">
              <span className="max-w-[65%] truncate text-xs text-muted">{user?.email}</span>
              <button onClick={() => void signOut()} disabled={signingOut} className="text-xs text-muted underline underline-offset-4">Sign out</button>
            </div>
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
