import { AdminStats, Donation, Order, PricingLog, User, UserStatus } from '../types';
import { ApiEnvelope, apiClient, unwrapApi } from './api';
import {
  BackendAreaRef,
  BackendDonation,
  BackendPricingLog,
  BackendReservation,
  BackendUser,
  mapBackendDonation,
  mapBackendPricingLog,
  mapBackendReservation,
  mapBackendUser,
  toFrontendArea,
} from './backendAdapter';
import { BackendStoreRequest } from './extras';
import { mockApi } from './mockApi';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

interface BackendAdminStats {
  users: number;
  shops: number;
  charities: number;
  items: number;
  reservations: Array<{ status: string; _count: number }>;
  donations: Array<{ status: string; _count: number }>;
  openReports: number;
}

interface BackendPendingOrg {
  id: string;
  name: string;
  address: string;
  registrationNo?: string;
  createdAt: string;
  area?: { id: string; name: string } | null;
  owner?: { name: string; email: string; phone: string } | null;
  user?: { name: string; email: string; phone: string } | null;
}

interface BackendPendingPayload {
  shops: BackendPendingOrg[];
  charities: BackendPendingOrg[];
}

export interface AdminReportRecord {
  id: string;
  type: 'food_safety' | 'shop_closed' | 'customer_behavior';
  note: string;
  status: 'open' | 'upheld' | 'dismissed';
  createdAt: string;
  reporter?: { name: string; role: string } | null;
  reservation?: { id: string; customerId: string; shopId: string } | null;
}

export interface AdminAppealRecord {
  id: string;
  customerId: string;
  reservationId: string;
  type: 'no_show' | 'late_cancel' | 'report_upheld';
  points: number;
  appealNote?: string | null;
  appealedAt?: string | null;
  customer?: { name: string; email: string } | null;
}

export interface AdminAbuseFlags {
  sharedIps: Array<{ ipHash: string; _count: number }>;
  frequentCancels: Array<{ userId: string; _count: number }>;
}

export async function getAdminStats(): Promise<AdminStats> {
  if (USE_MOCK) {
    return mockApi.getAdminStats();
  }
  const res = await apiClient.get<ApiEnvelope<BackendAdminStats>>('/admin/stats');
  const raw = unwrapApi(res.data);
  const totalOrders = raw.reservations.reduce((s, r) => s + r._count, 0);
  const completedDonations =
    raw.donations.find((d) => d.status === 'collected')?._count ?? 0;
  return {
    totalUsers: raw.users,
    verifiedRestaurants: raw.shops,
    verifiedNgos: raw.charities,
    totalOrders,
    completedDonations,
  };
}

export async function getPendingVerifications(): Promise<User[]> {
  if (USE_MOCK) {
    return mockApi.getAdminVerifications();
  }
  const res = await apiClient.get<ApiEnvelope<BackendPendingPayload>>('/admin/pending');
  const raw = unwrapApi(res.data);
  const shops: User[] = raw.shops.map((s) => ({
    id: `shop:${s.id}`,
    orgId: s.id,
    name: s.name,
    email: s.owner?.email ?? '',
    phone: s.owner?.phone ?? '',
    role: 'RESTAURANT',
    area: toFrontendArea(s.area?.name),
    address: s.address,
    verified: false,
    status: 'ACTIVE',
    createdAt: s.createdAt,
  }));
  const charities: User[] = raw.charities.map((c) => ({
    id: `charity:${c.id}`,
    orgId: c.id,
    name: c.name,
    email: c.user?.email ?? '',
    phone: c.user?.phone ?? '',
    role: 'NGO',
    area: toFrontendArea(c.area?.name),
    address: c.address,
    registrationNo: c.registrationNo,
    verified: false,
    status: 'ACTIVE',
    createdAt: c.createdAt,
  }));
  return [...shops, ...charities];
}

export async function verifyAccount(userId: string): Promise<User> {
  if (USE_MOCK) {
    return mockApi.verifyUser(userId);
  }
  const [kind, orgId] = userId.includes(':') ? userId.split(':') : ['shop', userId];
  const endpoint = kind === 'charity' ? `/admin/charities/${orgId}` : `/admin/shops/${orgId}`;
  await apiClient.patch(endpoint, { status: 'approved' });
  return {
    id: userId,
    orgId,
    name: '',
    email: '',
    phone: '',
    role: kind === 'charity' ? 'NGO' : 'RESTAURANT',
    area: 'Dhanmondi',
    verified: true,
    status: 'ACTIVE',
    createdAt: new Date().toISOString(),
  };
}

