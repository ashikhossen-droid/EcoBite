import {
  CreateDonationPayload,
  Donation,
  FoodFormPayload,
  FoodItem,
  Order,
  RestaurantStats,
} from '../types';
import { apiClient } from './api';
import { mockApi } from './mockApi';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

export async function getRestaurantStats(): Promise<RestaurantStats> {
  if (USE_MOCK) {
    return mockApi.getRestaurantStats();
  }
  const { data } = await apiClient.get<RestaurantStats>('/restaurant/stats');
  return data;
}

export async function getRestaurantFoods(): Promise<FoodItem[]> {
  if (USE_MOCK) {
    return mockApi.getRestaurantFoods();
  }
  const { data } = await apiClient.get<FoodItem[]>('/restaurant/foods');
  return data;
}

export async function addRestaurantFood(payload: FoodFormPayload): Promise<FoodItem> {
  if (USE_MOCK) {
    return mockApi.addRestaurantFood(payload);
  }
  const { data } = await apiClient.post<FoodItem>('/restaurant/foods', payload);
  return data;
}

export async function updateRestaurantFood(
  foodId: string,
  payload: FoodFormPayload
): Promise<FoodItem> {
  if (USE_MOCK) {
    return mockApi.updateRestaurantFood(foodId, payload);
  }
  const { data } = await apiClient.put<FoodItem>(`/restaurant/foods/${foodId}`, payload);
  return data;
}

export async function deleteRestaurantFood(foodId: string): Promise<void> {
  if (USE_MOCK) {
    return mockApi.deleteRestaurantFood(foodId);
  }
  await apiClient.delete(`/restaurant/foods/${foodId}`);
}

export async function getRestaurantOrders(): Promise<Order[]> {
  if (USE_MOCK) {
    return mockApi.getRestaurantOrders();
  }
  const { data } = await apiClient.get<Order[]>('/restaurant/orders');
  return data;
}

export async function verifyPickupCode(code: string): Promise<Order> {
  if (USE_MOCK) {
    return mockApi.verifyPickupCode(code);
  }
  const { data } = await apiClient.post<Order>('/restaurant/pickup/verify', { code });
  return data;
}

export async function getRestaurantDonations(): Promise<Donation[]> {
  if (USE_MOCK) {
    return mockApi.getRestaurantDonations();
  }
  const { data } = await apiClient.get<Donation[]>('/restaurant/donations');
  return data;
}

export async function createRestaurantDonation(
  payload: CreateDonationPayload
): Promise<Donation> {
  if (USE_MOCK) {
    return mockApi.createRestaurantDonation(payload);
  }
  const { data } = await apiClient.post<Donation>('/restaurant/donations', payload);
  return data;
}
