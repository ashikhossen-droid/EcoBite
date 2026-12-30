import { beforeEach, describe, expect, it } from 'vitest';
import { CATEGORIES } from '../../types';
import { ApiServiceError } from '../api';
import { mockApi, setMockDelayMs } from '../mockApi';
import { resetMockDb } from '../mockData';

describe('mockApi business rules', () => {
  beforeEach(() => {
    setMockDelayMs(0);
    resetMockDb();
  });

  it('creates an order, decrements stock, rejects stale price, and restores stock on cancel', async () => {
    const { token: custToken } = await mockApi.login({
      email: 'customer@ecobite.bd',
      password: 'Password123',
    });

    const foods = await mockApi.listFoods();
    const target = foods.find((f) => f.id === 'food-1');
    expect(target).toBeDefined();
    if (!target) return;

    const initialQty = target.quantity;

    // Stale expected_unit_price triggers 409 conflict
    await expect(
      mockApi.createOrder(
        {
          food_id: target.id,
          quantity: 1,
          expected_unit_price: target.currentPrice + 50,
        },
        custToken
      )
    ).rejects.toMatchObject({ status: 409 });

    // Valid reservation succeeds with 6-digit code and decrements stock
    const order = await mockApi.createOrder(
      {
        food_id: target.id,
        quantity: 2,
        expected_unit_price: target.currentPrice,
      },
      custToken
    );

    expect(order.status).toBe('CONFIRMED');
    expect(order.pickupCode).toMatch(/^\d{6}$/);
    expect(order.totalPrice).toBe(target.currentPrice * 2);

    const updatedFood = await mockApi.getFoodById(target.id);
    expect(updatedFood.quantity).toBe(initialQty - 2);

    // Cancel restores stock
    const cancelled = await mockApi.cancelOrder(order.id, custToken);
    expect(cancelled.status).toBe('CANCELLED');

    const restoredFood = await mockApi.getFoodById(target.id);
    expect(restoredFood.quantity).toBe(initialQty);

    // Cannot cancel twice
    await expect(mockApi.cancelOrder(order.id, custToken)).rejects.toBeInstanceOf(
      ApiServiceError
    );
  });

  it('hides pickup codes from restaurant order list and verifies code once for owner restaurant only', async () => {
    const { token: custToken } = await mockApi.login({
      email: 'customer@ecobite.bd',
      password: 'Password123',
    });
    const { token: restToken } = await mockApi.login({
      email: 'restaurant@ecobite.bd',
      password: 'Password123',
    });
    const { token: otherRestToken } = await mockApi.login({
      email: 'gulshan.bakery@ecobite.bd',
      password: 'Password123',
    });

    const food = await mockApi.getFoodById('food-1');
    const order = await mockApi.createOrder(
      {
        food_id: food.id,
        quantity: 1,
        expected_unit_price: food.currentPrice,
      },
      custToken
    );

    const restOrders = await mockApi.getRestaurantOrders(restToken);
    const matching = restOrders.find((o) => o.id === order.id);
    expect(matching).toBeDefined();
    expect(matching?.pickupCode).toBeUndefined();

    // Another restaurant cannot verify this pickup code
    await expect(
      mockApi.verifyPickupCode(order.pickupCode ?? '', otherRestToken)
    ).rejects.toMatchObject({ status: 404 });

    // Owner restaurant completes the order
    const completed = await mockApi.verifyPickupCode(order.pickupCode ?? '', restToken);
    expect(completed.status).toBe('COMPLETED');

    // Reusing the same code fails
    await expect(
      mockApi.verifyPickupCode(order.pickupCode ?? '', restToken)
    ).rejects.toMatchObject({ status: 409 });
  });

  it('enforces verification, donation lifecycle, and admin suspension rules', async () => {
    const { token: pendingRestToken } = await mockApi.login({
      email: 'pending.restaurant@ecobite.bd',
      password: 'Password123',
    });
    await expect(
      mockApi.addRestaurantFood(
        {
          name: 'Unverified Meal',
          category: 'Snacks',
          originalPrice: 120,
          minPrice: 60,
          quantity: 2,
          closingTime: new Date(Date.now() + 3600_000).toISOString(),
          area: 'Mirpur',
        },
        pendingRestToken
      )
    ).rejects.toMatchObject({ status: 403 });

    const { token: restToken } = await mockApi.login({
      email: 'restaurant@ecobite.bd',
      password: 'Password123',
    });
    const { token: ngoToken } = await mockApi.login({
      email: 'ngo@ecobite.bd',
      password: 'Password123',
    });
    const { token: adminToken, user: adminUser } = await mockApi.login({
      email: 'admin@ecobite.bd',
      password: 'Password123',
    });

    // Restaurant creates donation, deducting stock
    const beforeFood = await mockApi.getFoodById('food-1');
    const don = await mockApi.createRestaurantDonation(
      {
        foodId: 'food-1',
        quantity: 2,
        safeUntil: new Date(Date.now() + 2 * 3600_000).toISOString(),
      },
      restToken
    );
    const afterFood = await mockApi.getFoodById('food-1');
    expect(afterFood.quantity).toBe(beforeFood.quantity - 2);

    // NGO accepts & receives donation
    const accepted = await mockApi.acceptNgoDonation(don.id, ngoToken);
    expect(accepted.status).toBe('ACCEPTED');
    const received = await mockApi.receiveNgoDonation(don.id, ngoToken);
    expect(received.status).toBe('RECEIVED');

    // Admin cannot suspend self
    await expect(
      mockApi.updateUserStatus(adminUser.id, 'SUSPENDED', adminToken)
    ).rejects.toMatchObject({ status: 400 });
  });

  it('provides 9 distinct listings with local images and ranks active meals ahead of expired ones', async () => {
    const foods = await mockApi.listFoods();
    expect(foods.length).toBe(54);
    for (const category of CATEGORIES) {
      const catItems = foods.filter((f) => f.category === category);
      expect(catItems.length).toBeGreaterThanOrEqual(8);
      for (const item of catItems) {
        expect(item.imageUrl).toMatch(/^\/images\/foods\/.+\.jpg$/);
      }
    }

    const nowMs = Date.now();
    let seenInactive = false;
    for (const f of foods) {
      const isLive = f.quantity > 0 && new Date(f.closingTime).getTime() > nowMs;
      if (!isLive) {
        seenInactive = true;
      } else {
        expect(seenInactive).toBe(false);
      }
    }
  });
});
