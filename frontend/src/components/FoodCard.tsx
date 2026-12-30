import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowRight,
  Heart,
  MapPin,
  Package,
  Sparkles,
  Store,
  TrendingDown,
  Zap,
} from 'lucide-react';
import { useFavorites } from '../context/FavoritesContext';
import { useLanguage } from '../context/LanguageContext';
import { getFoodDetailsExtras, getFoodTitle, translateDietaryTag } from '../utils/dishLocalization';
import { formatBDT, formatDhakaTime } from '../utils/format';
import { formatDigits, translateArea, translateCategory } from '../utils/i18n';
import { getNextPriceDrop } from '../utils/pricing';
import { FoodCategory } from '../types';
import { CountdownTimer } from './CountdownTimer';
import { DiscountBadge } from './DiscountBadge';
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
  const discountPercent =
    food.originalPrice > 0 && savings > 0
      ? Math.round((savings / food.originalPrice) * 100)
      : 0;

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
      <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-fresh-green/50 hover:shadow-md">
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-soft-bg">
          {to ? (
            <Link to={to} className="block h-full w-full" aria-label={displayTitle}>
              {imageElement}
            </Link>
          ) : (
            imageElement
          )}

          <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap gap-1.5">
            <DiscountBadge discountPercent={discountPercent} />
          </div>

          <div className="absolute top-3 right-3 flex items-center gap-1.5">
            <span className="rounded-full bg-white/95 px-2.5 py-1 text-xs font-medium text-dark-text shadow-xs">
              {translateCategory(food.category, lang)}
            </span>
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
              className={`inline-flex h-8 w-8 items-center justify-center rounded-full shadow-xs transition ${
                fav
                  ? 'bg-red-500 text-white hover:bg-red-600'
                  : 'bg-white/95 text-dark-text/75 hover:bg-white hover:text-red-500'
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

        <div className="flex flex-1 flex-col gap-2.5 p-4">
          <h3 className="line-clamp-2 text-lg font-semibold leading-snug text-dark-text">
            {to ? (
              <Link to={to} className="hover:text-primary-green hover:underline">
                {displayTitle}
              </Link>
            ) : (
              displayTitle
            )}
          </h3>

          <div className="space-y-1 text-sm text-dark-text/75">
            <p className="flex items-center gap-1.5 truncate">
              <Store className="h-4 w-4 shrink-0 text-fresh-green" aria-hidden="true" />
              {food.restaurantId ? (
                <Link
                  to={`/restaurants/${food.restaurantId}`}
                  className="truncate font-medium hover:text-primary-green hover:underline"
                >
                  {food.restaurantName}
                </Link>
              ) : (
                <span className="truncate">{food.restaurantName}</span>
              )}
            </p>
            <p className="flex items-center gap-1.5 truncate">
              <MapPin className="h-4 w-4 shrink-0 text-dark-text/55" aria-hidden="true" />
              <span className="truncate">{translateArea(food.area, lang)}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-fresh-green/10 px-2 py-0.5 text-[10px] font-semibold text-primary-green">
              {isBn ? 'সদ্য প্রস্তুত' : 'Freshly made'}
            </span>
            {extras.dietaryTags.slice(0, 2).map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-slate-200 bg-soft-bg px-2 py-0.5 text-[10px] font-semibold text-dark-text/80"
              >
                {translateDietaryTag(tag, lang)}
              </span>
            ))}
          </div>

          {nextDrop && nextDropMin <= 90 && (
            <p className="inline-flex items-center gap-1 rounded-md bg-discount-gold/15 px-2 py-1 text-[11px] font-semibold text-primary-green">
              <TrendingDown className="h-3.5 w-3.5 shrink-0 text-fresh-green" aria-hidden="true" />
              <span>
                {isBn
                  ? `আর ${formatDigits(nextDropMin, lang)} মি. পর ${formatBDT(nextDrop.nextPrice, lang)} হবে`
                  : `Drops to ${formatBDT(nextDrop.nextPrice, lang)} in ${String(nextDropMin)}m`}
              </span>
            </p>
          )}

          <div className="mt-auto flex items-end justify-between gap-2 border-t border-slate-100 pt-3">
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-xl font-bold text-primary-green">
                  {formatBDT(food.currentPrice, lang)}
                </span>
                {savings > 0 && (
                  <span className="text-sm text-dark-text/50 line-through">
                    {formatBDT(food.originalPrice, lang)}
                  </span>
                )}
              </div>
              {savings > 0 && (
                <p className="text-xs font-semibold text-fresh-green">
                  {isBn
                    ? `সাশ্রয় ${formatBDT(savings, lang)}`
                    : `Save ${formatBDT(savings, lang)}`}
                </p>
              )}
            </div>

            <span
              className={`inline-flex items-center gap-1 text-xs font-semibold ${
                isSoldOut ? 'text-red-700' : 'text-dark-text/80'
              }`}
            >
              <Package className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {isSoldOut
                ? isBn
                  ? 'স্টক শেষ'
                  : 'Sold out'
                : isBn
                  ? `${formatDigits(food.quantityLeft, lang)}টি বাকি`
                  : `${String(food.quantityLeft)} left`}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <CountdownTimer closingTime={food.closingTime} nowMs={nowMs} />
            <span className="text-[11px] font-medium text-dark-text/60">
              {isBn
                ? `শেষ ${formatDhakaTime(food.closingTime, lang)}`
                : `By ${formatDhakaTime(food.closingTime, lang)}`}
            </span>
          </div>

          {to && (
            <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
              {!isSoldOut ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuickOpen(true);
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-fresh-green/12 px-3 text-xs font-bold text-primary-green transition hover:bg-fresh-green hover:text-white"
                >
                  <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isBn ? 'দ্রুত রিজার্ভ' : 'Quick Reserve'}</span>
                </button>
              ) : (
                <span className="text-xs font-medium text-dark-text/55">
                  {isBn ? 'দোকানে গিয়ে নগদ দিন' : 'Cash on Pickup'}
                </span>
              )}

              <Link
                to={to}
                className="inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold text-primary-green hover:underline"
              >
                <span>
                  {isSoldOut
                    ? isBn
                      ? 'বিস্তারিত দেখুন'
                      : 'View Details'
                    : isBn
                      ? 'বিস্তারিত'
                      : 'Details'}
                </span>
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
