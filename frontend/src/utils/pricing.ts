export interface DynamicPriceResult {
  tierDiscountPercent: number;
  currentPrice: number;
  actualDiscountPercent: number;
  savings: number;
  reason: string;
}

const FOUR_HOURS_MS = 4 * 60 * 60 * 1000;
const TWO_HOURS_MS = 2 * 60 * 60 * 1000;
const ONE_HOUR_MS = 60 * 60 * 1000;
const THIRTY_MIN_MS = 30 * 60 * 1000;

export function getDiscountTierForTimeLeft(msRemaining: number): {
  discountPercent: number;
  reason: string;
} {
  if (msRemaining > FOUR_HOURS_MS) {
    return { discountPercent: 0, reason: 'More than 4 hours before closing (0% tier)' };
  }
  if (msRemaining > TWO_HOURS_MS) {
    return { discountPercent: 20, reason: '2 to 4 hours before closing (20% tier)' };
  }
  if (msRemaining > ONE_HOUR_MS) {
    return { discountPercent: 35, reason: '1 to 2 hours before closing (35% tier)' };
  }
  if (msRemaining > THIRTY_MIN_MS) {
    return { discountPercent: 50, reason: '30m to 1h before closing (50% tier)' };
  }
  return { discountPercent: 60, reason: 'Under 30 minutes before closing (60% tier)' };
}

export interface NextPriceDropInfo {
  nextTierDiscountPercent: number;
  nextPrice: number;
  msUntilNextDrop: number;
  additionalSavings: number;
}

export interface PriceScheduleStep {
  key: 'over4h' | '2to4h' | '1to2h' | '30mto1h' | 'under30m';
  discountPercent: number;
  price: number;
}

export function calculateDynamicPrice(
  originalPrice: number,
  minPrice: number,
  closingTimeIso: string,
  nowMs: number = Date.now()
): DynamicPriceResult {
  const safeOriginal = Math.max(0, Math.round(originalPrice));
  const safeMin = Math.min(safeOriginal, Math.max(0, Math.round(minPrice)));

  const closingMs = new Date(closingTimeIso).getTime();
  const msRemaining = Number.isNaN(closingMs) ? 0 : closingMs - nowMs;

  const tier = getDiscountTierForTimeLeft(msRemaining);
  const rawDiscounted = Math.round(safeOriginal * (1 - tier.discountPercent / 100));
  const currentPrice = Math.max(safeMin, rawDiscounted);
  const savings = Math.max(0, safeOriginal - currentPrice);
  const actualDiscountPercent =
    safeOriginal > 0 && savings > 0 ? Math.round((savings / safeOriginal) * 100) : 0;

  return {
    tierDiscountPercent: tier.discountPercent,
    currentPrice,
    actualDiscountPercent,
    savings,
    reason: tier.reason,
  };
}

export function getNextPriceDrop(
  originalPrice: number,
  minPrice: number,
  closingTimeIso: string,
  nowMs: number = Date.now()
): NextPriceDropInfo | null {
  const safeOriginal = Math.max(0, Math.round(originalPrice));
  const safeMin = Math.min(safeOriginal, Math.max(0, Math.round(minPrice)));
  const closingMs = new Date(closingTimeIso).getTime();
  if (Number.isNaN(closingMs)) return null;

  const msRemaining = closingMs - nowMs;
  if (msRemaining <= THIRTY_MIN_MS) return null;

  const current = calculateDynamicPrice(safeOriginal, safeMin, closingTimeIso, nowMs);

  let nextTierDiscountPercent = 20;
  let thresholdMs = FOUR_HOURS_MS;

  if (msRemaining > FOUR_HOURS_MS) {
    nextTierDiscountPercent = 20;
    thresholdMs = FOUR_HOURS_MS;
  } else if (msRemaining > TWO_HOURS_MS) {
    nextTierDiscountPercent = 35;
    thresholdMs = TWO_HOURS_MS;
  } else if (msRemaining > ONE_HOUR_MS) {
    nextTierDiscountPercent = 50;
    thresholdMs = ONE_HOUR_MS;
  } else {
    nextTierDiscountPercent = 60;
    thresholdMs = THIRTY_MIN_MS;
  }

  const rawNextPrice = Math.round(safeOriginal * (1 - nextTierDiscountPercent / 100));
  const nextPrice = Math.max(safeMin, rawNextPrice);
  if (nextPrice >= current.currentPrice) {
    return null;
  }

  return {
    nextTierDiscountPercent,
    nextPrice,
    msUntilNextDrop: Math.max(0, msRemaining - thresholdMs),
    additionalSavings: current.currentPrice - nextPrice,
  };
}

export function getPriceSchedule(originalPrice: number, minPrice: number): PriceScheduleStep[] {
  const safeOriginal = Math.max(0, Math.round(originalPrice));
  const safeMin = Math.min(safeOriginal, Math.max(0, Math.round(minPrice)));
  const tiers: Array<{ key: PriceScheduleStep['key']; discountPercent: number }> = [
    { key: 'over4h', discountPercent: 0 },
    { key: '2to4h', discountPercent: 20 },
    { key: '1to2h', discountPercent: 35 },
    { key: '30mto1h', discountPercent: 50 },
    { key: 'under30m', discountPercent: 60 },
  ];
  return tiers.map((t) => ({
    key: t.key,
    discountPercent: t.discountPercent,
    price: Math.max(safeMin, Math.round(safeOriginal * (1 - t.discountPercent / 100))),
  }));
}
