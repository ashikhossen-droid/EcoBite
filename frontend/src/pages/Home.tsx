import { useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  Coffee,
  Cookie,
  Croissant,
  Flame,
  HeartHandshake,
  MapPin,
  ShoppingBag,
  Sparkles,
  Utensils,
} from 'lucide-react';
import { CategoryMarqueeSection } from '../components/CategoryMarqueeSection';
import { FoodCard } from '../components/FoodCard';
import { FoodRailCarousel } from '../components/FoodRailCarousel';
import { HeroCarousel } from '../components/HeroCarousel';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { PartnerStrip } from '../components/PartnerStrip';
import { ReviewsMarqueeSection } from '../components/ReviewsMarqueeSection';
import { useLanguage } from '../context/LanguageContext';
import { useAsync } from '../hooks/useAsync';
import { useNow } from '../hooks/useNow';
import { getFoods } from '../services/foods';
import { AREAS, CATEGORIES, FoodCategory } from '../types';
import { formatDigits, translateCategory } from '../utils/i18n';
import { calculateDynamicPrice } from '../utils/pricing';
import { isMockMode } from '../services/auth';

const CATEGORY_ICON: Record<FoodCategory, React.ComponentType<{ className?: string }>> = {
  'Rice & Biryani': Utensils,
  Bakery: Croissant,
  'Fast Food': Flame,
  Snacks: Cookie,
  Desserts: Sparkles,
  Beverages: Coffee,
};

const THANAS: Array<{ areaKey: (typeof AREAS)[number]; bn: string; en: string }> = [
  { areaKey: 'Dhanmondi', bn: 'ধানমন্ডি মডেল থানা', en: 'Dhanmondi Model Thana' },
  { areaKey: 'Gulshan', bn: 'গুলশান থানা', en: 'Gulshan Thana' },
  { areaKey: 'Banani', bn: 'বনানী থানা', en: 'Banani Thana' },
  { areaKey: 'Uttara', bn: 'উত্তরা পূর্ব থানা', en: 'Uttara East Thana' },
  { areaKey: 'Mirpur', bn: 'মিরপুর মডেল থানা', en: 'Mirpur Model Thana' },
  { areaKey: 'Pallabi', bn: 'পল্লবী থানা', en: 'Pallabi Thana' },
  { areaKey: 'Mohammadpur', bn: 'মোহাম্মদপুর থানা', en: 'Mohammadpur Thana' },
  { areaKey: 'Badda', bn: 'বাড্ডা থানা', en: 'Badda Thana' },
  { areaKey: 'Motijheel', bn: 'মতিঝিল থানা', en: 'Motijheel Thana' },
  { areaKey: 'Bashundhara', bn: 'ভাটারা থানা', en: 'Vatara Thana' },
];

