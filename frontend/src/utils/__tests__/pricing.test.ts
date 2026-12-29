import { describe, expect, it } from 'vitest';
import { calculateDynamicPrice, getNextPriceDrop, getPriceSchedule } from '../pricing';

const MIN = 60 * 1000;
const HOUR = 60 * MIN;

describe('calculateDynamicPrice', () => {
  const now = new Date('2026-12-29T10:00:00.000Z').getTime();

  it('applies 0% discount when more than 4 hours remain', () => {
    const closing = new Date(now + 4 * HOUR + 1000).toISOString();
    const res = calculateDynamicPrice(400, 150, closing, now);
    expect(res.tierDiscountPercent).toBe(0);
    expect(res.currentPrice).toBe(400);
    expect(res.actualDiscountPercent).toBe(0);
    expect(res.savings).toBe(0);
  });

  it('applies 20% discount when over 2h and up to 4h remain', () => {
    const exact4h = calculateDynamicPrice(400, 150, new Date(now + 4 * HOUR).toISOString(), now);
    expect(exact4h.tierDiscountPercent).toBe(20);
    expect(exact4h.currentPrice).toBe(320);

    const over2h = calculateDynamicPrice(
      400,
      150,
      new Date(now + 2 * HOUR + 1000).toISOString(),
      now
    );
    expect(over2h.tierDiscountPercent).toBe(20);
    expect(over2h.currentPrice).toBe(320);
    expect(over2h.actualDiscountPercent).toBe(20);
    expect(over2h.savings).toBe(80);
  });

  it('applies 35% discount when over 1h and up to 2h remain', () => {
    const exact2h = calculateDynamicPrice(200, 80, new Date(now + 2 * HOUR).toISOString(), now);
    expect(exact2h.tierDiscountPercent).toBe(35);
    expect(exact2h.currentPrice).toBe(130);
    expect(exact2h.actualDiscountPercent).toBe(35);
    expect(exact2h.savings).toBe(70);
  });

  it('applies 50% discount when over 30m and up to 1h remain', () => {
    const exact1h = calculateDynamicPrice(300, 100, new Date(now + 1 * HOUR).toISOString(), now);
    expect(exact1h.tierDiscountPercent).toBe(50);
    expect(exact1h.currentPrice).toBe(150);
    expect(exact1h.actualDiscountPercent).toBe(50);
  });

  it('applies 60% discount when up to 30m remain', () => {
    const exact30m = calculateDynamicPrice(500, 100, new Date(now + 30 * MIN).toISOString(), now);
    expect(exact30m.tierDiscountPercent).toBe(60);
    expect(exact30m.currentPrice).toBe(200);
    expect(exact30m.actualDiscountPercent).toBe(60);
    expect(exact30m.savings).toBe(300);
  });

  it('never drops below minPrice and recalculates actual discount percent', () => {
    const closing = new Date(now + 15 * MIN).toISOString();
    // 60% off 300 would be 120, but minPrice is 180 (actual discount = 40%)
    const res = calculateDynamicPrice(300, 180, closing, now);
    expect(res.tierDiscountPercent).toBe(60);
    expect(res.currentPrice).toBe(180);
    expect(res.actualDiscountPercent).toBe(40);
    expect(res.savings).toBe(120);
  });

  it('computes next upcoming price drop and clamps schedule by minPrice', () => {
    const closing45m = new Date(now + 45 * MIN).toISOString();
    const drop = getNextPriceDrop(400, 150, closing45m, now);
    expect(drop).not.toBeNull();
    expect(drop?.nextTierDiscountPercent).toBe(60);
    expect(drop?.nextPrice).toBe(160);
    expect(drop?.msUntilNextDrop).toBe(15 * MIN);

    // When minPrice prevents further reduction, returns null
    expect(getNextPriceDrop(400, 200, closing45m, now)).toBeNull();

    const schedule = getPriceSchedule(400, 180);
    expect(schedule.map((s) => s.price)).toEqual([400, 320, 260, 200, 180]);
  });
});
