import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env, fail, ok } from './lib/core.js';
import { authRouter } from './routes/auth.js';
import { publicRouter } from './routes/public.js';
import { shopRouter } from './routes/shop.js';
import { reservationsRouter } from './routes/reservations.js';
import { customerRouter } from './routes/customer.js';
import { charityRouter } from './routes/charity.js';
import { adminRouter } from './routes/admin.js';

const app = express();
const allowedOrigins = env.CORS_ORIGIN.split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(helmet());
app.use(cors({ origin: allowedOrigins.length <= 1 ? allowedOrigins[0] : allowedOrigins }));
app.use(express.json());

app.get('/api/v1/health', (_req, res) => {
  ok(res, { status: 'ok', service: 'api' });
});

app.use('/api/v1/auth', authRouter);
app.use('/api/v1', publicRouter);
app.use('/api/v1/shop', shopRouter);
app.use('/api/v1/reservations', reservationsRouter);
app.use('/api/v1', customerRouter);
app.use('/api/v1/charity', charityRouter);
app.use('/api/v1/admin', adminRouter);

app.use((_req, res) => {
  fail(res, 404, 'NOT_FOUND', 'Endpoint not found');
});

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[api:error]', err.message);
  fail(res, 500, 'INTERNAL_ERROR', 'Something went wrong');
});

app.listen(env.PORT, () => console.log(`[api] listening on :${env.PORT}`));
