import { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation, useSearchParams } from 'react-router-dom';
import { Terminal, Search, Sun, Moon, Laptop, LayoutDashboard, Settings, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { clipsApi } from '../api';
import { initials } from '../utils/format';

function ProfileMenu({ onOpenSettings }) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [stats, setStats] = useState(null);
  const ref = useRef(null);

  // Quota is fetched when the menu opens, so it is always current.
  useEffect(() => {
    if (open) clipsApi.stats().then(setStats).catch(() => setStats(null));
  }, [open]);

  useEffect(() => {
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const pct = stats ? Math.min(100, (stats.total / stats.quota) * 100) : 0;

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className="rounded-full p-1 transition-all hover:ring-2 hover:ring-emerald-500/40 focus:outline-none" aria-label="Open profile menu">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-500 text-xs font-bold text-slate-950 shadow-md">{initials(user.name)}</div>
      </button>

      {open && (
        <div className="card absolute right-0 z-50 mt-3 w-72 p-4 shadow-2xl">
          <div className="divider flex items-center gap-3 border-b pb-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500 text-sm font-bold text-slate-950">{initials(user.name)}</div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{user.name}</p>
              <p className="muted truncate text-xs">{user.email}</p>
            </div>
          </div>

          <div className="divider space-y-1 border-b py-3">
            <div className="muted flex justify-between text-[11px]">
              <span>Storage Quota</span>
              <span>{stats ? `${stats.total} / ${stats.quota} Clips` : '…'}</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div className="h-1.5 rounded-full bg-emerald-500 transition-all" style={{ width: `${pct}%` }} />
            </div>
          </div>

          <div className="space-y-1 pt-2">
            <button onClick={() => { setOpen(false); onOpenSettings(); }} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs transition-colors hover:bg-slate-100 dark:hover:bg-slate-800/50">
              <Settings className="muted h-4 w-4" /> Account Settings
            </button>
            <button onClick={logout} className="mt-2 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs text-rose-500 transition-colors hover:bg-rose-500/10 dark:text-rose-400">
              <LogOut className="h-4 w-4" /> Sign Out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Header({ onOpenSettings }) {
  const { isAdmin } = useAuth();
  const { dark, toggle } = useTheme();
  const { pathname } = useLocation();
  const [params, setParams] = useSearchParams();
  const onDashboard = pathname === '/';

  const setQuery = (value) => {
    const next = new URLSearchParams(params);
    if (value) next.set('q', value); else next.delete('q');
    setParams(next, { replace: true });
  };

  const pill = (active, color) =>
    `flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition-all ${
      active ? `${color} shadow` : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'}`;

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/80 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center rounded-lg bg-emerald-500 p-2 font-bold text-slate-950 shadow-lg shadow-emerald-500/20">
            <Terminal className="h-5 w-5" />
          </div>
          <span className="bg-gradient-to-r from-emerald-500 to-teal-500 bg-clip-text text-xl font-bold tracking-tight text-transparent dark:from-emerald-400">ClipSync</span>

          {isAdmin && (
            <nav className="ml-4 flex items-center rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-700/60 dark:bg-slate-800/60">
              <NavLink to="/" end className={({ isActive }) => pill(isActive, 'bg-emerald-500 text-slate-950')}><Laptop className="h-3.5 w-3.5" /> App</NavLink>
              <NavLink to="/admin" className={({ isActive }) => pill(isActive, 'bg-indigo-500 text-white')}><LayoutDashboard className="h-3.5 w-3.5" /> Admin Panel</NavLink>
            </nav>
          )}
        </div>

        {onDashboard && (
          <div className="relative hidden max-w-md flex-1 sm:block">
            <Search className="muted absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search snippets, code, links..."
              value={params.get('q') || ''}
              onChange={(e) => setQuery(e.target.value)}
              className="input rounded-full py-2 pl-9 pr-4"
              aria-label="Search clips"
            />
          </div>
        )}

        <div className="flex items-center gap-3">
          <button onClick={toggle} title="Toggle theme" aria-label="Toggle theme"
            className="rounded-full border border-slate-300 bg-slate-100 p-2.5 text-slate-700 transition-all hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-400 dark:hover:bg-slate-700">
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <ProfileMenu onOpenSettings={onOpenSettings} />
        </div>
      </div>
    </header>
  );
}
