import { CreateOrderPayload, Order } from '../types';
import { apiClient } from './api';
import { mockApi } from './mockApi';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

export async function createOrder(payload: CreateOrderPayload): Promise<Order> {
  if (USE_MOCK) {
    return mockApi.createOrder(payload);
  }
  const { data } = await apiClient.post<Order>('/orders', payload);
  return data;
}

export async function getMyOrders(): Promise<Order[]> {
  if (USE_MOCK) {
    return mockApi.getMyOrders();
  }
  const { data } = await apiClient.get<Order[]>('/orders/my');
  return data;
}

export async function cancelOrder(orderId: string): Promise<Order> {
  if (USE_MOCK) {
    return mockApi.cancelOrder(orderId);
  }
  const { data } = await apiClient.patch<Order>(`/orders/${orderId}/cancel`);
  return data;
}
