import express from 'express';
import { z } from 'zod';
import { priceItem } from './engine.js';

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
