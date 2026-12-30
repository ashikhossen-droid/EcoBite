import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, MapPin, Store } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { FoodItem } from '../types';
import { formatDigits, translateArea } from '../utils/i18n';

interface PartnerStripProps {
  foods: FoodItem[];
}

export function PartnerStrip({ foods }: PartnerStripProps) {
  const { lang, isBn } = useLanguage();

  const partners = useMemo(() => {
    const map = new Map<
      string,
      {
        restaurantId: string;
        restaurantName: string;
        area: string;
        count: number;
        maxDiscount: number;
      }
    >();

    for (const food of foods) {
      const existing = map.get(food.restaurantId);
      if (existing) {
        existing.count += 1;
        existing.maxDiscount = Math.max(existing.maxDiscount, food.discountPercent);
      } else {
        map.set(food.restaurantId, {
          restaurantId: food.restaurantId,
          restaurantName: food.restaurantName,
          area: food.area,
          count: 1,
          maxDiscount: food.discountPercent,
        });
      }
    }

    return Array.from(map.values());
  }, [foods]);

  if (partners.length === 0) return null;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-2xl font-bold text-dark-text">
            {isBn ? 'যাচাইকৃত পার্টনার রেস্তোরাঁ' : 'Verified Partner Restaurants'}
          </h2>
          <p className="text-sm text-dark-text/70">
            {isBn
              ? 'কোনো রেস্তোরাঁয় ক্লিক করে তাদের স্টোরফ্রন্ট ও সব লাইভ উদ্বৃত্ত খাবার দেখুন।'
              : 'Tap any partner kitchen to open their storefront and active surplus deals.'}
          </p>
        </div>
      </div>

      <div className="scrollbar-none -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2">
        {partners.map((partner) => (
          <Link
            key={partner.restaurantId}
            to={`/restaurants/${partner.restaurantId}`}
            className="flex w-[250px] shrink-0 snap-start items-center gap-3 rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-xs transition hover:-translate-y-0.5 hover:border-fresh-green hover:shadow-sm"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-fresh-green/10 text-primary-green">
              <Store className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1">
                <span className="truncate text-sm font-bold text-dark-text">
                  {partner.restaurantName}
                </span>
                <BadgeCheck className="h-4 w-4 shrink-0 text-fresh-green" aria-hidden="true" />
              </div>
              <p className="mt-0.5 flex items-center gap-1 text-xs text-dark-text/70">
                <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>{translateArea(partner.area, lang)}</span>
                <span>•</span>
                <span className="font-semibold text-primary-green">
                  {isBn
                    ? `${formatDigits(partner.count, lang)}টি ডিল`
                    : `${String(partner.count)} deals`}
                </span>
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