export default function HomePage() {
  const navigate = useNavigate();
  const nowMs = useNow(1000);
  const { lang, isBn } = useLanguage();

  const fetchDeals = useCallback(() => getFoods({ sort: 'highest_discount' }), []);
  const dealsState = useAsync(fetchDeals, true);
  const mockEnabled = isMockMode();

  const allDeals = (dealsState.data ?? []).map((food) => {
    if (!mockEnabled) return food;
    const priced = calculateDynamicPrice(food.originalPrice, food.minPrice, food.closingTime, nowMs);
    if (
      priced.currentPrice === food.currentPrice &&
      priced.actualDiscountPercent === food.discountPercent
    ) {
      return food;
    }
    return {
      ...food,
      currentPrice: priced.currentPrice,
      discountPercent: priced.actualDiscountPercent,
    };
  });
  const bestDeals = [...allDeals]
    .sort((a, b) => {
      const aLive = a.quantity > 0 && new Date(a.closingTime).getTime() > nowMs;
      const bLive = b.quantity > 0 && new Date(b.closingTime).getTime() > nowMs;
      if (aLive !== bLive) return aLive ? -1 : 1;
      return b.discountPercent - a.discountPercent;
    })
    .slice(0, 6);
  const endingSoonDeals = [...allDeals]
    .filter((item) => item.quantity > 0 && new Date(item.closingTime).getTime() > nowMs)
    .sort((a, b) => new Date(a.closingTime).getTime() - new Date(b.closingTime).getTime())
    .slice(0, 8);
  const categoryCounts = allDeals.reduce<Record<string, number>>((acc, item) => {
    acc[item.category] = (acc[item.category] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div className="w-full">
      {/* Full-Screen Edge-to-Edge Hero Carousel with Per-Slide Dialogue */}
      <HeroCarousel />

      <div className="mx-auto max-w-6xl space-y-12 px-4 py-8">
        {/* Verified Dhaka Thana Auto-Scrolling Carousel (Touch/Mouse Friendly) */}
        <section className="ecobite-marquee-group overflow-hidden rounded-2xl border border-slate-200/80 bg-white py-4 shadow-sm">
          <p className="mb-3 flex items-center gap-1.5 px-5 text-sm font-semibold text-dark-text">
            <MapPin className="h-4 w-4 text-fresh-green" aria-hidden="true" />
            {isBn ? 'থানা অনুযায়ী খুঁজুন' : 'Browse by Verified Dhaka Thana'}
          </p>
          <div className="scrollbar-none overflow-x-auto">
            <div className="ecobite-marquee-track ecobite-marquee-rtl flex w-max gap-2.5 px-5">
              {[...THANAS, ...THANAS].map((thana, idx) => (
                <Link
                  key={`${thana.areaKey}-${idx}`}
                  to={`/marketplace?area=${encodeURIComponent(thana.areaKey)}`}
                  className="inline-flex min-h-[38px] shrink-0 items-center rounded-full border border-slate-200 bg-soft-bg px-4 py-1.5 text-xs font-semibold text-dark-text transition hover:border-fresh-green hover:bg-fresh-green/10 hover:text-primary-green"
                >
                  {isBn ? thana.bn : thana.en}
                </Link>
              ))}
            </div>
          </div>
        </section>

      {/* Ending Soon Horizontal Rail Carousel */}
      {!dealsState.isLoading && !dealsState.error && endingSoonDeals.length > 0 && (
        <FoodRailCarousel foods={endingSoonDeals} nowMs={nowMs} />
      )}

      {/* Today's Best Deals */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-dark-text">
              {isBn ? 'আজকের সেরা ডিল' : "Today's Best Deals"}
            </h2>
            <p className="text-sm text-dark-text/70">
              {isBn
                ? 'এই মুহূর্তের সর্বোচ্চ ছাড় অনুযায়ী সাজানো লাইভ ডায়নামিক অফার।'
                : 'Live dynamic discounts sorted by highest savings right now.'}
            </p>
          </div>
          <Link
            to="/marketplace?sort=highest_discount"
            className="inline-flex min-h-[40px] items-center gap-1 text-sm font-semibold text-primary-green hover:underline"
          >
            <span>{isBn ? 'সব ডিল দেখুন' : 'View all deals'}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {dealsState.isLoading ? (
          <LoadingSkeleton variant="grid" count={3} />
        ) : dealsState.error ? (
          <ErrorState
            message={dealsState.error}
            onRetry={() => {
              void dealsState.execute();
            }}
          />
        ) : bestDeals.length === 0 ? (
          <EmptyState
            title={isBn ? 'এই মুহূর্তে কোনো ডিল নেই' : 'No surplus deals available right now'}
            description={
              isBn
                ? 'রেস্তোরাঁ বন্ধের সময়ের কাছাকাছি আবার দেখুন বা সম্পূর্ণ মার্কেটপ্লেস দেখুন।'
                : 'Check back closer to restaurant closing hours or explore the full marketplace.'
            }
            actionLabel={isBn ? 'মার্কেটপ্লেস খুলুন' : 'Open Marketplace'}
            onAction={() => {
              navigate('/marketplace');
            }}
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {bestDeals.map((food) => (
              <FoodCard
                key={food.id}
                food={{
                  id: food.id,
                  name: food.name,
                  nameBn: food.nameBn,
                  category: food.category,
                  restaurantId: food.restaurantId,
                  restaurantName: food.restaurantName,
                  area: food.area,
                  imageUrl: food.imageUrl,
                  originalPrice: food.originalPrice,
                  minPrice: food.minPrice,
                  currentPrice: food.currentPrice,
                  quantityLeft: food.quantity,
                  closingTime: food.closingTime,
                  isSurpriseBag: food.isSurpriseBag,
                }}
                nowMs={nowMs}
                to={`/foods/${food.id}`}
              />
            ))}
          </div>
        )}
      </section>

      {/* Unique Mid-Page Discount Spotlight Banner (Shown After Scrolling Food Deals) */}
      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-[#0C3B2E] via-[#0E513F] to-[#0A261E] p-6 text-white shadow-xl sm:p-10">
        <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-12">
          <div className="space-y-4 md:col-span-7">
            <span className="inline-flex items-center rounded-full bg-amber-400/20 px-3.5 py-1 text-xs font-bold text-amber-300 ring-1 ring-amber-400/40">
              {isBn ? 'দারুণ অফার · প্রতিদিনের সেভিংস' : 'Special Offer · Daily Savings'}
            </span>
            <h2 className="font-display-serif text-3xl font-bold leading-tight sm:text-4xl">
              {isBn ? (
                <>
                  সন্ধ্যার পর পছন্দের খাবারে{' '}
                  <span className="text-amber-400">সর্বোচ্চ 60%</span> পর্যন্ত ছাড়!
                </>
              ) : (
                <>
                  Save up to <span className="text-amber-400">60% OFF</span> on fresh evening meals!
                </>
              )}
            </h2>
            <p className="max-w-lg text-sm leading-relaxed text-emerald-50/85 sm:text-base">
              {isBn
                ? 'দোকান বন্ধের সময় যত কাছে আসে, খাবারের দাম ততই কমে। অনলাইনে কোনো অগ্রিম পেমেন্ট নেই—সরাসরি দোকানে গিয়ে নগদ দিন।'
                : 'Prices drop automatically as closing time approaches. No online prepayment—just reserve and pay cash at pickup.'}
            </p>
            <Link
              to="/marketplace?sort=highest_discount"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-amber-400 px-6 py-2.5 text-sm font-bold text-slate-950 shadow-md transition hover:bg-amber-300"
            >
              <span>{isBn ? 'সেরা ছাড়গুলো দেখুন' : 'Explore Big Discounts'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="relative flex justify-center md:col-span-5 md:justify-end">
            <div className="relative w-full max-w-xs overflow-hidden rounded-2xl border border-white/20 shadow-2xl">
              <img
                src="/images/foods/rice-biryani-1.jpg"
                alt={isBn ? 'সর্বোচ্চ ৬০% ছাড়ের খাবার' : 'Up to 60% off surplus meal'}
                className="aspect-[4/3] w-full object-cover"
              />
              <div className="absolute right-3 bottom-3 rounded-xl bg-amber-400 px-3.5 py-2 text-center text-slate-950 shadow-lg">
                <p className="text-2xl font-extrabold leading-none tabular-nums">
                  60%
                </p>
                <p className="mt-0.5 text-[10px] font-bold uppercase">
                  {isBn ? 'পর্যন্ত ছাড়' : 'MAX OFF'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="space-y-4">
        <h2 className="text-2xl font-bold text-dark-text">
          {isBn ? 'ক্যাটাগরি অনুযায়ী দেখুন' : 'Browse by Category'}
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {CATEGORIES.map((category) => {
            const Icon = CATEGORY_ICON[category];
            const count = categoryCounts[category] ?? 0;
            return (
              <Link
                key={category}
                to={`/marketplace?category=${encodeURIComponent(category)}`}
                className="flex flex-col items-center justify-center gap-2 rounded-xl border border-slate-200/80 bg-white p-4 text-center shadow-xs transition hover:-translate-y-0.5 hover:border-fresh-green/60 hover:shadow-sm"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-fresh-green/10 text-primary-green">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="text-sm font-semibold text-dark-text">
                  {translateCategory(category, lang)}
                </span>
                {count > 0 && (
                  <span className="text-[11px] font-medium text-dark-text/60">
                    {isBn
                      ? `${formatDigits(count, lang)}টি খাবার`
                      : `${String(count)} ${count === 1 ? 'meal' : 'meals'}`}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </section>

      {/* Alternating RTL / LTR Category Photo Carousels */}
      {!dealsState.isLoading && !dealsState.error && allDeals.length > 0 && (
        <CategoryMarqueeSection foods={allDeals} nowMs={nowMs} />
      )}

      {/* Partner Restaurants Strip */}
      {!dealsState.isLoading && !dealsState.error && allDeals.length > 0 && (
        <PartnerStrip foods={allDeals} />
      )}

      {/* 2-Row Alternating Reviews Marquee (Customer, Donor & NGO) */}
      <ReviewsMarqueeSection />

      {/* 3-Step How EcoBite Works */}
      <section className="space-y-5">
        <h2 className="text-2xl font-bold text-dark-text">
          {isBn ? 'EcoBite কীভাবে কাজ করে' : 'How EcoBite Works'}
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-fresh-green/10 text-sm font-bold text-primary-green">
              <Clock className="h-4 w-4" aria-hidden="true" />
            </span>
            <h3 className="mt-3 text-lg font-bold text-dark-text">
              {isBn ? '১. লাইভ দাম কমা দেখুন' : '1. Watch Live Tiers Drop'}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-dark-text/75">
              {isBn
                ? 'রেস্তোরাঁ বন্ধের সময় যত এগিয়ে আসে, দাম স্বয়ংক্রিয়ভাবে ২০% থেকে ৬০% পর্যন্ত কমে যায়।'
                : 'Restaurants list closing-time surplus. Prices step down automatically from 20% up to 60% off as closing approaches.'}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-fresh-green/10 text-sm font-bold text-primary-green">
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            </span>
            <h3 className="mt-3 text-lg font-bold text-dark-text">
              {isBn ? '২. রিজার্ভ করুন ও কোড পান' : '2. Reserve & Get Code'}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-dark-text/75">
              {isBn
                ? 'বর্তমান দামে খাবার লক করুন এবং সাথে সাথে ৬ সংখ্যার পিকআপ কোড পান। কোনো অগ্রিম পেমেন্ট নেই।'
                : 'Lock in your meal snapshot price and receive a unique 6-digit pickup code. No online prepayment required.'}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-fresh-green/10 text-sm font-bold text-primary-green">
              <HeartHandshake className="h-4 w-4" aria-hidden="true" />
            </span>
            <h3 className="mt-3 text-lg font-bold text-dark-text">
              {isBn ? '৩. নগদ পিকআপ বা এনজিও দান' : '3. Cash Pickup or NGO Aid'}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-dark-text/75">
              {isBn
                ? 'দোকান বন্ধের আগে নগদ টাকায় খাবার নিন; অবিক্রীত খাবার এলাকার যাচাইকৃত এনজিওতে দান করা হয়।'
                : 'Pay cash at the counter before closing, while unreserved surplus can be donated to verified NGOs in the same area.'}
            </p>
          </div>
        </div>
      </section>
      </div>
    </div>
  );
}
