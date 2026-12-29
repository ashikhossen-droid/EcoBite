import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  Clock,
  MapPin,
  Minus,
  Package,
  Plus,
  Store,
  TrendingDown,
} from 'lucide-react';
import { CountdownTimer } from '../components/CountdownTimer';
import { DiscountBadge } from '../components/DiscountBadge';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { ErrorState } from '../components/ErrorState';
import { useAuth } from '../context/AuthContext';
import { useNow } from '../hooks/useNow';
import { ApiServiceError } from '../services/api';
import { isMockMode } from '../services/auth';
import { getFoodById } from '../services/foods';
import { createOrder } from '../services/orders';
import { FoodItem } from '../types';
import { formatBDT, formatDhakaDateTime } from '../utils/format';
import { calculateDynamicPrice } from '../utils/pricing';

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
  { label: 'More than 4 hours left', discount: 0 },
  { label: 'Over 2h, up to 4h left', discount: 20 },
  { label: 'Over 1h, up to 2h left', discount: 35 },
  { label: 'Over 30m, up to 1h left', discount: 50 },
  { label: 'Up to 30m left', discount: 60 },
];

export default function FoodDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const nowMs = useNow(1000);
  const mockEnabled = isMockMode();

  const [food, setFood] = useState<FoodItem | null>(null);
  const [imgSrc, setImgSrc] = useState<string>(LOCAL_DETAIL_PLACEHOLDER);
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
      setImgSrc(item.imageUrl || LOCAL_DETAIL_PLACEHOLDER);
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
          Back to Marketplace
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

  const closingMs = new Date(food.closingTime).getTime();
  const isExpired = Number.isNaN(closingMs) || closingMs <= nowMs;
  const isSoldOut = food.quantity <= 0;
  const isNonCustomer = isAuthenticated && user?.role !== 'CUSTOMER';
  const canReserve = !isExpired && !isSoldOut && !isNonCustomer;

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
      toast.success(`Reserved! Pickup code: ${order.pickupCode ?? 'Ready in dashboard'}`);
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
        Back to Marketplace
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
                src={imgSrc}
                alt={food.name}
                onError={() => {
                  if (imgSrc !== LOCAL_DETAIL_PLACEHOLDER) {
                    setImgSrc(LOCAL_DETAIL_PLACEHOLDER);
                  }
                }}
                className="h-full w-full object-cover"
              />
              <div className="absolute top-4 left-4">
                <DiscountBadge discountPercent={discountPercent} />
              </div>
              <span className="absolute top-4 right-4 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-dark-text shadow-xs">
                {food.category}
              </span>
            </div>

            <div className="space-y-4 p-6">
              <div className="flex flex-wrap items-center gap-2">
                <CountdownTimer closingTime={food.closingTime} nowMs={nowMs} />
                <span className="inline-flex items-center gap-1 rounded-full bg-soft-bg px-3 py-1 text-xs font-semibold text-dark-text">
                  <Package className="h-3.5 w-3.5 text-primary-green" aria-hidden="true" />
                  {isSoldOut ? 'Sold out' : `${String(food.quantity)} portions remaining`}
                </span>
              </div>

              <h1 className="text-2xl font-bold text-dark-text sm:text-3xl">{food.name}</h1>
              {food.description && (
                <p className="text-sm leading-relaxed text-dark-text/80">{food.description}</p>
              )}

              <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 text-sm sm:grid-cols-2">
                <div className="flex items-start gap-2.5">
                  <Store className="mt-0.5 h-4 w-4 shrink-0 text-fresh-green" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-dark-text">{food.restaurantName}</p>
                    <p className="text-dark-text/70">{food.area}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary-green" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-dark-text">Pickup Address</p>
                    <p className="text-dark-text/70">{food.restaurantAddress}</p>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-xl bg-soft-bg px-4 py-3 text-sm text-dark-text">
                <Clock className="h-4 w-4 shrink-0 text-primary-green" aria-hidden="true" />
                <span>
                  Pickup before closing:{' '}
                  <strong>{formatDhakaDateTime(food.closingTime)}</strong> (Asia/Dhaka)
                </span>
              </div>
            </div>
          </div>

          {/* Dynamic Price Breakdown */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-lg font-bold text-dark-text">
                <TrendingDown className="h-5 w-5 text-fresh-green" aria-hidden="true" />
                Dynamic Pricing Schedule
              </h2>
              <span className="text-xs font-semibold text-dark-text/70">
                Floor price: {formatBDT(food.minPrice)}
              </span>
            </div>
            <div className="mt-4 space-y-2">
              {TIER_ROWS.map((row) => {
                const tierPrice = Math.max(
                  food.minPrice,
                  Math.round(food.originalPrice * (1 - row.discount / 100))
                );
                const isActive = livePricing.tierDiscountPercent === row.discount;
                return (
                  <div
                    key={row.label}
                    className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-sm ${
                      isActive
                        ? 'border-fresh-green bg-fresh-green/10 font-semibold text-dark-text'
                        : 'border-slate-100 bg-soft-bg/60 text-dark-text/70'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span>{row.label}</span>
                      {isActive && (
                        <span className="rounded-full bg-primary-green px-2 py-0.5 text-[10px] font-bold text-white">
                          CURRENT TIER
                        </span>
                      )}
                    </span>
                    <span>
                      {row.discount}% off → {formatBDT(tierPrice)}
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
            Current Pickup Price
          </p>
          <div className="mt-1 flex items-baseline gap-2.5">
            <span className="text-3xl font-bold text-primary-green">
              {formatBDT(currentPrice)}
            </span>
            {savings > 0 && (
              <span className="text-base text-dark-text/45 line-through">
                {formatBDT(food.originalPrice)}
              </span>
            )}
          </div>
          {savings > 0 && (
            <p className="mt-1 text-sm font-semibold text-fresh-green">
              Save {formatBDT(savings)} ({discountPercent}% off)
            </p>
          )}

          <div className="mt-5 border-t border-slate-100 pt-5">
            <label
              htmlFor="reserve-qty"
              className="mb-2 block text-sm font-semibold text-dark-text"
            >
              Select Quantity
            </label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Decrease quantity"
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
                type="number"
                min={1}
                max={Math.max(1, food.quantity)}
                disabled={isSoldOut || isExpired}
                value={quantity}
                onChange={(e) => {
                  const parsed = Number.parseInt(e.target.value, 10);
                  if (Number.isNaN(parsed)) return;
                  setQuantity(Math.min(Math.max(1, parsed), Math.max(1, food.quantity)));
                }}
                className="h-11 w-20 rounded-lg border border-slate-200 bg-white text-center text-base font-bold text-dark-text"
              />
              <button
                type="button"
                aria-label="Increase quantity"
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
            <span>Total (Cash on Pickup)</span>
            <span className="text-primary-green">{formatBDT(currentPrice * quantity)}</span>
          </div>

          {isNonCustomer && user && (
            <p className="mt-3 rounded-lg bg-soft-bg px-3 py-2 text-xs font-medium text-dark-text/75">
              Signed in as {user.role}. Switch to a Customer account to reserve meals.
            </p>
          )}

          <button
            type="button"
            disabled={isSoldOut || isExpired || isNonCustomer}
            onClick={handleReserveTrigger}
            className="mt-4 inline-flex min-h-[46px] w-full items-center justify-center rounded-lg bg-primary-green px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-green/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isExpired
              ? 'Listing Expired (00:00:00)'
              : isSoldOut
                ? 'Sold Out'
                : isAuthenticated
                  ? 'Reserve Pickup (Cash on Pickup)'
                  : 'Sign In to Reserve Pickup'}
          </button>

          <p className="mt-2.5 text-center text-xs text-dark-text/65">
            Pay cash at the restaurant counter and show your 6-digit pickup code.
          </p>

          <div className="mt-5 space-y-2 rounded-xl border border-slate-100 bg-soft-bg p-3.5 text-xs text-dark-text/80">
            <p className="font-bold text-primary-green">How Pickup Works</p>
            <ol className="list-inside list-decimal space-y-1">
              <li>Reserve online now (৳0 prepaid)</li>
              <li>Show your 6-digit pickup code at {food.restaurantName}</li>
              <li>Pay {formatBDT(currentPrice * quantity)} cash before {formatDhakaDateTime(food.closingTime)}</li>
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
        title="Confirm Pickup Reservation"
        description={
          <div className="space-y-2">
            <p>
              Reserve <strong>{quantity} × {food.name}</strong> from{' '}
              <strong>{food.restaurantName}</strong>?
            </p>
            <p className="rounded-lg bg-soft-bg px-3 py-2 font-semibold text-primary-green">
              Total due at pickup: {formatBDT(currentPrice * quantity)} (Cash on Pickup)
            </p>
          </div>
        }
        confirmLabel="Confirm Reservation"
      />
    </div>
  );
}
