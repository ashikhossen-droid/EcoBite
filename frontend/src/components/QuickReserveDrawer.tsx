import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Check, Copy, MapPin, Minus, Plus, ShieldAlert, Store, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { ApiServiceError } from '../services/api';
import { createOrder } from '../services/orders';
import { FoodCategory, Order } from '../types';
import {
  getFoodDetailsExtras,
  getFoodTitle,
  translateAllergen,
} from '../utils/dishLocalization';
import { formatBDT, formatDhakaTime } from '../utils/format';
import { formatDigits, translateArea, translateRole } from '../utils/i18n';
import { CountdownTimer } from './CountdownTimer';
import type { FoodCardItem } from './FoodCard';
import { Modal } from './Modal';

interface QuickReserveDrawerProps {
  food: FoodCardItem | null;
  nowMs?: number;
  onClose: () => void;
  onReserved?: (order: Order) => void;
}

export function QuickReserveDrawer({
  food,
  nowMs,
  onClose,
  onReserved,
}: QuickReserveDrawerProps) {
  const { user, isAuthenticated } = useAuth();
  const { lang, isBn } = useLanguage();
  const navigate = useNavigate();

  const [quantity, setQuantity] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setQuantity(1);
    setConfirmedOrder(null);
    setCopied(false);
  }, [food?.id]);

  if (!food) return null;

  const displayTitle = getFoodTitle(
    { id: food.id, name: food.name, nameBn: food.nameBn },
    lang
  );
  const extras = getFoodDetailsExtras({
    id: food.id,
    category: food.category as FoodCategory,
    imageUrl: food.imageUrl ?? '',
    isSurpriseBag: food.isSurpriseBag,
  });

  const closingMs = new Date(food.closingTime).getTime();
  const isExpired = Number.isNaN(closingMs) || closingMs <= (nowMs ?? Date.now());
  const isSoldOut = food.quantityLeft <= 0;
  const isNonCustomer = isAuthenticated && user?.role !== 'CUSTOMER';

  const handleConfirm = async () => {
    if (!isAuthenticated) {
      onClose();
      navigate('/login', { state: { from: `/foods/${food.id}` } });
      return;
    }
    if (isSubmitting || isExpired || isSoldOut || isNonCustomer) return;

    setIsSubmitting(true);
    try {
      const order = await createOrder({
        food_id: food.id,
        quantity,
        expected_unit_price: food.currentPrice,
      });
      setConfirmedOrder(order);
      onReserved?.(order);
      toast.success(
        isBn
          ? `দ্রুত রিজার্ভ সম্পন্ন! কোড: ${order.pickupCode ?? ''}`
          : `Quick reserve complete! Code: ${order.pickupCode ?? ''}`
      );
    } catch (err) {
      const msg =
        err instanceof ApiServiceError
          ? err.message
          : isBn
            ? 'রিজার্ভ করা যায়নি। বিস্তারিত পেজ থেকে আবার চেষ্টা করুন।'
            : 'Unable to reserve right now. Please try from the detail page.';
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopy = async () => {
    if (!confirmedOrder?.pickupCode) return;
    try {
      await navigator.clipboard.writeText(confirmedOrder.pickupCode);
      setCopied(true);
      toast.success(isBn ? 'পিকআপ কোড কপি হয়েছে।' : 'Pickup code copied.');
    } catch {
      toast.error(isBn ? 'কপি করা যায়নি।' : 'Copy failed.');
    }
  };

  return (
    <Modal
      isOpen={Boolean(food)}
      onClose={onClose}
      title={
        confirmedOrder
          ? isBn
            ? 'রিজার্ভেশন নিশ্চিত হয়েছে!'
            : 'Reservation Confirmed!'
          : isBn
            ? 'দ্রুত পিকআপ রিজার্ভ'
            : 'Quick Pickup Reserve'
      }
      maxWidthClass="max-w-md"
    >
      {confirmedOrder ? (
        <div className="space-y-4 text-center">
          <div className="rounded-2xl border-2 border-dashed border-fresh-green bg-soft-bg p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-dark-text/70">
              {isBn ? 'আপনার ৬ সংখ্যার পিকআপ কোড' : 'Your 6-Digit Pickup Code'}
            </p>
            <p className="mt-1 select-all font-mono text-4xl font-bold tracking-[0.25em] text-primary-green">
              {confirmedOrder.pickupCode}
            </p>
            <p className="mt-2 text-xs text-dark-text/75">
              {isBn
                ? `${confirmedOrder.restaurantName}-এ ${formatDhakaTime(confirmedOrder.closingTime, lang)}-এর আগে নগদ ${formatBDT(confirmedOrder.totalPrice, lang)} দিন`
                : `Pay ${formatBDT(confirmedOrder.totalPrice, lang)} cash at ${confirmedOrder.restaurantName} before ${formatDhakaTime(confirmedOrder.closingTime, lang)}`}
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => {
                void handleCopy();
              }}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-dark-text hover:bg-soft-bg"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-fresh-green" aria-hidden="true" />
                  <span>{isBn ? 'কপি হয়েছে' : 'Copied'}</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>{isBn ? 'কোড কপি করুন' : 'Copy Code'}</span>
                </>
              )}
            </button>
            <Link
              to="/customer"
              onClick={onClose}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl bg-primary-green px-4 text-sm font-semibold text-white hover:bg-primary-green/90"
            >
              {isBn ? 'অর্ডার ড্যাশবোর্ডে যান' : 'View in Dashboard'}
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-soft-bg p-3">
            {food.imageUrl && (
              <img
                src={food.imageUrl}
                alt={displayTitle}
                className="h-16 w-20 shrink-0 rounded-lg object-cover"
              />
            )}
            <div className="min-w-0 flex-1 space-y-1">
              <h3 className="line-clamp-2 text-sm font-bold text-dark-text">{displayTitle}</h3>
              <p className="flex items-center gap-1 text-xs text-dark-text/75">
                <Store className="h-3.5 w-3.5 shrink-0 text-fresh-green" aria-hidden="true" />
                <span className="truncate">{food.restaurantName}</span>
              </p>
              <p className="flex items-center gap-1 text-xs text-dark-text/70">
                <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{translateArea(food.area, lang)}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <CountdownTimer closingTime={food.closingTime} nowMs={nowMs} />
            <span className="text-xs font-semibold text-dark-text/75">
              {isBn
                ? `${formatDigits(food.quantityLeft, lang)}টি বাকি`
                : `${String(food.quantityLeft)} left`}
            </span>
          </div>

          {extras.allergens.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-discount-gold/15 px-3 py-2 text-xs text-dark-text">
              <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-discount-gold" aria-hidden="true" />
              <span className="font-semibold">{isBn ? 'অ্যালার্জেন:' : 'Allergens:'}</span>
              <span>{extras.allergens.map((a) => translateAllergen(a, lang)).join(', ')}</span>
            </div>
          )}

          <div className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5">
            <span className="text-sm font-semibold text-dark-text">
              {isBn ? 'পরিমাণ' : 'Quantity'}
            </span>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                aria-label={isBn ? 'পরিমাণ কমান' : 'Decrease quantity'}
                disabled={quantity <= 1}
                onClick={() => {
                  setQuantity((q) => Math.max(1, q - 1));
                }}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-dark-text disabled:opacity-40"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="min-w-[28px] text-center text-base font-bold text-dark-text">
                {formatDigits(quantity, lang)}
              </span>
              <button
                type="button"
                aria-label={isBn ? 'পরিমাণ বাড়ান' : 'Increase quantity'}
                disabled={quantity >= food.quantityLeft}
                onClick={() => {
                  setQuantity((q) => Math.min(food.quantityLeft, q + 1));
                }}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-dark-text disabled:opacity-40"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-soft-bg px-4 py-3 text-sm font-bold">
            <span className="text-dark-text/80">
              {isBn ? 'দোকানে পরিশোধযোগ্য নগদ' : 'Cash due at counter'}
            </span>
            <span className="text-lg text-primary-green">
              {formatBDT(food.currentPrice * quantity, lang)}
            </span>
          </div>

          {isNonCustomer && user && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {isBn
                ? `আপনি ${translateRole(user.role, lang)} হিসেবে লগইন আছেন। রিজার্ভ করতে ক্রেতা অ্যাকাউন্ট প্রয়োজন।`
                : `Signed in as ${user.role}. Use a Customer account to reserve meals.`}
            </p>
          )}

          <div className="flex flex-col gap-2 sm:flex-row">
            <Link
              to={`/foods/${food.id}`}
              onClick={onClose}
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-200 px-4 text-sm font-semibold text-dark-text hover:bg-soft-bg"
            >
              {isBn ? 'পূর্ণ বিবরণ দেখুন' : 'Full Details'}
            </Link>
            <button
              type="button"
              disabled={isSubmitting || isExpired || isSoldOut || isNonCustomer}
              onClick={() => {
                void handleConfirm();
              }}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary-green px-4 text-sm font-semibold text-white transition hover:bg-primary-green/90 disabled:opacity-50"
            >
              <Zap className="h-4 w-4 text-discount-gold" aria-hidden="true" />
              <span>
                {!isAuthenticated
                  ? isBn
                    ? 'লগইন করে রিজার্ভ'
                    : 'Sign In to Reserve'
                  : isSubmitting
                    ? isBn
                      ? 'রিজার্ভ হচ্ছে...'
                      : 'Reserving...'
                    : isBn
                      ? 'নিশ্চিত রিজার্ভ করুন'
                      : 'Confirm Quick Reserve'}
              </span>
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
