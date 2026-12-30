import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Globe,
  Heart,
  LayoutDashboard,
  Leaf,
  LogOut,
  Menu,
  Moon,
  RotateCcw,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useFavorites } from '../context/FavoritesContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { isMockMode, resetDemoData } from '../services/auth';
import { formatDigits, translateRole } from '../utils/i18n';
import { getDashboardPathForRole } from '../utils/roles';
import { NotificationBell } from './NotificationBell';

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, isAuthenticated, logout } = useAuth();
  const { favoriteIds } = useFavorites();
  const { lang, isBn, setLang } = useLanguage();
  const { theme, cycleTheme } = useTheme();
  const navigate = useNavigate();
  const mockEnabled = isMockMode();

  const dashboardPath = user ? getDashboardPathForRole(user.role) : '/dashboard';

  const publicLinks = [
    { label: isBn ? 'হোম' : 'Home', to: '/' },
    { label: isBn ? 'মার্কেটপ্লেস' : 'Marketplace', to: '/marketplace' },
    { label: isBn ? 'আমাদের সম্পর্কে' : 'About', to: '/about' },
    { label: isBn ? 'সাহায্য' : 'Support', to: '/support' },
  ];

  const navItemClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-2.5 py-2 text-sm font-medium transition whitespace-nowrap ${
      isActive
        ? 'bg-fresh-green/10 font-semibold text-primary-green'
        : 'text-dark-text/80 hover:bg-soft-bg hover:text-dark-text'
    }`;

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    toast.success(isBn ? 'সফলভাবে লগআউট হয়েছে।' : 'Signed out successfully.');
    navigate('/login');
  };

  const handleResetDemo = () => {
    resetDemoData();
    logout();
    setMobileOpen(false);
    toast.success(isBn ? 'ডেমো ডেটা রিসেট হয়েছে।' : 'Demo data reset to defaults.');
    navigate('/');
  };

  const themeLabel =
    theme === 'light'
      ? isBn
        ? 'থিম: হালকা (বদলান)'
        : 'Theme: Light (Switch)'
      : theme === 'cream'
        ? isBn
          ? 'থিম: ওয়ার্ম ক্রিম (বদলান)'
          : 'Theme: Warm Cream (Switch)'
        : isBn
          ? 'থিম: ডার্ক মোড (বদলান)'
          : 'Theme: Evening Dark (Switch)';

  const themeSwitcher = (
    <button
      type="button"
      onClick={cycleTheme}
      aria-label={themeLabel}
      title={themeLabel}
      className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-dark-text transition hover:border-fresh-green hover:text-primary-green"
    >
      {theme === 'dark' ? (
        <Moon className="h-4 w-4 text-discount-gold" aria-hidden="true" />
      ) : theme === 'cream' ? (
        <Sparkles className="h-4 w-4 text-fresh-green" aria-hidden="true" />
      ) : (
        <Sun className="h-4 w-4" aria-hidden="true" />
      )}
    </button>
  );

  const langSwitcher = (
    <div
      role="group"
      aria-label="Language switcher"
      className="inline-flex items-center rounded-lg border border-slate-200 bg-soft-bg p-0.5"
    >
      <Globe className="mx-1.5 h-3.5 w-3.5 text-dark-text/60" aria-hidden="true" />
      <button
        type="button"
        onClick={() => {
          setLang('en');
        }}
        className={`min-h-[32px] rounded-md px-2.5 text-xs font-bold transition ${
          lang === 'en'
            ? 'bg-primary-green text-white'
            : 'text-dark-text/75 hover:text-dark-text'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => {
          setLang('bn');
        }}
        className={`min-h-[32px] rounded-md px-2.5 text-xs font-bold transition ${
          lang === 'bn'
            ? 'bg-primary-green text-white'
            : 'text-dark-text/75 hover:text-dark-text'
        }`}
      >
        বাংলা
      </button>
    </div>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <Link to="/" className="flex shrink-0 items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-green text-white shadow-xs">
            <Leaf className="h-5 w-5 text-fresh-green" aria-hidden="true" />
          </span>
          <div className="leading-tight">
            <span className="block text-lg font-bold tracking-tight text-primary-green">
              EcoBite
            </span>
            <span className="hidden text-[11px] font-medium text-dark-text/60 2xl:block">
              {isBn ? 'ভালো খাবার, কম দাম' : 'Smart Surplus Food'}
            </span>
          </div>
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
          {publicLinks.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/'} className={navItemClass}>
              {item.label}
            </NavLink>
          ))}
          {isAuthenticated && (
            <NavLink to={dashboardPath} className={navItemClass}>
              {isBn ? 'ড্যাশবোর্ড' : 'Dashboard'}
            </NavLink>
          )}
        </nav>

        <div className="hidden items-center gap-1.5 lg:flex">
          {themeSwitcher}
          <NotificationBell />
          <Link
            to="/marketplace?fav=1"
            aria-label={isBn ? 'পছন্দের খাবার' : 'Saved favorites'}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-dark-text transition hover:border-red-300 hover:text-red-600"
          >
            <Heart className="h-3.5 w-3.5 text-red-500" aria-hidden="true" />
            <span>{formatDigits(favoriteIds.length, lang)}</span>
          </Link>

          {langSwitcher}

          {mockEnabled && (
            <button
              type="button"
              onClick={handleResetDemo}
              aria-label={isBn ? 'ডেমো ডেটা রিসেট করুন' : 'Reset mock demo data'}
              title={isBn ? 'ডেমো ডেটা রিসেট করুন' : 'Reset mock demo data'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-dark-text/80 transition hover:bg-soft-bg hover:text-primary-green"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </button>
          )}

          {isAuthenticated && user ? (
            <>
              <Link
                to={dashboardPath}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-fresh-green/10 px-2.5 py-1.5 text-sm font-semibold text-primary-green transition hover:bg-fresh-green/20"
              >
                <LayoutDashboard className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="max-w-[85px] truncate xl:max-w-[110px]">{user.name}</span>
                <span className="rounded-full bg-primary-green px-2 py-0.5 text-[10px] font-bold text-white">
                  {translateRole(user.role, lang)}
                </span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                aria-label={isBn ? 'লগআউট' : 'Log out'}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-semibold text-dark-text transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 whitespace-nowrap"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>{isBn ? 'লগআউট' : 'Logout'}</span>
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="inline-flex min-h-[38px] items-center rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-sm font-semibold text-dark-text transition hover:bg-soft-bg whitespace-nowrap"
              >
                {isBn ? 'লগইন' : 'Login'}
              </Link>
              <Link
                to="/register"
                className="inline-flex min-h-[38px] items-center rounded-lg bg-primary-green px-3.5 py-1.5 text-sm font-semibold text-white transition hover:bg-primary-green/90 whitespace-nowrap"
              >
                {isBn ? 'নিবন্ধন' : 'Register'}
              </Link>
            </>
          )}
        </div>

        {/* Mobile / Tablet controls */}
        <div className="flex items-center gap-1.5 lg:hidden">
          {themeSwitcher}
          <NotificationBell />
          <div className="hidden sm:block">{langSwitcher}</div>
          <button
            type="button"
            onClick={() => {
              setLang(lang === 'en' ? 'bn' : 'en');
            }}
            aria-label={isBn ? 'Switch to English' : 'বাংলায় দেখুন'}
            className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-200 bg-soft-bg px-2.5 text-xs font-bold text-primary-green sm:hidden"
          >
            {lang === 'en' ? 'বাংলা' : 'EN'}
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileOpen((prev) => !prev);
            }}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-dark-text"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {publicLinks.map((item) => (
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
            {isAuthenticated && user && (
              <NavLink
                to={dashboardPath}
                onClick={() => {
                  setMobileOpen(false);
                }}
                className={navItemClass}
              >
                {isBn
                  ? `ড্যাশবোর্ড (${translateRole(user.role, lang)})`
                  : `Dashboard (${user.role})`}
              </NavLink>
            )}
          </nav>

          <div className="mt-3 flex flex-col gap-2 border-t border-slate-100 pt-3">
            {isAuthenticated && user ? (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>
                  {isBn ? `লগআউট (${user.name})` : `Logout (${user.name})`}
                </span>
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
                  {isBn ? 'লগইন' : 'Login'}
                </Link>
                <Link
                  to="/register"
                  onClick={() => {
                    setMobileOpen(false);
                  }}
                  className="inline-flex min-h-[42px] items-center justify-center rounded-lg bg-primary-green px-4 py-2 text-sm font-semibold text-white"
                >
                  {isBn ? 'নিবন্ধন' : 'Register'}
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
                <span>{isBn ? 'ডেমো ডেটা রিসেট করুন' : 'Reset demo data'}</span>
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
