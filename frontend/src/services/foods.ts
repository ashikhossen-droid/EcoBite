import { FoodCategory, FoodFilterParams, FoodItem, PublicStats } from '../types';
import { ApiEnvelope, apiClient, unwrapApi } from './api';
import {
  BackendItem,
  mapBackendItem,
  toBackendAreaName,
  toBackendCategory,
} from './backendAdapter';
import { mockApi } from './mockApi';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

interface BackendImpact {
  mealsSaved: number;
  moneySaved: number;
  mealsDonated: number;
  activeRestaurants?: number;
  partnerNgos?: number;
}

export async function getFoods(filters: FoodFilterParams = {}): Promise<FoodItem[]> {
  if (USE_MOCK) {
    return mockApi.listFoods(filters);
  }
  const params = new URLSearchParams();
  params.set('limit', '50');
  if (filters.area && filters.area !== 'All Areas') {
    params.set('area', toBackendAreaName(filters.area as FoodItem['area']));
  }
  if (filters.category && filters.category !== 'All Categories') {
    params.set('category', toBackendCategory(filters.category as FoodCategory));
  }
  if (filters.search?.trim()) params.set('q', filters.search.trim());
  if (filters.sort === 'lowest_price') params.set('sort', 'price');
  else if (filters.sort === 'highest_discount') params.set('sort', 'discount');
  else if (filters.sort === 'closing_soon') params.set('sort', 'ending');

  const query = params.toString();
  const res = await apiClient.get<ApiEnvelope<BackendItem[]>>(`/items${query ? `?${query}` : ''}`);
  return unwrapApi(res.data).map(mapBackendItem);
}

export async function getFoodById(id: string): Promise<FoodItem> {
  if (USE_MOCK) {
    return mockApi.getFoodById(id);
  }
  const res = await apiClient.get<ApiEnvelope<BackendItem>>(`/items/${id}`);
  return mapBackendItem(unwrapApi(res.data));
}

export async function getPublicStats(): Promise<PublicStats> {
  if (USE_MOCK) {
    return mockApi.getPublicStats();
  }
  const res = await apiClient.get<ApiEnvelope<BackendImpact>>('/impact');
  const raw = unwrapApi(res.data);
  return {
    mealsSaved: raw.mealsSaved,
    moneySavedBdt: raw.moneySaved,
    activeRestaurants: raw.activeRestaurants ?? 0,
    partnerNgos: raw.partnerNgos ?? 0,
  };
}
