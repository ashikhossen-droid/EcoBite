import { CreateOrderPayload, Order } from '../types';
import { ApiEnvelope, apiClient, unwrapApi } from './api';
import { BackendReservation, mapBackendReservation } from './backendAdapter';
import { mockApi } from './mockApi';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

export async function createOrder(payload: CreateOrderPayload): Promise<Order> {
  if (USE_MOCK) {
    return mockApi.createOrder(payload);
  }
  const res = await apiClient.post<ApiEnvelope<BackendReservation>>('/reservations', {
    itemId: payload.food_id,
    qty: payload.quantity,
    expectedPrice: payload.expected_unit_price,
  });
  return mapBackendReservation(unwrapApi(res.data));
}

export async function getMyOrders(): Promise<Order[]> {
  if (USE_MOCK) {
    return mockApi.getMyOrders();
  }
  const res = await apiClient.get<ApiEnvelope<BackendReservation[]>>('/reservations/mine');
  return unwrapApi(res.data).map(mapBackendReservation);
}

export async function cancelOrder(orderId: string): Promise<Order> {
  if (USE_MOCK) {
    return mockApi.cancelOrder(orderId);
  }
  await apiClient.post<ApiEnvelope<{ cancelled: boolean }>>(`/reservations/${orderId}/cancel`);
  const list = await getMyOrders();
  const updated = list.find((o) => o.id === orderId);
  if (updated) return updated;
  return {
    id: orderId,
    foodId: '',
    foodName: '',
    restaurantId: '',
    restaurantName: '',
    restaurantAddress: '',
    area: 'Dhanmondi',
    customerId: '',
    customerName: '',
    quantity: 0,
    unitPriceSnapshot: 0,
    totalPrice: 0,
    status: 'CANCELLED',
    closingTime: new Date().toISOString(),
    createdAt: new Date().toISOString(),
  };
}
