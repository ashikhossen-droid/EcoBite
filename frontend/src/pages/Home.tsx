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
  Leaf,
  MapPin,
  ShoppingBag,
  Sparkles,
  Store,
  Utensils,
} from 'lucide-react';
import { FoodCard } from '../components/FoodCard';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { useAsync } from '../hooks/useAsync';
import { useNow } from '../hooks/useNow';
import { getFoods, getPublicStats } from '../services/foods';
import { AREAS, CATEGORIES, FoodCategory } from '../types';
import { formatBDT } from '../utils/format';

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

  const fetchDeals = useCallback(() => getFoods({ sort: 'highest_discount' }), []);
  const fetchStats = useCallback(() => getPublicStats(), []);

  const dealsState = useAsync(fetchDeals, true);
  const statsState = useAsync(fetchStats, true);

  const allDeals = dealsState.data ?? [];
  const bestDeals = allDeals.slice(0, 6);
  const categoryCounts = allDeals.reduce<Record<string, number>>((acc, item) => {
    acc[item.category] = (acc[item.category] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-8">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-10">
        <div className="max-w-3xl space-y-4">
          <span className="inline-flex items-center gap-2 rounded-full bg-fresh-green/10 px-3 py-1 text-xs font-semibold text-primary-green">
            <Leaf className="h-3.5 w-3.5 text-fresh-green" aria-hidden="true" />
            Dhaka Surplus Food Marketplace
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-dark-text sm:text-5xl">
            Save Food. Save Money. Save the Planet.
          </h1>
          <p className="text-base leading-relaxed text-dark-text/75 sm:text-lg">
            Rescue fresh closing-time meals from trusted neighborhood restaurants at up to 60% off
            with Cash on Pickup, while helping direct unsold food to verified local NGOs.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/marketplace"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-primary-green px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-green/90"
            >
              <span>Browse Marketplace</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/register?role=RESTAURANT"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-dark-text transition hover:bg-soft-bg"
            >
              <Store className="h-4 w-4 text-primary-green" aria-hidden="true" />
              <span>Join as a Restaurant</span>
            </Link>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-dark-text/70">
              <MapPin className="h-3.5 w-3.5 text-fresh-green" aria-hidden="true" />
              Quick jump by Dhaka neighborhood:
            </p>
            <div className="flex flex-wrap gap-2">
              {AREAS.map((areaName) => (
                <Link
                  key={areaName}
                  to={`/marketplace?area=${encodeURIComponent(areaName)}`}
                  className="inline-flex min-h-[34px] items-center rounded-full border border-slate-200 bg-soft-bg px-3.5 py-1 text-xs font-semibold text-dark-text transition hover:border-fresh-green hover:bg-fresh-green/10 hover:text-primary-green"
                >
                  {areaName}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Today's Best Deals */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-dark-text">Today&apos;s Best Deals</h2>
            <p className="text-sm text-dark-text/70">
              Live dynamic discounts sorted by highest savings right now.
            </p>
          </div>
          <Link
            to="/marketplace?sort=highest_discount"
            className="inline-flex min-h-[40px] items-center gap-1 text-sm font-semibold text-primary-green hover:underline"
          >
            <span>View all deals</span>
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
            title="No surplus deals available right now"
            description="Check back closer to restaurant closing hours or explore the full marketplace."
            actionLabel="Open Marketplace"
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
                  category: food.category,
                  restaurantName: food.restaurantName,
                  area: food.area,
                  imageUrl: food.imageUrl,
                  originalPrice: food.originalPrice,
                  currentPrice: food.currentPrice,
                  quantityLeft: food.quantity,
                  closingTime: food.closingTime,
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
        <h2 className="text-2xl font-bold text-dark-text">Browse by Category</h2>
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
                <span className="text-sm font-semibold text-dark-text">{category}</span>
                {count > 0 && (
                  <span className="text-[11px] font-medium text-dark-text/60">
                    {count} {count === 1 ? 'meal' : 'meals'}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </section>

      {/* Impact Stats */}
      <section className="rounded-2xl bg-primary-green p-6 text-white shadow-sm sm:p-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold">Community Impact</h2>
            <p className="text-sm text-white/80">
              Every reserved meal and NGO donation keeps fresh food out of landfills.
            </p>
          </div>
          <Link
            to="/about"
            className="text-sm font-semibold text-discount-gold hover:underline"
          >
            Learn how pricing works
          </Link>
        </div>

        {statsState.isLoading ? (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-20 animate-pulse rounded-xl bg-white/10" />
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
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-xl bg-white/10 p-4">
              <p className="text-xs font-medium text-white/80">Meals Saved</p>
              <p className="mt-1 text-2xl font-bold sm:text-3xl">
                {statsState.data.mealsSaved.toLocaleString('en-US')}
              </p>
            </div>
            <div className="rounded-xl bg-white/10 p-4">
              <p className="text-xs font-medium text-white/80">Customer Savings</p>
              <p className="mt-1 text-2xl font-bold sm:text-3xl">
                {formatBDT(statsState.data.moneySavedBdt)}
              </p>
            </div>
            <div className="rounded-xl bg-white/10 p-4">
              <p className="text-xs font-medium text-white/80">Verified Restaurants</p>
              <p className="mt-1 text-2xl font-bold sm:text-3xl">
                {statsState.data.activeRestaurants}
              </p>
            </div>
            <div className="rounded-xl bg-white/10 p-4">
              <p className="text-xs font-medium text-white/80">Partner NGOs</p>
              <p className="mt-1 text-2xl font-bold sm:text-3xl">
                {statsState.data.partnerNgos}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* 3-Step How EcoBite Works */}
      <section className="space-y-5">
        <h2 className="text-2xl font-bold text-dark-text">How EcoBite Works</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-fresh-green/10 text-sm font-bold text-primary-green">
              <Clock className="h-4 w-4" aria-hidden="true" />
            </span>
            <h3 className="mt-3 text-lg font-bold text-dark-text">1. Watch Live Tiers Drop</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-dark-text/75">
              Restaurants list closing-time surplus. Prices step down automatically from 20% up to
              60% off as closing approaches.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-fresh-green/10 text-sm font-bold text-primary-green">
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            </span>
            <h3 className="mt-3 text-lg font-bold text-dark-text">2. Reserve &amp; Get Code</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-dark-text/75">
              Lock in your meal snapshot price and receive a unique 6-digit pickup code. No online
              prepayment required.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-fresh-green/10 text-sm font-bold text-primary-green">
              <HeartHandshake className="h-4 w-4" aria-hidden="true" />
            </span>
            <h3 className="mt-3 text-lg font-bold text-dark-text">3. Cash Pickup or NGO Aid</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-dark-text/75">
              Pay cash at the counter before closing, while unreserved surplus can be donated to
              verified NGOs in the same area.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
