import { Router } from 'express';
import bcrypt from 'bcrypt';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { prisma, Role, UserStatus, OrgStatus } from '@ecobite/db';
import { asyncHandler, fail, generateOtp, hashIp, hmacHash, normalizeDigits, ok, resolveAreaId, validate } from '../lib/core.js';
import { sendMail } from '../lib/mail.js';
import { requireAuth, signToken } from '../middleware/auth.js';

export const authRouter = Router();

const phoneRegex = /^01[3-9]\d{8}$/;

const registerLimiter = rateLimit({
  windowMs: 60 * 60_000,
  max: 10,
  message: { error: { code: 'RATE_LIMITED', message: 'Too many registrations from this IP' } },
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60_000,
  max: 20,
  message: { error: { code: 'RATE_LIMITED', message: 'Too many login attempts' } },
});

const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email().max(120),
  phone: z.string().transform(normalizeDigits).refine((v) => phoneRegex.test(v), 'Invalid Bangladeshi phone number'),
  password: z.string().min(8).max(100),
  role: z.enum(['customer', 'shop', 'charity']),
  areaId: z.string().min(1).optional(),
  area: z.string().min(1).optional(),
  orgName: z.string().min(2).max(100).optional(),
  address: z.string().min(3).max(200).optional(),
  registrationNo: z.string().min(2).max(60).optional(),
}).strict();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
}).strict();

const otpSchema = z.object({
  code: z.string().transform(normalizeDigits).refine((v) => /^\d{6}$/.test(v), 'OTP must be 6 digits'),
}).strict();

const updateMeSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  areaId: z.string().min(1).optional(),
  area: z.string().min(1).optional(),
}).strict();

async function issueOtp(userId: string, email: string) {
  const code = generateOtp();
  const expiresAt = new Date(Date.now() + 10 * 60_000);
  await prisma.emailOtp.create({ data: { userId, codeHash: hmacHash(code), expiresAt } });
  await sendMail(email, 'EcoBite Email Verification Code', `Your EcoBite OTP is: ${code} (valid for 10 minutes).`);
}

authRouter.post('/register', registerLimiter, validate(registerSchema), asyncHandler(async (req, res) => {
  const { name, email, phone, password, role, areaId: rawAreaId, area, orgName, address, registrationNo } = req.body;
  const resolvedAreaId = await resolveAreaId(rawAreaId || area);
  const effectiveOrgName = (orgName || name).trim();

  if ((role === 'shop' || role === 'charity') && (!effectiveOrgName || !address || !resolvedAreaId)) {
    fail(res, 400, 'VALIDATION_ERROR', 'orgName, address, and valid area are required for shop/charity');
    return;
  }
  if (role === 'charity' && !registrationNo) {
    fail(res, 400, 'VALIDATION_ERROR', 'registrationNo is required for charity');
    return;
  }

  const existing = await prisma.user.findFirst({
    where: { OR: [{ email: email.toLowerCase() }, { phone }] },
    select: { id: true },
  });
  if (existing) {
    fail(res, 409, 'CONFLICT', 'Email or phone already registered');
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const ipHash = hashIp(req.ip || '');

  const user = await prisma.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: { name, email: email.toLowerCase(), phone, passwordHash, role: role as Role, areaId: resolvedAreaId },
      select: {
        id: true, name: true, email: true, phone: true, role: true, status: true,
        areaId: true, emailVerifiedAt: true, createdAt: true,
        area: { select: { id: true, name: true } },
      },
    });
    if (role === 'shop') {
      await tx.shop.create({
        data: { ownerId: created.id, name: effectiveOrgName, address: address!, phone, areaId: resolvedAreaId!, status: OrgStatus.pending },
      });
    } else if (role === 'charity') {
      await tx.charity.create({
        data: { userId: created.id, name: effectiveOrgName, registrationNo: registrationNo!, address: address!, areaId: resolvedAreaId!, status: OrgStatus.pending },
      });
    }
    await tx.abuseEvent.create({ data: { userId: created.id, ipHash, type: 'register' } });
    return created;
  });

  const fullUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      id: true, name: true, email: true, phone: true, role: true, status: true,
      areaId: true, emailVerifiedAt: true, createdAt: true,
      area: { select: { id: true, name: true } },
      shop: { select: { id: true, name: true, address: true, status: true, area: { select: { id: true, name: true } } } },
      charity: { select: { id: true, name: true, address: true, registrationNo: true, status: true, area: { select: { id: true, name: true } } } },
    },
  });

  await issueOtp(user.id, user.email);
  ok(res, { token: signToken(user.id), user: fullUser ?? user }, 201);
}));

