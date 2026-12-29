import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { LayoutDashboard, Leaf, LogOut, Menu, RotateCcw, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getDashboardPathForRole } from '../utils/roles';
import { isMockMode, resetDemoData } from '../services/auth';

const PUBLIC_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Marketplace', to: '/marketplace' },
  { label: 'About', to: '/about' },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const mockEnabled = isMockMode();

  const dashboardPath = user ? getDashboardPathForRole(user.role) : '/dashboard';

  const navItemClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive
        ? 'bg-fresh-green/10 font-semibold text-primary-green'
        : 'text-dark-text/80 hover:bg-soft-bg hover:text-dark-text'
    }`;

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    toast.success('Signed out successfully.');
    navigate('/login');
  };

  const handleResetDemo = () => {
    resetDemoData();
    logout();
    setMobileOpen(false);
    toast.success('Demo data reset to defaults.');
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-green text-white shadow-xs">
            <Leaf className="h-5 w-5 text-fresh-green" aria-hidden="true" />
          </span>
          <div className="leading-tight">
            <span className="block text-lg font-bold tracking-tight text-primary-green">
              EcoBite
            </span>
            <span className="hidden text-[11px] font-medium text-dark-text/60 sm:block">
              Smart Surplus Food
            </span>
          </div>
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
          {PUBLIC_LINKS.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/'} className={navItemClass}>
              {item.label}
            </NavLink>
          ))}
          {isAuthenticated && (
            <NavLink to={dashboardPath} className={navItemClass}>
              Dashboard
            </NavLink>
          )}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {mockEnabled && (
            <button
              type="button"
              onClick={handleResetDemo}
              title="Reset mock demo data"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-dark-text/80 transition hover:bg-soft-bg"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset demo data</span>
            </button>
          )}

          {isAuthenticated && user ? (
            <>
              <Link
                to={dashboardPath}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-fresh-green/10 px-3 py-2 text-sm font-semibold text-primary-green transition hover:bg-fresh-green/20"
              >
                <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                <span className="max-w-[140px] truncate">{user.name}</span>
                <span className="rounded-full bg-primary-green px-2 py-0.5 text-[10px] font-bold text-white">
                  {user.role}
                </span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Log out"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-dark-text transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Logout</span>
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="inline-flex min-h-[40px] items-center rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-dark-text transition hover:bg-soft-bg"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="inline-flex min-h-[40px] items-center rounded-lg bg-primary-green px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-green/90"
              >
                Register
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            setMobileOpen((prev) => !prev);
          }}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-dark-text lg:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {PUBLIC_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => {
                  setMobileOpen(false);
                }}
                className={navItemClass}
              >
                {item.label}
              </NavLink>
            ))}
            {isAuthenticated && (
              <NavLink
                to={dashboardPath}
                onClick={() => {
                  setMobileOpen(false);
                }}
                className={navItemClass}
              >
                Dashboard ({user?.role})
              </NavLink>
            )}
          </nav>

          <div className="mt-3 flex flex-col gap-2 border-t border-slate-100 pt-3">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Logout ({user?.name})</span>
              </button>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => {
                    setMobileOpen(false);
                  }}
                  className="inline-flex min-h-[42px] items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-dark-text"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => {
                    setMobileOpen(false);
                  }}
                  className="inline-flex min-h-[42px] items-center justify-center rounded-lg bg-primary-green px-4 py-2 text-sm font-semibold text-white"
                >
                  Register
                </Link>
              </>
            )}

            {mockEnabled && (
              <button
                type="button"
                onClick={handleResetDemo}
                className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg border border-slate-200 bg-soft-bg px-4 py-2 text-xs font-semibold text-dark-text"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset demo data</span>
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
