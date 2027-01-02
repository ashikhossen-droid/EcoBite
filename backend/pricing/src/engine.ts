export interface PriceInputItem {
  id: string;
  basePrice: number;
  minPrice: number;
  closesAt: string;
}

export interface PriceStep {
  discount: number;
  price: number;
  at: string;
}

export interface PriceResult {
  id: string;
  price: number;
  discount: number;
  nextChangeAt: string | null;
  sellable: boolean;
  schedule: PriceStep[];
}

export const STEPS = [
  { maxMs: 30 * 60_000, discount: 60 },
  { maxMs: 60 * 60_000, discount: 50 },
  { maxMs: 120 * 60_000, discount: 35 },
  { maxMs: 240 * 60_000, discount: 20 },
  { maxMs: Infinity, discount: 0 },
];

export const calcPrice = (base: number, min: number, discount: number) =>
  Math.max(min, Math.floor((base * (100 - discount)) / 100 + 0.5));

export function priceItem(item: PriceInputItem, nowMs: number): PriceResult {
  const closesMs = new Date(item.closesAt).getTime();
  const leftMs = closesMs - nowMs;

  if (leftMs <= 0) {
    return {
      id: item.id,
      price: item.minPrice,
      discount: 60,
      nextChangeAt: null,
      sellable: false,
      schedule: [],
    };
  }

  const idx = STEPS.findIndex((s) => leftMs <= s.maxMs);
  const current = STEPS[idx];
  const price = calcPrice(item.basePrice, item.minPrice, current.discount);
  const nextChangeAt =
    idx > 0
      ? new Date(closesMs - STEPS[idx - 1].maxMs).toISOString()
      : new Date(closesMs).toISOString();

  const schedule = STEPS.slice(0, idx + 1)
    .reverse()
    .map((s, i) => ({
      discount: s.discount,
      price: calcPrice(item.basePrice, item.minPrice, s.discount),
      at: i === 0 ? new Date(nowMs).toISOString() : new Date(closesMs - s.maxMs).toISOString(),
    }));

  return { id: item.id, price, discount: current.discount, nextChangeAt, sellable: true, schedule };
}
