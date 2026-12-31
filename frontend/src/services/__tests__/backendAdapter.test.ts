import { describe, expect, it } from 'vitest';
import {
  mapBackendDonation,
  mapBackendItem,
  mapBackendPricingLog,
  mapBackendReservation,
  mapBackendUser,
  toBackendAreaName,
  toBackendCategory,
  toBackendRole,
} from '../backendAdapter';
import { unwrapApi } from '../api';

describe('backendAdapter & API envelope', () => {
  it('unwraps { data, meta } envelope cleanly', () => {
    const data = unwrapApi({
      data: { ok: true },
      meta: { serverTime: new Date().toISOString() },
    });
    expect(data).toEqual({ ok: true });
  });

  it('maps roles, areas, and categories bidirectionally', () => {
    expect(toBackendRole('RESTAURANT')).toBe('shop');
    expect(toBackendRole('NGO')).toBe('charity');
    expect(toBackendRole('CUSTOMER')).toBe('customer');

    expect(toBackendAreaName('Dhanmondi')).toBe('ধানমন্ডি');
    expect(toBackendAreaName('Bashundhara')).toBe('বসুন্ধরা');

    expect(toBackendCategory('Rice & Biryani')).toBe('ভাত ও বিরিয়ানি');
    expect(toBackendCategory('Fast Food')).toBe('ফাস্ট ফুড');
  });

  it('maps backend user, item, reservation, donation, and pricing log', () => {
    const user = mapBackendUser({
      id: 'u1',
      name: 'Owner',
      email: 'shop@ecobite.bd',
      phone: '01700000011',
      role: 'shop',
      status: 'active',
      emailVerifiedAt: '2026-12-30T10:00:00Z',
      shop: {
        id: 's1',
        name: 'Dhanmondi Biryani House',
        address: 'Road 4',
        status: 'approved',
        area: { id: 'a1', name: 'ধানমন্ডি' },
      },
    });
    expect(user.role).toBe('RESTAURANT');
    expect(user.area).toBe('Dhanmondi');
    expect(user.verified).toBe(true);
    expect(user.emailVerified).toBe(true);

    const item = mapBackendItem({
      id: 'i1',
      shopId: 's1',
      name: 'কাচ্চি প্যাক',
      description: 'তাজা খাবার',
      category: 'ভাত ও বিরিয়ানি',
      basePrice: 300,
      minPrice: 150,
      currentPrice: 195,
      discountPercentage: 35,
      qty: 5,
      closesAt: '2026-12-31T18:00:00Z',
      shop: {
        id: 's1',
        name: 'Dhanmondi Biryani House',
        address: 'Road 4',
        area: { id: 'a1', name: 'ধানমন্ডি' },
      },
    });
    expect(item.category).toBe('Rice & Biryani');
    expect(item.area).toBe('Dhanmondi');
    expect(item.originalPrice).toBe(300);
    expect(item.currentPrice).toBe(195);

    const order = mapBackendReservation({
      id: 'r1',
      itemId: 'i1',
      shopId: 's1',
      customerId: 'c1',
      qty: 2,
      unitPrice: 195,
      pickupCode: 'A7K9P2',
      status: 'reserved',
      expiresAt: '2026-12-31T17:00:00Z',
      createdAt: '2026-12-31T16:00:00Z',
      item: { name: 'কাচ্চি প্যাক' },
      shop: { id: 's1', name: 'Dhanmondi Biryani House', address: 'Road 4', area: { id: 'a1', name: 'ধানমন্ডি' } },
      customer: { name: 'Nusrat' },
    });
    expect(order.status).toBe('CONFIRMED');
    expect(order.totalPrice).toBe(390);
    expect(order.pickupCode).toBe('A7K9P2');

    const donation = mapBackendDonation({
      id: 'd1',
      itemId: 'i1',
      charityId: 'ch1',
      qty: 4,
      status: 'collected',
      collectBy: '2026-12-31T20:00:00Z',
      createdAt: '2026-12-31T18:00:00Z',
      collectedAt: '2026-12-31T19:00:00Z',
      item: {
        name: 'কাচ্চি প্যাক',
        shop: { id: 's1', name: 'Dhanmondi Biryani House', address: 'Road 4', area: { id: 'a1', name: 'ধানমন্ডি' } },
      },
      charity: { id: 'ch1', name: 'Asha', userId: 'ngo-u1' },
    });
    expect(donation.status).toBe('RECEIVED');
    expect(donation.acceptedByNgoId).toBe('ngo-u1');

    const log = mapBackendPricingLog({
      id: 'pl1',
      itemId: 'i1',
      oldPrice: 300,
      newPrice: 240,
      discountPercentage: 20,
      changedAt: '2026-12-31T15:00:00Z',
      item: { name: 'কাচ্চি প্যাক', shop: { name: 'Dhanmondi Biryani House' } },
    });
    expect(log.discountPercent).toBe(20);
  });
});
