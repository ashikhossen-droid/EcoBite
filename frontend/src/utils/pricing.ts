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
