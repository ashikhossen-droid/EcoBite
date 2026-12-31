import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  ArrowRight,
  Ban,
  CheckCircle2,
  ClipboardList,
  Flag,
  HeartHandshake,
  MapPin,
  Plus,
  ShieldCheck,
  Store,
  Trash2,
  TrendingDown,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { ApiServiceError } from '../../services/api';
import { isMockMode } from '../../services/auth';
import { BackendAreaRef } from '../../services/backendAdapter';
import { BackendStoreRequest } from '../../services/extras';
import {
  AdminAbuseFlags,
  AdminAppealRecord,
  AdminReportRecord,
  createAdminArea,
  deleteAdminArea,
  getAdminAppeals,
  getAdminAreas,
  getAdminDonations,
  getAdminFlags,
  getAdminOrders,
  getAdminPricingLogs,
  getAdminReports,
  getAdminStats,
  getAdminStoreRequests,
  getAdminUsers,
  getPendingVerifications,
  removeAdminStrike,
  resolveAdminReport,
  updateAdminStoreRequest,
  updateUserStatus,
  verifyAccount,
} from '../../services/admin';
import { AdminStats, Donation, Order, PricingLog, User } from '../../types';
import { getFoodTitle, translatePricingReason } from '../../utils/dishLocalization';
import { formatBDT, formatDhakaDateTime } from '../../utils/format';
import { formatDigits, translateArea, translateRole } from '../../utils/i18n';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
import { StatusBadge } from '../../components/StatusBadge';

type AdminTab =
  | 'verifications'
  | 'users'
  | 'orders'
  | 'donations'
  | 'pricing'
  | 'reports'
  | 'areas'
  | 'requests';

