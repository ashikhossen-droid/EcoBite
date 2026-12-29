import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Award, Check, Copy, Heart, Leaf, MapPin, QrCode, ShoppingBag, Store, XCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useFavorites } from '../../context/FavoritesContext';
import { useLanguage } from '../../context/LanguageContext';
import { useNow } from '../../hooks/useNow';
import { ApiServiceError } from '../../services/api';
import { getFoods } from '../../services/foods';
import { cancelOrder, getMyOrders } from '../../services/orders';
import { FoodItem, Order } from '../../types';
import { getFoodTitle } from '../../utils/dishLocalization';
import { formatBDT, formatDhakaDateTime } from '../../utils/format';
import { formatDigits, translateArea } from '../../utils/i18n';
import { calculateDynamicPrice } from '../../utils/pricing';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { CountdownTimer } from '../../components/CountdownTimer';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { FoodCard } from '../../components/FoodCard';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
import { Modal } from '../../components/Modal';
import { StatusBadge } from '../../components/StatusBadge';

export default function CustomerDashboard() {
  const { user } = useAuth();
  const { favoriteIds } = useFavorites();
  const { lang, isBn } = useLanguage();
  const navigate = useNavigate();
  const nowMs = useNow(1000);

  const [orders, setOrders] = useState<Order[]>([]);
  const [allFoods, setAllFoods] = useState<FoodItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'active' | 'history' | 'favorites'>('active');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);
  const [pickupPassOrder, setPickupPassOrder] = useState<Order | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

  const loadOrders = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [orderList, foodList] = await Promise.all([getMyOrders(), getFoods({})]);
      setOrders(orderList);
      setAllFoods(foodList);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load your orders.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const activeOrders = orders.filter((o) => o.status === 'CONFIRMED');
  const historyOrders = orders.filter((o) => o.status !== 'CONFIRMED');
  const visibleOrders = activeTab === 'active' ? activeOrders : historyOrders;
  const savedFoods = allFoods.filter((f) => favoriteIds.includes(f.id));

  const rescuedMealsCount = orders
    .filter((o) => o.status === 'COMPLETED' || o.status === 'CONFIRMED')
    .reduce((sum, o) => sum + o.quantity, 0);
  const estimatedMoneySaved = orders
    .filter((o) => o.status === 'COMPLETED' || o.status === 'CONFIRMED')
    .reduce((sum, o) => {
      const matched = allFoods.find((f) => f.id === o.foodId);
      const originalUnit = matched ? matched.originalPrice : Math.round(o.unitPriceSnapshot * 1.45);
      return sum + Math.max(0, originalUnit - o.unitPriceSnapshot) * o.quantity;
    }, 0);
  const co2SavedKg = Math.round(rescuedMealsCount * 2.5 * 10) / 10;

  const handleCopyCode = async (order: Order) => {
    if (!order.pickupCode) return;
    try {
      await navigator.clipboard.writeText(order.pickupCode);
      setCopiedId(order.id);
      toast.success(
        isBn
          ? `পিকআপ কোড ${order.pickupCode} কপি হয়েছে।`
          : `Pickup code ${order.pickupCode} copied.`
      );
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === order.id ? null : prev));
      }, 2000);
    } catch {
      toast.error(
        isBn
          ? 'কপি করা যায়নি। অনুগ্রহ করে কোডটি সরাসরি দেখান।'
          : 'Unable to copy automatically. Please show the code directly.'
      );
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget || isCancelling) return;
    setIsCancelling(true);
    try {
      await cancelOrder(cancelTarget.id);
      toast.success(
        isBn ? 'অর্ডার বাতিল হয়েছে ও স্টক পুনরায় যুক্ত হয়েছে।' : 'Order cancelled and stock restored.'
      );
      setCancelTarget(null);
      await loadOrders();
    } catch (err) {
      const msg =
        err instanceof ApiServiceError ? err.message : 'Could not cancel this reservation.';
      toast.error(msg);
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8">
      {/* Header */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-dark-text">
            {isBn ? 'ক্রেতা ড্যাশবোর্ড' : 'Customer Dashboard'}
          </h1>
          <p className="text-sm text-dark-text/75">
            {isBn ? 'লগইন: ' : 'Signed in as '}
            <strong>{user?.name}</strong> ({user ? translateArea(user.area, lang) : ''})
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge status={user?.status === 'SUSPENDED' ? 'SUSPENDED' : 'ACTIVE'} />
          <Link
            to="/marketplace"
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-primary-green px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-green/90"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <span>{isBn ? 'ডিল দেখুন' : 'Browse Deals'}</span>
          </Link>
        </div>
      </div>

      {/* Personal Impact Wallet */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-fresh-green/25 bg-white p-4 shadow-xs">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-dark-text/65">
            <ShoppingBag className="h-3.5 w-3.5 text-fresh-green" aria-hidden="true" />
            {isBn ? 'বাঁচানো খাবার' : 'Meals Rescued'}
          </p>
          <p className="mt-1 text-2xl font-bold text-primary-green">
            {formatDigits(rescuedMealsCount, lang)}
          </p>
        </div>
        <div className="rounded-xl border border-fresh-green/25 bg-white p-4 shadow-xs">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-dark-text/65">
            <Leaf className="h-3.5 w-3.5 text-fresh-green" aria-hidden="true" />
            {isBn ? 'আনুমানিক সাশ্রয়' : 'Estimated Savings'}
          </p>
          <p className="mt-1 text-2xl font-bold text-primary-green">
            {formatBDT(estimatedMoneySaved, lang)}
          </p>
        </div>
        <div className="rounded-xl border border-fresh-green/25 bg-white p-4 shadow-xs">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-dark-text/65">
            <Leaf className="h-3.5 w-3.5 text-fresh-green" aria-hidden="true" />
            {isBn ? 'CO₂ নিঃসরণ হ্রাস (প্রায়)' : 'CO₂ Avoided (Est.)'}
          </p>
          <p className="mt-1 text-2xl font-bold text-primary-green">
            {isBn ? `${formatDigits(co2SavedKg, lang)} কেজি` : `${String(co2SavedKg)} kg`}
          </p>
        </div>
      </section>

      {/* Eco Saver Badges & Streak */}
      <section className="rounded-2xl border border-fresh-green/20 bg-gradient-to-r from-white to-[#F2F8F4] p-4 shadow-xs">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-1.5 text-sm font-bold text-dark-text">
            <Award className="h-4 w-4 text-discount-gold" aria-hidden="true" />
            {isBn ? 'ইকো সেভার ব্যাজ ও অর্জন' : 'Eco Saver Badges & Streak'}
          </h2>
          <span className="text-xs font-semibold text-primary-green">
            {isBn
              ? `${formatDigits(rescuedMealsCount, lang)}টি খাবার উদ্ধার হয়েছে`
              : `${String(rescuedMealsCount)} meals rescued`}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {[
            {
              id: 'first',
              unlocked: rescuedMealsCount >= 1,
              titleEn: 'First Rescue',
              titleBn: 'প্রথম উদ্ধার',
              reqEn: '1+ meal',
              reqBn: '১+ খাবার',
            },
            {
              id: 'saver',
              unlocked: rescuedMealsCount >= 3,
              titleEn: 'Food Saver',
              titleBn: 'ফুড সেভার',
              reqEn: '3+ meals',
              reqBn: '৩+ খাবার',
            },
            {
              id: 'champion',
              unlocked: rescuedMealsCount >= 5,
              titleEn: 'Eco Champion',
              titleBn: 'ইকো চ্যাম্পিয়ন',
              reqEn: '5+ meals',
              reqBn: '৫+ খাবার',
            },
            {
              id: 'trusted',
              unlocked: orders.some((o) => o.status === 'COMPLETED'),
              titleEn: 'Trusted Pickup',
              titleBn: 'বিশ্বস্ত পিকআপ',
              reqEn: '1+ completed',
              reqBn: '১+ সম্পন্ন',
            },
          ].map((badge) => (
            <div
              key={badge.id}
              className={`rounded-xl border px-3 py-2.5 text-xs transition ${
                badge.unlocked
                  ? 'border-fresh-green/40 bg-white font-semibold text-dark-text shadow-xs'
                  : 'border-slate-200/70 bg-soft-bg/60 text-dark-text/55'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span>{isBn ? badge.titleBn : badge.titleEn}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    badge.unlocked
                      ? 'bg-fresh-green/15 text-primary-green'
                      : 'bg-slate-200/70 text-dark-text/60'
                  }`}
                >
                  {badge.unlocked ? (isBn ? 'অর্জিত' : 'Earned') : isBn ? badge.reqBn : badge.reqEn}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Order views"
        className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-xs sm:inline-flex"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'active'}
          onClick={() => {
            setActiveTab('active');
          }}
          className={`min-h-[40px] rounded-lg px-4 text-sm font-semibold transition ${
            activeTab === 'active'
              ? 'bg-primary-green text-white'
              : 'text-dark-text/75 hover:bg-soft-bg'
          }`}
        >
          {isBn
            ? `সক্রিয় অর্ডার (${formatDigits(activeOrders.length, lang)})`
            : `Active Orders (${String(activeOrders.length)})`}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'history'}
          onClick={() => {
            setActiveTab('history');
          }}
          className={`min-h-[40px] rounded-lg px-4 text-sm font-semibold transition ${
            activeTab === 'history'
              ? 'bg-primary-green text-white'
              : 'text-dark-text/75 hover:bg-soft-bg'
          }`}
        >
          {isBn
            ? `অর্ডার ইতিহাস (${formatDigits(historyOrders.length, lang)})`
            : `Order History (${String(historyOrders.length)})`}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'favorites'}
          onClick={() => {
            setActiveTab('favorites');
          }}
          className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-4 text-sm font-semibold transition ${
            activeTab === 'favorites'
              ? 'bg-primary-green text-white'
              : 'text-dark-text/75 hover:bg-soft-bg'
          }`}
        >
          <Heart className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {isBn
              ? `পছন্দের খাবার (${formatDigits(savedFoods.length, lang)})`
              : `Favorites (${String(savedFoods.length)})`}
          </span>
        </button>
      </div>

      {/* Content */}
      {isLoading ? (
        <LoadingSkeleton variant="list" count={3} />
      ) : error ? (
        <ErrorState
          message={error}
          onRetry={() => {
            void loadOrders();
          }}
        />
      ) : activeTab === 'favorites' ? (
        savedFoods.length === 0 ? (
          <EmptyState
            title={isBn ? 'এখনো কোনো পছন্দের খাবার নেই' : 'No saved meals yet'}
            description={
              isBn
                ? 'যেকোনো খাবারের কার্ডে হার্ট আইকনে ক্লিক করে এখানে সংরক্ষণ করুন।'
                : 'Tap the heart icon on any surplus meal card to save it here.'
            }
            actionLabel={isBn ? 'মার্কেটপ্লেস দেখুন' : 'Explore Marketplace'}
            onAction={() => {
              navigate('/marketplace');
            }}
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {savedFoods.map((food) => {
              const priced = calculateDynamicPrice(
                food.originalPrice,
                food.minPrice,
                food.closingTime,
                nowMs
              );
              return (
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
                    currentPrice: priced.currentPrice,
                    quantityLeft: food.quantity,
                    closingTime: food.closingTime,
                    isSurpriseBag: food.isSurpriseBag,
                  }}
                  nowMs={nowMs}
                  to={`/foods/${food.id}`}
                />
              );
            })}
          </div>
        )
      ) : visibleOrders.length === 0 ? (
        <EmptyState
          title={
            activeTab === 'active'
              ? isBn
                ? 'কোনো সক্রিয় রিজার্ভেশন নেই'
                : 'No active reservations'
              : isBn
                ? 'এখনো কোনো পূর্ববর্তী অর্ডার নেই'
                : 'No past orders yet'
          }
          description={
            activeTab === 'active'
              ? isBn
                ? '৬ সংখ্যার পিকআপ কোড পেতে মার্কেটপ্লেস থেকে খাবার রিজার্ভ করুন।'
                : 'Reserve a closing-time deal from the marketplace to get your 6-digit pickup code.'
              : isBn
                ? 'সম্পন্ন, বাতিল বা মেয়াদোত্তীর্ণ অর্ডার এখানে দেখা যাবে।'
                : 'Completed, cancelled, and expired orders will appear here.'
          }
          actionLabel={isBn ? 'মার্কেটপ্লেস দেখুন' : 'Explore Marketplace'}
          onAction={() => {
            navigate('/marketplace');
          }}
        />
      ) : (
        <div className="space-y-4">
          {visibleOrders.map((order) => {
            const closingMs = new Date(order.closingTime).getTime();
            const canCancel =
              order.status === 'CONFIRMED' && !Number.isNaN(closingMs) && closingMs > nowMs;

            return (
              <article
                key={order.id}
                className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:shadow-sm"
              >
                <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={order.status} />
                      {order.status === 'CONFIRMED' && (
                        <CountdownTimer closingTime={order.closingTime} nowMs={nowMs} />
                      )}
                    </div>

                    <h2 className="text-xl font-bold text-dark-text">
                      <Link
                        to={`/foods/${order.foodId}`}
                        className="hover:text-primary-green hover:underline"
                      >
                        {getFoodTitle({ id: order.foodId, name: order.foodName }, lang)}
                      </Link>
                    </h2>

                    <div className="space-y-1 text-sm text-dark-text/75">
                      <p className="flex items-center gap-1.5">
                        <Store className="h-4 w-4 shrink-0 text-fresh-green" aria-hidden="true" />
                        <span>
                          {order.restaurantName} ({translateArea(order.area, lang)})
                        </span>
                      </p>
                      <p className="flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 shrink-0 text-dark-text/55" aria-hidden="true" />
                        <span>{order.restaurantAddress}</span>
                      </p>
                    </div>

                    {/* Price Snapshot */}
                    <div className="flex flex-wrap gap-x-5 gap-y-1 rounded-xl bg-soft-bg px-3.5 py-2.5 text-sm">
                      <span>
                        {isBn ? 'পরিমাণ: ' : 'Qty: '}
                        <strong>{formatDigits(order.quantity, lang)}</strong>
                      </span>
                      <span>
                        {isBn ? 'লক করা দাম: ' : 'Snapshot price: '}
                        <strong>{formatBDT(order.unitPriceSnapshot, lang)}</strong>
                        {isBn ? '/টি' : '/unit'}
                      </span>
                      <span>
                        {isBn ? 'মোট (দোকানে নগদ): ' : 'Total (Cash on Pickup): '}
                        <strong className="text-primary-green">
                          {formatBDT(order.totalPrice, lang)}
                        </strong>
                      </span>
                    </div>

                    <p className="text-xs text-dark-text/65">
                      {isBn ? 'রিজার্ভ সময়: ' : 'Reserved: '}
                      {formatDhakaDateTime(order.createdAt, lang)} •{' '}
                      {isBn ? 'পিকআপের শেষ সময়: ' : 'Pickup before: '}
                      {formatDhakaDateTime(order.closingTime, lang)}
                    </p>
                  </div>

                  {/* Pickup Code & Actions */}
                  <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center lg:flex-col lg:items-end">
                    {order.status === 'CONFIRMED' && order.pickupCode && (
                      <div className="rounded-xl border-2 border-dashed border-fresh-green/50 bg-soft-bg px-5 py-3 text-center">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-dark-text/65">
                          {isBn ? 'পিকআপ কোড' : 'Pickup Code'}
                        </p>
                        <p
                          aria-label="Pickup code"
                          className="mt-0.5 select-all font-mono text-3xl font-bold tracking-[0.25em] text-primary-green"
                        >
                          {order.pickupCode}
                        </p>
                        <div className="mt-2 flex flex-wrap justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              void handleCopyCode(order);
                            }}
                            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-dark-text transition hover:bg-soft-bg"
                          >
                            {copiedId === order.id ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-fresh-green" aria-hidden="true" />
                                <span>{isBn ? 'কপি হয়েছে' : 'Copied'}</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>{isBn ? 'কোড কপি করুন' : 'Copy Code'}</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setPickupPassOrder(order);
                            }}
                            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-primary-green px-3 py-1 text-xs font-semibold text-white transition hover:bg-primary-green/90"
                          >
                            <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{isBn ? 'পিকআপ পাস' : 'Show Pass'}</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {canCancel && (
                      <button
                        type="button"
                        onClick={() => {
                          setCancelTarget(order);
                        }}
                        className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100"
                      >
                        <XCircle className="h-4 w-4" aria-hidden="true" />
                        <span>{isBn ? 'অর্ডার বাতিল করুন' : 'Cancel Order'}</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(cancelTarget)}
        onClose={() => {
          setCancelTarget(null);
        }}
        onConfirm={() => {
          void handleConfirmCancel();
        }}
        isSubmitting={isCancelling}
        tone="danger"
        title={isBn ? 'রিজার্ভেশন বাতিল করবেন?' : 'Cancel Reservation?'}
        description={
          cancelTarget ? (
            <p>
              {isBn ? (
                <>
                  <strong>
                    {formatDigits(cancelTarget.quantity, lang)} × {cancelTarget.foodName}
                  </strong>
                  -এর রিজার্ভেশন বাতিল করবেন? এতে খাবারগুলো মার্কেটপ্লেসে ফিরে যাবে।
                </>
              ) : (
                <>
                  Cancel your reservation for{' '}
                  <strong>
                    {cancelTarget.quantity} × {cancelTarget.foodName}
                  </strong>
                  ? This will release the items back to the marketplace.
                </>
              )}
            </p>
          ) : null
        }
        confirmLabel={isBn ? 'হ্যাঁ, বাতিল করুন' : 'Yes, Cancel Order'}
        cancelLabel={isBn ? 'অর্ডার রাখুন' : 'Keep Order'}
      />

      {/* Counter Show Mode / Pickup Pass Modal */}
      <Modal
        isOpen={Boolean(pickupPassOrder)}
        onClose={() => {
          setPickupPassOrder(null);
        }}
        title={isBn ? 'দোকানে দেখানোর পিকআপ পাস' : 'Counter Pickup Pass'}
      >
        {pickupPassOrder && (
          <div className="space-y-4 text-center">
            <div className="rounded-2xl border-2 border-primary-green bg-soft-bg p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-dark-text/70">
                {isBn ? 'দোকানের কাউন্টারে এই কোডটি দেখান' : 'Show this code at restaurant counter'}
              </p>
              <p className="mt-2 select-all font-mono text-4xl font-bold tracking-[0.28em] text-primary-green sm:text-5xl">
                {pickupPassOrder.pickupCode}
              </p>
              <div className="mt-3 flex justify-center">
                <CountdownTimer closingTime={pickupPassOrder.closingTime} nowMs={nowMs} />
              </div>
            </div>

            <div className="space-y-1.5 rounded-xl border border-slate-200 bg-white p-4 text-left text-sm">
              <p className="font-bold text-dark-text">
                {getFoodTitle(
                  { id: pickupPassOrder.foodId, name: pickupPassOrder.foodName },
                  lang
                )}{' '}
                × {formatDigits(pickupPassOrder.quantity, lang)}
              </p>
              <p className="text-dark-text/75">
                {pickupPassOrder.restaurantName} • {pickupPassOrder.restaurantAddress}
              </p>
              <p className="pt-1 font-bold text-primary-green">
                {isBn
                  ? `দোকানে পরিশোধযোগ্য নগদ: ${formatBDT(pickupPassOrder.totalPrice, lang)}`
                  : `Cash Due at Counter: ${formatBDT(pickupPassOrder.totalPrice, lang)}`}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                void handleCopyCode(pickupPassOrder);
              }}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-primary-green px-4 text-sm font-semibold text-white transition hover:bg-primary-green/90"
            >
              <Copy className="h-4 w-4" aria-hidden="true" />
              <span>{isBn ? 'পিকআপ কোড কপি করুন' : 'Copy Pickup Code'}</span>
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}
