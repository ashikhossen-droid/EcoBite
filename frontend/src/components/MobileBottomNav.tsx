import { Link, useLocation } from 'react-router-dom';
import { Heart, Home, LayoutDashboard, LogIn, ShoppingBag } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useFavorites } from '../context/FavoritesContext';
import { useLanguage } from '../context/LanguageContext';
import { formatDigits } from '../utils/i18n';
import { getDashboardPathForRole } from '../utils/roles';

export function MobileBottomNav() {
  const { pathname, search } = useLocation();
  const { user, isAuthenticated } = useAuth();
  const { favoriteIds } = useFavorites();
  const { lang, isBn } = useLanguage();

  const isHome = pathname === '/';
  const isFavView = pathname === '/marketplace' && search.includes('fav=1');
  const isMarketplace = pathname.startsWith('/marketplace') && !isFavView;
  const dashboardPath = user ? getDashboardPathForRole(user.role) : '/login';
  const isAccount =
    pathname.startsWith('/customer') ||
    pathname.startsWith('/restaurant') ||
    pathname.startsWith('/ngo') ||
    pathname.startsWith('/admin') ||
    pathname === '/login';

  return (
    <nav
      aria-label={isBn ? 'মোবাইল নেভিগেশন' : 'Mobile navigation'}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-xs md:hidden"
    >
      <div className="grid grid-cols-4">
        <Link
          to="/"
          className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition ${
            isHome ? 'text-primary-green' : 'text-dark-text/70'
          }`}
        >
          <Home className="h-5 w-5" aria-hidden="true" />
          <span>{isBn ? 'হোম' : 'Home'}</span>
        </Link>

        <Link
          to="/marketplace"
          className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition ${
            isMarketplace ? 'text-primary-green' : 'text-dark-text/70'
          }`}
        >
          <ShoppingBag className="h-5 w-5" aria-hidden="true" />
          <span>{isBn ? 'খাবার' : 'Browse'}</span>
        </Link>

        <Link
          to="/marketplace?fav=1"
          className={`relative flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition ${
            isFavView ? 'text-primary-green' : 'text-dark-text/70'
          }`}
        >
          <div className="relative">
            <Heart className="h-5 w-5" aria-hidden="true" />
            {favoriteIds.length > 0 && (
              <span className="absolute -top-1.5 -right-2.5 inline-flex min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white">
                {formatDigits(favoriteIds.length, lang)}
              </span>
            )}
          </div>
          <span>{isBn ? 'পছন্দ' : 'Saved'}</span>
        </Link>

        <Link
          to={dashboardPath}
          className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition ${
            isAccount ? 'text-primary-green' : 'text-dark-text/70'
          }`}
        >
          {isAuthenticated ? (
            <LayoutDashboard className="h-5 w-5" aria-hidden="true" />
          ) : (
            <LogIn className="h-5 w-5" aria-hidden="true" />
          )}
          <span>
            {isAuthenticated
              ? isBn
                ? 'ড্যাশবোর্ড'
                : 'Dashboard'
              : isBn
                ? 'লগইন'
                : 'Sign In'}
          </span>
        </Link>
      </div>
    </nav>
  );
}
