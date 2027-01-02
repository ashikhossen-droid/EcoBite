import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowRight,
  Heart,
  Sparkles,
} from 'lucide-react';
import { useFavorites } from '../context/FavoritesContext';
import { useLanguage } from '../context/LanguageContext';
import { getFoodDetailsExtras, getFoodTitle } from '../utils/dishLocalization';
import { formatBDT } from '../utils/format';
import { formatDigits, translateArea } from '../utils/i18n';
import { getNextPriceDrop } from '../utils/pricing';
import { FoodCategory } from '../types';
import { CountdownTimer } from './CountdownTimer';
import { QuickReserveDrawer } from './QuickReserveDrawer';

const LOCAL_FOOD_PLACEHOLDER =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260" fill="none">
      <rect width="400" height="260" fill="#EFF4F1"/>
      <circle cx="200" cy="120" r="46" fill="#DCE7E1"/>
      <path d="M180 120c0-11 9-20 20-20s20 9 20 20-9 20-20 20-20-9-20-20Z" fill="#16A36A" fill-opacity="0.25"/>
      <path d="M190 120h20M200 110v20" stroke="#123C2B" stroke-width="3" stroke-linecap="round"/>
      <text x="200" y="195" text-anchor="middle" fill="#243247" font-family="sans-serif" font-size="14" font-weight="600">EcoBite Surplus Meal</text>
    </svg>`
  );

export interface FoodCardItem {
  id: string;
  name: string;
  nameBn?: string;
  category: string;
  restaurantId?: string;
  restaurantName: string;
  area: string;
  imageUrl?: string;
  originalPrice: number;
  minPrice?: number;
  currentPrice: number;
  quantityLeft: number;
  closingTime: string;
  isSurpriseBag?: boolean;
}

export interface FoodCardProps {
  food: FoodCardItem;
  nowMs?: number;
  to?: string;
}

export function FoodCard({ food, nowMs, to }: FoodCardProps) {
  const { lang, isBn } = useLanguage();
  const { isFavorite, toggleFavorite } = useFavorites();
  const [imgSrc, setImgSrc] = useState<string>(food.imageUrl || LOCAL_FOOD_PLACEHOLDER);
  const [quickOpen, setQuickOpen] = useState(false);

  const fav = isFavorite(food.id);
  const displayTitle = getFoodTitle({ id: food.id, name: food.name, nameBn: food.nameBn }, lang);
  const extras = getFoodDetailsExtras({
    id: food.id,
    category: food.category as FoodCategory,
    imageUrl: food.imageUrl || LOCAL_FOOD_PLACEHOLDER,
    isSurpriseBag: food.isSurpriseBag,
  });

  const savings = Math.max(0, food.originalPrice - food.currentPrice);
  const isSoldOut = food.quantityLeft <= 0;
  const isLowStock = food.quantityLeft > 0 && food.quantityLeft <= 2;

  const nextDrop =
    food.minPrice !== undefined && nowMs !== undefined && !isSoldOut
      ? getNextPriceDrop(food.originalPrice, food.minPrice, food.closingTime, nowMs)
      : null;
  const nextDropMin = nextDrop ? Math.max(1, Math.ceil(nextDrop.msUntilNextDrop / 60000)) : 0;

  const imageElement = (
    <img
      src={imgSrc}
      alt={displayTitle}
      loading="lazy"
      onError={() => {
        if (imgSrc !== LOCAL_FOOD_PLACEHOLDER) {
          setImgSrc(LOCAL_FOOD_PLACEHOLDER);
        }
      }}
      className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
    />
  );

  return (
    <>
      <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-primary-green/10 bg-white/95 backdrop-blur-sm transition-all duration-300 hover:-translate-y-1.5 hover:border-fresh-green/40">
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-soft-bg">
          {to ? (
            <Link to={to} className="block h-full w-full" aria-label={displayTitle}>
              {imageElement}
            </Link>
          ) : (
            imageElement
          )}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/25 to-transparent" />

          <div className="absolute top-3 right-3">
            <button
              type="button"
              onClick={() => {
                const added = toggleFavorite(food.id);
                toast.success(
                  added
                    ? isBn
                      ? 'পছন্দের তালিকায় যোগ হয়েছে'
                      : 'Saved to favorites'
                    : isBn
                      ? 'পছন্দের তালিকা থেকে সরানো হয়েছে'
                      : 'Removed from favorites'
                );
              }}
              aria-label={
                fav
                  ? isBn
                    ? `${displayTitle} পছন্দ থেকে সরান`
                    : `Remove ${displayTitle} from favorites`
                  : isBn
                    ? `${displayTitle} পছন্দে যোগ করুন`
                    : `Save ${displayTitle} to favorites`
              }
              aria-pressed={fav}
              className={`inline-flex h-8 w-8 items-center justify-center rounded-full shadow-sm backdrop-blur-md transition ${
                fav
                  ? 'bg-red-500 text-white hover:bg-red-600'
                  : 'bg-black/30 text-white hover:bg-black/50'
              }`}
            >
              <Heart className={`h-4 w-4 ${fav ? 'fill-current' : ''}`} aria-hidden="true" />
            </button>
          </div>

          <div className="pointer-events-none absolute inset-x-3 bottom-2.5 flex items-center justify-between gap-2">
            {isLowStock ? (
              <span className="rounded-full bg-red-600/95 px-2.5 py-0.5 text-[11px] font-bold text-white shadow-xs">
                {isBn
                  ? `মাত্র ${formatDigits(food.quantityLeft, lang)}টি বাকি`
                  : `Only ${String(food.quantityLeft)} left`}
              </span>
            ) : (
              <span />
            )}

            {extras.isSurpriseBag && (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary-green/95 px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-xs">
                <Sparkles className="h-3 w-3 text-discount-gold" aria-hidden="true" />
                {isBn ? 'সারপ্রাইজ বক্স' : 'Surprise Box'}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-3 p-4">
          {/* Row 1 & 2: Title + concise single-line shop & area */}
          <div className="space-y-1">
            <h3 className="line-clamp-1 text-base font-bold leading-snug text-dark-text sm:text-[17px]">
              {to ? (
                <Link to={to} className="transition hover:text-primary-green">
                  {displayTitle}
                </Link>
              ) : (
                displayTitle
              )}
            </h3>
            <p className="truncate text-xs font-medium text-dark-text/60">
              {food.restaurantId ? (
                <Link
                  to={`/restaurants/${food.restaurantId}`}
                  className="hover:text-primary-green hover:underline"
                >
                  {food.restaurantName}
                </Link>
              ) : (
                food.restaurantName
              )}
              <span className="mx-1.5 opacity-50">·</span>
              {translateArea(food.area, lang)}
            </p>
          </div>

          {/* Row 3: Clean price + stock */}
          <div className="mt-auto flex items-baseline justify-between gap-2 pt-1">
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="text-2xl font-extrabold tracking-tight text-primary-green">
                {formatBDT(food.currentPrice, lang)}
              </span>
              {savings > 0 && (
                <span className="text-sm font-medium text-dark-text/45 line-through">
                  {formatBDT(food.originalPrice, lang)}
                </span>
              )}
            </div>

            <span
              className={`text-xs font-semibold tabular-nums ${
                isSoldOut
                  ? 'text-red-600'
                  : isLowStock
                    ? 'text-amber-600'
                    : 'text-dark-text/65'
              }`}
            >
              {isSoldOut
                ? isBn
                  ? 'স্টক শেষ'
                  : 'Sold out'
                : isBn
                  ? `${formatDigits(food.quantityLeft, lang)}টি বাকি`
                  : `${String(food.quantityLeft)} left`}
            </span>
          </div>

          {/* Row 4: Countdown + subtle next-drop hint */}
          <div className="flex items-center justify-between gap-2">
            <CountdownTimer closingTime={food.closingTime} nowMs={nowMs} />
            {nextDrop && nextDropMin <= 90 && (
              <span className="text-[11px] font-semibold tabular-nums text-amber-600">
                {isBn
                  ? `${formatDigits(nextDropMin, lang)}মি. পর ${formatBDT(nextDrop.nextPrice, lang)}`
                  : `${formatBDT(nextDrop.nextPrice, lang)} in ${String(nextDropMin)}m`}
              </span>
            )}
          </div>

          {/* Row 5: Clean action bar */}
          {to && (
            <div className="flex items-center justify-between gap-2.5 border-t border-slate-100 pt-3">
              {!isSoldOut ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuickOpen(true);
                  }}
                  className="ecobite-reserve-btn inline-flex min-h-[44px] flex-1 items-center justify-center rounded-lg bg-[#0C3B2E] px-5 text-[15px] font-semibold text-white shadow-sm transition-colors duration-150 hover:bg-[#092C22] active:bg-[#07211A]"
                >
                  {isBn ? 'রিজার্ভ করুন' : 'Reserve Now'}
                </button>
              ) : (
                <span className="text-xs font-medium text-dark-text/50">
                  {isBn ? 'স্টক শেষ' : 'Unavailable'}
                </span>
              )}

              <Link
                to={to}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-xl px-3 text-xs font-semibold text-dark-text/75 transition hover:bg-soft-bg hover:text-primary-green"
              >
                <span>{isBn ? 'বিস্তারিত' : 'Details'}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          )}
        </div>
      </article>

      <QuickReserveDrawer
        food={quickOpen ? food : null}
        nowMs={nowMs}
        onClose={() => {
          setQuickOpen(false);
        }}
      />
    </>
  );
}
