import express from 'express';
import { z } from 'zod';

const app = express();
app.use(express.json());

const SERVICE_KEY = process.env.SERVICE_KEY || '';
const PORT = Number(process.env.PRICING_PORT || 4100);

const itemSchema = z.object({
  id: z.string().min(1),
  basePrice: z.number().int().positive(),
  minPrice: z.number().int().positive(),
  closesAt: z.string().datetime(),
}).refine((d) => d.minPrice <= d.basePrice, { message: 'minPrice must be <= basePrice' });

const bodySchema = z.object({ items: z.array(itemSchema).max(100) });

const STEPS = [
  { maxMs: 60 * 60_000, discount: 50 },
  { maxMs: 120 * 60_000, discount: 35 },
  { maxMs: 180 * 60_000, discount: 20 },
  { maxMs: Infinity, discount: 0 },
];

const calcPrice = (base: number, min: number, discount: number) =>
  Math.max(min, Math.floor((base * (100 - discount)) / 100 + 0.5));

function priceItem(item: z.infer<typeof itemSchema>, nowMs: number) {
  const closesMs = new Date(item.closesAt).getTime();
  const leftMs = closesMs - nowMs;

  if (leftMs <= 0) {
    return { id: item.id, price: item.minPrice, discount: 50, nextChangeAt: null, sellable: false, schedule: [] };
  }

  const idx = STEPS.findIndex((s) => leftMs <= s.maxMs);
  const current = STEPS[idx];
  const price = calcPrice(item.basePrice, item.minPrice, current.discount);
  const nextChangeAt = idx > 0 ? new Date(closesMs - STEPS[idx - 1].maxMs).toISOString() : new Date(closesMs).toISOString();

  const schedule = STEPS.slice(0, idx + 1)
    .reverse()
    .map((s, i, arr) => ({
      discount: s.discount,
      price: calcPrice(item.basePrice, item.minPrice, s.discount),
      at: i === 0 ? new Date(nowMs).toISOString() : new Date(closesMs - arr[i].maxMs).toISOString(),
    }));

  return { id: item.id, price, discount: current.discount, nextChangeAt, sellable: true, schedule };
}

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'pricing', serverTime: new Date().toISOString() });
});

app.post('/price', (req, res) => {
  if (SERVICE_KEY && req.header('x-service-key') !== SERVICE_KEY) {
    res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Invalid service key' } });
    return;
  }
  const parsed = bodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid payload', fields: parsed.error.flatten().fieldErrors } });
    return;
  }
  const nowMs = Date.now();
  res.json({ data: parsed.data.items.map((it) => priceItem(it, nowMs)), meta: { serverTime: new Date(nowMs).toISOString() } });
});

app.listen(PORT, () => console.log(`[pricing] listening on :${PORT}`));
