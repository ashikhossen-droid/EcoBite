import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  HeartHandshake,
  MapPin,
  Package,
  Store,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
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
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { CountdownTimer } from '../../components/CountdownTimer';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
import { StatusBadge } from '../../components/StatusBadge';

export default function NgoDashboard() {
  const { user } = useAuth();
  const nowMs = useNow(1000);
  const isVerified = Boolean(user?.verified);

  const [activeTab, setActiveTab] = useState<'available' | 'accepted' | 'history'>('available');
  const [stats, setStats] = useState<NgoStats | null>(null);
  const [donations, setDonations] = useState<Donation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [receiveTarget, setReceiveTarget] = useState<Donation | null>(null);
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
      toast.success('Donation accepted! Collect before safe-until deadline.');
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
      toast.success('Donation hidden for your organization.');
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
      toast.success('Food marked as received! Impact updated.');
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
            <p className="text-sm font-bold">Pending Admin Verification</p>
            <p className="text-sm text-dark-text/85">
              Your NGO account is awaiting verification. Accepting surplus food donations is
              disabled until an EcoBite admin approves your organization.
            </p>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-dark-text">NGO Dashboard</h1>
            <StatusBadge status={isVerified ? 'VERIFIED' : 'UNVERIFIED'} />
          </div>
          <p className="text-sm text-dark-text/75">
            {user?.name} • Serving <strong>{user?.area}</strong>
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
              <p className="text-xs font-semibold text-dark-text/65">Available in {user?.area}</p>
              <p className="mt-1 text-2xl font-bold text-fresh-green">
                {stats?.availableCount ?? 0}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-semibold text-dark-text/65">Accepted Pickups</p>
              <p className="mt-1 text-2xl font-bold text-dark-text">{stats?.acceptedCount ?? 0}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-semibold text-dark-text/65">Completed Receipts</p>
              <p className="mt-1 text-2xl font-bold text-primary-green">
                {stats?.receivedCount ?? 0}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-semibold text-dark-text/65">Meals Distributed</p>
              <p className="mt-1 text-2xl font-bold text-primary-green">
                {stats?.mealsDistributed ?? 0}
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
              Available ({available.length})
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
              Accepted ({accepted.length})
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
              History ({history.length})
            </button>
          </div>

          {/* Donations List */}
          {visibleList.length === 0 ? (
            <EmptyState
              title={
                activeTab === 'available'
                  ? `No pending donations in ${user?.area ?? 'your area'}`
                  : activeTab === 'accepted'
                    ? 'No accepted pickups pending collection'
                    : 'No donation history yet'
              }
              description={
                activeTab === 'available'
                  ? 'When verified restaurants in your area donate surplus food, offers appear here.'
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
                            prefix="Safe until"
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
                            Quantity: <strong>{don.quantity} portions</strong>
                          </span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <Store className="h-4 w-4 text-fresh-green" aria-hidden="true" />
                          <span>
                            {don.restaurantName} ({don.area})
                          </span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <MapPin className="h-4 w-4 text-dark-text/55" aria-hidden="true" />
                          <span>{don.restaurantAddress}</span>
                        </p>
                      </div>

                      <p className="text-xs text-dark-text/60">
                        Safe until: {formatDhakaDateTime(don.safeUntil)}
                        {don.receivedAt
                          ? ` • Received: ${formatDhakaDateTime(don.receivedAt)}`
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
                            <span>Accept</span>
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
                            <span>Reject</span>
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
                          <span>Confirm Food Received</span>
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
        title="Confirm Food Received"
        description={
          receiveTarget ? (
            <p>
              Confirm that your team has collected{' '}
              <strong>
                {receiveTarget.quantity} portions of {receiveTarget.foodName}
              </strong>{' '}
              from <strong>{receiveTarget.restaurantName}</strong>?
            </p>
          ) : null
        }
        confirmLabel="Confirm Received"
      />
    </div>
  );
}
