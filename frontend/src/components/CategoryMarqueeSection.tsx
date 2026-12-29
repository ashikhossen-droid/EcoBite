import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Coffee,
  Cookie,
  Croissant,
  Flame,
  MapPin,
  Pause,
  Play,
  Sparkles,
  Utensils,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { CATEGORIES, FoodCategory, FoodItem } from '../types';
import { getFoodTitle } from '../utils/dishLocalization';
import { formatBDT } from '../utils/format';
import { formatDigits, translateArea, translateCategory } from '../utils/i18n';
import { calculateDynamicPrice } from '../utils/pricing';

interface CategoryMarqueeSectionProps {
  foods: FoodItem[];
  nowMs: number;
}

const CATEGORY_ICON: Record<FoodCategory, React.ComponentType<{ className?: string }>> = {
  'Rice & Biryani': Utensils,
  Bakery: Croissant,
  'Fast Food': Flame,
  Snacks: Cookie,
  Desserts: Sparkles,
  Beverages: Coffee,
};

export function CategoryMarqueeSection({ foods, nowMs }: CategoryMarqueeSectionProps) {
  const { lang, isBn } = useLanguage();
  const [motionPaused, setMotionPaused] = useState(false);

  const groupedByCategory = CATEGORIES.map((category, idx) => {
    const items = foods.filter((f) => f.category === category);
    const direction: 'rtl' | 'ltr' = idx % 2 === 0 ? 'rtl' : 'ltr';
    return {
      category,
      direction,
      items,
    };
  }).filter((group) => group.items.length > 0);

  if (groupedByCategory.length === 0) return null;

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-fresh-green/10 px-3 py-1 text-xs font-bold text-primary-green">
            <Sparkles className="h-3.5 w-3.5 text-fresh-green" aria-hidden="true" />
            {isBn ? 'লাইভ ক্যাটাগরি গ্যালারি' : 'Live Category Gallery'}
          </span>
          <h2 className="mt-1.5 text-2xl font-bold text-dark-text">
            {isBn
              ? 'প্রতিটি ক্যাটাগরির তাজা খাবারের লাইভ ক্যারোজেল'
              : 'Explore Every Category in Live Motion'}
          </h2>
          <p className="text-sm text-dark-text/70">
            {isBn
              ? 'প্রতিটি ক্যাটাগরির খাবার বিপরীত দিকে স্লাইড হয়—মাউস রাখলে থামবে ও ক্লিক করলে অর্ডার পেজ খুলবে।'
              : 'Alternating right-to-left and left-to-right meal carousels—hover to pause or tap any dish to reserve.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setMotionPaused((prev) => !prev);
          }}
          aria-pressed={motionPaused}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-dark-text shadow-xs transition hover:border-fresh-green hover:text-primary-green"
        >
          {motionPaused ? (
            <>
              <Play className="h-3.5 w-3.5 text-fresh-green" aria-hidden="true" />
              <span>{isBn ? 'সব স্লাইড চালু করুন' : 'Resume Carousels'}</span>
            </>
          ) : (
            <>
              <Pause className="h-3.5 w-3.5 text-primary-green" aria-hidden="true" />
              <span>{isBn ? 'সব স্লাইড থামান' : 'Pause Carousels'}</span>
            </>
          )}
        </button>
      </div>

      <div className="space-y-6">
        {groupedByCategory.map(({ category, direction, items }) => {
          const Icon = CATEGORY_ICON[category];
          const isRtl = direction === 'rtl';
          const trackClass = isRtl ? 'ecobite-marquee-rtl' : 'ecobite-marquee-ltr';

          return (
            <div
              key={category}
              className={`ecobite-marquee-group rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:p-5 ${
                motionPaused ? 'ecobite-marquee-paused' : ''
              }`}
            >
              {/* Category Header */}
              <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-fresh-green/10 text-primary-green">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-base font-bold text-dark-text sm:text-lg">
                      {translateCategory(category, lang)}
                    </h3>
                    <p className="flex items-center gap-1.5 text-[11px] font-medium text-dark-text/60">
                      {isRtl ? (
                        <ArrowLeft className="h-3 w-3 text-fresh-green" aria-hidden="true" />
                      ) : (
                        <ArrowRight className="h-3 w-3 text-fresh-green" aria-hidden="true" />
                      )}
                      <span>
                        {isRtl
                          ? isBn
                            ? 'ডান থেকে বামে স্লাইড হচ্ছে'
                            : 'Sliding Right → Left'
                          : isBn
                            ? 'বাম থেকে ডানে স্লাইড হচ্ছে'
                            : 'Sliding Left → Right'}
                      </span>
                      <span>•</span>
                      <span>
                        {isBn
                          ? `${formatDigits(items.length, lang)}টি খাবার`
                          : `${String(items.length)} items`}
                      </span>
                    </p>
                  </div>
                </div>

                <Link
                  to={`/marketplace?category=${encodeURIComponent(category)}`}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-soft-bg px-3 text-xs font-semibold text-primary-green transition hover:bg-fresh-green/15"
                >
                  <span>{isBn ? 'সব দেখুন' : 'View all'}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              {/* Seamless Marquee Track */}
              <div className="relative overflow-hidden">
                <div
                  className="pointer-events-none absolute inset-y-0 left-0 z-10 w-6 bg-gradient-to-r from-white to-transparent sm:w-10"
                  aria-hidden="true"
                />
                <div
                  className="pointer-events-none absolute inset-y-0 right-0 z-10 w-6 bg-gradient-to-l from-white to-transparent sm:w-10"
                  aria-hidden="true"
                />

                <div
                  className={`ecobite-marquee-track ${trackClass} flex w-max gap-3.5`}
                  data-direction={direction}
                >
                  {[0, 1].map((dupIndex) => (
                    <div
                      key={dupIndex}
                      className="flex shrink-0 gap-3.5"
                      aria-hidden={dupIndex === 1}
                    >
                      {items.map((food) => {
                        const priced = calculateDynamicPrice(
                          food.originalPrice,
                          food.minPrice,
                          food.closingTime,
                          nowMs
                        );
                        const title = getFoodTitle(food, lang);

                        return (
                          <Link
                            key={`${category}-${String(dupIndex)}-${food.id}`}
                            to={`/foods/${food.id}`}
                            tabIndex={dupIndex === 1 ? -1 : undefined}
                            className="group block w-[210px] shrink-0 overflow-hidden rounded-xl border border-slate-200/80 bg-soft-bg/60 transition hover:border-fresh-green hover:bg-white hover:shadow-sm sm:w-[235px]"
                          >
                            <div className="relative aspect-[16/10] w-full overflow-hidden bg-soft-bg">
                              <img
                                src={food.imageUrl}
                                alt={dupIndex === 0 ? title : ''}
                                loading="lazy"
                                className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                              />
                              {priced.actualDiscountPercent > 0 && (
                                <span className="absolute top-2 left-2 rounded-full bg-discount-gold px-2 py-0.5 text-[11px] font-bold text-primary-green shadow-xs">
                                  {isBn
                                    ? `-${formatDigits(priced.actualDiscountPercent, lang)}%`
                                    : `-${String(priced.actualDiscountPercent)}%`}
                                </span>
                              )}
                            </div>
                            <div className="space-y-1 p-2.5">
                              <p className="truncate text-sm font-bold text-dark-text">{title}</p>
                              <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="inline-flex items-center gap-1 truncate text-dark-text/70">
                                  <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                                  <span className="truncate">{translateArea(food.area, lang)}</span>
                                </span>
                                <span className="shrink-0 font-bold text-primary-green">
                                  {formatBDT(priced.currentPrice, lang)}
                                </span>
                              </div>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
