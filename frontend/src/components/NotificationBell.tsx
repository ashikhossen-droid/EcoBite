import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, TrendingDown } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useNotifications } from '../context/NotificationsContext';
import { getFoodTitle } from '../utils/dishLocalization';
import { formatBDT } from '../utils/format';
import { formatDigits } from '../utils/i18n';

export function NotificationBell({ overHero = false }: { overHero?: boolean }) {
  const { lang, isBn } = useLanguage();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((prev) => !prev);
        }}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={
          isBn
            ? `দাম কমার সতর্কতা (${formatDigits(unreadCount, lang)}টি অপঠিত)`
            : `Price drop alerts (${String(unreadCount)} unread)`
        }
        className={
          overHero
            ? 'relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white backdrop-blur-md transition hover:bg-white/20'
            : 'relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-dark-text transition hover:border-fresh-green hover:text-primary-green'
        }
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 inline-flex min-w-[18px] items-center justify-center rounded-full bg-discount-gold px-1 text-[10px] font-bold text-primary-green shadow-xs">
            {formatDigits(unreadCount, lang)}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={isBn ? 'দাম কমার নোটিফিকেশন' : 'Price drop notifications'}
          className="fixed inset-x-4 top-18 z-50 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl sm:absolute sm:inset-x-auto sm:top-12 sm:right-0 sm:w-80"
        >
          <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2">
            <h2 className="text-sm font-bold text-dark-text">
              {isBn ? 'প্রিয় খাবারের দাম সতর্কতা' : 'Saved Meal Price Alerts'}
            </h2>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllAsRead}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-primary-green hover:bg-soft-bg"
              >
                <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isBn ? 'সব পড়া হয়েছে' : 'Mark all read'}</span>
              </button>
            )}
          </div>

          {notifications.length === 0 ? (
            <p className="py-5 text-center text-xs text-dark-text/65">
              {isBn
                ? 'কোনো প্রিয় খাবারের দাম কমলে এখানে অ্যালার্ট পাবেন।'
                : 'Save favorite meals with the heart button to get instant price-drop alerts.'}
            </p>
          ) : (
            <ul className="max-h-72 space-y-1.5 overflow-y-auto">
              {notifications.map((item) => {
                const title = getFoodTitle(
                  { id: item.foodId, name: item.foodName, nameBn: item.foodNameBn },
                  lang
                );
                return (
                  <li key={item.id}>
                    <Link
                      to={`/foods/${item.foodId}`}
                      onClick={() => {
                        markAsRead(item.id);
                        setOpen(false);
                      }}
                      className={`flex items-start gap-2.5 rounded-xl p-2.5 text-left transition ${
                        item.read
                          ? 'bg-soft-bg/50 text-dark-text/75 hover:bg-soft-bg'
                          : 'border border-fresh-green/25 bg-fresh-green/10 text-dark-text hover:bg-fresh-green/15'
                      }`}
                    >
                      <TrendingDown
                        className="mt-0.5 h-4 w-4 shrink-0 text-primary-green"
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-dark-text">{title}</p>
                        <p className="text-[11px] text-dark-text/75">
                          {isBn
                            ? `এখন ${formatDigits(item.discountPercent, lang)}% ছাড়ে ${formatBDT(item.currentPrice, lang)} (${item.restaurantName})`
                            : `Now ${String(item.discountPercent)}% OFF at ${formatBDT(item.currentPrice, lang)} (${item.restaurantName})`}
                        </p>
                      </div>
                      {!item.read && (
                        <span
                          className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-fresh-green"
                          aria-hidden="true"
                        />
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
