import { AdminStats, Donation, Order, PricingLog, User, UserStatus } from '../types';
import { apiClient } from './api';
import { mockApi } from './mockApi';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

export async function getAdminStats(): Promise<AdminStats> {
  if (USE_MOCK) {
    return mockApi.getAdminStats();
  }
  const { data } = await apiClient.get<AdminStats>('/admin/stats');
  return data;
}

export async function getPendingVerifications(): Promise<User[]> {
  if (USE_MOCK) {
    return mockApi.getAdminVerifications();
  }
  const { data } = await apiClient.get<User[]>('/admin/verifications');
  return data;
}

export async function verifyAccount(userId: string): Promise<User> {
  if (USE_MOCK) {
    return mockApi.verifyUser(userId);
  }
  const { data } = await apiClient.patch<User>(`/admin/verifications/${userId}`);
  return data;
}

export async function getAdminUsers(): Promise<User[]> {
  if (USE_MOCK) {
    return mockApi.getAdminUsers();
  }
  const { data } = await apiClient.get<User[]>('/admin/users');
  return data;
}

export async function updateUserStatus(userId: string, status: UserStatus): Promise<User> {
  if (USE_MOCK) {
    return mockApi.updateUserStatus(userId, status);
  }
  const { data } = await apiClient.patch<User>(`/admin/users/${userId}/status`, { status });
  return data;
}

export async function getAdminOrders(): Promise<Order[]> {
  if (USE_MOCK) {
    return mockApi.getAdminOrders();
  }
  const { data } = await apiClient.get<Order[]>('/admin/orders');
  return data;
}

export async function getAdminDonations(): Promise<Donation[]> {
  if (USE_MOCK) {
    return mockApi.getAdminDonations();
  }
  const { data } = await apiClient.get<Donation[]>('/admin/donations');
  return data;
}

export async function getAdminPricingLogs(): Promise<PricingLog[]> {
  if (USE_MOCK) {
    return mockApi.getAdminPricingLogs();
  }
  const { data } = await apiClient.get<PricingLog[]>('/admin/pricing-logs');
  return data;
}
