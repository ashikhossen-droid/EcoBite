import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { FoodCard } from '../components/FoodCard';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { useFavorites } from '../context/FavoritesContext';
import { useLanguage } from '../context/LanguageContext';
import { useNow } from '../hooks/useNow';
import { getFoods } from '../services/foods';
import { isMockMode } from '../services/auth';
import { AREAS, CATEGORIES, DietaryTag, FoodFilterParams, FoodItem } from '../types';
import { getFoodDetailsExtras, translateDietaryTag } from '../utils/dishLocalization';
import { formatDigits, getDhakaDateKey, translateArea, translateCategory } from '../utils/i18n';
import { calculateDynamicPrice } from '../utils/pricing';

type SortOption = NonNullable<FoodFilterParams['sort']>;
const ITEMS_PER_PAGE = 12;

const POPULAR_SEARCH_CHIPS = [
  { query: 'Kacchi', labelEn: 'Kacchi', labelBn: 'কাচ্চি' },
  { query: 'Biryani', labelEn: 'Biryani', labelBn: 'বিরিয়ানি' },
  { query: 'Croissant', labelEn: 'Bakery', labelBn: 'বেকারি' },
  { query: 'Burger', labelEn: 'Burger', labelBn: 'বার্গার' },
  { query: 'Roshmalai', labelEn: 'Sweets', labelBn: 'মিষ্টি' },
];

