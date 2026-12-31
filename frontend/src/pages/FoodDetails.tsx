import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Clock,
  Heart,
  MapPin,
  Minus,
  Package,
  Plus,
  ShieldAlert,
  Sparkles,
  Store,
  TrendingDown,
} from 'lucide-react';
import { CountdownTimer } from '../components/CountdownTimer';
import { DiscountBadge } from '../components/DiscountBadge';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { ErrorState } from '../components/ErrorState';
import { useAuth } from '../context/AuthContext';
import { useFavorites } from '../context/FavoritesContext';
import { useLanguage } from '../context/LanguageContext';
import { useNow } from '../hooks/useNow';
import { ApiServiceError } from '../services/api';
import { isMockMode } from '../services/auth';
import { getFoodById } from '../services/foods';
import { createOrder } from '../services/orders';
import { FoodItem } from '../types';
import {
  getFoodDescription,
  getFoodDetailsExtras,
  getFoodTitle,
  translateAllergen,
  translateDietaryTag,
} from '../utils/dishLocalization';
import { formatBDT, formatDhakaDateTime } from '../utils/format';
import { formatDigits, translateArea, translateCategory, translateRole } from '../utils/i18n';
import { calculateDynamicPrice, getNextPriceDrop } from '../utils/pricing';

const LOCAL_DETAIL_PLACEHOLDER =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" fill="none">
      <rect width="640" height="360" fill="#EFF4F1"/>
      <circle cx="320" cy="165" r="64" fill="#DCE7E1"/>
      <path d="M292 165c0-15 13-28 28-28s28 13 28 28-13 28-28 28-28-13-28-28Z" fill="#16A36A" fill-opacity="0.25"/>
      <path d="M306 165h28M320 151v28" stroke="#123C2B" stroke-width="4" stroke-linecap="round"/>
      <text x="320" y="265" text-anchor="middle" fill="#243247" font-family="sans-serif" font-size="18" font-weight="600">EcoBite Surplus Meal</text>
    </svg>`
  );

const TIER_ROWS = [
  { labelEn: 'More than 4 hours left', labelBn: '৪ ঘণ্টার বেশি বাকি থাকলে', discount: 0 },
  { labelEn: 'Over 2h, up to 4h left', labelBn: '২ থেকে ৪ ঘণ্টা বাকি থাকলে', discount: 20 },
  { labelEn: 'Over 1h, up to 2h left', labelBn: '১ থেকে ২ ঘণ্টা বাকি থাকলে', discount: 35 },
  { labelEn: 'Over 30m, up to 1h left', labelBn: '৩০ মি. থেকে ১ ঘণ্টা বাকি থাকলে', discount: 50 },
  { labelEn: 'Up to 30m left', labelBn: '৩০ মিনিট বা কম বাকি থাকলে', discount: 60 },
];

export default function FoodDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { isFavorite, toggleFavorite } = useFavorites();
  const { lang, isBn } = useLanguage();
  const nowMs = useNow(1000);
  const mockEnabled = isMockMode();

  const [food, setFood] = useState<FoodItem | null>(null);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [failedSrcs, setFailedSrcs] = useState<Record<string, boolean>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isReserving, setIsReserving] = useState(false);
  const [priceChangedNotice, setPriceChangedNotice] = useState<string | null>(null);

  const loadFood = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    setError(null);
    try {
      const item = await getFoodById(id);
      setFood(item);
      setGalleryIndex(0);
      setFailedSrcs({});
      setQuantity((prev) => Math.min(Math.max(1, prev), Math.max(1, item.quantity)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load food details.');
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadFood();
  }, [loadFood]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8">
        <LoadingSkeleton variant="detail" />
      </div>
    );
  }

  if (error || !food) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 px-4 py-8">
        <Link
          to="/marketplace"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-green hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {isBn ? 'মার্কেটপ্লেসে ফিরুন' : 'Back to Marketplace'}
        </Link>
        <ErrorState
          message={error ?? 'Listing not found.'}
          onRetry={() => {
            void loadFood();
          }}
        />
      </div>
    );
  }

  const livePricing = mockEnabled
    ? calculateDynamicPrice(food.originalPrice, food.minPrice, food.closingTime, nowMs)
    : {
        tierDiscountPercent: food.discountPercent,
        currentPrice: food.currentPrice,
        actualDiscountPercent: food.discountPercent,
        savings: Math.max(0, food.originalPrice - food.currentPrice),
        reason: '',
      };

  const currentPrice = livePricing.currentPrice;
  const discountPercent = livePricing.actualDiscountPercent;
  const savings = livePricing.savings;

  const displayTitle = getFoodTitle(food, lang);
  const displayDesc = getFoodDescription(food, lang);
  const extras = getFoodDetailsExtras(food);
  const gallery =
    extras.imageGallery.length > 0 ? extras.imageGallery : [LOCAL_DETAIL_PLACEHOLDER];
  const safeGalleryIdx = Math.min(galleryIndex, gallery.length - 1);
  const activePhotoUrl = failedSrcs[gallery[safeGalleryIdx]]
    ? LOCAL_DETAIL_PLACEHOLDER
    : gallery[safeGalleryIdx];
  const fav = isFavorite(food.id);
  const nextDrop = getNextPriceDrop(food.originalPrice, food.minPrice, food.closingTime, nowMs);
  const nextDropMin = nextDrop ? Math.max(1, Math.ceil(nextDrop.msUntilNextDrop / 60000)) : 0;

  const closingMs = new Date(food.closingTime).getTime();
  const isExpired = Number.isNaN(closingMs) || closingMs <= nowMs;
  const isSoldOut = food.quantity <= 0;
  const isNonCustomer = isAuthenticated && user?.role !== 'CUSTOMER';
  const isPriceUnavailable = !mockEnabled && food.priceAvailable === false;
  const canReserve = !isExpired && !isSoldOut && !isNonCustomer && !isPriceUnavailable;

  const handleReserveTrigger = () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/foods/${food.id}` } });
      return;
    }
    if (!canReserve) return;
    setPriceChangedNotice(null);
    setConfirmOpen(true);
  };

  const handleConfirmReserve = async () => {
    if (isReserving) return;
    setIsReserving(true);
    try {
      const order = await createOrder({
        food_id: food.id,
        quantity,
        expected_unit_price: currentPrice,
      });
      setConfirmOpen(false);
      toast.success(
        isBn
          ? `রিজার্ভ সম্পন্ন! পিকআপ কোড: ${order.pickupCode ?? 'ড্যাশবোর্ডে দেখুন'}`
          : `Reserved! Pickup code: ${order.pickupCode ?? 'Ready in dashboard'}`
      );
      navigate('/customer');
    } catch (err) {
      if (err instanceof ApiServiceError && err.status === 409) {
        setConfirmOpen(false);
        setPriceChangedNotice(err.message);
        toast.error(err.message);
        await loadFood();
      } else {
        const message =
          err instanceof ApiServiceError ? err.message : 'Could not complete reservation.';
        toast.error(message);
      }
    } finally {
      setIsReserving(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8">
      <Link
        to="/marketplace"
        className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-primary-green hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {isBn ? 'মার্কেটপ্লেসে ফিরুন' : 'Back to Marketplace'}
      </Link>

      {priceChangedNotice && (
        <div
          role="alert"
          className="rounded-xl border border-discount-gold bg-discount-gold/20 px-4 py-3 text-sm font-semibold text-dark-text"
        >
          {priceChangedNotice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:items-start">
        <div className="space-y-6 lg:col-span-2">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="relative aspect-[16/9] bg-soft-bg">
              <img
                src={activePhotoUrl}
                alt={displayTitle}
                onError={() => {
                  const currentUrl = gallery[safeGalleryIdx];
                  if (currentUrl && !failedSrcs[currentUrl]) {
                    setFailedSrcs((prev) => ({ ...prev, [currentUrl]: true }));
                  }
                }}
                className="h-full w-full object-cover"
              />
              <div className="absolute top-3.5 left-3.5 flex flex-wrap gap-2">
                <DiscountBadge discountPercent={discountPercent} />
              </div>

              {extras.isSurpriseBag && (
                <div className="absolute bottom-3 left-3.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary-green/95 px-3 py-1 text-xs font-semibold text-white shadow-sm">
                    <Sparkles className="h-3.5 w-3.5 text-discount-gold" aria-hidden="true" />
                    {isBn ? 'সারপ্রাইজ বক্স' : 'Surprise Box'}
                  </span>
                </div>
              )}

              <div className="absolute top-3.5 right-3.5 flex items-center gap-1.5">
                <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-dark-text shadow-xs">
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
                        ? 'পছন্দ থেকে সরান'
                        : 'Remove from favorites'
                      : isBn
                        ? 'পছন্দে যোগ করুন'
                        : 'Save to favorites'
                  }
                  aria-pressed={fav}
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-full shadow-xs transition ${
                    fav
                      ? 'bg-red-500 text-white hover:bg-red-600'
                      : 'bg-white/95 text-dark-text hover:text-red-500'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${fav ? 'fill-current' : ''}`} aria-hidden="true" />
                </button>
              </div>

              {gallery.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setGalleryIndex((prev) => (prev - 1 + gallery.length) % gallery.length);
                    }}
                    aria-label={isBn ? 'আগের ছবি' : 'Previous photo'}
                    className="absolute top-1/2 left-3 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white transition hover:bg-black/75"
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setGalleryIndex((prev) => (prev + 1) % gallery.length);
                    }}
                    aria-label={isBn ? 'পরের ছবি' : 'Next photo'}
                    className="absolute top-1/2 right-3 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white transition hover:bg-black/75"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>

            {gallery.length > 1 && (
              <div className="flex items-center gap-2 border-b border-slate-100 bg-soft-bg/60 px-4 py-2.5">
                {gallery.map((thumbUrl, idx) => (
                  <button
                    key={`${thumbUrl}-${String(idx)}`}
                    type="button"
                    onClick={() => {
                      setGalleryIndex(idx);
                    }}
                    aria-label={
                      isBn
                        ? `ছবি ${formatDigits(idx + 1, lang)}`
                        : `View photo ${String(idx + 1)}`
                    }
                    className={`h-14 w-20 overflow-hidden rounded-lg border-2 transition ${
                      idx === safeGalleryIdx
                        ? 'border-primary-green ring-2 ring-fresh-green/30'
                        : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={failedSrcs[thumbUrl] ? LOCAL_DETAIL_PLACEHOLDER : thumbUrl}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            <div className="space-y-4 p-6">
              <div className="flex flex-wrap items-center gap-2">
                <CountdownTimer closingTime={food.closingTime} nowMs={nowMs} />
                <span className="inline-flex items-center gap-1 rounded-full bg-soft-bg px-3 py-1 text-xs font-semibold text-dark-text">
                  <Package className="h-3.5 w-3.5 text-primary-green" aria-hidden="true" />
                  {isSoldOut
                    ? isBn
                      ? 'স্টক শেষ'
                      : 'Sold out'
                    : isBn
                      ? `${formatDigits(food.quantity, lang)}টি ইউনিট বাকি`
                      : `${String(food.quantity)} portions remaining`}
                </span>
                {extras.dietaryTags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-fresh-green/10 px-2.5 py-1 text-xs font-semibold text-primary-green"
                  >
                    {translateDietaryTag(tag, lang)}
                  </span>
                ))}
              </div>

              <h1 className="text-2xl font-bold text-dark-text sm:text-3xl">{displayTitle}</h1>
              {displayDesc && (
                <p className="text-sm leading-relaxed text-dark-text/80">{displayDesc}</p>
              )}

              {nextDrop && !isSoldOut && !isExpired && (
                <div className="flex items-start gap-2 rounded-xl border border-discount-gold/60 bg-discount-gold/15 px-4 py-3 text-xs font-semibold text-dark-text sm:text-sm">
                  <TrendingDown
                    className="mt-0.5 h-4 w-4 shrink-0 text-primary-green"
                    aria-hidden="true"
                  />
                  <span>
                    {isBn
                      ? `পরবর্তী দাম কমার ধাপ: আর ${formatDigits(nextDropMin, lang)} মিনিট পর দাম ${formatBDT(nextDrop.nextPrice, lang)} হবে (${formatDigits(nextDrop.nextTierDiscountPercent, lang)}% ছাড়)—তবে স্টক (${formatDigits(food.quantity, lang)}টি) শেষ হয়ে যেতে পারে!`
                      : `Next price drop: ${formatBDT(nextDrop.nextPrice, lang)} (${String(nextDrop.nextTierDiscountPercent)}% tier) in ${String(nextDropMin)} min — reserve early if stock (${String(food.quantity)} left) is running low!`}
                  </span>
                </div>
              )}

              {extras.allergens.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200/80 bg-soft-bg px-3.5 py-2.5 text-xs text-dark-text">
                  <span className="inline-flex items-center gap-1 font-bold text-dark-text/85">
                    <ShieldAlert className="h-4 w-4 text-discount-gold" aria-hidden="true" />
                    {isBn ? 'অ্যালার্জেন সতর্কতা:' : 'Allergens:'}
                  </span>
                  {extras.allergens.map((alg) => (
                    <span
                      key={alg}
                      className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 font-semibold"
                    >
                      {translateAllergen(alg, lang)}
                    </span>
                  ))}
                  <Link
                    to="/support#food-safety"
                    className="ml-auto text-[11px] font-bold text-primary-green hover:underline"
                  >
                    {isBn ? 'খাদ্য নিরাপত্তা গাইড →' : 'Food Safety Guide →'}
                  </Link>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 text-sm sm:grid-cols-2">
                <div className="flex items-start gap-2.5">
                  <Store className="mt-0.5 h-4 w-4 shrink-0 text-fresh-green" aria-hidden="true" />
                  <div>
                    <Link
                      to={`/restaurants/${food.restaurantId}`}
                      className="font-semibold text-primary-green hover:underline"
                    >
                      {food.restaurantName}
                    </Link>
                    <p className="text-dark-text/70">{translateArea(food.area, lang)}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary-green" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-dark-text">
                      {isBn ? 'পিকআপ ঠিকানা' : 'Pickup Address'}
                    </p>
                    <p className="text-dark-text/70">{food.restaurantAddress}</p>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-xl bg-soft-bg px-4 py-3 text-sm text-dark-text">
                <Clock className="h-4 w-4 shrink-0 text-primary-green" aria-hidden="true" />
                <span>
                  {isBn ? 'বন্ধের আগে সংগ্রহ করুন: ' : 'Pickup before closing: '}
                  <strong>{formatDhakaDateTime(food.closingTime, lang)}</strong> (Asia/Dhaka)
                </span>
              </div>
            </div>
          </div>

          {/* Dynamic Price Breakdown */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-lg font-bold text-dark-text">
                <TrendingDown className="h-5 w-5 text-fresh-green" aria-hidden="true" />
                {isBn ? 'সময়ের সাথে দাম কমার ধাপ' : 'Dynamic Pricing Schedule'}
              </h2>
              <span className="text-xs font-semibold text-dark-text/70">
                {isBn
                  ? `সর্বনিম্ন: ${formatBDT(food.minPrice, lang)}`
                  : `Floor price: ${formatBDT(food.minPrice, lang)}`}
              </span>
            </div>
            <div className="mt-4 space-y-2">
              {!mockEnabled && food.priceSchedule && food.priceSchedule.length > 0
                ? food.priceSchedule.map((step, idx) => {
                    const isActive = idx === 0;
                    return (
                      <div
                        key={`${step.at}-${String(idx)}`}
                        className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-sm ${
                          isActive
                            ? 'border-fresh-green bg-fresh-green/10 font-semibold text-dark-text'
                            : 'border-slate-100 bg-soft-bg/60 text-dark-text/70'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span>{formatDhakaDateTime(step.at, lang)}</span>
                          {isActive && (
                            <span className="rounded-full bg-primary-green px-2 py-0.5 text-[10px] font-bold text-white">
                              {isBn ? 'বর্তমান ধাপ' : 'CURRENT TIER'}
                            </span>
                          )}
                        </span>
                        <span>
                          {isBn
                            ? `${formatDigits(step.discount, lang)}% ছাড় → ${formatBDT(step.price, lang)}`
                            : `${String(step.discount)}% off → ${formatBDT(step.price, lang)}`}
                        </span>
                      </div>
                    );
                  })
                : TIER_ROWS.map((row) => {
                    const tierPrice = Math.max(
                      food.minPrice,
                      Math.round(food.originalPrice * (1 - row.discount / 100))
                    );
                    const isActive = livePricing.tierDiscountPercent === row.discount;
                    return (
                      <div
                        key={row.labelEn}
                        className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-sm ${
                          isActive
                            ? 'border-fresh-green bg-fresh-green/10 font-semibold text-dark-text'
                            : 'border-slate-100 bg-soft-bg/60 text-dark-text/70'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span>{isBn ? row.labelBn : row.labelEn}</span>
                          {isActive && (
                            <span className="rounded-full bg-primary-green px-2 py-0.5 text-[10px] font-bold text-white">
                              {isBn ? 'বর্তমান ধাপ' : 'CURRENT TIER'}
                            </span>
                          )}
                        </span>
                        <span>
                          {isBn
                            ? `${formatDigits(row.discount, lang)}% ছাড় → ${formatBDT(tierPrice, lang)}`
                            : `${String(row.discount)}% off → ${formatBDT(tierPrice, lang)}`}
                        </span>
                      </div>
                    );
                  })}
            </div>
          </div>
        </div>

        {/* Reservation Box */}
        <aside className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:sticky lg:top-24">
          <p className="text-xs font-semibold uppercase tracking-wide text-dark-text/60">
            {isBn ? 'বর্তমান পিকআপ মূল্য' : 'Current Pickup Price'}
          </p>
          <div className="mt-1 flex items-baseline gap-2.5">
            <span className="text-3xl font-bold text-primary-green">
              {formatBDT(currentPrice, lang)}
            </span>
            {savings > 0 && (
              <span className="text-base text-dark-text/45 line-through">
                {formatBDT(food.originalPrice, lang)}
              </span>
            )}
          </div>
          {savings > 0 && (
            <p className="mt-1 text-sm font-semibold text-fresh-green">
              {isBn
                ? `সাশ্রয় ${formatBDT(savings, lang)} (${formatDigits(discountPercent, lang)}% ছাড়)`
                : `Save ${formatBDT(savings, lang)} (${String(discountPercent)}% off)`}
            </p>
          )}

          <div className="mt-5 border-t border-slate-100 pt-5">
            <label
              htmlFor="reserve-qty"
              className="mb-2 block text-sm font-semibold text-dark-text"
            >
              {isBn ? 'পরিমাণ নির্বাচন করুন' : 'Select Quantity'}
            </label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label={isBn ? 'পরিমাণ কমান' : 'Decrease quantity'}
                disabled={quantity <= 1 || isSoldOut || isExpired}
                onClick={() => {
                  setQuantity((q) => Math.max(1, q - 1));
                }}
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 bg-white text-dark-text disabled:opacity-40"
              >
                <Minus className="h-4 w-4" />
              </button>
              <input
                id="reserve-qty"
                type="text"
                inputMode="numeric"
                disabled={isSoldOut || isExpired}
                value={formatDigits(quantity, lang)}
                onChange={(e) => {
                  const ascii = e.target.value.replace(/[০-৯]/g, (d) =>
                    String(['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'].indexOf(d))
                  );
                  const parsed = Number.parseInt(ascii.replace(/\D/g, ''), 10);
                  if (Number.isNaN(parsed)) return;
                  setQuantity(Math.min(Math.max(1, parsed), Math.max(1, food.quantity)));
                }}
                aria-label={isBn ? 'পরিমাণ' : 'Quantity'}
                className="h-11 w-20 rounded-lg border border-slate-200 bg-white text-center text-base font-bold text-dark-text"
              />
              <button
                type="button"
                aria-label={isBn ? 'পরিমাণ বাড়ান' : 'Increase quantity'}
                disabled={quantity >= food.quantity || isSoldOut || isExpired}
                onClick={() => {
                  setQuantity((q) => Math.min(food.quantity, q + 1));
                }}
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 bg-white text-dark-text disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-base font-bold text-dark-text">
            <span>{isBn ? 'মোট (দোকানে নগদ)' : 'Total (Cash on Pickup)'}</span>
            <span className="text-primary-green">{formatBDT(currentPrice * quantity, lang)}</span>
          </div>

          {isNonCustomer && user && (
            <p className="mt-3 rounded-lg bg-soft-bg px-3 py-2 text-xs font-medium text-dark-text/75">
              {isBn
                ? `আপনি ${translateRole(user.role, lang)} হিসেবে লগইন আছেন। খাবার রিজার্ভ করতে ক্রেতা অ্যাকাউন্ট ব্যবহার করুন।`
                : `Signed in as ${user.role}. Switch to a Customer account to reserve meals.`}
            </p>
          )}

          <button
            type="button"
            disabled={isSoldOut || isExpired || isNonCustomer || isPriceUnavailable}
            onClick={handleReserveTrigger}
            className="mt-4 inline-flex min-h-[46px] w-full items-center justify-center rounded-lg bg-primary-green px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-green/90 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-700"
          >
            {isExpired
              ? isBn
                ? 'সময় শেষ (০০:০০:০০)'
                : 'Listing Expired (00:00:00)'
              : isSoldOut
                ? isBn
                  ? 'স্টক শেষ'
                  : 'Sold Out'
                : isPriceUnavailable
                  ? isBn
                    ? 'দাম এখন পাওয়া যাচ্ছে না'
                    : 'Price Unavailable'
                  : isAuthenticated
                    ? isBn
                      ? 'রিজার্ভ করুন (দোকানে গিয়ে নগদ দিন)'
                      : 'Reserve Pickup (Cash on Pickup)'
                    : isBn
                      ? 'রিজার্ভ করতে লগইন করুন'
                      : 'Sign In to Reserve Pickup'}
          </button>

          <p className="mt-2.5 text-center text-xs text-dark-text/65">
            {isBn
              ? 'দোকানে গিয়ে ৬ সংখ্যার পিকআপ কোড দেখিয়ে নগদ পরিশোধ করুন।'
              : 'Pay cash at the restaurant counter and show your 6-digit pickup code.'}
          </p>

          <div className="mt-5 space-y-2 rounded-xl border border-slate-100 bg-soft-bg p-3.5 text-xs text-dark-text/80">
            <p className="font-bold text-primary-green">
              {isBn ? 'কীভাবে সংগ্রহ করবেন' : 'How Pickup Works'}
            </p>
            <ol className="list-inside list-decimal space-y-1">
              <li>
                {isBn ? 'এখন অনলাইনে রিজার্ভ করুন (৳০ অগ্রিম)' : 'Reserve online now (৳0 prepaid)'}
              </li>
              <li>
                {isBn
                  ? `${food.restaurantName}-এ ৬ সংখ্যার কোড দেখান`
                  : `Show your 6-digit pickup code at ${food.restaurantName}`}
              </li>
              <li>
                {isBn
                  ? `${formatDhakaDateTime(food.closingTime, lang)}-এর আগে নগদ ${formatBDT(currentPrice * quantity, lang)} দিন`
                  : `Pay ${formatBDT(currentPrice * quantity, lang)} cash before ${formatDhakaDateTime(food.closingTime, lang)}`}
              </li>
            </ol>
          </div>
        </aside>
      </div>

      <ConfirmDialog
        isOpen={confirmOpen}
        onClose={() => {
          setConfirmOpen(false);
        }}
        onConfirm={() => {
          void handleConfirmReserve();
        }}
        isSubmitting={isReserving}
        title={isBn ? 'পিকআপ রিজার্ভেশন নিশ্চিত করুন' : 'Confirm Pickup Reservation'}
        description={
          <div className="space-y-2">
            <p>
              {isBn ? (
                <>
                  <strong>{food.restaurantName}</strong> থেকে{' '}
                  <strong>
                    {formatDigits(quantity, lang)} × {displayTitle}
                  </strong>{' '}
                  রিজার্ভ করবেন?
                </>
              ) : (
                <>
                  Reserve <strong>{quantity} × {displayTitle}</strong> from{' '}
                  <strong>{food.restaurantName}</strong>?
                </>
              )}
            </p>
            <p className="rounded-lg bg-soft-bg px-3 py-2 font-semibold text-primary-green">
              {isBn
                ? `দোকানে পরিশোধযোগ্য নগদ: ${formatBDT(currentPrice * quantity, lang)}`
                : `Total due at pickup: ${formatBDT(currentPrice * quantity, lang)} (Cash on Pickup)`}
            </p>
          </div>
        }
        confirmLabel={isBn ? 'রিজার্ভ নিশ্চিত করুন' : 'Confirm Reservation'}
      />

      {/* Mobile Sticky Reserve Bar */}
      <div className="fixed inset-x-0 bottom-14 z-30 border-t border-slate-200 bg-white/95 px-4 py-2.5 shadow-lg backdrop-blur-xs md:hidden">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-dark-text/65">
              {isBn
                ? `${formatDigits(quantity, lang)}টি • দোকানে নগদ`
                : `${String(quantity)} × Cash on Pickup`}
            </p>
            <p className="text-lg font-bold text-primary-green">
              {formatBDT(currentPrice * quantity, lang)}
            </p>
          </div>
          <button
            type="button"
            disabled={isSoldOut || isExpired || isNonCustomer || isPriceUnavailable}
            onClick={handleReserveTrigger}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-lg bg-primary-green px-5 text-sm font-semibold text-white transition hover:bg-primary-green/90 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-700"
          >
            {isExpired
              ? isBn
                ? 'সময় শেষ'
                : 'Expired'
              : isSoldOut
                ? isBn
                  ? 'স্টক শেষ'
                  : 'Sold Out'
                : isPriceUnavailable
                  ? isBn
                    ? 'দাম পাওয়া যাচ্ছে না'
                    : 'Unavailable'
                  : isAuthenticated
                    ? isBn
                      ? 'রিজার্ভ করুন'
                      : 'Reserve Now'
                    : isBn
                      ? 'লগইন করে রিজার্ভ'
                      : 'Sign In to Reserve'}
          </button>
        </div>
      </div>
    </div>
  );
}
