import { env } from './core.js';

export interface PricedItem {
  id: string;
  price: number;
  discount: number;
  nextChangeAt: string | null;
  sellable: boolean;
  schedule: Array<{ discount: number; price: number; at: string }>;
}

export async function fetchPrices(
  items: Array<{ id: string; basePrice: number; minPrice: number; closesAt: Date }>,
  timeoutMs = 2000
): Promise<PricedItem[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${env.PRICING_URL}/price`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(env.SERVICE_KEY ? { 'x-service-key': env.SERVICE_KEY } : {}),
      },
      body: JSON.stringify({
        items: items.map((it) => ({
          id: it.id,
          basePrice: it.basePrice,
          minPrice: it.minPrice,
          closesAt: it.closesAt.toISOString(),
        })),
      }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`Pricing HTTP ${res.status}`);
    const json = (await res.json()) as { data: PricedItem[] };
    return json.data;
  } finally {
    clearTimeout(timer);
  }
}
