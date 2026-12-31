import { ApiEnvelope, apiClient, unwrapApi } from './api';
import { isMockMode } from './auth';
import { BackendAreaRef, toFrontendArea } from './backendAdapter';

export type TrustLevel = 'New' | 'Trusted' | 'Limited' | 'Blocked';

export interface StrikeRecord {
  id: string;
  customerId: string;
  reservationId: string;
  type: 'no_show' | 'late_cancel' | 'report_upheld';
  points: number;
  appealNote?: string | null;
  appealedAt?: string | null;
  removedAt?: string | null;
  createdAt: string;
}

export interface CustomerTrustInfo {
  level: TrustLevel;
  points: number;
  maxActive: number;
  maxUnits: number;
  completedPickups: number;
  blockedUntil: string | null;
  reason: string;
  strikes: StrikeRecord[];
}

export interface BackendReview {
  id: string;
  authorId?: string | null;
  authorName: string;
  kind: 'customer' | 'donor' | 'ngo';
  targetId: string;
  areaName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface BackendStoreRequest {
  id: string;
  shopName: string;
  areaName: string;
  note: string;
  votes: number;
  status: 'pending' | 'reviewed' | 'onboarded';
  createdAt: string;
}

export interface BackendFavorite {
  id: string;
  customerId: string;
  shopId: string;
  shop?: { id: string; name: string; area?: BackendAreaRef | null } | null;
}

export interface BackendNotification {
  id: string;
  userId: string;
  title: string;
  body: string;
  link?: string | null;
  readAt?: string | null;
  createdAt: string;
}

export async function getMyTrust(): Promise<CustomerTrustInfo> {
  if (isMockMode()) {
    return {
      level: 'Trusted',
      points: 0,
      maxActive: 3,
      maxUnits: 5,
      completedPickups: 3,
      blockedUntil: null,
      reason: '৩+ সফল পিকআপ এবং শূন্য স্ট্রাইক পয়েন্ট।',
      strikes: [],
    };
  }
  const res = await apiClient.get<ApiEnvelope<CustomerTrustInfo>>('/trust/me');
  return unwrapApi(res.data);
}

export async function appealStrike(strikeId: string, note: string): Promise<StrikeRecord> {
  const res = await apiClient.post<ApiEnvelope<StrikeRecord>>(`/strikes/${strikeId}/appeal`, {
    note: note.trim(),
  });
  return unwrapApi(res.data);
}

export async function submitCustomerReport(payload: {
  reservationId: string;
  type: 'food_safety' | 'shop_closed';
  note: string;
}): Promise<void> {
  if (isMockMode()) return;
  await apiClient.post('/reports', {
    reservationId: payload.reservationId,
    type: payload.type,
    note: payload.note.trim(),
  });
}

export async function getReviewsApi(): Promise<BackendReview[]> {
  if (isMockMode()) return [];
  const res = await apiClient.get<ApiEnvelope<BackendReview[]>>('/reviews');
  return unwrapApi(res.data);
}

export async function createReviewApi(payload: {
  targetId: string;
  kind: 'customer' | 'donor' | 'ngo';
  areaName: string;
  rating: number;
  comment: string;
}): Promise<BackendReview> {
  const res = await apiClient.post<ApiEnvelope<BackendReview>>('/reviews', payload);
  return unwrapApi(res.data);
}

export async function getStoreRequestsApi(): Promise<BackendStoreRequest[]> {
  if (isMockMode()) return [];
  const res = await apiClient.get<ApiEnvelope<BackendStoreRequest[]>>('/store-requests');
  return unwrapApi(res.data);
}

export async function createStoreRequestApi(payload: {
  shopName: string;
  areaName: string;
  note: string;
}): Promise<BackendStoreRequest> {
  const res = await apiClient.post<ApiEnvelope<BackendStoreRequest>>('/store-requests', payload);
  return unwrapApi(res.data);
}

export async function voteStoreRequestApi(id: string): Promise<BackendStoreRequest> {
  const res = await apiClient.post<ApiEnvelope<BackendStoreRequest>>(
    `/store-requests/${id}/vote`
  );
  return unwrapApi(res.data);
}

export async function getBackendFavorites(): Promise<{ shopId: string; area: string }[]> {
  if (isMockMode()) return [];
  const res = await apiClient.get<ApiEnvelope<BackendFavorite[]>>('/favorites');
  return unwrapApi(res.data).map((f) => ({
    shopId: f.shopId,
    area: toFrontendArea(f.shop?.area?.name),
  }));
}

export async function addBackendFavorite(shopId: string): Promise<void> {
  if (isMockMode()) return;
  await apiClient.put(`/favorites/${shopId}`);
}

export async function removeBackendFavorite(shopId: string): Promise<void> {
  if (isMockMode()) return;
  await apiClient.delete(`/favorites/${shopId}`);
}

export async function getBackendNotifications(): Promise<BackendNotification[]> {
  if (isMockMode()) return [];
  const res = await apiClient.get<ApiEnvelope<BackendNotification[]>>('/notifications');
  return unwrapApi(res.data);
}

export async function markBackendNotificationRead(id: string): Promise<void> {
  if (isMockMode()) return;
  await apiClient.post(`/notifications/${id}/read`);
}

export async function markAllBackendNotificationsRead(): Promise<void> {
  if (isMockMode()) return;
  await apiClient.post('/notifications/read-all');
}