authRouter.post('/login', loginLimiter, validate(loginSchema), asyncHandler(async (req, res) => {
  const email = req.body.email.toLowerCase();
  const user = await prisma.user.findUnique({
    where: { email },
    include: {
      area: { select: { id: true, name: true } },
      shop: { select: { id: true, name: true, address: true, status: true, area: { select: { id: true, name: true } } } },
      charity: { select: { id: true, name: true, address: true, registrationNo: true, status: true, area: { select: { id: true, name: true } } } },
    },
  });
  if (!user || !(await bcrypt.compare(req.body.password, user.passwordHash))) {
    fail(res, 401, 'INVALID_CREDENTIALS', 'Invalid email or password');
    return;
  }
  if (user.status === UserStatus.suspended) {
    fail(res, 403, 'SUSPENDED', 'Account is suspended');
    return;
  }

  const { passwordHash: _, ...safeUser } = user;
  ok(res, { token: signToken(user.id), user: safeUser });
}));

authRouter.post('/verify-email', requireAuth, validate(otpSchema), asyncHandler(async (req, res) => {
  const userId = req.user!.id;
  if (req.user!.emailVerifiedAt) {
    ok(res, { verified: true });
    return;
  }

  const latest = await prisma.emailOtp.findFirst({
    where: { userId, usedAt: null },
    orderBy: { createdAt: 'desc' },
  });
  if (!latest || latest.expiresAt < new Date()) {
    fail(res, 400, 'OTP_EXPIRED', 'OTP is missing or expired');
    return;
  }
  if (latest.attempts >= 5) {
    fail(res, 429, 'OTP_LOCKED', 'Too many wrong attempts; request a new OTP');
    return;
  }

  if (latest.codeHash !== hmacHash(req.body.code)) {
    await prisma.emailOtp.update({ where: { id: latest.id }, data: { attempts: { increment: 1 } } });
    fail(res, 400, 'OTP_INVALID', 'Invalid OTP code');
    return;
  }

  await prisma.$transaction([
    prisma.emailOtp.update({ where: { id: latest.id }, data: { usedAt: new Date() } }),
    prisma.user.update({ where: { id: userId }, data: { emailVerifiedAt: new Date() } }),
  ]);

  ok(res, { verified: true });
}));

authRouter.post('/resend-otp', requireAuth, asyncHandler(async (req, res) => {
  if (req.user!.emailVerifiedAt) {
    ok(res, { verified: true });
    return;
  }

  const latest = await prisma.emailOtp.findFirst({
    where: { userId: req.user!.id },
    orderBy: { createdAt: 'desc' },
  });
  if (latest && Date.now() - latest.createdAt.getTime() < 60_000) {
    fail(res, 429, 'OTP_COOLDOWN', 'Please wait 60 seconds before requesting another OTP');
    return;
  }

  await issueOtp(req.user!.id, req.user!.email);
  ok(res, { sent: true });
}));

authRouter.get('/me', requireAuth, asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
    select: {
      id: true, name: true, email: true, phone: true, role: true, status: true,
      areaId: true, emailVerifiedAt: true, createdAt: true,
      area: { select: { id: true, name: true } },
      shop: { select: { id: true, name: true, address: true, status: true, area: { select: { id: true, name: true } } } },
      charity: { select: { id: true, name: true, address: true, registrationNo: true, status: true, area: { select: { id: true, name: true } } } },
    },
  });
  ok(res, user);
}));

authRouter.patch('/me', requireAuth, validate(updateMeSchema), asyncHandler(async (req, res) => {
  const areaId = req.body.areaId || req.body.area ? await resolveAreaId(req.body.areaId || req.body.area) : undefined;
  const updated = await prisma.user.update({
    where: { id: req.user!.id },
    data: {
      ...(req.body.name ? { name: req.body.name } : {}),
      ...(areaId ? { areaId } : {}),
    },
    select: {
      id: true, name: true, email: true, phone: true, role: true, status: true,
      areaId: true, emailVerifiedAt: true, createdAt: true,
      area: { select: { id: true, name: true } },
      shop: { select: { id: true, name: true, address: true, status: true, area: { select: { id: true, name: true } } } },
      charity: { select: { id: true, name: true, address: true, registrationNo: true, status: true, area: { select: { id: true, name: true } } } },
    },
  });
  ok(res, updated);
}));
