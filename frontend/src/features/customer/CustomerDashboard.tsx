import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  AlertTriangle,
  Award,
  Check,
  Copy,
  Droplets,
  Gift,
  Heart,
  Leaf,
  MapPin,
  MessageSquarePlus,
  Printer,
  QrCode,
  Share2,
  Shield,
  ShoppingBag,
  Star,
  Store,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useFavorites } from '../../context/FavoritesContext';
import { useLanguage } from '../../context/LanguageContext';
import { useReviews } from '../../context/ReviewsContext';
import { useNow } from '../../hooks/useNow';
import { ApiServiceError } from '../../services/api';
import { isMockMode, resendEmailOtp, verifyEmailOtp } from '../../services/auth';
import {
  appealStrike,
  CustomerTrustInfo,
  getMyTrust,
  StrikeRecord,
  submitCustomerReport,
} from '../../services/extras';
import { getFoods } from '../../services/foods';
import { cancelOrder, getMyOrders } from '../../services/orders';
import { FoodItem, Order } from '../../types';
import { getFoodTitle } from '../../utils/dishLocalization';
import { formatBDT, formatDhakaDateTime } from '../../utils/format';
import { formatDigits, toAsciiDigits, translateArea } from '../../utils/i18n';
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
  const { user, refreshUser } = useAuth();
  const { favoriteIds } = useFavorites();
  const { hasReviewed, submitReview } = useReviews();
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
  const [reviewOrder, setReviewOrder] = useState<Order | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [altCollectors, setAltCollectors] = useState<Record<string, string>>(() => {
    try {
      const raw = window.localStorage.getItem('ecobite_alt_collectors_v1');
      if (raw) return JSON.parse(raw) as Record<string, string>;
    } catch {
      // Ignore storage unavailability
    }
    return {};
  });
  const [altCollectorDraft, setAltCollectorDraft] = useState('');
  const [isCancelling, setIsCancelling] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [isResendingOtp, setIsResendingOtp] = useState(false);
  const [trustInfo, setTrustInfo] = useState<CustomerTrustInfo | null>(null);
  const [appealTarget, setAppealTarget] = useState<StrikeRecord | null>(null);
  const [appealNote, setAppealNote] = useState('');
  const [isAppealing, setIsAppealing] = useState(false);
  const [reportOrder, setReportOrder] = useState<Order | null>(null);
  const [reportType, setReportType] = useState<'food_safety' | 'shop_closed'>('food_safety');
  const [reportNote, setReportNote] = useState('');
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);

  const firstNameToken =
    (user?.name ?? 'GUEST').trim().split(/\s+/)[0]?.replace(/[^a-zA-Z0-9]/g, '') || 'GUEST';
  const referralCode = `ECO-${firstNameToken.slice(0, 6).toUpperCase()}-50`;

  const saveAlternateCollector = (orderId: string, name: string) => {
    const clean = name.trim();
    setAltCollectors((prev) => {
      const next: Record<string, string> = clean
        ? { ...prev, [orderId]: clean }
        : Object.fromEntries(Object.entries(prev).filter(([k]) => k !== orderId));
      try {
        window.localStorage.setItem('ecobite_alt_collectors_v1', JSON.stringify(next));
      } catch {
        // Ignore storage unavailability
      }
      return next;
    });
    toast.success(
      clean
        ? isBn
          ? `বিকল্প সংগ্রহকারী "${clean}" সংরক্ষিত হয়েছে।`
          : `Alternate collector "${clean}" saved.`
        : isBn
          ? 'বিকল্প সংগ্রহকারীর নাম সরানো হয়েছে।'
          : 'Alternate collector cleared.'
    );
  };

  const loadOrders = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [orderList, foodList, trust] = await Promise.all([
        getMyOrders(),
        getFoods({}),
        getMyTrust().catch(() => null),
      ]);
      setOrders(orderList);
      setAllFoods(foodList);
      setTrustInfo(trust);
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
  const waterSavedLiters = rescuedMealsCount * 1000;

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

  const handleSharePass = async (order: Order) => {
    const foodLabel = getFoodTitle({ id: order.foodId, name: order.foodName }, lang);
    const friendName = altCollectors[order.id];
    const collectorLine = friendName
      ? isBn
        ? `\nসংগ্রহকারী (বন্ধু): ${friendName}`
        : `\nAuthorized Collector: ${friendName}`
      : '';
    const shareText = isBn
      ? `EcoBite পিকআপ পাস\nখাবার: ${foodLabel} × ${formatDigits(order.quantity, lang)}\nরেস্তোরাঁ: ${order.restaurantName} (${order.restaurantAddress})\nপিকআপ কোড: ${order.pickupCode ?? '—'}${collectorLine}\nনগদ পরিশোধ: ${formatBDT(order.totalPrice, lang)}\nশেষ সময়: ${formatDhakaDateTime(order.closingTime, lang)}`
      : `EcoBite Pickup Pass\nMeal: ${foodLabel} × ${String(order.quantity)}\nRestaurant: ${order.restaurantName} (${order.restaurantAddress})\nPickup Code: ${order.pickupCode ?? '—'}${collectorLine}\nCash Due: ${formatBDT(order.totalPrice, lang)}\nPickup Before: ${formatDhakaDateTime(order.closingTime, lang)}`;

    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({
          title: isBn ? 'EcoBite পিকআপ পাস' : 'EcoBite Pickup Pass',
          text: shareText,
        });
        return;
      }
      await navigator.clipboard.writeText(shareText);
      toast.success(
        isBn
          ? 'পিকআপ পাসের তথ্য কপি হয়েছে—এখন যেকোনো জায়গায় শেয়ার করুন!'
          : 'Pickup pass summary copied to clipboard!'
      );
    } catch {
      toast.error(isBn ? 'শেয়ার করা যায়নি।' : 'Unable to share pass.');
    }
  };

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewOrder || !reviewComment.trim()) return;
    submitReview({
      targetId: reviewOrder.id,
      kind: 'customer',
      authorName: user?.name ?? (isBn ? 'EcoBite ক্রেতা' : 'EcoBite Customer'),
      area: reviewOrder.area,
      rating: reviewRating,
      comment: reviewComment.trim(),
    });
    toast.success(
      isBn
        ? 'আপনার রিভিউ যুক্ত হয়েছে! হোমপেজেও এটি দেখা যাবে।'
        : 'Review submitted! It is now live on the homepage.'
    );
    setReviewOrder(null);
    setReviewComment('');
    setReviewRating(5);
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

      {/* Email OTP Verification Banner (live backend mode) */}
      {!isMockMode() && user && user.emailVerified === false && (
        <section
          aria-label="Email Verification"
          className="rounded-2xl border border-discount-gold bg-discount-gold/20 p-5 shadow-xs"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-bold text-dark-text">
                {isBn ? 'রিজার্ভ করতে ইমেইল ভেরিফাই করুন' : 'Verify your email to reserve'}
              </h2>
              <p className="text-xs text-dark-text/80">
                {isBn
                  ? 'আপনার ইমেইলে পাঠানো ৬ সংখ্যার ওটিপি কোডটি লিখুন।'
                  : 'Enter the 6-digit OTP sent to your email address.'}
              </p>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const clean = toAsciiDigits(otpCode).replace(/\D/g, '');
                if (clean.length !== 6 || isVerifyingOtp) return;
                setIsVerifyingOtp(true);
                void verifyEmailOtp(clean)
                  .then(async () => {
                    toast.success(isBn ? 'ইমেইল ভেরিফাই সম্পন্ন!' : 'Email verified!');
                    setOtpCode('');
                    await refreshUser();
                  })
                  .catch((err: unknown) => {
                    toast.error(
                      err instanceof ApiServiceError ? err.message : 'Invalid or expired OTP.'
                    );
                  })
                  .finally(() => {
                    setIsVerifyingOtp(false);
                  });
              }}
              className="flex flex-wrap items-center gap-2"
            >
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otpCode}
                onChange={(e) => {
                  setOtpCode(toAsciiDigits(e.target.value).replace(/\D/g, '').slice(0, 6));
                }}
                placeholder="123456"
                aria-label={isBn ? '৬ সংখ্যার ওটিপি' : '6-digit OTP'}
                className="h-10 w-28 rounded-lg border border-slate-300 bg-white px-3 text-center font-mono text-sm font-bold text-dark-text"
              />
              <button
                type="submit"
                disabled={isVerifyingOtp || otpCode.length !== 6}
                className="inline-flex min-h-[40px] items-center rounded-lg bg-primary-green px-4 text-xs font-semibold text-white disabled:opacity-50"
              >
                {isVerifyingOtp
                  ? isBn
                    ? 'যাচাই হচ্ছে...'
                    : 'Verifying...'
                  : isBn
                    ? 'ভেরিফাই'
                    : 'Verify'}
              </button>
              <button
                type="button"
                disabled={isResendingOtp}
                onClick={() => {
                  setIsResendingOtp(true);
                  void resendEmailOtp()
                    .then(() => {
                      toast.success(isBn ? 'নতুন ওটিপি পাঠানো হয়েছে।' : 'New OTP sent.');
                    })
                    .catch((err: unknown) => {
                      toast.error(
                        err instanceof ApiServiceError ? err.message : 'Please wait 60s before resending.'
                      );
                    })
                    .finally(() => {
                      setIsResendingOtp(false);
                    });
                }}
                className="inline-flex min-h-[40px] items-center rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-dark-text disabled:opacity-50"
              >
                {isBn ? 'আবার পাঠান' : 'Resend OTP'}
              </button>
            </form>
          </div>
        </section>
      )}

      {/* Personal Impact Wallet */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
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
            {isBn ? 'CO₂ নিঃসরণ হ্রাস' : 'CO₂ Avoided'}
          </p>
          <p className="mt-1 text-2xl font-bold text-primary-green">
            {isBn ? `${formatDigits(co2SavedKg, lang)} কেজি` : `${String(co2SavedKg)} kg`}
          </p>
        </div>
        <div className="rounded-xl border border-fresh-green/25 bg-white p-4 shadow-xs">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-dark-text/65">
            <Droplets className="h-3.5 w-3.5 text-fresh-green" aria-hidden="true" />
            {isBn ? 'পানি সাশ্রয় (প্রায়)' : 'Water Saved (Est.)'}
          </p>
          <p className="mt-1 text-2xl font-bold text-primary-green">
            {isBn
              ? `${formatDigits(waterSavedLiters.toLocaleString('en-US'), lang)} লিটার`
              : `${waterSavedLiters.toLocaleString('en-US')} L`}
          </p>
        </div>
      </section>

      {/* Customer Trust Level & Strikes Card */}
      {trustInfo && (
        <section
          aria-label="Account Trust Level"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  trustInfo.level === 'Blocked'
                    ? 'bg-red-100 text-red-700'
                    : trustInfo.level === 'Limited'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-fresh-green/15 text-primary-green'
                }`}
              >
                <Shield className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-bold text-dark-text">
                    {isBn ? 'অ্যাকাউন্ট ট্রাস্ট লেভেল:' : 'Trust Standing:'}{' '}
                    <span className="text-primary-green">
                      {trustInfo.level === 'Trusted'
                        ? isBn
                          ? 'বিশ্বস্ত (Trusted)'
                          : 'Trusted'
                        : trustInfo.level === 'Limited'
                          ? isBn
                            ? 'সীমিত (Limited)'
                            : 'Limited'
                          : trustInfo.level === 'Blocked'
                            ? isBn
                              ? 'সাময়িক ব্লকড (Blocked)'
                              : 'Blocked'
                            : isBn
                              ? 'নতুন (New)'
                              : 'New'}
                    </span>
                  </h2>
                  <span className="rounded-full bg-soft-bg px-2.5 py-0.5 text-xs font-semibold text-dark-text/80">
                    {isBn
                      ? `স্ট্রাইক: ${formatDigits(trustInfo.points, lang)} পয়েন্ট`
                      : `Strikes: ${String(trustInfo.points)} pts`}
                  </span>
                </div>
                <p className="mt-1 text-xs text-dark-text/75">{trustInfo.reason}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 text-xs font-semibold text-dark-text/80">
              <span className="rounded-lg bg-soft-bg px-3 py-1.5">
                {isBn
                  ? `সর্বোচ্চ সক্রিয়: ${formatDigits(trustInfo.maxActive, lang)}টি`
                  : `Max Active: ${String(trustInfo.maxActive)}`}
              </span>
              <span className="rounded-lg bg-soft-bg px-3 py-1.5">
                {isBn
                  ? `প্রতি অর্ডার সীমা: ${formatDigits(trustInfo.maxUnits, lang)}টি`
                  : `Max Qty/Order: ${String(trustInfo.maxUnits)}`}
              </span>
            </div>
          </div>

          {trustInfo.strikes.length > 0 && (
            <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
              {trustInfo.strikes.map((strike) => (
                <div
                  key={strike.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-soft-bg px-3.5 py-2 text-xs"
                >
                  <div>
                    <span className="font-bold text-dark-text">
                      {strike.type === 'no_show'
                        ? isBn
                          ? 'পিকআপে অনুপস্থিতি (No-show)'
                          : 'Pickup No-show'
                        : strike.type === 'late_cancel'
                          ? isBn
                            ? 'দেরিতে বাতিল (Late Cancel)'
                            : 'Late Cancel'
                          : isBn
                            ? 'রিপোর্ট নিশ্চিত (Report Upheld)'
                            : 'Report Upheld'}
                    </span>{' '}
                    • +{formatDigits(strike.points, lang)} {isBn ? 'পয়েন্ট' : 'pts'} •{' '}
                    {formatDhakaDateTime(strike.createdAt, lang)}
                    {strike.removedAt && (
                      <span className="ml-2 font-semibold text-fresh-green">
                        ({isBn ? 'অ্যাডমিন সরিয়েছেন' : 'Removed'})
                      </span>
                    )}
                    {strike.appealedAt && !strike.removedAt && (
                      <span className="ml-2 font-semibold text-amber-700">
                        ({isBn ? 'আপিল জমা হয়েছে' : 'Appealed'})
                      </span>
                    )}
                  </div>
                  {!strike.appealedAt && !strike.removedAt && !isMockMode() && (
                    <button
                      type="button"
                      onClick={() => {
                        setAppealTarget(strike);
                        setAppealNote('');
                      }}
                      className="rounded-lg border border-fresh-green/40 bg-white px-3 py-1 font-semibold text-primary-green hover:bg-fresh-green hover:text-white"
                    >
                      {isBn ? 'আপিল করুন' : 'Appeal Strike'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Referral Invite Card */}
      <section className="flex flex-col justify-between gap-3 rounded-2xl border border-discount-gold/40 bg-white p-4 shadow-xs sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-discount-gold/25 text-primary-green">
            <Gift className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-dark-text">
              {isBn
                ? 'বন্ধুকে আমন্ত্রণ জানান — দুজনেই ৳৫০ সাশ্রয় ক্রেডিট পান'
                : 'Invite a Friend — Give ৳50, Get ৳50 Bonus Savings'}
            </h2>
            <p className="text-xs text-dark-text/70">
              {isBn
                ? 'আপনার রেফারেল কোডটি বন্ধুদের সাথে শেয়ার করুন:'
                : 'Share your EcoBite referral code with neighbors and classmates:'}{' '}
              <strong className="font-mono text-primary-green">{referralCode}</strong>
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard.writeText(referralCode).then(() => {
                toast.success(
                  isBn
                    ? `রেফারেল কোড ${referralCode} কপি হয়েছে!`
                    : `Referral code ${referralCode} copied!`
                );
              });
            }}
            className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-fresh-green/35 bg-soft-bg px-3.5 text-xs font-bold text-primary-green transition hover:bg-fresh-green hover:text-white"
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isBn ? 'কোড কপি করুন' : 'Copy Referral'}</span>
          </button>
          <Link
            to="/request-store"
            className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-bold text-dark-text transition hover:border-fresh-green hover:text-primary-green"
          >
            <Store className="h-3.5 w-3.5 text-fresh-green" aria-hidden="true" />
            <span>{isBn ? 'দোকান রেফার করুন' : 'Refer a Store'}</span>
          </Link>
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
                              setAltCollectorDraft(altCollectors[order.id] ?? '');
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

                    {order.status === 'COMPLETED' && (
                      <button
                        type="button"
                        disabled={hasReviewed(order.id)}
                        onClick={() => {
                          setReviewOrder(order);
                          setReviewRating(5);
                          setReviewComment('');
                        }}
                        className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-fresh-green/40 bg-fresh-green/10 px-3.5 py-1.5 text-xs font-bold text-primary-green transition hover:bg-fresh-green/20 disabled:opacity-60"
                      >
                        <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {hasReviewed(order.id)
                            ? isBn
                              ? 'রিভিউ দেওয়া হয়েছে ★'
                              : 'Reviewed ★'
                            : isBn
                              ? 'রিভিউ দিন'
                              : 'Write Review'}
                        </span>
                      </button>
                    )}

                    {!isMockMode() && (
                      <button
                        type="button"
                        onClick={() => {
                          setReportOrder(order);
                          setReportType('food_safety');
                          setReportNote('');
                        }}
                        className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-dark-text/80 transition hover:border-amber-400 hover:text-amber-800"
                      >
                        <AlertTriangle className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                        <span>{isBn ? 'সমস্যা রিপোর্ট' : 'Report Issue'}</span>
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
              {altCollectors[pickupPassOrder.id] && (
                <p className="flex items-center gap-1 pt-1 text-xs font-semibold text-primary-green">
                  <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {isBn
                      ? `বিকল্প সংগ্রহকারী: ${altCollectors[pickupPassOrder.id]}`
                      : `Ask-a-Friend Collector: ${altCollectors[pickupPassOrder.id]}`}
                  </span>
                </p>
              )}
            </div>

            {/* Ask-a-Friend Alternate Collector Form */}
            <div className="rounded-xl border border-slate-200 bg-soft-bg p-3 text-left">
              <label
                htmlFor="alt-collector-input"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-dark-text"
              >
                <UserCheck className="h-3.5 w-3.5 text-fresh-green" aria-hidden="true" />
                {isBn
                  ? 'বন্ধুকে দিয়ে সংগ্রহ করাবেন? (Ask-a-Friend)'
                  : 'Ask-a-Friend (Alternate Collector Name)'}
              </label>
              <div className="flex gap-2">
                <input
                  id="alt-collector-input"
                  type="text"
                  value={altCollectorDraft}
                  onChange={(e) => {
                    setAltCollectorDraft(e.target.value);
                  }}
                  placeholder={isBn ? 'সংগ্রহকারীর নাম লিখুন...' : 'Enter friend name...'}
                  className="h-10 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    saveAlternateCollector(pickupPassOrder.id, altCollectorDraft);
                  }}
                  className="min-h-[40px] rounded-lg bg-fresh-green px-3 text-xs font-bold text-white hover:bg-fresh-green/90"
                >
                  {isBn ? 'সংরক্ষণ' : 'Save'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => {
                  void handleCopyCode(pickupPassOrder);
                }}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-primary-green px-3 text-xs font-semibold text-white transition hover:bg-primary-green/90"
              >
                <Copy className="h-4 w-4" aria-hidden="true" />
                <span>{isBn ? 'কোড কপি' : 'Copy Code'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  void handleSharePass(pickupPassOrder);
                }}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-dark-text transition hover:bg-soft-bg"
              >
                <Share2 className="h-4 w-4 text-fresh-green" aria-hidden="true" />
                <span>{isBn ? 'শেয়ার করুন' : 'Share Pass'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  window.print();
                }}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-dark-text transition hover:bg-soft-bg"
              >
                <Printer className="h-4 w-4 text-primary-green" aria-hidden="true" />
                <span>{isBn ? 'রসিদ প্রিন্ট' : 'Print Receipt'}</span>
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Customer Order Review Modal */}
      <Modal
        isOpen={Boolean(reviewOrder)}
        onClose={() => {
          setReviewOrder(null);
        }}
        title={isBn ? 'অর্ডার অভিজ্ঞতা নিয়ে রিভিউ দিন' : 'Share Your Order Review'}
        maxWidthClass="max-w-md"
      >
        {reviewOrder && (
          <form onSubmit={handleSubmitReview} className="space-y-4">
            <p className="text-sm text-dark-text/75">
              <strong>
                {getFoodTitle({ id: reviewOrder.foodId, name: reviewOrder.foodName }, lang)}
              </strong>{' '}
              • {reviewOrder.restaurantName}
            </p>

            <div>
              <span className="mb-1.5 block text-xs font-semibold text-dark-text">
                {isBn ? 'রেটিং নির্বাচন করুন' : 'Your Rating'}
              </span>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => {
                      setReviewRating(star);
                    }}
                    aria-label={`${String(star)} stars`}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-soft-bg text-discount-gold transition hover:border-fresh-green"
                  >
                    <Star
                      className={`h-5 w-5 ${star <= reviewRating ? 'fill-current' : 'text-slate-300'}`}
                      aria-hidden="true"
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="cust-review-text" className="mb-1 block text-xs font-semibold text-dark-text">
                {isBn ? 'আপনার মতামত' : 'Review Comment'}
              </label>
              <textarea
                id="cust-review-text"
                required
                rows={3}
                value={reviewComment}
                onChange={(e) => {
                  setReviewComment(e.target.value);
                }}
                placeholder={
                  isBn
                    ? 'খাবারের মান ও পিকআপ অভিজ্ঞতা কেমন ছিল লিখুন...'
                    : 'Share how fresh the meal was and how counter pickup went...'
                }
                className="w-full rounded-xl border border-slate-200 p-3 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setReviewOrder(null);
                }}
                className="min-h-[42px] rounded-lg border border-slate-200 px-4 text-sm font-semibold text-dark-text"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="min-h-[42px] rounded-lg bg-primary-green px-5 text-sm font-semibold text-white"
              >
                {isBn ? 'রিভিউ প্রকাশ করুন' : 'Submit Review'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Strike Appeal Modal */}
      <Modal
        isOpen={Boolean(appealTarget)}
        onClose={() => {
          setAppealTarget(null);
        }}
        title={isBn ? 'স্ট্রাইক আপিল জমা দিন' : 'Appeal Strike'}
        maxWidthClass="max-w-md"
      >
        {appealTarget && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (appealNote.trim().length < 3 || isAppealing) return;
              setIsAppealing(true);
              void appealStrike(appealTarget.id, appealNote)
                .then(async () => {
                  toast.success(isBn ? 'আপিল জমা হয়েছে।' : 'Appeal submitted.');
                  setAppealTarget(null);
                  await loadOrders();
                })
                .catch((err: unknown) => {
                  toast.error(err instanceof ApiServiceError ? err.message : 'Appeal failed.');
                })
                .finally(() => {
                  setIsAppealing(false);
                });
            }}
            className="space-y-4"
          >
            <textarea
              required
              minLength={3}
              rows={3}
              value={appealNote}
              onChange={(e) => {
                setAppealNote(e.target.value);
              }}
              placeholder={
                isBn ? 'স্ট্রাইক মওকুফের কারণ লিখুন...' : 'Explain why this strike should be removed...'
              }
              className="w-full rounded-xl border border-slate-200 p-3 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setAppealTarget(null);
                }}
                className="min-h-[40px] rounded-lg border border-slate-200 px-4 text-xs font-semibold"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={isAppealing}
                className="min-h-[40px] rounded-lg bg-primary-green px-4 text-xs font-semibold text-white disabled:opacity-50"
              >
                {isBn ? 'আপিল পাঠান' : 'Submit Appeal'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Customer Problem Report Modal */}
      <Modal
        isOpen={Boolean(reportOrder)}
        onClose={() => {
          setReportOrder(null);
        }}
        title={isBn ? 'অর্ডার সমস্যা রিপোর্ট করুন' : 'Report Order Issue'}
        maxWidthClass="max-w-md"
      >
        {reportOrder && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (reportNote.trim().length < 3 || isSubmittingReport) return;
              setIsSubmittingReport(true);
              void submitCustomerReport({
                reservationId: reportOrder.id,
                type: reportType,
                note: reportNote,
              })
                .then(() => {
                  toast.success(isBn ? 'রিপোর্ট জমা হয়েছে।' : 'Report submitted.');
                  setReportOrder(null);
                })
                .catch((err: unknown) => {
                  toast.error(err instanceof ApiServiceError ? err.message : 'Report failed.');
                })
                .finally(() => {
                  setIsSubmittingReport(false);
                });
            }}
            className="space-y-4"
          >
            <div>
              <label htmlFor="cust-report-type" className="mb-1 block text-xs font-semibold">
                {isBn ? 'সমস্যার ধরন' : 'Issue Type'}
              </label>
              <select
                id="cust-report-type"
                value={reportType}
                onChange={(e) => {
                  setReportType(e.target.value as 'food_safety' | 'shop_closed');
                }}
                className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
              >
                <option value="food_safety">
                  {isBn ? 'খাবারের মান / নিরাপত্তা সমস্যা' : 'Food safety / quality issue'}
                </option>
                <option value="shop_closed">
                  {isBn ? 'দোকান বন্ধ পাওয়া গেছে' : 'Shop was closed'}
                </option>
              </select>
            </div>
            <textarea
              required
              minLength={3}
              rows={3}
              value={reportNote}
              onChange={(e) => {
                setReportNote(e.target.value);
              }}
              placeholder={isBn ? 'সমস্যার বিস্তারিত লিখুন...' : 'Describe what happened...'}
              className="w-full rounded-xl border border-slate-200 p-3 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setReportOrder(null);
                }}
                className="min-h-[40px] rounded-lg border border-slate-200 px-4 text-xs font-semibold"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={isSubmittingReport}
                className="min-h-[40px] rounded-lg bg-primary-green px-4 text-xs font-semibold text-white disabled:opacity-50"
              >
                {isBn ? 'রিপোর্ট পাঠান' : 'Submit Report'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