export default function AdminDashboard() {
  const { user: currentUser } = useAuth();
  const { lang, isBn } = useLanguage();
  const mockEnabled = isMockMode();

  const [activeTab, setActiveTab] = useState<AdminTab>('verifications');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [pendingUsers, setPendingUsers] = useState<User[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [donations, setDonations] = useState<Donation[]>([]);
  const [pricingLogs, setPricingLogs] = useState<PricingLog[]>([]);
  const [reports, setReports] = useState<AdminReportRecord[]>([]);
  const [appeals, setAppeals] = useState<AdminAppealRecord[]>([]);
  const [flags, setFlags] = useState<AdminAbuseFlags>({ sharedIps: [], frequentCancels: [] });
  const [areasList, setAreasList] = useState<BackendAreaRef[]>([]);
  const [newAreaName, setNewAreaName] = useState('');
  const [storeRequests, setStoreRequests] = useState<BackendStoreRequest[]>([]);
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
      const [s, p, u, o, d, logs, rpts, apls, flgs, ars, sReqs] = await Promise.all([
        getAdminStats(),
        getPendingVerifications(),
        getAdminUsers(),
        getAdminOrders(),
        getAdminDonations(),
        getAdminPricingLogs(),
        getAdminReports(),
        getAdminAppeals(),
        getAdminFlags(),
        getAdminAreas(),
        getAdminStoreRequests(),
      ]);
      setStats(s);
      setPendingUsers(p);
      setUsers(u);
      setOrders(o);
      setDonations(d);
      setPricingLogs(logs);
      setReports(rpts);
      setAppeals(apls);
      setFlags(flgs);
      setAreasList(ars);
      setStoreRequests(sReqs);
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
      toast.success(
        isBn ? `${target.name} অনুমোদিত হয়েছে।` : `${target.name} has been verified.`
      );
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
        isBn
          ? `${statusTarget.target.name}-এর অবস্থা আপডেট হয়েছে।`
          : `${statusTarget.target.name} is now ${statusTarget.nextStatus.toLowerCase()}.`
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
    {
      id: 'verifications',
      label: isBn ? 'অপেক্ষমাণ অনুমোদন' : 'Pending Verifications',
      count: pendingUsers.length,
    },
    { id: 'users', label: isBn ? 'ব্যবহারকারী' : 'Users', count: users.length },
    { id: 'orders', label: isBn ? 'অর্ডার' : 'Orders', count: orders.length },
    { id: 'donations', label: isBn ? 'অনুদান' : 'Donations', count: donations.length },
    { id: 'pricing', label: isBn ? 'প্রাইসিং লগস' : 'Pricing Logs', count: pricingLogs.length },
    ...(!mockEnabled
      ? [
          {
            id: 'reports' as const,
            label: isBn ? 'অভিযোগ ও আপিল' : 'Reports & Appeals',
            count: reports.length + appeals.length,
          },
          { id: 'areas' as const, label: isBn ? 'এলাকা' : 'Areas', count: areasList.length },
          {
            id: 'requests' as const,
            label: isBn ? 'দোকান অনুরোধ' : 'Store Requests',
            count: storeRequests.length,
          },
        ]
      : []),
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      {/* Header */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-dark-text">
            {isBn ? 'অ্যাডমিন ড্যাশবোর্ড' : 'Admin Dashboard'}
          </h1>
          <p className="text-sm text-dark-text/75">
            {isBn
              ? 'প্ল্যাটফর্ম তদারকি, অনুমোদন, ব্যবহারকারী নিরাপত্তা এবং ডায়নামিক প্রাইসিং লগ।'
              : 'Platform governance, verifications, user safety, and dynamic pricing audit logs.'}
          </p>
        </div>
        <StatusBadge status="ACTIVE" label={isBn ? 'অ্যাডমিন' : 'ADMIN'} />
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
              <p className="text-xs font-semibold text-dark-text/65">
                {isBn ? 'মোট ব্যবহারকারী' : 'Total Users'}
              </p>
              <p className="mt-1 text-2xl font-bold text-dark-text">
                {formatDigits(stats?.totalUsers ?? 0, lang)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <p className="text-xs font-semibold text-dark-text/65">
                {isBn ? 'যাচাইকৃত রেস্তোরাঁ' : 'Verified Restaurants'}
              </p>
              <p className="mt-1 text-2xl font-bold text-primary-green">
                {formatDigits(stats?.verifiedRestaurants ?? 0, lang)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <p className="text-xs font-semibold text-dark-text/65">
                {isBn ? 'যাচাইকৃত এনজিও' : 'Verified NGOs'}
              </p>
              <p className="mt-1 text-2xl font-bold text-primary-green">
                {formatDigits(stats?.verifiedNgos ?? 0, lang)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <p className="text-xs font-semibold text-dark-text/65">
                {isBn ? 'মোট অর্ডার' : 'Total Orders'}
              </p>
              <p className="mt-1 text-2xl font-bold text-dark-text">
                {formatDigits(stats?.totalOrders ?? 0, lang)}
              </p>
            </div>
            <div className="col-span-2 rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:col-span-1">
              <p className="text-xs font-semibold text-dark-text/65">
                {isBn ? 'সম্পন্ন অনুদান' : 'Completed Donations'}
              </p>
              <p className="mt-1 text-2xl font-bold text-fresh-green">
                {formatDigits(stats?.completedDonations ?? 0, lang)}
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
                {t.label} ({formatDigits(t.count, lang)})
              </button>
            ))}
          </div>

          {/* Tab 1: Pending Verifications */}
          {activeTab === 'verifications' &&
            (pendingUsers.length === 0 ? (
              <EmptyState
                title={isBn ? 'কোনো অপেক্ষমাণ আবেদন নেই' : 'No pending verifications'}
                description={
                  isBn
                    ? 'সকল নিবন্ধিত রেস্তোরাঁ ও এনজিও যাচাই সম্পন্ন হয়েছে।'
                    : 'All registered restaurants and NGOs have been reviewed.'
                }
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
                          {translateRole(u.role, lang)}
                        </span>
                        <StatusBadge status="UNVERIFIED" />
                      </div>
                      <h2 className="text-lg font-bold text-dark-text">{u.name}</h2>
                      <p className="text-sm text-dark-text/75">
                        {u.email} • {u.phone} • <strong>{translateArea(u.area, lang)}</strong>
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
                      <span>
                        {busyId === u.id
                          ? isBn
                            ? 'অনুমোদন হচ্ছে...'
                            : 'Verifying...'
                          : isBn
                            ? 'অনুমোদন দিন'
                            : 'Verify Account'}
                      </span>
                    </button>
                  </article>
                ))}
              </div>
            ))}

          {/* Tab 6: Reports, Strike Appeals & Abuse Flags (live backend) */}
          {activeTab === 'reports' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                  <p className="text-xs font-semibold text-dark-text/70">
                    {isBn ? 'একই আইপি থেকে একাধিক সাইনআপ (৭ দিন)' : 'Shared Signup IPs (7d)'}
                  </p>
                  <p className="mt-1 text-2xl font-bold text-dark-text">
                    {formatDigits(flags.sharedIps.length, lang)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                  <p className="text-xs font-semibold text-dark-text/70">
                    {isBn ? 'অতিরিক্ত অর্ডার বাতিলকারী (৭ দিন)' : 'Frequent Cancellers (7d)'}
                  </p>
                  <p className="mt-1 text-2xl font-bold text-amber-700">
                    {formatDigits(flags.frequentCancels.length, lang)}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <h2 className="flex items-center gap-2 text-base font-bold text-dark-text">
                  <Flag className="h-4 w-4 text-primary-green" aria-hidden="true" />
                  {isBn ? 'ব্যবহারকারীদের রিপোর্ট' : 'Submitted Reports'}
                </h2>
                {reports.length === 0 ? (
                  <EmptyState title={isBn ? 'কোনো রিপোর্ট নেই' : 'No reports submitted'} />
                ) : (
                  reports.map((r) => (
                    <article
                      key={r.id}
                      className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center"
                    >
                      <div className="space-y-1">
                        <p className="text-xs font-bold text-primary-green">
                          {r.type} • {r.status.toUpperCase()} • {formatDhakaDateTime(r.createdAt, lang)}
                        </p>
                        <p className="text-sm font-semibold text-dark-text">{r.note}</p>
                        <p className="text-xs text-dark-text/70">
                          {r.reporter?.name ?? 'User'} ({r.reporter?.role ?? '-'})
                        </p>
                      </div>
                      {r.status === 'open' && (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              void resolveAdminReport(r.id, 'upheld').then(() => {
                                toast.success(isBn ? 'রিপোর্ট অনুমোদিত হয়েছে।' : 'Report upheld.');
                                void loadAll();
                              });
                            }}
                            className="min-h-[38px] rounded-lg bg-red-700 px-3 text-xs font-semibold text-white"
                          >
                            {isBn ? 'সত্য / স্ট্রাইক' : 'Uphold'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              void resolveAdminReport(r.id, 'dismissed').then(() => {
                                toast.success(isBn ? 'রিপোর্ট বাতিল হয়েছে।' : 'Report dismissed.');
                                void loadAll();
                              });
                            }}
                            className="min-h-[38px] rounded-lg border border-slate-200 px-3 text-xs font-semibold"
                          >
                            {isBn ? 'খারিজ' : 'Dismiss'}
                          </button>
                        </div>
                      )}
                    </article>
                  ))
                )}
              </div>

              <div className="space-y-3">
                <h2 className="text-base font-bold text-dark-text">
                  {isBn ? 'স্ট্রাইক আপিল' : 'Strike Appeals'}
                </h2>
                {appeals.length === 0 ? (
                  <EmptyState title={isBn ? 'কোনো আপিল নেই' : 'No pending strike appeals'} />
                ) : (
                  appeals.map((a) => (
                    <article
                      key={a.id}
                      className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="font-bold text-dark-text">
                          {a.customer?.name ?? 'Customer'} ({a.customer?.email ?? ''})
                        </p>
                        <p className="text-xs text-dark-text/75">
                          {a.type} (+{formatDigits(a.points, lang)} pts) •{' '}
                          {a.appealNote ?? ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          void removeAdminStrike(a.id).then(() => {
                            toast.success(isBn ? 'স্ট্রাইক সরানো হয়েছে।' : 'Strike removed.');
                            void loadAll();
                          });
                        }}
                        className="min-h-[38px] rounded-lg bg-primary-green px-4 text-xs font-semibold text-white"
                      >
                        {isBn ? 'স্ট্রাইক মওকুফ করুন' : 'Remove Strike'}
                      </button>
                    </article>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Tab 7: Areas CRUD */}
          {activeTab === 'areas' && (
            <div className="space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (newAreaName.trim().length < 2) return;
                  void createAdminArea(newAreaName)
                    .then(() => {
                      setNewAreaName('');
                      toast.success(isBn ? 'নতুন এলাকা যোগ হয়েছে।' : 'Area added.');
                      void loadAll();
                    })
                    .catch((err: unknown) => {
                      toast.error(err instanceof ApiServiceError ? err.message : 'Unable to add area.');
                    });
                }}
                className="flex gap-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
              >
                <input
                  type="text"
                  value={newAreaName}
                  onChange={(e) => {
                    setNewAreaName(e.target.value);
                  }}
                  placeholder={isBn ? 'নতুন এলাকার নাম (যেমন: খিলগাঁও)' : 'New area name'}
                  className="h-11 flex-1 rounded-lg border border-slate-200 px-3 text-sm"
                />
                <button
                  type="submit"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-primary-green px-4 text-sm font-semibold text-white"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>{isBn ? 'এলাকা যোগ' : 'Add Area'}</span>
                </button>
              </form>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {areasList.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs"
                  >
                    <span className="inline-flex items-center gap-2 font-semibold text-dark-text">
                      <MapPin className="h-4 w-4 text-fresh-green" aria-hidden="true" />
                      {a.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        void deleteAdminArea(a.id)
                          .then(() => {
                            toast.success(isBn ? 'এলাকা মুছে ফেলা হয়েছে।' : 'Area deleted.');
                            void loadAll();
                          })
                          .catch((err: unknown) => {
                            toast.error(
                              err instanceof ApiServiceError ? err.message : 'Area is in use.'
                            );
                          });
                      }}
                      aria-label={`Delete ${a.name}`}
                      className="rounded-lg p-2 text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tab 8: Community Store Requests */}
          {activeTab === 'requests' &&
            (storeRequests.length === 0 ? (
              <EmptyState title={isBn ? 'কোনো দোকান অনুরোধ নেই' : 'No store requests yet'} />
            ) : (
              <div className="space-y-3">
                {storeRequests.map((reqItem) => (
                  <article
                    key={reqItem.id}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="flex items-center gap-2 font-bold text-dark-text">
                        <Store className="h-4 w-4 text-fresh-green" aria-hidden="true" />
                        <span>{reqItem.shopName}</span>
                        <span className="rounded-full bg-soft-bg px-2 py-0.5 text-xs">
                          {reqItem.areaName}
                        </span>
                      </p>
                      <p className="text-xs text-dark-text/75">
                        {isBn ? 'ভোট:' : 'Votes:'} {formatDigits(reqItem.votes, lang)} •{' '}
                        {reqItem.status}
                        {reqItem.note ? ` • ${reqItem.note}` : ''}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {reqItem.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => {
                            void updateAdminStoreRequest(reqItem.id, 'reviewed').then(() => {
                              toast.success(isBn ? 'পর্যালোচিত হিসেবে চিহ্নিত।' : 'Marked reviewed.');
                              void loadAll();
                            });
                          }}
                          className="min-h-[38px] rounded-lg border border-slate-200 px-3 text-xs font-semibold"
                        >
                          {isBn ? 'পর্যালোচিত' : 'Mark Reviewed'}
                        </button>
                      )}
                      {reqItem.status !== 'onboarded' && (
                        <button
                          type="button"
                          onClick={() => {
                            void updateAdminStoreRequest(reqItem.id, 'onboarded').then(() => {
                              toast.success(isBn ? 'যুক্ত হিসেবে চিহ্নিত!' : 'Marked onboarded!');
                              void loadAll();
                            });
                          }}
                          className="min-h-[38px] rounded-lg bg-primary-green px-3 text-xs font-semibold text-white"
                        >
                          {isBn ? 'অনবোর্ড সম্পন্ন' : 'Onboarded'}
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            ))}

          {/* Tab 2: Users */}
          {activeTab === 'users' &&
            (users.length === 0 ? (
              <EmptyState title={isBn ? 'কোনো ব্যবহারকারী নেই' : 'No users found'} />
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
                              {u.email} • {translateRole(u.role, lang)} •{' '}
                              {translateArea(u.area, lang)}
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
                                <span>
                                  {isSelf
                                    ? isBn
                                      ? 'বর্তমান অ্যাডমিন'
                                      : 'Current Admin'
                                    : isBn
                                      ? 'স্থগিত করুন'
                                      : 'Suspend'}
                                </span>
                              </>
                            ) : (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>{isBn ? 'সক্রিয় করুন' : 'Activate'}</span>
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
                        <th className="p-3.5">{isBn ? 'ব্যবহারকারী' : 'User'}</th>
                        <th className="p-3.5">{isBn ? 'ভূমিকা' : 'Role'}</th>
                        <th className="p-3.5">{isBn ? 'এলাকা' : 'Area'}</th>
                        <th className="p-3.5">{isBn ? 'যাচাই' : 'Verification'}</th>
                        <th className="p-3.5">{isBn ? 'অবস্থা' : 'Status'}</th>
                        <th className="p-3.5 text-right">{isBn ? 'পদক্ষেপ' : 'Action'}</th>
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
                            <td className="p-3.5 font-semibold">{translateRole(u.role, lang)}</td>
                            <td className="p-3.5">{translateArea(u.area, lang)}</td>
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
                                    <span>
                                      {isSelf
                                        ? isBn
                                          ? 'বর্তমান অ্যাডমিন'
                                          : 'Current Admin'
                                        : isBn
                                          ? 'স্থগিত করুন'
                                          : 'Suspend'}
                                    </span>
                                  </>
                                ) : (
                                  <>
                                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>{isBn ? 'সক্রিয় করুন' : 'Activate'}</span>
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
              <EmptyState title={isBn ? 'কোনো অর্ডার নেই' : 'No platform orders yet'} />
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
                          {formatDhakaDateTime(o.createdAt, lang)}
                        </span>
                      </div>
                      <h3 className="flex items-center gap-2 text-base font-bold text-dark-text">
                        <ClipboardList className="h-4 w-4 text-primary-green" aria-hidden="true" />
                        <span>
                          {o.foodName} ({formatDigits(o.quantity, lang)} ×{' '}
                          {formatBDT(o.unitPriceSnapshot, lang)})
                        </span>
                      </h3>
                      <p className="text-sm text-dark-text/75">
                        {isBn ? 'ক্রেতা: ' : 'Customer: '}
                        <strong>{o.customerName}</strong> • {isBn ? 'রেস্তোরাঁ: ' : 'Restaurant: '}
                        <strong>{o.restaurantName}</strong> ({translateArea(o.area, lang)})
                      </p>
                    </div>
                    <p className="text-lg font-bold text-primary-green">
                      {formatBDT(o.totalPrice, lang)}
                    </p>
                  </article>
                ))}
              </div>
            ))}

          {/* Tab 6: Reports, Strike Appeals & Abuse Flags (live backend) */}
          {activeTab === 'reports' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                  <p className="text-xs font-semibold text-dark-text/70">
                    {isBn ? 'একই আইপি থেকে একাধিক সাইনআপ (৭ দিন)' : 'Shared Signup IPs (7d)'}
                  </p>
                  <p className="mt-1 text-2xl font-bold text-dark-text">
                    {formatDigits(flags.sharedIps.length, lang)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                  <p className="text-xs font-semibold text-dark-text/70">
                    {isBn ? 'অতিরিক্ত অর্ডার বাতিলকারী (৭ দিন)' : 'Frequent Cancellers (7d)'}
                  </p>
                  <p className="mt-1 text-2xl font-bold text-amber-700">
                    {formatDigits(flags.frequentCancels.length, lang)}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <h2 className="flex items-center gap-2 text-base font-bold text-dark-text">
                  <Flag className="h-4 w-4 text-primary-green" aria-hidden="true" />
                  {isBn ? 'ব্যবহারকারীদের রিপোর্ট' : 'Submitted Reports'}
                </h2>
                {reports.length === 0 ? (
                  <EmptyState title={isBn ? 'কোনো রিপোর্ট নেই' : 'No reports submitted'} />
                ) : (
                  reports.map((r) => (
                    <article
                      key={r.id}
                      className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center"
                    >
                      <div className="space-y-1">
                        <p className="text-xs font-bold text-primary-green">
                          {r.type} • {r.status.toUpperCase()} • {formatDhakaDateTime(r.createdAt, lang)}
                        </p>
                        <p className="text-sm font-semibold text-dark-text">{r.note}</p>
                        <p className="text-xs text-dark-text/70">
                          {r.reporter?.name ?? 'User'} ({r.reporter?.role ?? '-'})
                        </p>
                      </div>
                      {r.status === 'open' && (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              void resolveAdminReport(r.id, 'upheld').then(() => {
                                toast.success(isBn ? 'রিপোর্ট অনুমোদিত হয়েছে।' : 'Report upheld.');
                                void loadAll();
                              });
                            }}
                            className="min-h-[38px] rounded-lg bg-red-700 px-3 text-xs font-semibold text-white"
                          >
                            {isBn ? 'সত্য / স্ট্রাইক' : 'Uphold'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              void resolveAdminReport(r.id, 'dismissed').then(() => {
                                toast.success(isBn ? 'রিপোর্ট বাতিল হয়েছে।' : 'Report dismissed.');
                                void loadAll();
                              });
                            }}
                            className="min-h-[38px] rounded-lg border border-slate-200 px-3 text-xs font-semibold"
                          >
                            {isBn ? 'খারিজ' : 'Dismiss'}
                          </button>
                        </div>
                      )}
                    </article>
                  ))
                )}
              </div>

              <div className="space-y-3">
                <h2 className="text-base font-bold text-dark-text">
                  {isBn ? 'স্ট্রাইক আপিল' : 'Strike Appeals'}
                </h2>
                {appeals.length === 0 ? (
                  <EmptyState title={isBn ? 'কোনো আপিল নেই' : 'No pending strike appeals'} />
                ) : (
                  appeals.map((a) => (
                    <article
                      key={a.id}
                      className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="font-bold text-dark-text">
                          {a.customer?.name ?? 'Customer'} ({a.customer?.email ?? ''})
                        </p>
                        <p className="text-xs text-dark-text/75">
                          {a.type} (+{formatDigits(a.points, lang)} pts) •{' '}
                          {a.appealNote ?? ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          void removeAdminStrike(a.id).then(() => {
                            toast.success(isBn ? 'স্ট্রাইক সরানো হয়েছে।' : 'Strike removed.');
                            void loadAll();
                          });
                        }}
                        className="min-h-[38px] rounded-lg bg-primary-green px-4 text-xs font-semibold text-white"
                      >
                        {isBn ? 'স্ট্রাইক মওকুফ করুন' : 'Remove Strike'}
                      </button>
                    </article>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Tab 7: Areas CRUD */}
          {activeTab === 'areas' && (
            <div className="space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (newAreaName.trim().length < 2) return;
                  void createAdminArea(newAreaName)
                    .then(() => {
                      setNewAreaName('');
                      toast.success(isBn ? 'নতুন এলাকা যোগ হয়েছে।' : 'Area added.');
                      void loadAll();
                    })
                    .catch((err: unknown) => {
                      toast.error(err instanceof ApiServiceError ? err.message : 'Unable to add area.');
                    });
                }}
                className="flex gap-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
              >
                <input
                  type="text"
                  value={newAreaName}
                  onChange={(e) => {
                    setNewAreaName(e.target.value);
                  }}
                  placeholder={isBn ? 'নতুন এলাকার নাম (যেমন: খিলগাঁও)' : 'New area name'}
                  className="h-11 flex-1 rounded-lg border border-slate-200 px-3 text-sm"
                />
                <button
                  type="submit"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-primary-green px-4 text-sm font-semibold text-white"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>{isBn ? 'এলাকা যোগ' : 'Add Area'}</span>
                </button>
              </form>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {areasList.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs"
                  >
                    <span className="inline-flex items-center gap-2 font-semibold text-dark-text">
                      <MapPin className="h-4 w-4 text-fresh-green" aria-hidden="true" />
                      {a.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        void deleteAdminArea(a.id)
                          .then(() => {
                            toast.success(isBn ? 'এলাকা মুছে ফেলা হয়েছে।' : 'Area deleted.');
                            void loadAll();
                          })
                          .catch((err: unknown) => {
                            toast.error(
                              err instanceof ApiServiceError ? err.message : 'Area is in use.'
                            );
                          });
                      }}
                      aria-label={`Delete ${a.name}`}
                      className="rounded-lg p-2 text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tab 8: Community Store Requests */}
          {activeTab === 'requests' &&
            (storeRequests.length === 0 ? (
              <EmptyState title={isBn ? 'কোনো দোকান অনুরোধ নেই' : 'No store requests yet'} />
            ) : (
              <div className="space-y-3">
                {storeRequests.map((reqItem) => (
                  <article
                    key={reqItem.id}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="flex items-center gap-2 font-bold text-dark-text">
                        <Store className="h-4 w-4 text-fresh-green" aria-hidden="true" />
                        <span>{reqItem.shopName}</span>
                        <span className="rounded-full bg-soft-bg px-2 py-0.5 text-xs">
                          {reqItem.areaName}
                        </span>
                      </p>
                      <p className="text-xs text-dark-text/75">
                        {isBn ? 'ভোট:' : 'Votes:'} {formatDigits(reqItem.votes, lang)} •{' '}
                        {reqItem.status}
                        {reqItem.note ? ` • ${reqItem.note}` : ''}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {reqItem.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => {
                            void updateAdminStoreRequest(reqItem.id, 'reviewed').then(() => {
                              toast.success(isBn ? 'পর্যালোচিত হিসেবে চিহ্নিত।' : 'Marked reviewed.');
                              void loadAll();
                            });
                          }}
                          className="min-h-[38px] rounded-lg border border-slate-200 px-3 text-xs font-semibold"
                        >
                          {isBn ? 'পর্যালোচিত' : 'Mark Reviewed'}
                        </button>
                      )}
                      {reqItem.status !== 'onboarded' && (
                        <button
                          type="button"
                          onClick={() => {
                            void updateAdminStoreRequest(reqItem.id, 'onboarded').then(() => {
                              toast.success(isBn ? 'যুক্ত হিসেবে চিহ্নিত!' : 'Marked onboarded!');
                              void loadAll();
                            });
                          }}
                          className="min-h-[38px] rounded-lg bg-primary-green px-3 text-xs font-semibold text-white"
                        >
                          {isBn ? 'অনবোর্ড সম্পন্ন' : 'Onboarded'}
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            ))}

          {/* Tab 4: Donations Viewer */}
          {activeTab === 'donations' &&
            (donations.length === 0 ? (
              <EmptyState title={isBn ? 'কোনো অনুদান নেই' : 'No platform donations yet'} />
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
                          {isBn ? 'নিরাপদ শেষ সময়: ' : 'Safe until: '}
                          {formatDhakaDateTime(d.safeUntil, lang)}
                        </span>
                      </div>
                      <h3 className="flex items-center gap-2 text-base font-bold text-dark-text">
                        <HeartHandshake className="h-4 w-4 text-fresh-green" aria-hidden="true" />
                        <span>
                          {d.foodName} — {formatDigits(d.quantity, lang)}{' '}
                          {isBn ? 'টি অংশ' : 'portions'}
                        </span>
                      </h3>
                      <p className="text-sm text-dark-text/75">
                        {isBn ? 'রেস্তোরাঁ: ' : 'From: '}
                        <strong>{d.restaurantName}</strong> ({translateArea(d.area, lang)}) •{' '}
                        {isBn ? 'এনজিও: ' : 'NGO: '}
                        <strong>
                          {d.acceptedByNgoName ?? (isBn ? 'অনির্ধারিত' : 'Unclaimed')}
                        </strong>
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            ))}

          {/* Tab 6: Reports, Strike Appeals & Abuse Flags (live backend) */}
          {activeTab === 'reports' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                  <p className="text-xs font-semibold text-dark-text/70">
                    {isBn ? 'একই আইপি থেকে একাধিক সাইনআপ (৭ দিন)' : 'Shared Signup IPs (7d)'}
                  </p>
                  <p className="mt-1 text-2xl font-bold text-dark-text">
                    {formatDigits(flags.sharedIps.length, lang)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                  <p className="text-xs font-semibold text-dark-text/70">
                    {isBn ? 'অতিরিক্ত অর্ডার বাতিলকারী (৭ দিন)' : 'Frequent Cancellers (7d)'}
                  </p>
                  <p className="mt-1 text-2xl font-bold text-amber-700">
                    {formatDigits(flags.frequentCancels.length, lang)}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <h2 className="flex items-center gap-2 text-base font-bold text-dark-text">
                  <Flag className="h-4 w-4 text-primary-green" aria-hidden="true" />
                  {isBn ? 'ব্যবহারকারীদের রিপোর্ট' : 'Submitted Reports'}
                </h2>
                {reports.length === 0 ? (
                  <EmptyState title={isBn ? 'কোনো রিপোর্ট নেই' : 'No reports submitted'} />
                ) : (
                  reports.map((r) => (
                    <article
                      key={r.id}
                      className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center"
                    >
                      <div className="space-y-1">
                        <p className="text-xs font-bold text-primary-green">
                          {r.type} • {r.status.toUpperCase()} • {formatDhakaDateTime(r.createdAt, lang)}
                        </p>
                        <p className="text-sm font-semibold text-dark-text">{r.note}</p>
                        <p className="text-xs text-dark-text/70">
                          {r.reporter?.name ?? 'User'} ({r.reporter?.role ?? '-'})
                        </p>
                      </div>
                      {r.status === 'open' && (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              void resolveAdminReport(r.id, 'upheld').then(() => {
                                toast.success(isBn ? 'রিপোর্ট অনুমোদিত হয়েছে।' : 'Report upheld.');
                                void loadAll();
                              });
                            }}
                            className="min-h-[38px] rounded-lg bg-red-700 px-3 text-xs font-semibold text-white"
                          >
                            {isBn ? 'সত্য / স্ট্রাইক' : 'Uphold'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              void resolveAdminReport(r.id, 'dismissed').then(() => {
                                toast.success(isBn ? 'রিপোর্ট বাতিল হয়েছে।' : 'Report dismissed.');
                                void loadAll();
                              });
                            }}
                            className="min-h-[38px] rounded-lg border border-slate-200 px-3 text-xs font-semibold"
                          >
                            {isBn ? 'খারিজ' : 'Dismiss'}
                          </button>
                        </div>
                      )}
                    </article>
                  ))
                )}
              </div>

              <div className="space-y-3">
                <h2 className="text-base font-bold text-dark-text">
                  {isBn ? 'স্ট্রাইক আপিল' : 'Strike Appeals'}
                </h2>
                {appeals.length === 0 ? (
                  <EmptyState title={isBn ? 'কোনো আপিল নেই' : 'No pending strike appeals'} />
                ) : (
                  appeals.map((a) => (
                    <article
                      key={a.id}
                      className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="font-bold text-dark-text">
                          {a.customer?.name ?? 'Customer'} ({a.customer?.email ?? ''})
                        </p>
                        <p className="text-xs text-dark-text/75">
                          {a.type} (+{formatDigits(a.points, lang)} pts) •{' '}
                          {a.appealNote ?? ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          void removeAdminStrike(a.id).then(() => {
                            toast.success(isBn ? 'স্ট্রাইক সরানো হয়েছে।' : 'Strike removed.');
                            void loadAll();
                          });
                        }}
                        className="min-h-[38px] rounded-lg bg-primary-green px-4 text-xs font-semibold text-white"
                      >
                        {isBn ? 'স্ট্রাইক মওকুফ করুন' : 'Remove Strike'}
                      </button>
                    </article>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Tab 7: Areas CRUD */}
          {activeTab === 'areas' && (
            <div className="space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (newAreaName.trim().length < 2) return;
                  void createAdminArea(newAreaName)
                    .then(() => {
                      setNewAreaName('');
                      toast.success(isBn ? 'নতুন এলাকা যোগ হয়েছে।' : 'Area added.');
                      void loadAll();
                    })
                    .catch((err: unknown) => {
                      toast.error(err instanceof ApiServiceError ? err.message : 'Unable to add area.');
                    });
                }}
                className="flex gap-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
              >
                <input
                  type="text"
                  value={newAreaName}
                  onChange={(e) => {
                    setNewAreaName(e.target.value);
                  }}
                  placeholder={isBn ? 'নতুন এলাকার নাম (যেমন: খিলগাঁও)' : 'New area name'}
                  className="h-11 flex-1 rounded-lg border border-slate-200 px-3 text-sm"
                />
                <button
                  type="submit"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-primary-green px-4 text-sm font-semibold text-white"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>{isBn ? 'এলাকা যোগ' : 'Add Area'}</span>
                </button>
              </form>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {areasList.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs"
                  >
                    <span className="inline-flex items-center gap-2 font-semibold text-dark-text">
                      <MapPin className="h-4 w-4 text-fresh-green" aria-hidden="true" />
                      {a.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        void deleteAdminArea(a.id)
                          .then(() => {
                            toast.success(isBn ? 'এলাকা মুছে ফেলা হয়েছে।' : 'Area deleted.');
                            void loadAll();
                          })
                          .catch((err: unknown) => {
                            toast.error(
                              err instanceof ApiServiceError ? err.message : 'Area is in use.'
                            );
                          });
                      }}
                      aria-label={`Delete ${a.name}`}
                      className="rounded-lg p-2 text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tab 8: Community Store Requests */}
          {activeTab === 'requests' &&
            (storeRequests.length === 0 ? (
              <EmptyState title={isBn ? 'কোনো দোকান অনুরোধ নেই' : 'No store requests yet'} />
            ) : (
              <div className="space-y-3">
                {storeRequests.map((reqItem) => (
                  <article
                    key={reqItem.id}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="flex items-center gap-2 font-bold text-dark-text">
                        <Store className="h-4 w-4 text-fresh-green" aria-hidden="true" />
                        <span>{reqItem.shopName}</span>
                        <span className="rounded-full bg-soft-bg px-2 py-0.5 text-xs">
                          {reqItem.areaName}
                        </span>
                      </p>
                      <p className="text-xs text-dark-text/75">
                        {isBn ? 'ভোট:' : 'Votes:'} {formatDigits(reqItem.votes, lang)} •{' '}
                        {reqItem.status}
                        {reqItem.note ? ` • ${reqItem.note}` : ''}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {reqItem.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => {
                            void updateAdminStoreRequest(reqItem.id, 'reviewed').then(() => {
                              toast.success(isBn ? 'পর্যালোচিত হিসেবে চিহ্নিত।' : 'Marked reviewed.');
                              void loadAll();
                            });
                          }}
                          className="min-h-[38px] rounded-lg border border-slate-200 px-3 text-xs font-semibold"
                        >
                          {isBn ? 'পর্যালোচিত' : 'Mark Reviewed'}
                        </button>
                      )}
                      {reqItem.status !== 'onboarded' && (
                        <button
                          type="button"
                          onClick={() => {
                            void updateAdminStoreRequest(reqItem.id, 'onboarded').then(() => {
                              toast.success(isBn ? 'যুক্ত হিসেবে চিহ্নিত!' : 'Marked onboarded!');
                              void loadAll();
                            });
                          }}
                          className="min-h-[38px] rounded-lg bg-primary-green px-3 text-xs font-semibold text-white"
                        >
                          {isBn ? 'অনবোর্ড সম্পন্ন' : 'Onboarded'}
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            ))}

          {/* Tab 5: Dynamic Pricing Logs */}
          {activeTab === 'pricing' &&
            (pricingLogs.length === 0 ? (
              <EmptyState
                title={isBn ? 'কোনো প্রাইসিং লগ নেই' : 'No dynamic pricing logs yet'}
                description={
                  isBn
                    ? 'দামের ধাপ পরিবর্তন হলে তা স্বয়ংক্রিয়ভাবে এখানে সংরক্ষিত হবে।'
                    : 'Price tier transitions will be logged here automatically.'
                }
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
                          {isBn
                            ? `${formatDigits(log.discountPercent, lang)}% ছাড়`
                            : `${String(log.discountPercent)}% OFF`}
                        </span>
                        <span className="text-xs text-dark-text/60">
                          {formatDhakaDateTime(log.timestamp, lang)}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-dark-text">
                        {getFoodTitle({ id: log.foodId, name: log.foodName }, lang)} •{' '}
                        <span className="font-medium text-dark-text/75">{log.restaurantName}</span>
                      </h3>
                      <p className="text-xs text-dark-text/70">
                        {translatePricingReason(log.reason, lang)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 rounded-xl bg-soft-bg px-3.5 py-2 text-sm font-bold">
                      <span className="text-dark-text/60 line-through">
                        {formatBDT(log.oldPrice, lang)}
                      </span>
                      <ArrowRight className="h-4 w-4 text-fresh-green" aria-hidden="true" />
                      <span className="text-primary-green">{formatBDT(log.newPrice, lang)}</span>
                    </div>
                  </article>
                ))}
              </div>
            ))}

          {/* Tab 6: Reports, Strike Appeals & Abuse Flags (live backend) */}
          {activeTab === 'reports' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                  <p className="text-xs font-semibold text-dark-text/70">
                    {isBn ? 'একই আইপি থেকে একাধিক সাইনআপ (৭ দিন)' : 'Shared Signup IPs (7d)'}
                  </p>
                  <p className="mt-1 text-2xl font-bold text-dark-text">
                    {formatDigits(flags.sharedIps.length, lang)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                  <p className="text-xs font-semibold text-dark-text/70">
                    {isBn ? 'অতিরিক্ত অর্ডার বাতিলকারী (৭ দিন)' : 'Frequent Cancellers (7d)'}
                  </p>
                  <p className="mt-1 text-2xl font-bold text-amber-700">
                    {formatDigits(flags.frequentCancels.length, lang)}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <h2 className="flex items-center gap-2 text-base font-bold text-dark-text">
                  <Flag className="h-4 w-4 text-primary-green" aria-hidden="true" />
                  {isBn ? 'ব্যবহারকারীদের রিপোর্ট' : 'Submitted Reports'}
                </h2>
                {reports.length === 0 ? (
                  <EmptyState title={isBn ? 'কোনো রিপোর্ট নেই' : 'No reports submitted'} />
                ) : (
                  reports.map((r) => (
                    <article
                      key={r.id}
                      className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center"
                    >
                      <div className="space-y-1">
                        <p className="text-xs font-bold text-primary-green">
                          {r.type} • {r.status.toUpperCase()} • {formatDhakaDateTime(r.createdAt, lang)}
                        </p>
                        <p className="text-sm font-semibold text-dark-text">{r.note}</p>
                        <p className="text-xs text-dark-text/70">
                          {r.reporter?.name ?? 'User'} ({r.reporter?.role ?? '-'})
                        </p>
                      </div>
                      {r.status === 'open' && (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              void resolveAdminReport(r.id, 'upheld').then(() => {
                                toast.success(isBn ? 'রিপোর্ট অনুমোদিত হয়েছে।' : 'Report upheld.');
                                void loadAll();
                              });
                            }}
                            className="min-h-[38px] rounded-lg bg-red-700 px-3 text-xs font-semibold text-white"
                          >
                            {isBn ? 'সত্য / স্ট্রাইক' : 'Uphold'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              void resolveAdminReport(r.id, 'dismissed').then(() => {
                                toast.success(isBn ? 'রিপোর্ট বাতিল হয়েছে।' : 'Report dismissed.');
                                void loadAll();
                              });
                            }}
                            className="min-h-[38px] rounded-lg border border-slate-200 px-3 text-xs font-semibold"
                          >
                            {isBn ? 'খারিজ' : 'Dismiss'}
                          </button>
                        </div>
                      )}
                    </article>
                  ))
                )}
              </div>

              <div className="space-y-3">
                <h2 className="text-base font-bold text-dark-text">
                  {isBn ? 'স্ট্রাইক আপিল' : 'Strike Appeals'}
                </h2>
                {appeals.length === 0 ? (
                  <EmptyState title={isBn ? 'কোনো আপিল নেই' : 'No pending strike appeals'} />
                ) : (
                  appeals.map((a) => (
                    <article
                      key={a.id}
                      className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="font-bold text-dark-text">
                          {a.customer?.name ?? 'Customer'} ({a.customer?.email ?? ''})
                        </p>
                        <p className="text-xs text-dark-text/75">
                          {a.type} (+{formatDigits(a.points, lang)} pts) •{' '}
                          {a.appealNote ?? ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          void removeAdminStrike(a.id).then(() => {
                            toast.success(isBn ? 'স্ট্রাইক সরানো হয়েছে।' : 'Strike removed.');
                            void loadAll();
                          });
                        }}
                        className="min-h-[38px] rounded-lg bg-primary-green px-4 text-xs font-semibold text-white"
                      >
                        {isBn ? 'স্ট্রাইক মওকুফ করুন' : 'Remove Strike'}
                      </button>
                    </article>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Tab 7: Areas CRUD */}
          {activeTab === 'areas' && (
            <div className="space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (newAreaName.trim().length < 2) return;
                  void createAdminArea(newAreaName)
                    .then(() => {
                      setNewAreaName('');
                      toast.success(isBn ? 'নতুন এলাকা যোগ হয়েছে।' : 'Area added.');
                      void loadAll();
                    })
                    .catch((err: unknown) => {
                      toast.error(err instanceof ApiServiceError ? err.message : 'Unable to add area.');
                    });
                }}
                className="flex gap-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
              >
                <input
                  type="text"
                  value={newAreaName}
                  onChange={(e) => {
                    setNewAreaName(e.target.value);
                  }}
                  placeholder={isBn ? 'নতুন এলাকার নাম (যেমন: খিলগাঁও)' : 'New area name'}
                  className="h-11 flex-1 rounded-lg border border-slate-200 px-3 text-sm"
                />
                <button
                  type="submit"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-primary-green px-4 text-sm font-semibold text-white"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>{isBn ? 'এলাকা যোগ' : 'Add Area'}</span>
                </button>
              </form>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {areasList.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs"
                  >
                    <span className="inline-flex items-center gap-2 font-semibold text-dark-text">
                      <MapPin className="h-4 w-4 text-fresh-green" aria-hidden="true" />
                      {a.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        void deleteAdminArea(a.id)
                          .then(() => {
                            toast.success(isBn ? 'এলাকা মুছে ফেলা হয়েছে।' : 'Area deleted.');
                            void loadAll();
                          })
                          .catch((err: unknown) => {
                            toast.error(
                              err instanceof ApiServiceError ? err.message : 'Area is in use.'
                            );
                          });
                      }}
                      aria-label={`Delete ${a.name}`}
                      className="rounded-lg p-2 text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tab 8: Community Store Requests */}
          {activeTab === 'requests' &&
            (storeRequests.length === 0 ? (
              <EmptyState title={isBn ? 'কোনো দোকান অনুরোধ নেই' : 'No store requests yet'} />
            ) : (
              <div className="space-y-3">
                {storeRequests.map((reqItem) => (
                  <article
                    key={reqItem.id}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="flex items-center gap-2 font-bold text-dark-text">
                        <Store className="h-4 w-4 text-fresh-green" aria-hidden="true" />
                        <span>{reqItem.shopName}</span>
                        <span className="rounded-full bg-soft-bg px-2 py-0.5 text-xs">
                          {reqItem.areaName}
                        </span>
                      </p>
                      <p className="text-xs text-dark-text/75">
                        {isBn ? 'ভোট:' : 'Votes:'} {formatDigits(reqItem.votes, lang)} •{' '}
                        {reqItem.status}
                        {reqItem.note ? ` • ${reqItem.note}` : ''}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {reqItem.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => {
                            void updateAdminStoreRequest(reqItem.id, 'reviewed').then(() => {
                              toast.success(isBn ? 'পর্যালোচিত হিসেবে চিহ্নিত।' : 'Marked reviewed.');
                              void loadAll();
                            });
                          }}
                          className="min-h-[38px] rounded-lg border border-slate-200 px-3 text-xs font-semibold"
                        >
                          {isBn ? 'পর্যালোচিত' : 'Mark Reviewed'}
                        </button>
                      )}
                      {reqItem.status !== 'onboarded' && (
                        <button
                          type="button"
                          onClick={() => {
                            void updateAdminStoreRequest(reqItem.id, 'onboarded').then(() => {
                              toast.success(isBn ? 'যুক্ত হিসেবে চিহ্নিত!' : 'Marked onboarded!');
                              void loadAll();
                            });
                          }}
                          className="min-h-[38px] rounded-lg bg-primary-green px-3 text-xs font-semibold text-white"
                        >
                          {isBn ? 'অনবোর্ড সম্পন্ন' : 'Onboarded'}
                        </button>
                      )}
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
          statusTarget?.nextStatus === 'SUSPENDED'
            ? isBn
              ? 'ব্যবহারকারী অ্যাকাউন্ট স্থগিত করবেন?'
              : 'Suspend User Account?'
            : isBn
              ? 'ব্যবহারকারী অ্যাকাউন্ট সক্রিয় করবেন?'
              : 'Activate User Account?'
        }
        description={
          statusTarget ? (
            <p>
              {statusTarget.nextStatus === 'SUSPENDED'
                ? isBn
                  ? `${statusTarget.target.name} (${statusTarget.target.email})-কে স্থগিত করবেন? তিনি আর লগইন করতে পারবেন না।`
                  : `Suspend ${statusTarget.target.name} (${statusTarget.target.email})? They will be blocked from signing in.`
                : isBn
                  ? `${statusTarget.target.name} (${statusTarget.target.email})-কে পুনরায় সক্রিয় করবেন?`
                  : `Re-activate ${statusTarget.target.name} (${statusTarget.target.email})?`}
            </p>
          ) : null
        }
        confirmLabel={
          statusTarget?.nextStatus === 'SUSPENDED'
            ? isBn
              ? 'অ্যাকাউন্ট স্থগিত করুন'
              : 'Suspend Account'
            : isBn
              ? 'অ্যাকাউন্ট সক্রিয় করুন'
              : 'Activate Account'
        }
      />
    </div>
  );
}