export async function getAdminUsers(): Promise<User[]> {
  if (USE_MOCK) {
    return mockApi.getAdminUsers();
  }
  const res = await apiClient.get<ApiEnvelope<BackendUser[]>>('/admin/users');
  return unwrapApi(res.data).map(mapBackendUser);
}

export async function updateUserStatus(userId: string, status: UserStatus): Promise<User> {
  if (USE_MOCK) {
    return mockApi.updateUserStatus(userId, status);
  }
  const res = await apiClient.patch<ApiEnvelope<BackendUser>>(`/admin/users/${userId}`, {
    status: status === 'SUSPENDED' ? 'suspended' : 'active',
  });
  return mapBackendUser(unwrapApi(res.data));
}

export async function getAdminOrders(): Promise<Order[]> {
  if (USE_MOCK) {
    return mockApi.getAdminOrders();
  }
  const res = await apiClient.get<ApiEnvelope<BackendReservation[]>>('/admin/reservations');
  return unwrapApi(res.data).map(mapBackendReservation);
}

export async function getAdminDonations(): Promise<Donation[]> {
  if (USE_MOCK) {
    return mockApi.getAdminDonations();
  }
  const res = await apiClient.get<ApiEnvelope<BackendDonation[]>>('/admin/donations');
  return unwrapApi(res.data).map(mapBackendDonation);
}

export async function getAdminPricingLogs(): Promise<PricingLog[]> {
  if (USE_MOCK) {
    return mockApi.getAdminPricingLogs();
  }
  const res = await apiClient.get<ApiEnvelope<BackendPricingLog[]>>('/admin/pricing-logs');
  return unwrapApi(res.data).map(mapBackendPricingLog);
}

export async function getAdminReports(): Promise<AdminReportRecord[]> {
  if (USE_MOCK) return [];
  const res = await apiClient.get<ApiEnvelope<AdminReportRecord[]>>('/admin/reports');
  return unwrapApi(res.data);
}

export async function resolveAdminReport(
  reportId: string,
  status: 'upheld' | 'dismissed'
): Promise<void> {
  if (USE_MOCK) return;
  await apiClient.patch(`/admin/reports/${reportId}`, { status });
}

export async function getAdminAppeals(): Promise<AdminAppealRecord[]> {
  if (USE_MOCK) return [];
  const res = await apiClient.get<ApiEnvelope<AdminAppealRecord[]>>('/admin/appeals');
  return unwrapApi(res.data);
}

export async function removeAdminStrike(strikeId: string): Promise<void> {
  if (USE_MOCK) return;
  await apiClient.patch(`/admin/strikes/${strikeId}`, { remove: true });
}

export async function getAdminFlags(): Promise<AdminAbuseFlags> {
  if (USE_MOCK) return { sharedIps: [], frequentCancels: [] };
  const res = await apiClient.get<ApiEnvelope<AdminAbuseFlags>>('/admin/flags');
  return unwrapApi(res.data);
}

export async function getAdminAreas(): Promise<BackendAreaRef[]> {
  if (USE_MOCK) return [];
  const res = await apiClient.get<ApiEnvelope<BackendAreaRef[]>>('/areas');
  return unwrapApi(res.data);
}

export async function createAdminArea(name: string): Promise<BackendAreaRef> {
  const res = await apiClient.post<ApiEnvelope<BackendAreaRef>>('/admin/areas', {
    name: name.trim(),
  });
  return unwrapApi(res.data);
}

export async function deleteAdminArea(id: string): Promise<void> {
  await apiClient.delete(`/admin/areas/${id}`);
}

export async function getAdminStoreRequests(): Promise<BackendStoreRequest[]> {
  if (USE_MOCK) return [];
  const res = await apiClient.get<ApiEnvelope<BackendStoreRequest[]>>('/admin/store-requests');
  return unwrapApi(res.data);
}

export async function updateAdminStoreRequest(
  id: string,
  status: 'pending' | 'reviewed' | 'onboarded'
): Promise<BackendStoreRequest> {
  const res = await apiClient.patch<ApiEnvelope<BackendStoreRequest>>(
    `/admin/store-requests/${id}`,
    { status }
  );
  return unwrapApi(res.data);
}