export default function MarketplacePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const nowMs = useNow(1000);
  const mockEnabled = isMockMode();
  const { lang, isBn } = useLanguage();
  const { isFavorite, favoriteIds } = useFavorites();

  const area = searchParams.get('area') ?? 'All Areas';
  const category = searchParams.get('category') ?? 'All Categories';
  const search = searchParams.get('search') ?? '';
  const onlyFavorites = searchParams.get('fav') === '1';
  const onlySurprise = searchParams.get('surprise') === '1';
  const maxPriceParam = searchParams.get('maxPrice');
  const maxPrice = maxPriceParam ? Number.parseInt(maxPriceParam, 10) : null;
  const validMaxPrice = maxPrice && !Number.isNaN(maxPrice) && maxPrice > 0 ? maxPrice : null;
  const dietParam = searchParams.get('diet');
  const dietFilter: DietaryTag | null =
    dietParam === 'halal' || dietParam === 'veg' || dietParam === 'spicy' ? dietParam : null;
  const dayParam = searchParams.get('day');
  const dayFilter: 'today' | 'tomorrow' | 'all' =
    dayParam === 'today' || dayParam === 'tomorrow' ? dayParam : 'all';
  const sortParam = searchParams.get('sort');
  const sort: SortOption =
    sortParam === 'lowest_price' || sortParam === 'closing_soon'
      ? sortParam
      : 'highest_discount';
  const pageParam = Number.parseInt(searchParams.get('page') ?? '1', 10);
  const currentPage = Number.isNaN(pageParam) || pageParam < 1 ? 1 : pageParam;

  const [searchInput, setSearchInput] = useState(search);
  const [filtersOpenMobile, setFiltersOpenMobile] = useState(false);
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

  const displayedFoods = useMemo(() => {
    let base = mockEnabled
      ? foods.map((f) => {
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
        })
      : foods;

    if (onlyFavorites) {
      base = base.filter((f) => isFavorite(f.id));
    }
    if (onlySurprise) {
      base = base.filter(
        (f) => getFoodDetailsExtras(f).isSurpriseBag
      );
    }
    if (validMaxPrice !== null) {
      base = base.filter((f) => f.currentPrice <= validMaxPrice);
    }
    if (dietFilter !== null) {
      base = base.filter((f) => getFoodDetailsExtras(f).dietaryTags.includes(dietFilter));
    }
    if (dayFilter !== 'all') {
      const todayKey = getDhakaDateKey(nowMs);
      const tomorrowKey = getDhakaDateKey(nowMs + 24 * 60 * 60 * 1000);
      base = base.filter((f) => {
        const key = getDhakaDateKey(f.closingTime);
        return dayFilter === 'today' ? key === todayKey : key === tomorrowKey;
      });
    }

    const isLive = (f: FoodItem) => f.quantity > 0 && new Date(f.closingTime).getTime() > nowMs;

    return [...base].sort((a, b) => {
      const aLive = isLive(a);
      const bLive = isLive(b);
      if (aLive !== bLive) return aLive ? -1 : 1;

      if (sort === 'lowest_price') {
        return a.currentPrice - b.currentPrice;
      }
      if (sort === 'closing_soon') {
        return new Date(a.closingTime).getTime() - new Date(b.closingTime).getTime();
      }
      return b.discountPercent - a.discountPercent;
    });
  }, [dayFilter, dietFilter, foods, isFavorite, mockEnabled, nowMs, onlyFavorites, onlySurprise, sort, validMaxPrice]);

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
          <h1 className="text-2xl font-bold text-dark-text sm:text-3xl">
            {isBn ? 'উদ্বৃত্ত খাবারের মার্কেটপ্লেস' : 'Surplus Food Marketplace'}
          </h1>
          <p className="text-sm text-dark-text/70">
            {isLoading
              ? isBn
                ? 'লাইভ খাবার লোড হচ্ছে...'
                : 'Loading surplus meals...'
              : isBn
                ? `মোট ${formatDigits(displayedFoods.length, lang)}টি খাবার পাওয়া গেছে`
                : `${String(displayedFoods.length)} listing${displayedFoods.length === 1 ? '' : 's'} matching your filters`}
          </p>
        </div>

        <form onSubmit={handleSearchSubmit} className="flex w-full gap-2 sm:w-auto">
          <div className="relative flex-1 sm:w-72">
            <label htmlFor="marketplace-search" className="sr-only">
              {isBn ? 'খাবার বা রেস্তোরাঁ খুঁজুন' : 'Search meals or restaurants'}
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
              placeholder={isBn ? 'খাবার, রেস্তোরাঁ বা এলাকা...' : 'Search meal, restaurant, or area...'}
              className="h-11 w-full rounded-lg border border-slate-200 bg-white pr-3 pl-9 text-sm text-dark-text"
            />
          </div>
          <button
            type="submit"
            className="min-h-[44px] rounded-lg bg-primary-green px-4 text-sm font-semibold text-white transition hover:bg-primary-green/90"
          >
            {isBn ? 'খুঁজুন' : 'Search'}
          </button>
        </form>
      </div>

      {/* Popular Keyword + Quick Filter Chips (Single-row scroll on mobile so cards sit above fold) */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <div className="scrollbar-none flex min-w-0 flex-1 flex-nowrap items-center gap-2 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible">
            <span className="shrink-0 text-xs font-semibold text-dark-text/60">
              {isBn ? 'দ্রুত খুঁজুন:' : 'Quick:'}
            </span>
            {POPULAR_SEARCH_CHIPS.map((chip) => {
              const active = search.toLowerCase() === chip.query.toLowerCase();
              return (
                <button
                  key={chip.query}
                  type="button"
                  onClick={() => {
                    updateParams({ search: active ? null : chip.query });
                  }}
                  className={`min-h-[32px] shrink-0 whitespace-nowrap rounded-full border px-3 text-xs font-semibold transition ${
                    active
                      ? 'border-primary-green bg-fresh-green/15 text-primary-green'
                      : 'border-slate-200 bg-white text-dark-text/80 hover:border-fresh-green'
                  }`}
                >
                  {isBn ? chip.labelBn : chip.labelEn}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                updateParams({ surprise: onlySurprise ? null : '1' });
              }}
              className={`inline-flex min-h-[32px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-3 text-xs font-semibold transition ${
                onlySurprise
                  ? 'border-primary-green bg-primary-green text-white'
                  : 'border-slate-200 bg-white text-dark-text hover:border-fresh-green'
              }`}
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              {isBn ? 'সারপ্রাইজ বক্স' : 'Surprise Box'}
            </button>

            <button
              type="button"
              onClick={() => {
                updateParams({ fav: onlyFavorites ? null : '1' });
              }}
              className={`inline-flex min-h-[32px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-3 text-xs font-semibold transition ${
                onlyFavorites
                  ? 'border-red-500 bg-red-500 text-white'
                  : 'border-slate-200 bg-white text-dark-text hover:border-red-300'
              }`}
            >
              <Heart className={`h-3 w-3 ${onlyFavorites ? 'fill-current' : ''}`} aria-hidden="true" />
              {isBn
                ? `পছন্দের (${formatDigits(favoriteIds.length, lang)})`
                : `Favorites (${String(favoriteIds.length)})`}
            </button>

            {[100, 150, 200].map((cap) => {
              const active = validMaxPrice === cap;
              return (
                <button
                  key={cap}
                  type="button"
                  onClick={() => {
                    updateParams({ maxPrice: active ? null : String(cap) });
                  }}
                  aria-pressed={active}
                  className={`min-h-[32px] shrink-0 whitespace-nowrap rounded-full border px-3 text-[13px] font-semibold transition ${
                    active
                      ? 'border-primary-green bg-primary-green text-white shadow-xs'
                      : 'border-slate-200 bg-white text-dark-text hover:border-fresh-green'
                  }`}
                >
                  {isBn ? `৳${formatDigits(cap, lang)}-এর নিচে` : `Under ৳${String(cap)}`}
                </button>
              );
            })}

            {(['halal', 'veg', 'spicy'] as const).map((tag) => {
              const active = dietFilter === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => {
                    updateParams({ diet: active ? null : tag });
                  }}
                  aria-pressed={active}
                  className={`min-h-[32px] shrink-0 whitespace-nowrap rounded-full border px-3 text-xs font-semibold transition ${
                    active
                      ? 'border-fresh-green bg-fresh-green text-white shadow-xs'
                      : 'border-slate-200 bg-white text-dark-text hover:border-fresh-green'
                  }`}
                >
                  {tag === 'halal' && isBn
                    ? 'শুধু হালাল'
                    : tag === 'veg' && isBn
                      ? 'শুধু নিরামিষ'
                      : translateDietaryTag(tag, lang)}
                </button>
              );
            })}

            {(['today', 'tomorrow'] as const).map((windowKey) => {
              const active = dayFilter === windowKey;
              return (
                <button
                  key={windowKey}
                  type="button"
                  onClick={() => {
                    updateParams({ day: active ? null : windowKey });
                  }}
                  aria-pressed={active}
                  className={`min-h-[32px] shrink-0 whitespace-nowrap rounded-full border px-3 text-xs font-semibold transition ${
                    active
                      ? 'border-primary-green bg-primary-green text-white shadow-xs'
                      : 'border-slate-200 bg-white text-dark-text hover:border-fresh-green'
                  }`}
                >
                  {windowKey === 'today'
                    ? isBn
                      ? 'আজকের পিকআপ'
                      : 'Pickup Today'
                    : isBn
                      ? 'আগামীকাল পিকআপ'
                      : 'Pickup Tomorrow'}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              setFiltersOpenMobile((prev) => !prev);
            }}
            className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-dark-text sm:hidden"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-primary-green" aria-hidden="true" />
            {filtersOpenMobile
              ? isBn
                ? 'লুকান'
                : 'Hide'
              : isBn
                ? 'ফিল্টার'
                : 'Filters'}
          </button>
        </div>

        {/* Quick Category Chips (Single-row horizontal rail on mobile) */}
        <div
          aria-label="Quick category filter"
          className="scrollbar-none flex flex-nowrap items-center gap-2 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible"
        >
          <button
            type="button"
            onClick={() => {
              updateParams({ category: null });
            }}
            className={`min-h-[34px] shrink-0 whitespace-nowrap rounded-full border px-3.5 text-xs font-semibold transition ${
              category === 'All Categories'
                ? 'border-primary-green bg-primary-green text-white'
                : 'border-slate-200 bg-white text-dark-text hover:border-fresh-green'
            }`}
          >
            {translateCategory('All Categories', lang)}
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
                className={`min-h-[34px] shrink-0 whitespace-nowrap rounded-full border px-3.5 text-xs font-semibold transition ${
                  active
                    ? 'border-primary-green bg-primary-green text-white'
                    : 'border-slate-200 bg-white text-dark-text hover:border-fresh-green'
                }`}
              >
                {translateCategory(cat, lang)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter Bar */}
      <section
        aria-label="Filter listings"
        className={`${filtersOpenMobile ? 'block' : 'hidden'} rounded-xl border border-slate-200/80 bg-white p-4 shadow-xs sm:block`}
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="filter-area" className="mb-1 block text-xs font-semibold text-dark-text/75">
              {isBn ? 'এলাকা' : 'Area'}
            </label>
            <select
              id="filter-area"
              value={area}
              onChange={(e) => {
                updateParams({ area: e.target.value });
              }}
              className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-dark-text"
            >
              <option value="All Areas">{translateArea('All Areas', lang)}</option>
              {AREAS.map((a) => (
                <option key={a} value={a}>
                  {translateArea(a, lang)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-category"
              className="mb-1 block text-xs font-semibold text-dark-text/75"
            >
              {isBn ? 'ক্যাটাগরি' : 'Category'}
            </label>
            <select
              id="filter-category"
              value={category}
              onChange={(e) => {
                updateParams({ category: e.target.value });
              }}
              className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-dark-text"
            >
              <option value="All Categories">{translateCategory('All Categories', lang)}</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {translateCategory(c, lang)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-sort" className="mb-1 block text-xs font-semibold text-dark-text/75">
              {isBn ? 'সাজান' : 'Sort By'}
            </label>
            <select
              id="filter-sort"
              value={sort}
              onChange={(e) => {
                updateParams({ sort: e.target.value });
              }}
              className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-dark-text"
            >
              <option value="highest_discount">
                {isBn ? 'সর্বোচ্চ ছাড়' : 'Highest Discount'}
              </option>
              <option value="lowest_price">{isBn ? 'সবচেয়ে কম দাম' : 'Lowest Price'}</option>
              <option value="closing_soon">{isBn ? 'শীঘ্রই শেষ' : 'Closing Soon'}</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-soft-bg px-4 text-sm font-semibold text-dark-text transition hover:bg-slate-100"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>{isBn ? 'ফিল্টার রিসেট করুন' : 'Reset Filters'}</span>
            </button>
          </div>
        </div>

        {(area !== 'All Areas' ||
          category !== 'All Categories' ||
          search ||
          onlyFavorites ||
          onlySurprise ||
          validMaxPrice !== null ||
          dietFilter !== null ||
          dayFilter !== 'all') && (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-xs text-dark-text/75">
            <SlidersHorizontal className="h-3.5 w-3.5 text-primary-green" aria-hidden="true" />
            <span>{isBn ? 'সক্রিয় ফিল্টার:' : 'Active filters:'}</span>
            {area !== 'All Areas' && (
              <span className="rounded-full bg-fresh-green/10 px-2.5 py-0.5 font-semibold text-primary-green">
                {isBn ? `এলাকা: ${translateArea(area, lang)}` : `Area: ${area}`}
              </span>
            )}
            {category !== 'All Categories' && (
              <span className="rounded-full bg-fresh-green/10 px-2.5 py-0.5 font-semibold text-primary-green">
                {isBn ? `ক্যাটাগরি: ${translateCategory(category, lang)}` : `Category: ${category}`}
              </span>
            )}
            {search && (
              <span className="rounded-full bg-fresh-green/10 px-2.5 py-0.5 font-semibold text-primary-green">
                {isBn ? `অনুসন্ধান: "${search}"` : `Search: "${search}"`}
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
          title={isBn ? 'কোনো খাবার পাওয়া যায়নি' : 'No matching food listings found'}
          description={
            isBn
              ? 'সব এলাকা নির্বাচন করুন, অনুসন্ধান মুছুন অথবা অন্য ক্যাটাগরি দেখুন।'
              : 'Try selecting All Areas, clearing your search, or checking another category.'
          }
          actionLabel={isBn ? 'ফিল্টার রিসেট করুন' : 'Reset Filters'}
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
                <span>{isBn ? 'আগের পৃষ্ঠা' : 'Previous'}</span>
              </button>
              <span className="text-sm font-semibold text-dark-text/80">
                {isBn
                  ? `পৃষ্ঠা ${formatDigits(safePage, lang)} / ${formatDigits(totalPages, lang)}`
                  : `Page ${String(safePage)} of ${String(totalPages)}`}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => {
                  updateParams({ page: String(safePage + 1) }, false);
                }}
                className="inline-flex min-h-[42px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-dark-text transition hover:bg-soft-bg disabled:opacity-40"
              >
                <span>{isBn ? 'পরের পৃষ্ঠা' : 'Next'}</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </nav>
          )}

          {/* Tell Us Where Callout */}
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-fresh-green/20 bg-white p-5 shadow-xs sm:flex-row sm:items-center">
            <div>
              <h2 className="text-base font-bold text-dark-text">
                {isBn
                  ? 'আপনার এলাকার পছন্দের রেস্তোরাঁ খুঁজে পাচ্ছেন না?'
                  : "Don't see your favorite local bakery or kitchen?"}
              </h2>
              <p className="text-xs text-dark-text/70">
                {isBn
                  ? 'আমাদের জানান কোন এলাকা বা রেস্তোরাঁর খাবার আপনি EcoBite-এ দেখতে চান।'
                  : 'Tell us where you want EcoBite next—we prioritize top-voted shops.'}
              </p>
            </div>
            <Link
              to="/request-store"
              className="inline-flex min-h-[40px] shrink-0 items-center justify-center rounded-xl border border-fresh-green/40 bg-soft-bg px-4 text-xs font-bold text-primary-green transition hover:bg-fresh-green hover:text-white"
            >
              {isBn ? 'নতুন দোকান অনুরোধ করুন →' : 'Request a Restaurant →'}
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
