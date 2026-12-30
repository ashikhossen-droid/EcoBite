import { useCallback } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, BadgeCheck, Clock, MapPin, Package, Store, Utensils } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { FoodCard } from '../components/FoodCard';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { useLanguage } from '../context/LanguageContext';
import { useAsync } from '../hooks/useAsync';
import { useNow } from '../hooks/useNow';
import { isMockMode } from '../services/auth';
import { getFoods } from '../services/foods';
import { formatDigits, translateArea, translateCategory } from '../utils/i18n';
import { calculateDynamicPrice } from '../utils/pricing';

export default function RestaurantProfilePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { lang, isBn } = useLanguage();
  const nowMs = useNow(1000);
  const mockEnabled = isMockMode();

  const fetchAllFoods = useCallback(() => getFoods({ sort: 'highest_discount' }), []);
  const foodsState = useAsync(fetchAllFoods, true);

  if (foodsState.isLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
        <LoadingSkeleton variant="detail" />
      </div>
    );
  }

  if (foodsState.error) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8">
        <ErrorState
          message={foodsState.error}
          onRetry={() => {
            void foodsState.execute();
          }}
        />
      </div>
    );
  }

  const allFoods = foodsState.data ?? [];
  const restaurantFoods = allFoods
    .filter((f) => f.restaurantId === id)
    .map((f) => {
      if (!mockEnabled) return f;
      const priced = calculateDynamicPrice(f.originalPrice, f.minPrice, f.closingTime, nowMs);
      return {
        ...f,
        currentPrice: priced.currentPrice,
        discountPercent: priced.actualDiscountPercent,
      };
    });

  if (restaurantFoods.length === 0) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 px-4 py-8">
        <Link
          to="/marketplace"
          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-primary-green hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{isBn ? 'মার্কেটপ্লেসে ফিরুন' : 'Back to Marketplace'}</span>
        </Link>
        <EmptyState
          title={isBn ? 'রেস্তোরাঁর কোনো সক্রিয় খাবার নেই' : 'No active meals for this kitchen'}
          description={
            isBn
              ? 'এই মুহূর্তে এই রেস্তোরাঁর কোনো উদ্বৃত্ত খাবার তালিকাভুক্ত নেই।'
              : 'This restaurant currently has no active closing-time surplus listings.'
          }
          actionLabel={isBn ? 'সব খাবার দেখুন' : 'Browse All Meals'}
          onAction={() => {
            navigate('/marketplace');
          }}
        />
      </div>
    );
  }

  const info = restaurantFoods[0];
  const totalPortions = restaurantFoods.reduce((sum, item) => sum + item.quantity, 0);
  const maxDiscount = restaurantFoods.reduce(
    (max, item) => Math.max(max, item.discountPercent),
    0
  );
  const uniqueCategories = Array.from(new Set(restaurantFoods.map((f) => f.category)));

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8">
      <Link
        to="/marketplace"
        className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-primary-green hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>{isBn ? 'মার্কেটপ্লেসে ফিরুন' : 'Back to Marketplace'}</span>
      </Link>

      {/* Storefront Header Card */}
      <section className="overflow-hidden rounded-3xl border border-fresh-green/20 bg-gradient-to-br from-white via-[#F6FAF7] to-[#EAF4ED] p-6 shadow-sm sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-fresh-green/15 px-3 py-1 text-xs font-bold text-primary-green">
                <BadgeCheck className="h-4 w-4 text-fresh-green" aria-hidden="true" />
                {isBn ? 'যাচাইকৃত EcoBite পার্টনার' : 'Verified EcoBite Partner'}
              </span>
              <span className="rounded-full bg-discount-gold px-3 py-1 text-xs font-bold text-primary-green">
                {isBn
                  ? `সর্বোচ্চ ${formatDigits(maxDiscount, lang)}% ছাড়`
                  : `Up to ${String(maxDiscount)}% OFF`}
              </span>
            </div>

            <div className="flex items-start gap-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary-green text-white shadow-xs">
                <Store className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <h1 className="text-2xl font-bold text-dark-text sm:text-3xl">
                  {info.restaurantName}
                </h1>
                <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-dark-text/75">
                  <span className="inline-flex items-center gap-1 font-semibold text-primary-green">
                    <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {translateArea(info.area, lang)}
                  </span>
                  <span>•</span>
                  <span>{info.restaurantAddress}</span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              {uniqueCategories.map((cat) => (
                <span
                  key={cat}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-dark-text"
                >
                  <Utensils className="h-3 w-3 text-fresh-green" aria-hidden="true" />
                  {translateCategory(cat, lang)}
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 rounded-2xl border border-fresh-green/20 bg-white p-4 text-center shadow-xs lg:min-w-[320px]">
            <div>
              <p className="text-xl font-bold text-primary-green sm:text-2xl">
                {formatDigits(restaurantFoods.length, lang)}
              </p>
              <p className="text-[11px] font-medium text-dark-text/70">
                {isBn ? 'লাইভ ডিশ' : 'Active Deals'}
              </p>
            </div>
            <div className="border-x border-slate-200/80">
              <p className="inline-flex items-center justify-center gap-1 text-xl font-bold text-primary-green sm:text-2xl">
                <Package className="h-4 w-4 text-fresh-green" aria-hidden="true" />
                <span>{formatDigits(totalPortions, lang)}</span>
              </p>
              <p className="text-[11px] font-medium text-dark-text/70">
                {isBn ? 'মোট প্যাক বাকি' : 'Units Left'}
              </p>
            </div>
            <div>
              <p className="inline-flex items-center justify-center gap-1 text-xl font-bold text-primary-green sm:text-2xl">
                <Clock className="h-4 w-4 text-discount-gold" aria-hidden="true" />
                <span>{isBn ? 'নগদ' : 'Cash'}</span>
              </p>
              <p className="text-[11px] font-medium text-dark-text/70">
                {isBn ? 'দোকানে পিকআপ' : 'At Pickup'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Active Listings */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-dark-text sm:text-2xl">
          {isBn
            ? `${info.restaurantName}-এর আজকের সব উদ্বৃত্ত খাবার`
            : `Today's Surplus Meals from ${info.restaurantName}`}
        </h2>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {restaurantFoods.map((food) => (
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
      </section>
    </div>
  );
}
