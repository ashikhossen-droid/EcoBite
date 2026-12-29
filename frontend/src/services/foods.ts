import { FoodFilterParams, FoodItem, PublicStats } from '../types';
import { apiClient } from './api';
import { mockApi } from './mockApi';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

export async function getFoods(filters: FoodFilterParams = {}): Promise<FoodItem[]> {
  if (USE_MOCK) {
    return mockApi.listFoods(filters);
  }
  const params = new URLSearchParams();
  if (filters.area && filters.area !== 'All Areas') params.set('area', filters.area);
  if (filters.category && filters.category !== 'All Categories') {
    params.set('category', filters.category);
  }
  if (filters.search?.trim()) params.set('search', filters.search.trim());
  if (filters.sort) params.set('sort', filters.sort);

  const query = params.toString();
  const { data } = await apiClient.get<FoodItem[]>(`/foods${query ? `?${query}` : ''}`);
  return data;
}

export async function getFoodById(id: string): Promise<FoodItem> {
  if (USE_MOCK) {
    return mockApi.getFoodById(id);
  }
  const { data } = await apiClient.get<FoodItem>(`/foods/${id}`);
  return data;
}

export async function getPublicStats(): Promise<PublicStats> {
  if (USE_MOCK) {
    return mockApi.getPublicStats();
  }
  const { data } = await apiClient.get<PublicStats>('/stats/public');
  return data;
}
