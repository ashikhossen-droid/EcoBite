import { Donation, NgoStats } from '../types';
import { apiClient } from './api';
import { mockApi } from './mockApi';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

export async function getNgoDonations(status?: string): Promise<Donation[]> {
  if (USE_MOCK) {
    return mockApi.getNgoDonations(status);
  }
  const query = status ? `?status=${encodeURIComponent(status)}` : '';
  const { data } = await apiClient.get<Donation[]>(`/ngo/donations${query}`);
  return data;
}

export async function acceptNgoDonation(id: string): Promise<Donation> {
  if (USE_MOCK) {
    return mockApi.acceptNgoDonation(id);
  }
  const { data } = await apiClient.patch<Donation>(`/ngo/donations/${id}/accept`);
  return data;
}

export async function rejectNgoDonation(id: string): Promise<void> {
  if (USE_MOCK) {
    return mockApi.rejectNgoDonation(id);
  }
  await apiClient.patch(`/ngo/donations/${id}/reject`);
}

export async function receiveNgoDonation(id: string): Promise<Donation> {
  if (USE_MOCK) {
    return mockApi.receiveNgoDonation(id);
  }
  const { data } = await apiClient.patch<Donation>(`/ngo/donations/${id}/receive`);
  return data;
}

export async function getNgoStats(): Promise<NgoStats> {
  if (USE_MOCK) {
    return mockApi.getNgoStats();
  }
  const { data } = await apiClient.get<NgoStats>('/ngo/stats');
  return data;
}
