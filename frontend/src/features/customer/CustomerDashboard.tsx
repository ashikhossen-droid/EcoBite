import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Check, Copy, MapPin, ShoppingBag, Store, XCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useNow } from '../../hooks/useNow';
import { ApiServiceError } from '../../services/api';
import { cancelOrder, getMyOrders } from '../../services/orders';
import { Order } from '../../types';
import { formatBDT, formatDhakaDateTime } from '../../utils/format';
import { formatDigits, translateArea } from '../../utils/i18n';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { CountdownTimer } from '../../components/CountdownTimer';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
import { StatusBadge } from '../../components/StatusBadge';

export default function CustomerDashboard() {
  const { user } = useAuth();
  const { lang, isBn } = useLanguage();
  const navigate = useNavigate();
  const nowMs = useNow(1000);

  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'active' | 'history'>('active');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

  const loadOrders = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const list = await getMyOrders();
      setOrders(list);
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

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Order views"
        className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs"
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
      </div>

      {/* Orders List */}
      {isLoading ? (
        <LoadingSkeleton variant="list" count={3} />
      ) : error ? (
        <ErrorState
          message={error}
          onRetry={() => {
            void loadOrders();
          }}
        />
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
                        {order.foodName}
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
                        <button
                          type="button"
                          onClick={() => {
                            void handleCopyCode(order);
                          }}
                          className="mt-2 inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-dark-text transition hover:bg-soft-bg"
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
    </div>
  );
}
