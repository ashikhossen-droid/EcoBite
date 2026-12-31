import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import type { ZodSchema } from 'zod';
import { prisma } from '@ecobite/db';

const AREA_EN_TO_BN: Record<string, string> = {
  mirpur: 'মিরপুর',
  pallabi: 'পল্লবী',
  uttara: 'উত্তরা',
  dhanmondi: 'ধানমন্ডি',
  gulshan: 'গুলশান',
  banani: 'বনানী',
  mohammadpur: 'মোহাম্মদপুর',
  bashundhara: 'বসুন্ধরা',
  badda: 'বাড্ডা',
  motijheel: 'মতিঝিল',
};

const CATEGORY_EN_TO_BN: Record<string, string> = {
  'rice & biryani': 'ভাত ও বিরিয়ানি',
  bakery: 'বেকারি',
  'fast food': 'ফাস্ট ফুড',
  snacks: 'স্ন্যাকস',
  desserts: 'মিষ্টি',
  beverages: 'পানীয়',
  other: 'অন্যান্য',
};

export function normalizeCategory(input?: string): string {
  const trimmed = (input || '').trim();
  if (!trimmed) return '';
  return CATEGORY_EN_TO_BN[trimmed.toLowerCase()] ?? trimmed;
}

export async function resolveAreaId(areaOrId?: string | null): Promise<string | undefined> {
  const trimmed = (areaOrId || '').trim();
  if (!trimmed) return undefined;
  const bnName = AREA_EN_TO_BN[trimmed.toLowerCase()] ?? trimmed;
  const area = await prisma.area.findFirst({
    where: { OR: [{ id: trimmed }, { name: bnName }, { name: trimmed }] },
    select: { id: true },
  });
  return area?.id;
}

const isProd = (process.env.NODE_ENV || 'development') === 'production';

function requiredInProd(name: string, devFallback: string): string {
  const val = process.env[name];
  if (val) return val;
  if (isProd) throw new Error(`Missing required env var in production: ${name}`);
  return devFallback;
}

export const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: Number(process.env.API_PORT || 4000),
  CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:5173',
  JWT_SECRET: requiredInProd('JWT_SECRET', 'dev_jwt_secret_change_me'),
  CODE_HMAC_KEY: requiredInProd('CODE_HMAC_KEY', 'dev_hmac_key_change_me'),
  CODE_ENC_KEY: requiredInProd('CODE_ENC_KEY', '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef'),
  SERVICE_KEY: requiredInProd('SERVICE_KEY', ''),
  PRICING_URL: process.env.PRICING_URL || 'http://localhost:4100',
  MAIL_PROVIDER: process.env.MAIL_PROVIDER || 'console',
  SMTP_HOST: process.env.SMTP_HOST || '',
  SMTP_PORT: Number(process.env.SMTP_PORT || 587),
  SMTP_USER: process.env.SMTP_USER || '',
  SMTP_PASS: process.env.SMTP_PASS || '',
  MAIL_FROM: process.env.MAIL_FROM || 'no-reply@ecobite.local',
};

export function ok(res: Response, data: unknown, status = 200, extraMeta?: Record<string, unknown>) {
  res.status(status).json({
    data,
    meta: { serverTime: new Date().toISOString(), ...extraMeta },
  });
}

export function fail(res: Response, status: number, code: string, message: string, fields?: unknown) {
  res.status(status).json({ error: { code, message, ...(fields ? { fields } : {}) } });
}

export function validate(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      fail(res, 400, 'VALIDATION_ERROR', 'Invalid request body', parsed.error.flatten().fieldErrors);
      return;
    }
    req.body = parsed.data;
    next();
  };
}

export function hmacHash(value: string): string {
  return crypto.createHmac('sha256', env.CODE_HMAC_KEY).update(value).digest('hex');
}

export function hashIp(ip: string): string {
  return hmacHash(ip || 'unknown');
}

export function generateOtp(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export function normalizeDigits(str: string): string {
  const bn = '০১২৩৪৫৬৭৮৯';
  return str.replace(/[০-৯]/g, (d) => String(bn.indexOf(d)));
}

export const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next);
  };
