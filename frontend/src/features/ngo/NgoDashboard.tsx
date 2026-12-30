import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  HeartHandshake,
  MapPin,
  MessageSquarePlus,
  Package,
  Star,
  Store,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useReviews } from '../../context/ReviewsContext';
import { useNow } from '../../hooks/useNow';
import { ApiServiceError } from '../../services/api';
import {
  acceptNgoDonation,
  getNgoDonations,
  getNgoStats,
  receiveNgoDonation,
  rejectNgoDonation,
} from '../../services/ngo';
import { Donation, NgoStats } from '../../types';
import { formatDhakaDateTime } from '../../utils/format';
import { formatDigits, translateArea } from '../../utils/i18n';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { CountdownTimer } from '../../components/CountdownTimer';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
import { Modal } from '../../components/Modal';
import { StatusBadge } from '../../components/StatusBadge';

export default function NgoDashboard() {
  const { user } = useAuth();
  const { lang, isBn } = useLanguage();
  const { hasReviewed, submitReview } = useReviews();
  const nowMs = useNow(1000);
  const isVerified = Boolean(user?.verified);

  const [activeTab, setActiveTab] = useState<'available' | 'accepted' | 'history'>('available');
  const [stats, setStats] = useState<NgoStats | null>(null);
  const [donations, setDonations] = useState<Donation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [receiveTarget, setReceiveTarget] = useState<Donation | null>(null);
  const [reviewDonation, setReviewDonation] = useState<Donation | null>(null);
  const [ngoRating, setNgoRating] = useState(5);
  const [ngoComment, setNgoComment] = useState('');
  const [isReceiving, setIsReceiving] = useState(false);

  const loadAll = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [s, all] = await Promise.all([getNgoStats(), getNgoDonations()]);
      setStats(s);
      setDonations(all);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load NGO dashboard.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const available = donations.filter((d) => d.status === 'PENDING');
  const accepted = donations.filter(
    (d) => d.status === 'ACCEPTED' && d.acceptedByNgoId === user?.id
  );
  const history = donations.filter(
    (d) =>
      (d.status === 'RECEIVED' && d.acceptedByNgoId === user?.id) ||
      d.status === 'EXPIRED'
  );

  const visibleList =
    activeTab === 'available' ? available : activeTab === 'accepted' ? accepted : history;

  const handleAccept = async (don: Donation) => {
    if (busyId) return;
    setBusyId(don.id);
    try {
      await acceptNgoDonation(don.id);
      toast.success(
        isBn
          ? 'অনুদান গৃহীত হয়েছে! নিরাপদ সময়ের আগেই সংগ্রহ করুন।'
          : 'Donation accepted! Collect before safe-until deadline.'
      );
      setActiveTab('accepted');
      await loadAll();
    } catch (err) {
      toast.error(err instanceof ApiServiceError ? err.message : 'Unable to accept donation.');
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (don: Donation) => {
    if (busyId) return;
    setBusyId(don.id);
    try {
      await rejectNgoDonation(don.id);
      toast.success(
        isBn
          ? 'আপনার সংস্থার জন্য অনুদানটি সরানো হয়েছে।'
          : 'Donation hidden for your organization.'
      );
      await loadAll();
    } catch (err) {
      toast.error(err instanceof ApiServiceError ? err.message : 'Unable to reject donation.');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmReceive = async () => {
    if (!receiveTarget || isReceiving) return;
    setIsReceiving(true);
    try {
      await receiveNgoDonation(receiveTarget.id);
      toast.success(
        isBn ? 'খাবার সংগৃহীত হিসেবে চিহ্নিত হয়েছে!' : 'Food marked as received! Impact updated.'
      );
      setReceiveTarget(null);
      setActiveTab('history');
      await loadAll();
    } catch (err) {
      toast.error(
        err instanceof ApiServiceError ? err.message : 'Unable to confirm receipt.'
      );
    } finally {
      setIsReceiving(false);
    }
  };

  const areaDisplay = user ? translateArea(user.area, lang) : '';

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      {/* Pending Verification Banner */}
      {!isVerified && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-discount-gold bg-discount-gold/25 px-5 py-4 text-dark-text"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-dark-text" aria-hidden="true" />
          <div>
            <p className="text-sm font-bold">
              {isBn ? 'অ্যাডমিন অনুমোদনের অপেক্ষায়' : 'Pending Admin Verification'}
            </p>
            <p className="text-sm text-dark-text/85">
              {isBn
                ? 'আপনার এনজিও অ্যাকাউন্ট অনুমোদনের অপেক্ষায় রয়েছে। অনুমোদন না হওয়া পর্যন্ত অনুদান গ্রহণ করা যাবে না।'
                : 'Your NGO account is awaiting verification. Accepting surplus food donations is disabled until an EcoBite admin approves your organization.'}
            </p>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-dark-text">
              {isBn ? 'এনজিও ড্যাশবোর্ড' : 'NGO Dashboard'}
            </h1>
            <StatusBadge status={isVerified ? 'VERIFIED' : 'UNVERIFIED'} />
          </div>
          <p className="text-sm text-dark-text/75">
            {user?.name} • {isBn ? 'এলাকা: ' : 'Serving '}
            <strong>{areaDisplay}</strong>
          </p>
        </div>
      </div>

      {/* Impact KPIs */}
      {isLoading ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <LoadingSkeleton key={n} variant="card" />
          ))}
        </div>
      ) : error ? (
        <ErrorState
          message={error}
          onRetry={() => {
            void loadAll();
          }}
        />
      ) : (
        <>
          <section aria-label="NGO Impact Summary" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-semibold text-dark-text/65">
                {isBn ? `${areaDisplay} এলাকায় উন্মুক্ত` : `Available in ${areaDisplay}`}
              </p>
              <p className="mt-1 text-2xl font-bold text-fresh-green">
                {formatDigits(stats?.availableCount ?? 0, lang)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-semibold text-dark-text/65">
                {isBn ? 'গৃহীত পিকআপ' : 'Accepted Pickups'}
              </p>
              <p className="mt-1 text-2xl font-bold text-dark-text">
                {formatDigits(stats?.acceptedCount ?? 0, lang)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-semibold text-dark-text/65">
                {isBn ? 'সংগৃহীত অনুদান' : 'Completed Receipts'}
              </p>
              <p className="mt-1 text-2xl font-bold text-primary-green">
                {formatDigits(stats?.receivedCount ?? 0, lang)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-semibold text-dark-text/65">
                {isBn ? 'বিতরণকৃত খাবার' : 'Meals Distributed'}
              </p>
              <p className="mt-1 text-2xl font-bold text-primary-green">
                {formatDigits(stats?.mealsDistributed ?? 0, lang)}
              </p>
            </div>
          </section>

          {/* Tabs */}
          <div
            role="tablist"
            aria-label="NGO donation views"
            className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-white p-1 shadow-xs"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'available'}
              onClick={() => {
                setActiveTab('available');
              }}
              className={`min-h-[40px] rounded-lg px-4 text-sm font-semibold transition ${
                activeTab === 'available'
                  ? 'bg-primary-green text-white'
                  : 'text-dark-text/75 hover:bg-soft-bg'
              }`}
            >
              {isBn
                ? `উপলব্ধ (${formatDigits(available.length, lang)})`
                : `Available (${String(available.length)})`}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'accepted'}
              onClick={() => {
                setActiveTab('accepted');
              }}
              className={`min-h-[40px] rounded-lg px-4 text-sm font-semibold transition ${
                activeTab === 'accepted'
                  ? 'bg-primary-green text-white'
                  : 'text-dark-text/75 hover:bg-soft-bg'
              }`}
            >
              {isBn
                ? `গৃহীত (${formatDigits(accepted.length, lang)})`
                : `Accepted (${String(accepted.length)})`}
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
                ? `ইতিহাস (${formatDigits(history.length, lang)})`
                : `History (${String(history.length)})`}
            </button>
          </div>

          {/* Donations List */}
          {visibleList.length === 0 ? (
            <EmptyState
              title={
                activeTab === 'available'
                  ? isBn
                    ? `${areaDisplay} এলাকায় কোনো অনুদান অফার নেই`
                    : `No pending donations in ${user?.area ?? 'your area'}`
                  : activeTab === 'accepted'
                    ? isBn
                      ? 'সংগ্রহের অপেক্ষায় কোনো অনুদান নেই'
                      : 'No accepted pickups pending collection'
                    : isBn
                      ? 'এখনো কোনো অনুদান ইতিহাস নেই'
                      : 'No donation history yet'
              }
              description={
                activeTab === 'available'
                  ? isBn
                    ? 'আপনার এলাকার যাচাইকৃত রেস্তোরাঁগুলো উদ্বৃত্ত খাবার দান করলে এখানে দেখা যাবে।'
                    : 'When verified restaurants in your area donate surplus food, offers appear here.'
                  : undefined
              }
            />
          ) : (
            <div className="space-y-4">
              {visibleList.map((don) => {
                const safeMs = new Date(don.safeUntil).getTime();
                const isExpired = Number.isNaN(safeMs) || safeMs <= nowMs;

                return (
                  <article
                    key={don.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={don.status} />
                        {(don.status === 'PENDING' || don.status === 'ACCEPTED') && (
                          <CountdownTimer
                            closingTime={don.safeUntil}
                            nowMs={nowMs}
                            prefix={isBn ? 'নিরাপদ সময়' : 'Safe until'}
                          />
                        )}
                      </div>

                      <h2 className="flex items-center gap-2 text-lg font-bold text-dark-text">
                        <HeartHandshake className="h-5 w-5 text-fresh-green" aria-hidden="true" />
                        <span>{don.foodName}</span>
                      </h2>

                      <div className="space-y-1 text-sm text-dark-text/75">
                        <p className="flex items-center gap-1.5">
                          <Package className="h-4 w-4 text-primary-green" aria-hidden="true" />
                          <span>
                            {isBn ? 'পরিমাণ: ' : 'Quantity: '}
                            <strong>
                              {formatDigits(don.quantity, lang)} {isBn ? 'টি অংশ' : 'portions'}
                            </strong>
                          </span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <Store className="h-4 w-4 text-fresh-green" aria-hidden="true" />
                          <span>
                            {don.restaurantName} ({translateArea(don.area, lang)})
                          </span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <MapPin className="h-4 w-4 text-dark-text/55" aria-hidden="true" />
                          <span>{don.restaurantAddress}</span>
                        </p>
                      </div>

                      <p className="text-xs text-dark-text/60">
                        {isBn ? 'নিরাপদ খাওয়ার শেষ: ' : 'Safe until: '}
                        {formatDhakaDateTime(don.safeUntil, lang)}
                        {don.receivedAt
                          ? isBn
                            ? ` • সংগৃহীত: ${formatDhakaDateTime(don.receivedAt, lang)}`
                            : ` • Received: ${formatDhakaDateTime(don.receivedAt, lang)}`
                          : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2 sm:shrink-0">
                      {don.status === 'PENDING' && (
                        <>
                          <button
                            type="button"
                            disabled={!isVerified || isExpired || busyId === don.id}
                            onClick={() => {
                              void handleAccept(don);
                            }}
                            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-primary-green px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-green/90 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Check className="h-4 w-4" aria-hidden="true" />
                            <span>{isBn ? 'গ্রহণ করুন' : 'Accept'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={busyId === don.id}
                            onClick={() => {
                              void handleReject(don);
                            }}
                            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
                          >
                            <X className="h-4 w-4" aria-hidden="true" />
                            <span>{isBn ? 'ফিরিয়ে দিন' : 'Reject'}</span>
                          </button>
                        </>
                      )}

                      {don.status === 'ACCEPTED' && (
                        <button
                          type="button"
                          onClick={() => {
                            setReceiveTarget(don);
                          }}
                          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-primary-green px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-green/90"
                        >
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          <span>{isBn ? 'খাবার গ্রহণ নিশ্চিত করুন' : 'Confirm Food Received'}</span>
                        </button>
                      )}

                      {don.status === 'RECEIVED' && (
                        <button
                          type="button"
                          disabled={hasReviewed(don.id)}
                          onClick={() => {
                            setReviewDonation(don);
                            setNgoRating(5);
                            setNgoComment('');
                          }}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-fresh-green/40 bg-fresh-green/10 px-3.5 py-1.5 text-xs font-bold text-primary-green transition hover:bg-fresh-green/20 disabled:opacity-60"
                        >
                          <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {hasReviewed(don.id)
                              ? isBn
                                ? 'রিভিউ দেওয়া হয়েছে ★'
                                : 'Reviewed ★'
                              : isBn
                                ? 'এনজিও রিভিউ দিন'
                                : 'Write NGO Review'}
                          </span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        isOpen={Boolean(receiveTarget)}
        onClose={() => {
          setReceiveTarget(null);
        }}
        onConfirm={() => {
          void handleConfirmReceive();
        }}
        isSubmitting={isReceiving}
        title={isBn ? 'খাবার গ্রহণ নিশ্চিত করুন' : 'Confirm Food Received'}
        description={
          receiveTarget ? (
            <p>
              {isBn ? (
                <>
                  আপনি কি নিশ্চিত যে <strong>{receiveTarget.restaurantName}</strong> থেকে{' '}
                  <strong>
                    {formatDigits(receiveTarget.quantity, lang)}টি {receiveTarget.foodName}
                  </strong>{' '}
                  সংগ্রহ করেছেন?
                </>
              ) : (
                <>
                  Confirm that your team has collected{' '}
                  <strong>
                    {receiveTarget.quantity} portions of {receiveTarget.foodName}
                  </strong>{' '}
                  from <strong>{receiveTarget.restaurantName}</strong>?
                </>
              )}
            </p>
          ) : null
        }
        confirmLabel={isBn ? 'সংগ্রহ নিশ্চিত করুন' : 'Confirm Received'}
      />

      {/* NGO Donation Review Modal */}
      <Modal
        isOpen={Boolean(reviewDonation)}
        onClose={() => {
          setReviewDonation(null);
        }}
        title={isBn ? 'অনুদান সংগ্রহের অভিজ্ঞতা লিখুন' : 'Share NGO Collection Review'}
        maxWidthClass="max-w-md"
      >
        {reviewDonation && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!ngoComment.trim()) return;
              submitReview({
                targetId: reviewDonation.id,
                kind: 'ngo',
                authorName: user?.name ?? (isBn ? 'সহযোগী এনজিও' : 'Partner NGO'),
                area: reviewDonation.area,
                rating: ngoRating,
                comment: ngoComment.trim(),
              });
              toast.success(
                isBn ? 'এনজিও রিভিউ প্রকাশিত হয়েছে!' : 'NGO review published!'
              );
              setReviewDonation(null);
              setNgoComment('');
            }}
            className="space-y-4"
          >
            <p className="text-sm text-dark-text/75">
              <strong>{reviewDonation.foodName}</strong> • {reviewDonation.restaurantName}
            </p>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => {
                    setNgoRating(star);
                  }}
                  aria-label={`${String(star)} stars`}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-soft-bg text-discount-gold"
                >
                  <Star
                    className={`h-5 w-5 ${star <= ngoRating ? 'fill-current' : 'text-slate-300'}`}
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
            <div>
              <label htmlFor="ngo-review-text" className="mb-1 block text-xs font-semibold text-dark-text">
                {isBn ? 'আপনার মতামত' : 'Feedback'}
              </label>
              <textarea
                id="ngo-review-text"
                required
                rows={3}
                value={ngoComment}
                onChange={(e) => {
                  setNgoComment(e.target.value);
                }}
                placeholder={
                  isBn
                    ? 'রেস্তোরাঁর প্যাকেজিং ও সময়মতো হস্তান্তর সম্পর্কে লিখুন...'
                    : 'Share how smoothly the kitchen handed over the donated food...'
                }
                className="w-full rounded-xl border border-slate-200 p-3 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setReviewDonation(null);
                }}
                className="min-h-[42px] rounded-lg border border-slate-200 px-4 text-sm font-semibold text-dark-text"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="min-h-[42px] rounded-lg bg-primary-green px-5 text-sm font-semibold text-white"
              >
                {isBn ? 'রিভিউ প্রকাশ করুন' : 'Publish Review'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
