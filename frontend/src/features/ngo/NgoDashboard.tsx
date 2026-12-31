import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  FileText,
  HeartHandshake,
  MapPin,
  MessageSquarePlus,
  Package,
  Printer,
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
  const [signatureInput, setSignatureInput] = useState('');
  const [receiptTarget, setReceiptTarget] = useState<Donation | null>(null);
  const [ngoReceipts, setNgoReceipts] = useState<
    Partial<Record<string, { receiptNo: string; signature: string; signedAt: string }>>
  >(() => {
    try {
      const raw = window.localStorage.getItem('ecobite_ngo_receipts_v1');
      if (raw) {
        return JSON.parse(raw) as Partial<
          Record<string, { receiptNo: string; signature: string; signedAt: string }>
        >;
      }
    } catch {
      // Ignore storage unavailability
    }
    return {};
  });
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
    const cleanSig = signatureInput.trim();
    if (cleanSig.length < 2) {
      toast.error(
        isBn
          ? 'অনুগ্রহ করে প্রতিনিধির ডিজিটাল স্বাক্ষর (নাম) লিখুন।'
          : 'Please enter the collector digital e-signature.'
      );
      return;
    }

    setIsReceiving(true);
    try {
      const updated = await receiveNgoDonation(receiveTarget.id, cleanSig);
      const receiptNo =
        updated.receiptNumber ?? `ECO-NGO-${String(Date.now()).slice(-6)}`;
      const sigRecord = {
        receiptNo,
        signature: updated.receivedSignature ?? cleanSig,
        signedAt: updated.receivedAt ?? new Date().toISOString(),
      };
      setNgoReceipts((prev) => {
        const next = { ...prev, [receiveTarget.id]: sigRecord };
        try {
          window.localStorage.setItem('ecobite_ngo_receipts_v1', JSON.stringify(next));
        } catch {
          // Ignore storage unavailability
        }
        return next;
      });
      toast.success(
        isBn
          ? `খাবার সংগৃহীত ও ই-স্বাক্ষর রসিদ #${receiptNo} তৈরি হয়েছে!`
          : `Food received! Digital receipt #${receiptNo} generated.`
      );
      setReceiveTarget(null);
      setSignatureInput('');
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
                            setSignatureInput(user?.name ?? '');
                          }}
                          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-primary-green px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-green/90"
                        >
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          <span>{isBn ? 'খাবার গ্রহণ নিশ্চিত করুন' : 'Confirm Food Received'}</span>
                        </button>
                      )}

                      {don.status === 'RECEIVED' && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setReceiptTarget(don);
                            }}
                            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-dark-text transition hover:bg-soft-bg"
                          >
                            <FileText className="h-3.5 w-3.5 text-primary-green" aria-hidden="true" />
                            <span>{isBn ? 'ডিজিটাল রসিদ' : 'E-Receipt'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={hasReviewed(don.id)}
                            onClick={() => {
                              setReviewDonation(don);
                              setNgoRating(5);
                              setNgoComment('');
                            }}
                            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-fresh-green/40 bg-fresh-green/10 px-3.5 py-1.5 text-xs font-bold text-primary-green transition hover:bg-fresh-green/20 disabled:opacity-60"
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
                        </>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Confirm Food Received + Electronic Signature Modal */}
      <Modal
        isOpen={Boolean(receiveTarget)}
        onClose={() => {
          setReceiveTarget(null);
        }}
        title={isBn ? 'খাবার গ্রহণ ও ডিজিটাল স্বাক্ষর' : 'Confirm Collection & E-Signature'}
        maxWidthClass="max-w-md"
      >
        {receiveTarget && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleConfirmReceive();
            }}
            className="space-y-4"
          >
            <p className="text-sm text-dark-text/80">
              {isBn ? (
                <>
                  <strong>{receiveTarget.restaurantName}</strong> থেকে{' '}
                  <strong>
                    {formatDigits(receiveTarget.quantity, lang)}টি {receiveTarget.foodName}
                  </strong>{' '}
                  সংগ্রহ নিশ্চিত করে নিচে ডিজিটাল স্বাক্ষর দিন।
                </>
              ) : (
                <>
                  Confirm receipt of{' '}
                  <strong>
                    {receiveTarget.quantity} portions of {receiveTarget.foodName}
                  </strong>{' '}
                  from <strong>{receiveTarget.restaurantName}</strong> with your digital signature.
                </>
              )}
            </p>

            <div>
              <label
                htmlFor="ngo-esign-input"
                className="mb-1 block text-xs font-semibold text-dark-text"
              >
                {isBn
                  ? 'সংগ্রহকারী প্রতিনিধির ডিজিটাল স্বাক্ষর (পূর্ণ নাম)'
                  : 'Collector Digital Signature (Full Name)'}
              </label>
              <input
                id="ngo-esign-input"
                type="text"
                required
                value={signatureInput}
                onChange={(e) => {
                  setSignatureInput(e.target.value);
                }}
                placeholder={
                  isBn ? 'যেমন: রাশেদুল করিম (স্বেচ্ছাসেবক)' : 'e.g. Rashedul Karim (Volunteer)'
                }
                className="h-11 w-full rounded-lg border border-slate-200 px-3 font-serif text-base italic text-primary-green"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setReceiveTarget(null);
                }}
                className="min-h-[42px] rounded-lg border border-slate-200 px-4 text-sm font-semibold text-dark-text"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={isReceiving}
                className="min-h-[42px] rounded-lg bg-primary-green px-5 text-sm font-semibold text-white disabled:opacity-50"
              >
                {isReceiving
                  ? isBn
                    ? 'সংরক্ষণ হচ্ছে...'
                    : 'Signing...'
                  : isBn
                    ? 'স্বাক্ষর ও রসিদ নিশ্চিত করুন'
                    : 'Sign & Confirm Receipt'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Digital Handover Receipt Modal */}
      <Modal
        isOpen={Boolean(receiptTarget)}
        onClose={() => {
          setReceiptTarget(null);
        }}
        title={isBn ? 'অনুদান প্রাপ্তিস্বীকার ডিজিটাল রসিদ' : 'Official Donation E-Receipt'}
        maxWidthClass="max-w-md"
      >
        {receiptTarget && (
          <div className="space-y-4">
            <div className="space-y-2 rounded-2xl border-2 border-dashed border-fresh-green/45 bg-soft-bg p-4 text-sm">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span className="font-bold text-primary-green">EcoBite E-Receipt</span>
                <span className="font-mono text-xs font-bold text-dark-text">
                  {receiptTarget.receiptNumber ??
                    ngoReceipts[receiptTarget.id]?.receiptNo ??
                    `ECO-NGO-${receiptTarget.id.slice(-4).toUpperCase()}`}
                </span>
              </div>
              <p>
                <strong>{isBn ? 'দাতা রেস্তোরাঁ:' : 'Donor Kitchen:'}</strong>{' '}
                {receiptTarget.restaurantName}
              </p>
              <p>
                <strong>{isBn ? 'গ্রহীতা এনজিও:' : 'Receiving NGO:'}</strong>{' '}
                {receiptTarget.acceptedByNgoName ?? user?.name}
              </p>
              <p>
                <strong>{isBn ? 'খাবার ও পরিমাণ:' : 'Surplus Meal:'}</strong>{' '}
                {receiptTarget.foodName} × {formatDigits(receiptTarget.quantity, lang)}
              </p>
              <p>
                <strong>{isBn ? 'সংগ্রহের সময়:' : 'Collected At:'}</strong>{' '}
                {formatDhakaDateTime(
                  ngoReceipts[receiptTarget.id]?.signedAt ??
                    receiptTarget.receivedAt ??
                    receiptTarget.createdAt,
                  lang
                )}
              </p>
              <div className="mt-2 rounded-lg bg-white px-3 py-2">
                <p className="text-[11px] font-semibold text-dark-text/65">
                  {isBn ? 'ডিজিটাল স্বাক্ষর:' : 'Verified Digital Signature:'}
                </p>
                <p className="font-serif text-base font-bold italic text-primary-green">
                  {receiptTarget.receivedSignature ??
                    ngoReceipts[receiptTarget.id]?.signature ??
                    (user?.name ? `${user.name} (Verified)` : 'EcoBite Verified NGO')}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                window.print();
              }}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-primary-green px-4 text-sm font-semibold text-white hover:bg-primary-green/90"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              <span>{isBn ? 'রসিদ প্রিন্ট / PDF সংরক্ষণ' : 'Print / Save PDF Receipt'}</span>
            </button>
          </div>
        )}
      </Modal>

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
