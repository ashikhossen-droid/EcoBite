import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  ArrowRight,
  Ban,
  CheckCircle2,
  ClipboardList,
  HeartHandshake,
  ShieldCheck,
  TrendingDown,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ApiServiceError } from '../../services/api';
import {
  getAdminDonations,
  getAdminOrders,
  getAdminPricingLogs,
  getAdminStats,
  getAdminUsers,
  getPendingVerifications,
  updateUserStatus,
  verifyAccount,
} from '../../services/admin';
import { AdminStats, Donation, Order, PricingLog, User } from '../../types';
import { formatBDT, formatDhakaDateTime } from '../../utils/format';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
import { StatusBadge } from '../../components/StatusBadge';

type AdminTab = 'verifications' | 'users' | 'orders' | 'donations' | 'pricing';

export default function AdminDashboard() {
  const { user: currentUser } = useAuth();

  const [activeTab, setActiveTab] = useState<AdminTab>('verifications');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [pendingUsers, setPendingUsers] = useState<User[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [donations, setDonations] = useState<Donation[]>([]);
  const [pricingLogs, setPricingLogs] = useState<PricingLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [statusTarget, setStatusTarget] = useState<{
    target: User;
    nextStatus: 'ACTIVE' | 'SUSPENDED';
  } | null>(null);

  const loadAll = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [s, p, u, o, d, logs] = await Promise.all([
        getAdminStats(),
        getPendingVerifications(),
        getAdminUsers(),
        getAdminOrders(),
        getAdminDonations(),
        getAdminPricingLogs(),
      ]);
      setStats(s);
      setPendingUsers(p);
      setUsers(u);
      setOrders(o);
      setDonations(d);
      setPricingLogs(logs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin dashboard.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleVerify = async (target: User) => {
    if (busyId) return;
    setBusyId(target.id);
    try {
      await verifyAccount(target.id);
      toast.success(`${target.name} has been verified.`);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof ApiServiceError ? err.message : 'Verification failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmStatusChange = async () => {
    if (!statusTarget || busyId) return;
    setBusyId(statusTarget.target.id);
    try {
      await updateUserStatus(statusTarget.target.id, statusTarget.nextStatus);
      toast.success(
        `${statusTarget.target.name} is now ${statusTarget.nextStatus.toLowerCase()}.`
      );
      setStatusTarget(null);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof ApiServiceError ? err.message : 'Unable to update status.');
    } finally {
      setBusyId(null);
    }
  };

  const tabs: { id: AdminTab; label: string; count: number }[] = [
    { id: 'verifications', label: 'Pending Verifications', count: pendingUsers.length },
    { id: 'users', label: 'Users', count: users.length },
    { id: 'orders', label: 'Orders', count: orders.length },
    { id: 'donations', label: 'Donations', count: donations.length },
    { id: 'pricing', label: 'Pricing Logs', count: pricingLogs.length },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      {/* Header */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-dark-text">Admin Dashboard</h1>
          <p className="text-sm text-dark-text/75">
            Platform governance, verifications, user safety, and dynamic pricing audit logs.
          </p>
        </div>
        <StatusBadge status="ACTIVE" label="ADMIN" />
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          {[1, 2, 3, 4, 5].map((n) => (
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
          {/* KPIs */}
          <section aria-label="Platform Statistics" className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <p className="text-xs font-semibold text-dark-text/65">Total Users</p>
              <p className="mt-1 text-2xl font-bold text-dark-text">{stats?.totalUsers ?? 0}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <p className="text-xs font-semibold text-dark-text/65">Verified Restaurants</p>
              <p className="mt-1 text-2xl font-bold text-primary-green">
                {stats?.verifiedRestaurants ?? 0}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <p className="text-xs font-semibold text-dark-text/65">Verified NGOs</p>
              <p className="mt-1 text-2xl font-bold text-primary-green">
                {stats?.verifiedNgos ?? 0}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <p className="text-xs font-semibold text-dark-text/65">Total Orders</p>
              <p className="mt-1 text-2xl font-bold text-dark-text">{stats?.totalOrders ?? 0}</p>
            </div>
            <div className="col-span-2 rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:col-span-1">
              <p className="text-xs font-semibold text-dark-text/65">Completed Donations</p>
              <p className="mt-1 text-2xl font-bold text-fresh-green">
                {stats?.completedDonations ?? 0}
              </p>
            </div>
          </section>

          {/* Tabs */}
          <div
            role="tablist"
            aria-label="Admin sections"
            className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-xs"
          >
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={activeTab === t.id}
                onClick={() => {
                  setActiveTab(t.id);
                }}
                className={`min-h-[40px] rounded-lg px-3.5 text-sm font-semibold transition ${
                  activeTab === t.id
                    ? 'bg-primary-green text-white'
                    : 'text-dark-text/75 hover:bg-soft-bg'
                }`}
              >
                {t.label} ({t.count})
              </button>
            ))}
          </div>

          {/* Tab 1: Pending Verifications */}
          {activeTab === 'verifications' &&
            (pendingUsers.length === 0 ? (
              <EmptyState
                title="No pending verifications"
                description="All registered restaurants and NGOs have been reviewed."
              />
            ) : (
              <div className="space-y-3">
                {pendingUsers.map((u) => (
                  <article
                    key={u.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-primary-green/10 px-2.5 py-0.5 text-xs font-bold text-primary-green">
                          {u.role}
                        </span>
                        <StatusBadge status="UNVERIFIED" />
                      </div>
                      <h2 className="text-lg font-bold text-dark-text">{u.name}</h2>
                      <p className="text-sm text-dark-text/75">
                        {u.email} • {u.phone} • <strong>{u.area}</strong>
                      </p>
                      {u.address && <p className="text-xs text-dark-text/65">{u.address}</p>}
                    </div>
                    <button
                      type="button"
                      disabled={busyId === u.id}
                      onClick={() => {
                        void handleVerify(u);
                      }}
                      className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-lg bg-primary-green px-5 py-2 text-sm font-semibold text-white transition hover:bg-primary-green/90 disabled:opacity-50"
                    >
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      <span>{busyId === u.id ? 'Verifying...' : 'Verify Account'}</span>
                    </button>
                  </article>
                ))}
              </div>
            ))}

          {/* Tab 2: Users */}
          {activeTab === 'users' &&
            (users.length === 0 ? (
              <EmptyState title="No users found" />
            ) : (
              <>
                <div className="space-y-3 md:hidden">
                  {users.map((u) => {
                    const isSelf = currentUser?.id === u.id;
                    const nextStatus = u.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
                    return (
                      <article
                        key={u.id}
                        className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-bold text-dark-text">{u.name}</h3>
                            <p className="text-xs text-dark-text/70">
                              {u.email} • {u.role} • {u.area}
                            </p>
                          </div>
                          <StatusBadge status={u.status} />
                        </div>
                        <div className="flex items-center justify-between pt-1">
                          <StatusBadge status={u.verified ? 'VERIFIED' : 'UNVERIFIED'} />
                          <button
                            type="button"
                            disabled={isSelf || busyId === u.id}
                            onClick={() => {
                              setStatusTarget({ target: u, nextStatus });
                            }}
                            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-45 ${
                              u.status === 'ACTIVE'
                                ? 'border border-red-200 bg-red-50 text-red-700'
                                : 'border border-fresh-green/40 bg-fresh-green/10 text-primary-green'
                            }`}
                          >
                            {u.status === 'ACTIVE' ? (
                              <>
                                <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>{isSelf ? 'Current Admin' : 'Suspend'}</span>
                              </>
                            ) : (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Activate</span>
                              </>
                            )}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>

                <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs md:block">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-soft-bg text-xs font-semibold uppercase tracking-wide text-dark-text/70">
                        <th className="p-3.5">User</th>
                        <th className="p-3.5">Role</th>
                        <th className="p-3.5">Area</th>
                        <th className="p-3.5">Verification</th>
                        <th className="p-3.5">Status</th>
                        <th className="p-3.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {users.map((u) => {
                        const isSelf = currentUser?.id === u.id;
                        const nextStatus = u.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
                        return (
                          <tr key={u.id} className="hover:bg-soft-bg/60">
                            <td className="p-3.5">
                              <p className="font-semibold text-dark-text">{u.name}</p>
                              <p className="text-xs text-dark-text/65">{u.email}</p>
                            </td>
                            <td className="p-3.5 font-semibold">{u.role}</td>
                            <td className="p-3.5">{u.area}</td>
                            <td className="p-3.5">
                              <StatusBadge status={u.verified ? 'VERIFIED' : 'UNVERIFIED'} />
                            </td>
                            <td className="p-3.5">
                              <StatusBadge status={u.status} />
                            </td>
                            <td className="p-3.5 text-right">
                              <button
                                type="button"
                                disabled={isSelf || busyId === u.id}
                                onClick={() => {
                                  setStatusTarget({ target: u, nextStatus });
                                }}
                                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-45 ${
                                  u.status === 'ACTIVE'
                                    ? 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                                    : 'border border-fresh-green/40 bg-fresh-green/10 text-primary-green hover:bg-fresh-green/20'
                                }`}
                              >
                                {u.status === 'ACTIVE' ? (
                                  <>
                                    <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>{isSelf ? 'Current Admin' : 'Suspend'}</span>
                                  </>
                                ) : (
                                  <>
                                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Activate</span>
                                  </>
                                )}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            ))}

          {/* Tab 3: Orders Viewer */}
          {activeTab === 'orders' &&
            (orders.length === 0 ? (
              <EmptyState title="No platform orders yet" />
            ) : (
              <div className="space-y-3">
                {orders.map((o) => (
                  <article
                    key={o.id}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={o.status} />
                        <span className="text-xs text-dark-text/60">
                          {formatDhakaDateTime(o.createdAt)}
                        </span>
                      </div>
                      <h3 className="flex items-center gap-2 text-base font-bold text-dark-text">
                        <ClipboardList className="h-4 w-4 text-primary-green" aria-hidden="true" />
                        <span>
                          {o.foodName} ({o.quantity} × {formatBDT(o.unitPriceSnapshot)})
                        </span>
                      </h3>
                      <p className="text-sm text-dark-text/75">
                        Customer: <strong>{o.customerName}</strong> • Restaurant:{' '}
                        <strong>{o.restaurantName}</strong> ({o.area})
                      </p>
                    </div>
                    <p className="text-lg font-bold text-primary-green">
                      {formatBDT(o.totalPrice)}
                    </p>
                  </article>
                ))}
              </div>
            ))}

          {/* Tab 4: Donations Viewer */}
          {activeTab === 'donations' &&
            (donations.length === 0 ? (
              <EmptyState title="No platform donations yet" />
            ) : (
              <div className="space-y-3">
                {donations.map((d) => (
                  <article
                    key={d.id}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={d.status} />
                        <span className="text-xs text-dark-text/60">
                          Safe until: {formatDhakaDateTime(d.safeUntil)}
                        </span>
                      </div>
                      <h3 className="flex items-center gap-2 text-base font-bold text-dark-text">
                        <HeartHandshake className="h-4 w-4 text-fresh-green" aria-hidden="true" />
                        <span>
                          {d.foodName} — {d.quantity} portions
                        </span>
                      </h3>
                      <p className="text-sm text-dark-text/75">
                        From: <strong>{d.restaurantName}</strong> ({d.area}) • NGO:{' '}
                        <strong>{d.acceptedByNgoName ?? 'Unclaimed'}</strong>
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            ))}

          {/* Tab 5: Dynamic Pricing Logs */}
          {activeTab === 'pricing' &&
            (pricingLogs.length === 0 ? (
              <EmptyState
                title="No dynamic pricing logs yet"
                description="Price tier transitions will be logged here automatically."
              />
            ) : (
              <div className="space-y-3">
                {pricingLogs.map((log) => (
                  <article
                    key={log.id}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-discount-gold px-2.5 py-0.5 text-xs font-bold text-dark-text">
                          <TrendingDown className="h-3 w-3" aria-hidden="true" />
                          {log.discountPercent}% OFF
                        </span>
                        <span className="text-xs text-dark-text/60">
                          {formatDhakaDateTime(log.timestamp)}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-dark-text">
                        {log.foodName} • <span className="font-medium text-dark-text/75">{log.restaurantName}</span>
                      </h3>
                      <p className="text-xs text-dark-text/70">{log.reason}</p>
                    </div>
                    <div className="flex items-center gap-2 rounded-xl bg-soft-bg px-3.5 py-2 text-sm font-bold">
                      <span className="text-dark-text/60 line-through">
                        {formatBDT(log.oldPrice)}
                      </span>
                      <ArrowRight className="h-4 w-4 text-fresh-green" aria-hidden="true" />
                      <span className="text-primary-green">{formatBDT(log.newPrice)}</span>
                    </div>
                  </article>
                ))}
              </div>
            ))}
        </>
      )}

      {/* User Status Confirm Dialog */}
      <ConfirmDialog
        isOpen={Boolean(statusTarget)}
        onClose={() => {
          setStatusTarget(null);
        }}
        onConfirm={() => {
          void handleConfirmStatusChange();
        }}
        isSubmitting={Boolean(busyId)}
        tone={statusTarget?.nextStatus === 'SUSPENDED' ? 'danger' : 'primary'}
        title={
          statusTarget?.nextStatus === 'SUSPENDED' ? 'Suspend User Account?' : 'Activate User Account?'
        }
        description={
          statusTarget ? (
            <p>
              {statusTarget.nextStatus === 'SUSPENDED'
                ? `Suspend ${statusTarget.target.name} (${statusTarget.target.email})? They will be blocked from signing in.`
                : `Re-activate ${statusTarget.target.name} (${statusTarget.target.email})?`}
            </p>
          ) : null
        }
        confirmLabel={
          statusTarget?.nextStatus === 'SUSPENDED' ? 'Suspend Account' : 'Activate Account'
        }
      />
    </div>
  );
}
