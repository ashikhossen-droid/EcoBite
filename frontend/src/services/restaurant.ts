import {
  CreateDonationPayload,
  Donation,
  FoodFormPayload,
  FoodItem,
  Order,
  RestaurantStats,
} from '../types';
import { ApiEnvelope, apiClient, unwrapApi } from './api';
import {
  BackendDonation,
  BackendItem,
  BackendReservation,
  mapBackendDonation,
  mapBackendItem,
  mapBackendReservation,
  toBackendCategory,
} from './backendAdapter';
import { mockApi } from './mockApi';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

interface BackendShopSummary {
  listed: number;
  sold: number;
  cash: number;
  expired: number;
  donated: number;
  upcomingPickups: number;
}

interface BackendVerifyPayload {
  id: string;
  itemId?: string;
  itemName: string;
  customerId?: string;
  customerName: string;
  qty: number;
  unitPrice?: number;
  totalCash: number;
  expiresAt: string;
}

export async function getRestaurantStats(): Promise<RestaurantStats> {
  if (USE_MOCK) {
    return mockApi.getRestaurantStats();
  }
  const [summaryRes, items] = await Promise.all([
    apiClient.get<ApiEnvelope<BackendShopSummary>>('/shop/summary'),
    getRestaurantFoods(),
  ]);
  const s = unwrapApi(summaryRes.data);
  const nowMs = Date.now();
  const activeListings = items.filter(
    (f) => f.quantity > 0 && new Date(f.closingTime).getTime() > nowMs
  ).length;
  return {
    totalOrders: s.sold + s.upcomingPickups,
    activeListings,
    revenue: s.cash,
    mealsSaved: s.sold + s.donated,
  };
}

export async function getRestaurantFoods(): Promise<FoodItem[]> {
  if (USE_MOCK) {
    return mockApi.getRestaurantFoods();
  }
  const res = await apiClient.get<ApiEnvelope<BackendItem[]>>('/shop/items');
  return unwrapApi(res.data).map(mapBackendItem);
}

export async function addRestaurantFood(payload: FoodFormPayload): Promise<FoodItem> {
  if (USE_MOCK) {
    return mockApi.addRestaurantFood(payload);
  }
  const closesMs = new Date(payload.closingTime).getTime();
  const madeAt = payload.madeAt ?? new Date(Date.now() - 30 * 60_000).toISOString();
  const safeUntil = payload.safeUntil ?? new Date(closesMs + 2 * 3600_000).toISOString();
  const allergens =
    payload.isSurpriseBag && (!payload.allergens || payload.allergens.length === 0)
      ? ['গম']
      : (payload.allergens ?? []);

  const res = await apiClient.post<ApiEnvelope<BackendItem>>('/shop/items', {
    name: payload.name.trim(),
    description: payload.description?.trim() || `${payload.name.trim()} — তাজা উদ্বৃত্ত খাবার।`,
    category: toBackendCategory(payload.category),
    imageUrl: payload.imageUrl?.trim() || null,
    allergens,
    isSurpriseBag: Boolean(payload.isSurpriseBag),
    basePrice: Math.round(payload.originalPrice),
    minPrice: Math.round(payload.minPrice),
    qty: Math.round(payload.quantity),
    madeAt,
    closesAt: payload.closingTime,
    safeUntil,
  });
  return mapBackendItem(unwrapApi(res.data));
}

export async function updateRestaurantFood(
  foodId: string,
  payload: FoodFormPayload
): Promise<FoodItem> {
  if (USE_MOCK) {
    return mockApi.updateRestaurantFood(foodId, payload);
  }
  const res = await apiClient.patch<ApiEnvelope<BackendItem>>(`/shop/items/${foodId}`, {
    name: payload.name.trim(),
    description: payload.description?.trim() || `${payload.name.trim()} — তাজা উদ্বৃত্ত খাবার।`,
    category: toBackendCategory(payload.category),
    imageUrl: payload.imageUrl?.trim() || null,
    isSurpriseBag: Boolean(payload.isSurpriseBag),
    basePrice: Math.round(payload.originalPrice),
    minPrice: Math.round(payload.minPrice),
    qty: Math.round(payload.quantity),
    closesAt: payload.closingTime,
  });
  return mapBackendItem(unwrapApi(res.data));
}

export async function deleteRestaurantFood(foodId: string): Promise<void> {
  if (USE_MOCK) {
    return mockApi.deleteRestaurantFood(foodId);
  }
  await apiClient.delete(`/shop/items/${foodId}`);
}

export async function getRestaurantOrders(): Promise<Order[]> {
  if (USE_MOCK) {
    return mockApi.getRestaurantOrders();
  }
  const res = await apiClient.get<ApiEnvelope<BackendReservation[]>>('/shop/reservations');
  return unwrapApi(res.data).map(mapBackendReservation);
}

export async function verifyPickupCode(code: string): Promise<Order> {
  if (USE_MOCK) {
    return mockApi.verifyPickupCode(code);
  }
  const normalized = code.trim().toUpperCase();
  const verifyRes = await apiClient.post<ApiEnvelope<BackendVerifyPayload>>('/shop/pickup/verify', {
    code: normalized,
  });
  const verified = unwrapApi(verifyRes.data);
  await apiClient.post<ApiEnvelope<{ pickedUp: boolean }>>('/shop/pickup/confirm', {
    reservationId: verified.id,
    code: normalized,
  });
  return {
    id: verified.id,
    foodId: verified.itemId ?? '',
    foodName: verified.itemName,
    restaurantId: '',
    restaurantName: '',
    restaurantAddress: '',
    area: 'Dhanmondi',
    customerId: verified.customerId ?? '',
    customerName: verified.customerName,
    quantity: verified.qty,
    unitPriceSnapshot: verified.unitPrice ?? Math.round(verified.totalCash / Math.max(1, verified.qty)),
    totalPrice: verified.totalCash,
    pickupCode: normalized,
    status: 'COMPLETED',
    closingTime: verified.expiresAt,
    createdAt: new Date().toISOString(),
    completedAt: new Date().toISOString(),
  };
}

export async function getRestaurantDonations(): Promise<Donation[]> {
  if (USE_MOCK) {
    return mockApi.getRestaurantDonations();
  }
  const res = await apiClient.get<ApiEnvelope<BackendDonation[]>>('/shop/donations');
  return unwrapApi(res.data).map(mapBackendDonation);
}

export async function createRestaurantDonation(
  payload: CreateDonationPayload
): Promise<Donation> {
  if (USE_MOCK) {
    return mockApi.createRestaurantDonation(payload);
  }
  const res = await apiClient.post<ApiEnvelope<BackendDonation>>('/shop/donations', {
    itemId: payload.foodId,
    qty: payload.quantity,
    safeUntil: payload.safeUntil,
  });
  return mapBackendDonation(unwrapApi(res.data));
}
