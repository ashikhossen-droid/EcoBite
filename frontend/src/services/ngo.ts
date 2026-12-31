import { Donation, NgoStats } from '../types';
import { ApiEnvelope, apiClient, unwrapApi } from './api';
import { BackendDonation, mapBackendDonation } from './backendAdapter';
import { mockApi } from './mockApi';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

export async function getNgoDonations(status?: string): Promise<Donation[]> {
  if (USE_MOCK) {
    return mockApi.getNgoDonations(status);
  }
  const [activeRes, historyRes] = await Promise.all([
    apiClient.get<ApiEnvelope<BackendDonation[]>>('/charity/donations'),
    apiClient.get<ApiEnvelope<BackendDonation[]>>('/charity/history'),
  ]);
  const merged = [
    ...unwrapApi(activeRes.data).map(mapBackendDonation),
    ...unwrapApi(historyRes.data).map(mapBackendDonation),
  ];
  return status ? merged.filter((d) => d.status === status) : merged;
}

export async function acceptNgoDonation(id: string): Promise<Donation> {
  if (USE_MOCK) {
    return mockApi.acceptNgoDonation(id);
  }
  await apiClient.post(`/charity/donations/${id}/accept`);
  const list = await getNgoDonations();
  const found = list.find((d) => d.id === id);
  if (!found) {
    throw new Error('Accepted donation not found');
  }
  return found;
}

export async function rejectNgoDonation(id: string): Promise<void> {
  if (USE_MOCK) {
    return mockApi.rejectNgoDonation(id);
  }
  await apiClient.post(`/charity/donations/${id}/reject`);
}

export async function receiveNgoDonation(id: string, signature?: string): Promise<Donation> {
  if (USE_MOCK) {
    return mockApi.receiveNgoDonation(id);
  }
  const res = await apiClient.post<ApiEnvelope<BackendDonation>>(
    `/charity/donations/${id}/collected`,
    signature ? { signature } : {}
  );
  return mapBackendDonation(unwrapApi(res.data));
}

export async function getNgoStats(): Promise<NgoStats> {
  if (USE_MOCK) {
    return mockApi.getNgoStats();
  }
  const all = await getNgoDonations();
  const available = all.filter((d) => d.status === 'PENDING');
  const accepted = all.filter((d) => d.status === 'ACCEPTED');
  const received = all.filter((d) => d.status === 'RECEIVED');
  return {
    availableCount: available.length,
    acceptedCount: accepted.length,
    receivedCount: received.length,
    mealsDistributed: received.reduce((sum, d) => sum + d.quantity, 0),
  };
}
