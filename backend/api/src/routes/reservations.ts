import { Router } from 'express';
import { z } from 'zod';
import { prisma, ItemStatus, OrgStatus, ReservationStatus, Role, StrikeType } from '@ecobite/db';
import { getCustomerTrust, shouldAddStrike, STRIKE_POINTS } from '@ecobite/db/dist/rules.js';
import { asyncHandler, fail, hashIp, ok, validate } from '../lib/core.js';
import { fetchPrices } from '../lib/pricing.js';
import { decryptPickupCode, encryptPickupCode, generatePickupCode, hashPickupCode } from '../lib/pickup.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

export const reservationsRouter = Router();
reservationsRouter.use(requireAuth, requireRole(Role.customer));

const createSchema = z.object({
  itemId: z.string().min(1),
  qty: z.number().int().min(1).max(50),
  expectedPrice: z.number().int().positive(),
}).strict();

reservationsRouter.post('/', validate(createSchema), asyncHandler(async (req, res) => {
  const customerId = req.user!.id;
  if (!req.user!.emailVerifiedAt) {
    fail(res, 403, 'EMAIL_NOT_VERIFIED', 'রিজার্ভ করার আগে ইমেইল ভেরিফাই করুন');
    return;
  }

  const itemPre = await prisma.item.findFirst({
    where: { id: req.body.itemId, status: ItemStatus.active, deletedAt: null, shop: { status: OrgStatus.approved } },
    select: { id: true, shopId: true, basePrice: true, minPrice: true, closesAt: true },
  });
  if (!itemPre) { fail(res, 404, 'NOT_FOUND', 'Item not found or unavailable'); return; }

  // 1. Check live price from pricing service BEFORE opening DB transaction (2s timeout)
  let priced;
  try {
    [priced] = await fetchPrices([itemPre], 2000);
  } catch {
    fail(res, 503, 'PRICING_UNAVAILABLE', 'দাম এখন পাওয়া যাচ্ছে না');
    return;
  }
  if (!priced || !priced.sellable) {
    fail(res, 409, 'NOT_SELLABLE', 'সময় শেষ—আর রিজার্ভ করা যাবে না');
    return;
  }
  if (priced.price !== req.body.expectedPrice) {
    fail(res, 409, 'PRICE_CHANGED', 'দাম বদলেছে, আবার দেখে নিশ্চিত করুন', { currentPrice: priced.price });
    return;
  }

  // 2. Check hourly limit (5 reservations/hour)
  const hourAgo = new Date(Date.now() - 60 * 60_000);
  const recentCount = await prisma.reservation.count({
    where: { customerId, createdAt: { gte: hourAgo } },
  });
  if (recentCount >= 5) {
    fail(res, 429, 'RATE_LIMITED', 'ঘণ্টায় সর্বোচ্চ ৫টি রিজার্ভেশন করা যাবে');
    return;
  }

  // 3. Transaction with strict lock order: customer -> item
  const ipHash = hashIp(req.ip || '');
  const now = new Date();
  const expiresAt = new Date(Math.min(now.getTime() + 60 * 60_000, itemPre.closesAt.getTime()));

  const result = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM users WHERE id = ${customerId} FOR UPDATE`;
    const lockedItems = await tx.$queryRaw<Array<{ id: string; qty: number; status: string }>>`
      SELECT id, qty, status FROM items WHERE id = ${itemPre.id} FOR UPDATE
    `;
    const lockedItem = lockedItems[0];
    if (!lockedItem || lockedItem.status !== 'active' || lockedItem.qty < req.body.qty) {
      return { error: [409, 'OUT_OF_STOCK', 'স্টক শেষ'] as const };
    }

    const trust = await getCustomerTrust(customerId, now);
    if (trust.maxActive === 0) {
      return { error: [403, 'TRUST_BLOCKED', trust.reason] as const };
    }
    const activeCount = await tx.reservation.count({
      where: { customerId, status: ReservationStatus.reserved, expiresAt: { gt: now } },
    });
    if (activeCount >= trust.maxActive) {
      return { error: [409, 'ACTIVE_LIMIT_REACHED', `আপনার সর্বোচ্চ ${trust.maxActive}টি অ্যাক্টিভ রিজার্ভেশন থাকতে পারে`] as const };
    }
    if (req.body.qty > trust.maxUnits) {
      return { error: [409, 'UNIT_LIMIT_REACHED', `আপনি একবারে সর্বোচ্চ ${trust.maxUnits}টি নিতে পারবেন`] as const };
    }

    // Generate unique pickup code for this shop's active reservations
    let code = generatePickupCode();
    let codeHash = hashPickupCode(code);
    for (let i = 0; i < 5; i++) {
      const clash = await tx.reservation.findFirst({
        where: { shopId: itemPre.shopId, codeHash, status: ReservationStatus.reserved },
        select: { id: true },
      });
      if (!clash) break;
      code = generatePickupCode();
      codeHash = hashPickupCode(code);
    }

    await tx.item.update({ where: { id: itemPre.id }, data: { qty: { decrement: req.body.qty } } });
    const created = await tx.reservation.create({
      data: {
        itemId: itemPre.id,
        shopId: itemPre.shopId,
        customerId,
        qty: req.body.qty,
        unitPrice: priced.price,
        codeHash,
        codeEncrypted: encryptPickupCode(code),
        status: ReservationStatus.reserved,
        expiresAt,
      },
    });
    await tx.abuseEvent.create({ data: { userId: customerId, ipHash, type: 'reserve' } });
    return { created, code };
  });

  if ('error' in result && result.error) {
    const [status, code, msg] = result.error;
    fail(res, status, code, msg);
    return;
  }

  const { codeHash: _h, codeEncrypted: _e, ...safe } = result.created;
  ok(res, { ...safe, pickupCode: result.code }, 201);
}));

reservationsRouter.get('/mine', asyncHandler(async (req, res) => {
  const rows = await prisma.reservation.findMany({
    where: { customerId: req.user!.id },
    orderBy: { createdAt: 'desc' },
    include: {
      item: { select: { id: true, name: true, imageUrl: true, basePrice: true, closesAt: true } },
      shop: { select: { id: true, name: true, address: true, area: { select: { id: true, name: true } } } },
    },
  });
  ok(
    res,
    rows.map(({ codeHash: _h, codeEncrypted, ...r }) => ({
      ...r,
      ...(r.status === ReservationStatus.reserved
        ? { pickupCode: decryptPickupCode(codeEncrypted) }
        : {}),
    }))
  );
}));

reservationsRouter.get('/:id', asyncHandler(async (req, res) => {
  const r = await prisma.reservation.findFirst({
    where: { id: req.params.id, customerId: req.user!.id },
    include: {
      item: { select: { name: true, imageUrl: true, basePrice: true, allergens: true, madeAt: true, safeUntil: true } },
      shop: { select: { name: true, address: true, phone: true, area: { select: { name: true } } } },
    },
  });
  if (!r) { fail(res, 404, 'NOT_FOUND', 'Reservation not found'); return; }
  const { codeHash: _h, codeEncrypted: _e, ...safe } = r;
  ok(res, safe);
}));

reservationsRouter.get('/:id/pickup-code', asyncHandler(async (req, res) => {
  const r = await prisma.reservation.findFirst({
    where: { id: req.params.id, customerId: req.user!.id },
    select: { id: true, status: true, expiresAt: true, codeEncrypted: true },
  });
  if (!r) { fail(res, 404, 'NOT_FOUND', 'Reservation not found'); return; }
  ok(res, { id: r.id, code: decryptPickupCode(r.codeEncrypted), status: r.status, expiresAt: r.expiresAt });
}));

reservationsRouter.post('/:id/cancel', asyncHandler(async (req, res) => {
  const customerId = req.user!.id;
  const now = new Date();
  const dayAgo = new Date(now.getTime() - 24 * 60 * 60_000);
  const dailyCancels = await prisma.reservation.count({
    where: { customerId, cancelledBy: 'customer', cancelledAt: { gte: dayAgo } },
  });
  if (dailyCancels >= 3) {
    fail(res, 429, 'RATE_LIMITED', 'দিনে সর্বোচ্চ ৩টি রিজার্ভেশন বাতিল করা যাবে');
    return;
  }

  const outcome = await prisma.$transaction(async (tx) => {
    const r = await tx.reservation.findFirst({ where: { id: req.params.id, customerId } });
    if (!r) return null;
    const upd = await tx.reservation.updateMany({
      where: { id: r.id, status: ReservationStatus.reserved },
      data: { status: ReservationStatus.cancelled, cancelledAt: now, cancelledBy: 'customer' },
    });
    if (upd.count === 1) {
      await tx.item.update({ where: { id: r.itemId }, data: { qty: { increment: r.qty } } });
      await tx.abuseEvent.create({ data: { userId: customerId, ipHash: hashIp(req.ip || ''), type: 'cancel' } });
      const leftMs = r.expiresAt.getTime() - now.getTime();
      if (leftMs < 15 * 60_000 && shouldAddStrike(r.createdAt, r.expiresAt)) {
        await tx.strike.createMany({
          data: [{ customerId, reservationId: r.id, type: StrikeType.late_cancel, points: STRIKE_POINTS[StrikeType.late_cancel] }],
          skipDuplicates: true,
        });
      }
    }
    return upd.count;
  });

  if (outcome === null) { fail(res, 404, 'NOT_FOUND', 'Reservation not found'); return; }
  if (outcome === 0) { fail(res, 409, 'ALREADY_CLOSED', 'Reservation already finalized'); return; }
  ok(res, { cancelled: true });
}));
