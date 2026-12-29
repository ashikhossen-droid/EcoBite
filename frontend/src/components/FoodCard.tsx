import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MapPin, Package, Store } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { formatBDT, formatDhakaTime } from '../utils/format';
import { formatDigits, translateArea, translateCategory } from '../utils/i18n';
import { CountdownTimer } from './CountdownTimer';
import { DiscountBadge } from './DiscountBadge';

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
  category: string;
  restaurantName: string;
  area: string;
  imageUrl?: string;
  originalPrice: number;
  currentPrice: number;
  quantityLeft: number;
  closingTime: string;
}

export interface FoodCardProps {
  food: FoodCardItem;
  nowMs?: number;
  to?: string;
}

export function FoodCard({ food, nowMs, to }: FoodCardProps) {
  const { lang, isBn } = useLanguage();
  const [imgSrc, setImgSrc] = useState<string>(food.imageUrl || LOCAL_FOOD_PLACEHOLDER);

  const savings = Math.max(0, food.originalPrice - food.currentPrice);
  const discountPercent =
    food.originalPrice > 0 && savings > 0
      ? Math.round((savings / food.originalPrice) * 100)
      : 0;

  const isSoldOut = food.quantityLeft <= 0;

  const cardBody = (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-fresh-green/50 hover:shadow-md">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-soft-bg">
        <img
          src={imgSrc}
          alt={food.name}
          loading="lazy"
          onError={() => {
            if (imgSrc !== LOCAL_FOOD_PLACEHOLDER) {
              setImgSrc(LOCAL_FOOD_PLACEHOLDER);
            }
          }}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
        />
        <div className="absolute top-3 left-3 flex flex-wrap gap-2">
          <DiscountBadge discountPercent={discountPercent} />
        </div>
        <span className="absolute top-3 right-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-medium text-dark-text shadow-xs">
          {translateCategory(food.category, lang)}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <h3 className="line-clamp-2 text-lg font-semibold leading-snug text-dark-text">
          {food.name}
        </h3>

        <div className="space-y-1 text-sm text-dark-text/75">
          <p className="flex items-center gap-1.5 truncate">
            <Store className="h-4 w-4 shrink-0 text-fresh-green" aria-hidden="true" />
            <span className="truncate">{food.restaurantName}</span>
          </p>
          <p className="flex items-center gap-1.5 truncate">
            <MapPin className="h-4 w-4 shrink-0 text-dark-text/55" aria-hidden="true" />
            <span className="truncate">{translateArea(food.area, lang)}</span>
          </p>
        </div>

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
          <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs font-semibold text-primary-green">
            <span>{isBn ? 'দোকানে গিয়ে নগদ দিন' : 'Cash on Pickup'}</span>
            <span className="inline-flex items-center gap-1 transition-transform group-hover:translate-x-0.5">
              <span>
                {isSoldOut
                  ? isBn
                    ? 'বিস্তারিত দেখুন'
                    : 'View Details'
                  : isBn
                    ? 'রিজার্ভ করুন'
                    : 'Reserve'}
              </span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </div>
        )}
      </div>
    </article>
  );

  if (to) {
    return (
      <Link to={to} className="block h-full rounded-xl">
        {cardBody}
      </Link>
    );
  }

  return cardBody;
}
