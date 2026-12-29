import { useCallback, useState } from 'react';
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
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Utensils,
} from 'lucide-react';
import { CategoryMarqueeSection } from '../components/CategoryMarqueeSection';
import { FoodCard } from '../components/FoodCard';
import { FoodRailCarousel } from '../components/FoodRailCarousel';
import { HeroCarousel } from '../components/HeroCarousel';
import { ImpactStoriesCarousel } from '../components/ImpactStoriesCarousel';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { PartnerStrip } from '../components/PartnerStrip';
import { useLanguage } from '../context/LanguageContext';
import { useAsync } from '../hooks/useAsync';
import { useNow } from '../hooks/useNow';
import { getFoods, getPublicStats } from '../services/foods';
import { AREAS, CATEGORIES, FoodCategory } from '../types';
import { formatBDT } from '../utils/format';
import { formatDigits, translateArea, translateCategory } from '../utils/i18n';

const CATEGORY_ICON: Record<FoodCategory, React.ComponentType<{ className?: string }>> = {
  'Rice & Biryani': Utensils,
  Bakery: Croissant,
  'Fast Food': Flame,
  Snacks: Cookie,
  Desserts: Sparkles,
  Beverages: Coffee,
};

export default function HomePage() {
  const navigate = useNavigate();
  const nowMs = useNow(1000);
  const { lang, isBn } = useLanguage();
  const [heroSearch, setHeroSearch] = useState('');

  const fetchDeals = useCallback(() => getFoods({ sort: 'highest_discount' }), []);
  const fetchStats = useCallback(() => getPublicStats(), []);

  const dealsState = useAsync(fetchDeals, true);
  const statsState = useAsync(fetchStats, true);

  const allDeals = dealsState.data ?? [];
  const bestDeals = allDeals.slice(0, 6);
  const endingSoonDeals = [...allDeals]
    .filter((item) => item.quantity > 0 && new Date(item.closingTime).getTime() > nowMs)
    .sort((a, b) => new Date(a.closingTime).getTime() - new Date(b.closingTime).getTime())
    .slice(0, 8);
  const categoryCounts = allDeals.reduce<Record<string, number>>((acc, item) => {
    acc[item.category] = (acc[item.category] ?? 0) + 1;
    return acc;
  }, {});

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = heroSearch.trim();
    navigate(q ? `/marketplace?search=${encodeURIComponent(q)}` : '/marketplace');
  };

  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-8">
      {/* World-Class Editorial Organic Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-fresh-green/20 bg-gradient-to-br from-white via-[#F6FAF7] to-[#E9F3EC] p-6 shadow-sm sm:p-8 lg:p-10">
        <div
          className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-fresh-green/10 blur-2xl"
          aria-hidden="true"
        />
        <div className="relative grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-fresh-green/25 bg-white/90 px-3.5 py-1 text-xs font-bold text-primary-green shadow-xs">
              <span className="h-2 w-2 rounded-full bg-fresh-green" aria-hidden="true" />
              <span>
                {isBn
                  ? 'ঢাকার ৫টি এলাকায় লাইভ ডিল চলছে'
                  : 'Live Surplus Deals Across 5 Dhaka Areas'}
              </span>
            </div>

            <h1 className="text-3xl font-bold leading-[1.18] tracking-tight text-dark-text sm:text-5xl">
              {isBn ? (
                <>
                  খাবার বাঁচান।{' '}
                  <span className="text-primary-green underline decoration-discount-gold decoration-4 underline-offset-4">
                    টাকা বাঁচান।
                  </span>{' '}
                  পৃথিবী বাঁচান।
                </>
              ) : (
                <>
                  Save Food.{' '}
                  <span className="text-primary-green underline decoration-discount-gold decoration-4 underline-offset-4">
                    Save Money.
                  </span>{' '}
                  Save the Planet.
                </>
              )}
            </h1>

            <p className="text-base leading-relaxed text-dark-text/80 sm:text-lg">
              {isBn
                ? 'দোকান বন্ধের আগে বিশ্বস্ত রেস্তোরাঁ থেকে ৬০% পর্যন্ত ছাড়ে তাজা খাবার রিজার্ভ করুন ও দোকানে গিয়ে নগদ পরিশোধে সংগ্রহ করুন।'
                : 'Rescue fresh closing-time meals from verified neighborhood kitchens at up to 60% off—zero online prepayment, pay cash at pickup.'}
            </p>

            {/* Interactive Hero Search Bar */}
            <form
              onSubmit={handleHeroSearch}
              className="flex flex-col gap-2 rounded-2xl border border-slate-200/90 bg-white p-2 shadow-xs sm:flex-row sm:items-center"
            >
              <div className="relative flex-1">
                <label htmlFor="hero-search" className="sr-only">
                  {isBn ? 'খাবার বা রেস্তোরাঁ খুঁজুন' : 'Search food or restaurant'}
                </label>
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-dark-text/45"
                  aria-hidden="true"
                />
                <input
                  id="hero-search"
                  type="search"
                  value={heroSearch}
                  onChange={(e) => {
                    setHeroSearch(e.target.value);
                  }}
                  placeholder={
                    isBn
                      ? 'কাচ্চি, বার্গার, বেকারি বা এলাকা খুঁজুন...'
                      : 'Search kacchi, bakery, burger, or area...'
                  }
                  className="h-11 w-full rounded-xl bg-transparent pr-3 pl-9 text-sm text-dark-text focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-primary-green px-5 text-sm font-semibold text-white transition hover:bg-primary-green/90"
              >
                <span>{isBn ? 'খুঁজুন' : 'Search Meals'}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>

            {/* Dual CTA + Quick Trust Bar */}
            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/marketplace"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-fresh-green px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-fresh-green/90"
              >
                <span>{isBn ? 'সব ডিল দেখুন' : 'Browse All Deals'}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/register?role=RESTAURANT"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-dark-text transition hover:border-fresh-green hover:bg-soft-bg"
              >
                <Store className="h-4 w-4 text-primary-green" aria-hidden="true" />
                <span>{isBn ? 'রেস্তোরাঁ যুক্ত করুন' : 'Partner Kitchen'}</span>
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-2 rounded-2xl border border-fresh-green/15 bg-white/80 p-3 text-center">
              <div>
                <p className="text-base font-bold text-primary-green sm:text-lg">
                  {formatDigits(allDeals.length > 0 ? allDeals.length : 54, lang)}+
                </p>
                <p className="text-[11px] font-medium text-dark-text/70">
                  {isBn ? 'লাইভ খাবার' : 'Live Meals'}
                </p>
              </div>
              <div className="border-x border-slate-200/80">
                <p className="text-base font-bold text-primary-green sm:text-lg">
                  {isBn ? '৬০% পর্যন্ত' : 'Up to 60%'}
                </p>
                <p className="text-[11px] font-medium text-dark-text/70">
                  {isBn ? 'ডায়নামিক ছাড়' : 'Closing Tiers'}
                </p>
              </div>
              <div>
                <p className="inline-flex items-center justify-center gap-1 text-base font-bold text-primary-green sm:text-lg">
                  <ShieldCheck className="h-4 w-4 text-fresh-green" aria-hidden="true" />
                  <span>{isBn ? 'নগদ' : 'Cash'}</span>
                </p>
                <p className="text-[11px] font-medium text-dark-text/70">
                  {isBn ? 'দোকানে পরিশোধ' : 'At Pickup'}
                </p>
              </div>
            </div>

            <div className="border-t border-fresh-green/15 pt-3">
              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-dark-text/70">
                <MapPin className="h-3.5 w-3.5 text-fresh-green" aria-hidden="true" />
                {isBn ? 'এলাকা অনুযায়ী দ্রুত খুঁজুন:' : 'Quick jump by Dhaka neighborhood:'}
              </p>
              <div className="flex flex-wrap gap-2">
                {AREAS.map((areaName) => (
                  <Link
                    key={areaName}
                    to={`/marketplace?area=${encodeURIComponent(areaName)}`}
                    className="inline-flex min-h-[34px] items-center rounded-full border border-slate-200 bg-white px-3.5 py-1 text-xs font-semibold text-dark-text transition hover:border-fresh-green hover:bg-fresh-green/10 hover:text-primary-green"
                  >
                    {translateArea(areaName, lang)}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <HeroCarousel />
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

      {/* Impact Stats Bento Grid */}
      <section className="rounded-3xl bg-primary-green p-6 text-white shadow-sm sm:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold">
              {isBn ? 'আমাদের সম্মিলিত প্রভাব' : 'Community Impact Bento'}
            </h2>
            <p className="text-sm text-white/80">
              {isBn
                ? 'প্রতিটি রিজার্ভ করা খাবার এবং এনজিও অনুদান খাদ্য অপচয় কমাতে সাহায্য করে।'
                : 'Every reserved meal and NGO donation keeps fresh food out of landfills.'}
            </p>
          </div>
          <Link to="/about" className="text-sm font-semibold text-discount-gold hover:underline">
            {isBn ? 'দাম কীভাবে কমে জানুন' : 'Learn how pricing works'}
          </Link>
        </div>

        {statsState.isLoading ? (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-24 animate-pulse rounded-2xl bg-white/10" />
            ))}
          </div>
        ) : statsState.error || !statsState.data ? (
          <ErrorState
            message={statsState.error ?? 'Could not load impact statistics.'}
            onRetry={() => {
              void statsState.execute();
            }}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Large Featured Bento Card */}
            <div className="flex flex-col justify-between rounded-2xl border border-white/15 bg-white/10 p-5 lg:col-span-5">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-discount-gold px-3 py-1 text-xs font-bold text-primary-green">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  {isBn ? 'মোট খাদ্য অপচয় রোধ' : 'Total Food Rescued'}
                </span>
                <p className="mt-3 text-4xl font-bold sm:text-5xl">
                  {formatDigits(statsState.data.mealsSaved.toLocaleString('en-US'), lang)}
                </p>
                <p className="mt-1 text-sm text-white/80">
                  {isBn
                    ? 'তাজা খাবারের প্যাক নষ্ট হওয়া থেকে বাঁচানো হয়েছে'
                    : 'Fresh meal packs rescued from landfill waste'}
                </p>
              </div>
              <div className="mt-5 space-y-1.5 border-t border-white/15 pt-4">
                <div className="flex justify-between text-xs font-semibold text-white/85">
                  <span>{isBn ? 'পরিবেশ সুরক্ষা CO₂ হ্রাস' : 'Estimated CO₂ Avoided'}</span>
                  <span>
                    {isBn
                      ? `${formatDigits(Math.round(statsState.data.mealsSaved * 2.5).toLocaleString('en-US'), lang)} কেজি`
                      : `${Math.round(statsState.data.mealsSaved * 2.5).toLocaleString('en-US')} kg`}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/15">
                  <div className="h-full w-4/5 rounded-full bg-discount-gold" />
                </div>
              </div>
            </div>

            {/* 4 Bento Sub-Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
              <div className="rounded-2xl border border-white/15 bg-white/10 p-5">
                <p className="text-xs font-semibold text-white/80">
                  {isBn ? 'ক্রেতাদের সাশ্রয়' : 'Customer Savings'}
                </p>
                <p className="mt-1.5 text-3xl font-bold text-discount-gold">
                  {formatBDT(statsState.data.moneySavedBdt, lang)}
                </p>
                <p className="mt-1 text-xs text-white/75">
                  {isBn ? '৬০% পর্যন্ত ডাইনামিক ছাড়ে সাশ্রয়' : 'Saved via dynamic closing-time tiers'}
                </p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 p-5">
                <p className="text-xs font-semibold text-white/80">
                  {isBn ? 'যাচাইকৃত রেস্তোরাঁ' : 'Verified Restaurants'}
                </p>
                <p className="mt-1.5 text-3xl font-bold">
                  {formatDigits(statsState.data.activeRestaurants, lang)}
                </p>
                <p className="mt-1 text-xs text-white/75">
                  {isBn ? 'ঢাকার ৫টি এলাকায় সক্রিয় কিচেন' : 'Active kitchens in 5 Dhaka zones'}
                </p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 p-5">
                <p className="text-xs font-semibold text-white/80">
                  {isBn ? 'সহযোগী এনজিও' : 'Partner NGOs'}
                </p>
                <p className="mt-1.5 text-3xl font-bold">
                  {formatDigits(statsState.data.partnerNgos, lang)}
                </p>
                <p className="mt-1 text-xs text-white/75">
                  {isBn ? 'অবিক্রীত খাবার বিতরণে যুক্ত' : 'Collecting safe unsold leftovers'}
                </p>
              </div>
              <div className="flex flex-col justify-between rounded-2xl border border-white/15 bg-white/10 p-5">
                <p className="text-xs font-semibold text-white/80">
                  {isBn ? 'পেমেন্ট ও নিরাপত্তা' : 'Zero Prepay Model'}
                </p>
                <p className="mt-1.5 text-xl font-bold text-white">
                  {isBn ? 'দোকানে গিয়ে নগদ দিন' : '100% Cash on Pickup'}
                </p>
                <p className="mt-1 text-xs text-white/75">
                  {isBn ? '৬ সংখ্যার কোডে নিরাপদ হ্যান্ডঅফ' : 'Verified by 6-digit counter codes'}
                </p>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Alternating RTL / LTR Live Category Carousels */}
      {!dealsState.isLoading && !dealsState.error && allDeals.length > 0 && (
        <CategoryMarqueeSection foods={allDeals} nowMs={nowMs} />
      )}

      {/* Partner Restaurants Strip */}
      {!dealsState.isLoading && !dealsState.error && allDeals.length > 0 && (
        <PartnerStrip foods={allDeals} />
      )}

      {/* Community Impact Stories Carousel */}
      <ImpactStoriesCarousel />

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
  );
}
