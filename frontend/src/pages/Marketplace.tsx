import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { FoodCard } from '../components/FoodCard';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { useNow } from '../hooks/useNow';
import { getFoods } from '../services/foods';
import { isMockMode } from '../services/auth';
import { AREAS, CATEGORIES, FoodFilterParams, FoodItem } from '../types';
import { calculateDynamicPrice } from '../utils/pricing';

type SortOption = NonNullable<FoodFilterParams['sort']>;
const ITEMS_PER_PAGE = 12;

export default function MarketplacePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const nowMs = useNow(1000);
  const mockEnabled = isMockMode();

  const area = searchParams.get('area') ?? 'All Areas';
  const category = searchParams.get('category') ?? 'All Categories';
  const search = searchParams.get('search') ?? '';
  const sortParam = searchParams.get('sort');
  const sort: SortOption =
    sortParam === 'lowest_price' || sortParam === 'closing_soon'
      ? sortParam
      : 'highest_discount';
  const pageParam = Number.parseInt(searchParams.get('page') ?? '1', 10);
  const currentPage = Number.isNaN(pageParam) || pageParam < 1 ? 1 : pageParam;

  const [searchInput, setSearchInput] = useState(search);
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  const loadFoods = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const list = await getFoods({
        area,
        category,
        search,
        sort,
      });
      setFoods(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load food listings.');
    } finally {
      setIsLoading(false);
    }
  }, [area, category, search, sort]);

  useEffect(() => {
    void loadFoods();
  }, [loadFoods]);

  // Keep visible mock prices in sync with live tier changes on the shared tick.
  const displayedFoods = useMemo(() => {
    if (!mockEnabled) return foods;
    const updated = foods.map((f) => {
      const priced = calculateDynamicPrice(f.originalPrice, f.minPrice, f.closingTime, nowMs);
      if (
        priced.currentPrice === f.currentPrice &&
        priced.actualDiscountPercent === f.discountPercent
      ) {
        return f;
      }
      return {
        ...f,
        currentPrice: priced.currentPrice,
        discountPercent: priced.actualDiscountPercent,
      };
    });

    if (sort === 'lowest_price') {
      return [...updated].sort((a, b) => a.currentPrice - b.currentPrice);
    }
    if (sort === 'closing_soon') {
      return [...updated].sort(
        (a, b) => new Date(a.closingTime).getTime() - new Date(b.closingTime).getTime()
      );
    }
    return [...updated].sort((a, b) => b.discountPercent - a.discountPercent);
  }, [foods, mockEnabled, nowMs, sort]);

  const totalPages = Math.max(1, Math.ceil(displayedFoods.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedFoods = displayedFoods.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

  const updateParams = (updates: Record<string, string | null>, resetPage: boolean = true) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, val]) => {
      if (!val || val === 'All Areas' || val === 'All Categories') {
        next.delete(key);
      } else {
        next.set(key, val);
      }
    });
    if (resetPage) {
      next.delete('page');
    }
    setSearchParams(next);
  };

  const resetFilters = () => {
    setSearchInput('');
    setSearchParams({});
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateParams({ search: searchInput.trim() || null });
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-dark-text sm:text-3xl">Surplus Food Marketplace</h1>
          <p className="text-sm text-dark-text/70">
            {displayedFoods.length} listing{displayedFoods.length === 1 ? '' : 's'} matching your filters
          </p>
        </div>

        <form onSubmit={handleSearchSubmit} className="flex w-full gap-2 sm:w-auto">
          <div className="relative flex-1 sm:w-72">
            <label htmlFor="marketplace-search" className="sr-only">
              Search meals or restaurants
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-dark-text/50"
              aria-hidden="true"
            />
            <input
              id="marketplace-search"
              type="search"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
              }}
              placeholder="Search meal, restaurant, or area..."
              className="h-11 w-full rounded-lg border border-slate-200 bg-white pr-3 pl-9 text-sm text-dark-text"
            />
          </div>
          <button
            type="submit"
            className="min-h-[44px] rounded-lg bg-primary-green px-4 text-sm font-semibold text-white transition hover:bg-primary-green/90"
          >
            Search
          </button>
        </form>
      </div>

      {/* Quick Category Chips */}
      <div
        aria-label="Quick category filter"
        className="flex flex-wrap items-center gap-2"
      >
        <button
          type="button"
          onClick={() => {
            updateParams({ category: null });
          }}
          className={`min-h-[36px] rounded-full border px-3.5 text-xs font-semibold transition ${
            category === 'All Categories'
              ? 'border-primary-green bg-primary-green text-white'
              : 'border-slate-200 bg-white text-dark-text hover:border-fresh-green'
          }`}
        >
          All Categories
        </button>
        {CATEGORIES.map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => {
                updateParams({ category: active ? null : cat });
              }}
              className={`min-h-[36px] rounded-full border px-3.5 text-xs font-semibold transition ${
                active
                  ? 'border-primary-green bg-primary-green text-white'
                  : 'border-slate-200 bg-white text-dark-text hover:border-fresh-green'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Filter Bar */}
      <section
        aria-label="Filter listings"
        className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-xs"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="filter-area" className="mb-1 block text-xs font-semibold text-dark-text/75">
              Area
            </label>
            <select
              id="filter-area"
              value={area}
              onChange={(e) => {
                updateParams({ area: e.target.value });
              }}
              className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-dark-text"
            >
              <option value="All Areas">All Areas</option>
              {AREAS.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-category"
              className="mb-1 block text-xs font-semibold text-dark-text/75"
            >
              Category
            </label>
            <select
              id="filter-category"
              value={category}
              onChange={(e) => {
                updateParams({ category: e.target.value });
              }}
              className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-dark-text"
            >
              <option value="All Categories">All Categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-sort" className="mb-1 block text-xs font-semibold text-dark-text/75">
              Sort By
            </label>
            <select
              id="filter-sort"
              value={sort}
              onChange={(e) => {
                updateParams({ sort: e.target.value });
              }}
              className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-dark-text"
            >
              <option value="highest_discount">Highest Discount</option>
              <option value="lowest_price">Lowest Price</option>
              <option value="closing_soon">Closing Soon</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-soft-bg px-4 text-sm font-semibold text-dark-text transition hover:bg-slate-100"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reset Filters</span>
            </button>
          </div>
        </div>

        {(area !== 'All Areas' || category !== 'All Categories' || search) && (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-xs text-dark-text/75">
            <SlidersHorizontal className="h-3.5 w-3.5 text-primary-green" aria-hidden="true" />
            <span>Active filters:</span>
            {area !== 'All Areas' && (
              <span className="rounded-full bg-fresh-green/10 px-2.5 py-0.5 font-semibold text-primary-green">
                Area: {area}
              </span>
            )}
            {category !== 'All Categories' && (
              <span className="rounded-full bg-fresh-green/10 px-2.5 py-0.5 font-semibold text-primary-green">
                Category: {category}
              </span>
            )}
            {search && (
              <span className="rounded-full bg-fresh-green/10 px-2.5 py-0.5 font-semibold text-primary-green">
                Search: &ldquo;{search}&rdquo;
              </span>
            )}
          </div>
        )}
      </section>

      {/* Grid */}
      {isLoading ? (
        <LoadingSkeleton variant="grid" count={6} />
      ) : error ? (
        <ErrorState
          message={error}
          onRetry={() => {
            void loadFoods();
          }}
        />
      ) : displayedFoods.length === 0 ? (
        <EmptyState
          title="No matching food listings found"
          description="Try selecting All Areas, clearing your search, or checking another category."
          actionLabel="Reset Filters"
          onAction={resetFilters}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {paginatedFoods.map((food) => (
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

          {totalPages > 1 && (
            <nav
              aria-label="Marketplace pagination"
              className="flex flex-wrap items-center justify-center gap-3 pt-4"
            >
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => {
                  updateParams({ page: safePage - 1 <= 1 ? null : String(safePage - 1) }, false);
                }}
                className="inline-flex min-h-[42px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-dark-text transition hover:bg-soft-bg disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                <span>Previous</span>
              </button>
              <span className="text-sm font-semibold text-dark-text/80">
                Page {safePage} of {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => {
                  updateParams({ page: String(safePage + 1) }, false);
                }}
                className="inline-flex min-h-[42px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-dark-text transition hover:bg-soft-bg disabled:opacity-40"
              >
                <span>Next</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
