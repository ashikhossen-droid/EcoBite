import { Router } from 'express';
import { z } from 'zod';
import { prisma, DonationStatus, ItemStatus, OrgStatus, ReportType, ReservationStatus, Role } from '@ecobite/db';
import { asyncHandler, fail, normalizeCategory, normalizeDigits, ok, validate } from '../lib/core.js';
import { fetchPrices } from '../lib/pricing.js';
import { hashPickupCode } from '../lib/pickup.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

export const shopRouter = Router();
shopRouter.use(requireAuth, requireRole(Role.shop));

// Simple in-memory failed pickup attempts tracker (5 per shop per 10 min)
const failedPickups = new Map<string, number[]>();
function isPickupLocked(shopId: string): boolean {
  const now = Date.now();
  const list = (failedPickups.get(shopId) || []).filter((t) => now - t < 10 * 60_000);
  failedPickups.set(shopId, list);
  return list.length >= 5;
}
function recordFailedPickup(shopId: string) {
  const now = Date.now();
  const list = (failedPickups.get(shopId) || []).filter((t) => now - t < 10 * 60_000);
  list.push(now);
  failedPickups.set(shopId, list);
}

const CATEGORIES = ['ভাত ও বিরিয়ানি', 'বেকারি', 'ফাস্ট ফুড', 'স্ন্যাকস', 'মিষ্টি', 'পানীয়', 'অন্যান্য'] as const;
const ALLERGENS = ['দুধ', 'ডিম', 'বাদাম', 'গম', 'মাছ/চিংড়ি', 'সয়া'] as const;

const profileSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  address: z.string().min(3).max(200).optional(),
  phone: z.string().transform(normalizeDigits).refine((v) => /^01[3-9]\d{8}$/.test(v), 'Invalid phone').optional(),
  areaId: z.string().min(1).optional(),
}).strict();

const itemSchema = z.object({
  name: z.string().min(2).max(120),
  description: z.string().min(2).max(500),
  category: z.string().transform(normalizeCategory).refine(
    (c): c is (typeof CATEGORIES)[number] => (CATEGORIES as readonly string[]).includes(c),
    'Invalid category'
  ),
  imageUrl: z
    .string()
    .refine((u) => u.startsWith('https://') || u.startsWith('/images/'), 'HTTPS or preset /images/ path only')
    .optional()
    .nullable(),
  allergens: z.array(z.enum(ALLERGENS)).default([]),
  isSurpriseBag: z.boolean().default(false),
  basePrice: z.number().int().positive(),
  minPrice: z.number().int().positive(),
  qty: z.number().int().min(1).max(500),
  madeAt: z.string().datetime(),
  closesAt: z.string().datetime(),
  safeUntil: z.string().datetime(),
}).strict();

async function getMyShop(ownerId: string) {
  return prisma.shop.findUnique({ where: { ownerId }, include: { area: true } });
}

shopRouter.get('/profile', asyncHandler(async (req, res) => {
  const shop = await getMyShop(req.user!.id);
  if (!shop) { fail(res, 404, 'NOT_FOUND', 'Shop not found'); return; }
  ok(res, shop);
}));

shopRouter.patch('/profile', validate(profileSchema), asyncHandler(async (req, res) => {
  const shop = await getMyShop(req.user!.id);
  if (!shop) { fail(res, 404, 'NOT_FOUND', 'Shop not found'); return; }
  const updated = await prisma.shop.update({ where: { id: shop.id }, data: req.body });
  ok(res, updated);
}));

shopRouter.get('/items', asyncHandler(async (req, res) => {
  const shop = await getMyShop(req.user!.id);
  if (!shop) { fail(res, 404, 'NOT_FOUND', 'Shop not found'); return; }
  const items = await prisma.item.findMany({
    where: { shopId: shop.id, deletedAt: null },
    orderBy: { createdAt: 'desc' },
    include: { shop: { select: { id: true, name: true, address: true, area: { select: { id: true, name: true } } } } },
  });
  ok(res, items);
}));

shopRouter.post('/items', validate(itemSchema), asyncHandler(async (req, res) => {
  const shop = await getMyShop(req.user!.id);
  if (!shop) { fail(res, 404, 'NOT_FOUND', 'Shop not found'); return; }
  if (shop.status !== OrgStatus.approved) {
    fail(res, 403, 'SHOP_NOT_APPROVED', 'অনুমোদনের অপেক্ষায়—এখন খাবার যোগ করা যাবে না');
    return;
  }

  const d = req.body;
  const now = new Date();
  const madeAt = new Date(d.madeAt);
  const closesAt = new Date(d.closesAt);
  const safeUntil = new Date(d.safeUntil);

  if (d.minPrice > d.basePrice) { fail(res, 400, 'VALIDATION_ERROR', 'minPrice must be <= basePrice'); return; }
  if (madeAt > now || closesAt <= now || closesAt.getTime() > now.getTime() + 24 * 3600_000) {
    fail(res, 400, 'VALIDATION_ERROR', 'Invalid madeAt/closesAt window'); return;
  }
  if (safeUntil < closesAt) { fail(res, 400, 'VALIDATION_ERROR', 'safeUntil must be >= closesAt'); return; }
  if (d.isSurpriseBag && d.allergens.length === 0) {
    fail(res, 400, 'VALIDATION_ERROR', 'Allergens required for Surprise Bag'); return;
  }

  let currentPrice = d.basePrice;
  let discountPercentage = 0;
  let nextChangeAt: Date | null = null;
  let priceVerifiedAt: Date | null = null;
  try {
    const [priced] = await fetchPrices([{ id: 'new', basePrice: d.basePrice, minPrice: d.minPrice, closesAt }], 2000);
    if (priced) {
      currentPrice = priced.price;
      discountPercentage = priced.discount;
      nextChangeAt = priced.nextChangeAt ? new Date(priced.nextChangeAt) : null;
      priceVerifiedAt = new Date();
    }
  } catch {
    // Allow creation; worker will verify within 30s
  }

  const created = await prisma.item.create({
    data: {
      shopId: shop.id,
      name: d.name,
      description: d.description,
      category: d.category,
      imageUrl: d.imageUrl ?? null,
      allergens: d.allergens,
      isSurpriseBag: d.isSurpriseBag,
      basePrice: d.basePrice,
      minPrice: d.minPrice,
      currentPrice,
      discountPercentage,
      priceVerifiedAt,
      nextChangeAt,
      initialQty: d.qty,
      qty: d.qty,
      madeAt,
      closesAt,
      safeUntil,
    },
  });

  // Notify customers who favorited this shop
  const favs = await prisma.favorite.findMany({ where: { shopId: shop.id }, select: { customerId: true } });
  if (favs.length > 0) {
    await prisma.notification.createMany({
      data: favs.map((f) => ({
        userId: f.customerId,
        title: `${shop.name}-এ নতুন খাবার`,
        body: `${created.name} এখন পাওয়া যাচ্ছে!`,
        link: `/items/${created.id}`,
      })),
    });
  }

  ok(res, created, 201);
}));

shopRouter.patch('/items/:id', validate(itemSchema.partial()), asyncHandler(async (req, res) => {
  const shop = await getMyShop(req.user!.id);
  if (!shop) { fail(res, 404, 'NOT_FOUND', 'Shop not found'); return; }
  const item = await prisma.item.findFirst({ where: { id: req.params.id, shopId: shop.id, deletedAt: null } });
  if (!item) { fail(res, 404, 'NOT_FOUND', 'Item not found'); return; }

  const activeRes = await prisma.reservation.count({
    where: { itemId: item.id, status: ReservationStatus.reserved, expiresAt: { gt: new Date() } },
  });
  const sensitiveEdit = ['basePrice', 'minPrice', 'qty', 'closesAt'].some((k) => k in req.body);
  if (activeRes > 0 && sensitiveEdit) {
    fail(res, 409, 'HAS_ACTIVE_RESERVATIONS', 'Cannot edit price, qty, or closing time while active reservations exist');
    return;
  }

  const nextBase = req.body.basePrice ?? item.basePrice;
  const nextMin = req.body.minPrice ?? item.minPrice;
  const nextCloses = req.body.closesAt ? new Date(req.body.closesAt) : item.closesAt;
  if (nextMin > nextBase) {
    fail(res, 400, 'VALIDATION_ERROR', 'minPrice must be <= basePrice');
    return;
  }

  let livePriceFields: {
    currentPrice?: number;
    discountPercentage?: number;
    nextChangeAt?: Date | null;
    priceVerifiedAt?: Date;
  } = {};
  if ('basePrice' in req.body || 'minPrice' in req.body || 'closesAt' in req.body) {
    try {
      const [priced] = await fetchPrices([{ id: item.id, basePrice: nextBase, minPrice: nextMin, closesAt: nextCloses }], 2000);
      if (priced) {
        livePriceFields = {
          currentPrice: priced.price,
          discountPercentage: priced.discount,
          nextChangeAt: priced.nextChangeAt ? new Date(priced.nextChangeAt) : null,
          priceVerifiedAt: new Date(),
        };
      }
    } catch {
      // Worker will reprice within 30s if pricing service is temporarily offline
    }
  }

  const updated = await prisma.item.update({
    where: { id: item.id },
    data: {
      ...req.body,
      ...livePriceFields,
      ...(req.body.madeAt ? { madeAt: new Date(req.body.madeAt) } : {}),
      ...(req.body.closesAt ? { closesAt: nextCloses } : {}),
      ...(req.body.safeUntil ? { safeUntil: new Date(req.body.safeUntil) } : {}),
    },
  });
  if (livePriceFields.currentPrice !== undefined && livePriceFields.currentPrice !== item.currentPrice) {
    await prisma.pricingLog.create({
      data: {
        itemId: item.id,
        oldPrice: item.currentPrice,
        newPrice: livePriceFields.currentPrice,
        discountPercentage: livePriceFields.discountPercentage ?? item.discountPercentage,
      },
    });
  }
  ok(res, updated);
}));

shopRouter.delete('/items/:id', asyncHandler(async (req, res) => {
  const shop = await getMyShop(req.user!.id);
  if (!shop) { fail(res, 404, 'NOT_FOUND', 'Shop not found'); return; }
  const item = await prisma.item.findFirst({ where: { id: req.params.id, shopId: shop.id, deletedAt: null } });
  if (!item) { fail(res, 404, 'NOT_FOUND', 'Item not found'); return; }

  const activeRes = await prisma.reservation.count({
    where: { itemId: item.id, status: ReservationStatus.reserved, expiresAt: { gt: new Date() } },
  });
  if (activeRes > 0) {
    fail(res, 409, 'HAS_ACTIVE_RESERVATIONS', 'Cannot delete item with active reservations');
    return;
  }

  await prisma.item.update({ where: { id: item.id }, data: { status: ItemStatus.deleted, deletedAt: new Date() } });
  ok(res, { deleted: true });
}));

shopRouter.get('/summary', asyncHandler(async (req, res) => {
  const shop = await getMyShop(req.user!.id);
  if (!shop) { fail(res, 404, 'NOT_FOUND', 'Shop not found'); return; }
  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);

  const [items, reservations, donations] = await Promise.all([
    prisma.item.findMany({ where: { shopId: shop.id, createdAt: { gte: startOfDay }, deletedAt: null } }),
    prisma.reservation.findMany({ where: { shopId: shop.id, createdAt: { gte: startOfDay } } }),
    prisma.donation.findMany({ where: { item: { shopId: shop.id }, status: DonationStatus.collected, collectedAt: { gte: startOfDay } } }),
  ]);

  const listed = items.reduce((s, i) => s + i.initialQty, 0);
  const picked = reservations.filter((r) => r.status === ReservationStatus.picked_up);
  const sold = picked.reduce((s, r) => s + r.qty, 0);
  const cash = picked.reduce((s, r) => s + r.qty * r.unitPrice, 0);
  const expired = reservations.filter((r) => r.status === ReservationStatus.expired).reduce((s, r) => s + r.qty, 0);
  const donated = donations.reduce((s, d) => s + d.qty, 0);
  const upcomingPickups = await prisma.reservation.count({
    where: { shopId: shop.id, status: ReservationStatus.reserved, expiresAt: { gt: new Date() } },
  });

  ok(res, { listed, sold, cash, expired, donated, upcomingPickups });
}));

shopRouter.get('/insights', asyncHandler(async (req, res) => {
  const shop = await getMyShop(req.user!.id);
  if (!shop) { fail(res, 404, 'NOT_FOUND', 'Shop not found'); return; }
  const since30d = new Date(Date.now() - 30 * 24 * 3600_000);
  const items = await prisma.item.findMany({
    where: { shopId: shop.id, createdAt: { gte: since30d }, deletedAt: null },
    include: { reservations: { where: { status: ReservationStatus.picked_up }, select: { qty: true } } },
  });

  const map = new Map<string, { name: string; listed: number; sold: number }>();
  for (const it of items) {
    const sold = it.reservations.reduce((s, r) => s + r.qty, 0);
    const cur = map.get(it.name) || { name: it.name, listed: 0, sold: 0 };
    cur.listed += it.initialQty;
    cur.sold += sold;
    map.set(it.name, cur);
  }
  const insights = Array.from(map.values()).map((r) => ({
    ...r,
    leftoverPct: r.listed > 0 ? Math.round(((r.listed - r.sold) / r.listed) * 100) : 0,
  }));
  ok(res, insights);
}));

shopRouter.get('/reservations', asyncHandler(async (req, res) => {
  const shop = await getMyShop(req.user!.id);
  if (!shop) { fail(res, 404, 'NOT_FOUND', 'Shop not found'); return; }
  const rows = await prisma.reservation.findMany({
    where: { shopId: shop.id },
    orderBy: { createdAt: 'desc' },
    include: {
      item: { select: { id: true, name: true, closesAt: true } },
      customer: { select: { name: true, phone: true } },
      shop: { select: { id: true, name: true, address: true, area: { select: { name: true } } } },
    },
  });
  ok(res, rows.map(({ codeHash: _h, codeEncrypted: _e, ...r }) => r));
}));

shopRouter.get('/donations', asyncHandler(async (req, res) => {
  const shop = await getMyShop(req.user!.id);
  if (!shop) { fail(res, 404, 'NOT_FOUND', 'Shop not found'); return; }
  const rows = await prisma.donation.findMany({
    where: { item: { shopId: shop.id } },
    orderBy: { createdAt: 'desc' },
    include: {
      item: { select: { name: true, shop: { select: { id: true, name: true, address: true, area: { select: { name: true } } } } } },
      charity: { select: { id: true, name: true, address: true } },
    },
  });
  ok(res, rows);
}));

const verifySchema = z.object({ code: z.string().min(6).max(6) }).strict();
const confirmSchema = z.object({ reservationId: z.string().min(1), code: z.string().min(6).max(6) }).strict();

shopRouter.post('/pickup/verify', validate(verifySchema), asyncHandler(async (req, res) => {
  const shop = await getMyShop(req.user!.id);
  if (!shop) { fail(res, 404, 'NOT_FOUND', 'Shop not found'); return; }
  if (isPickupLocked(shop.id)) {
    fail(res, 429, 'PICKUP_LOCKED', 'Too many failed attempts; try again in 10 minutes');
    return;
  }

  const r = await prisma.reservation.findFirst({
    where: { shopId: shop.id, codeHash: hashPickupCode(req.body.code), status: ReservationStatus.reserved, expiresAt: { gt: new Date() } },
    include: { item: { select: { name: true } }, customer: { select: { name: true } } },
  });
  if (!r) {
    recordFailedPickup(shop.id);
    fail(res, 404, 'INVALID_CODE', 'Invalid or expired pickup code');
    return;
  }
  ok(res, { id: r.id, itemId: r.itemId, itemName: r.item.name, customerId: r.customerId, customerName: r.customer.name, qty: r.qty, unitPrice: r.unitPrice, totalCash: r.qty * r.unitPrice, expiresAt: r.expiresAt });
}));

shopRouter.post('/pickup/confirm', validate(confirmSchema), asyncHandler(async (req, res) => {
  const shop = await getMyShop(req.user!.id);
  if (!shop) { fail(res, 404, 'NOT_FOUND', 'Shop not found'); return; }
  if (isPickupLocked(shop.id)) {
    fail(res, 429, 'PICKUP_LOCKED', 'Too many failed attempts; try again in 10 minutes');
    return;
  }

  const result = await prisma.$transaction(async (tx) => {
    const updated = await tx.reservation.updateMany({
      where: {
        id: req.body.reservationId,
        shopId: shop.id,
        codeHash: hashPickupCode(req.body.code),
        status: ReservationStatus.reserved,
        expiresAt: { gt: new Date() },
      },
      data: { status: ReservationStatus.picked_up, pickedUpAt: new Date() },
    });
    return updated.count;
  });

  if (result !== 1) {
    recordFailedPickup(shop.id);
    fail(res, 409, 'PICKUP_FAILED', 'Code invalid, expired, or already used');
    return;
  }
  ok(res, { pickedUp: true });
}));

shopRouter.post('/reservations/:id/cancel', validate(z.object({ reason: z.string().min(2).max(200) }).strict()), asyncHandler(async (req, res) => {
  const shop = await getMyShop(req.user!.id);
  if (!shop) { fail(res, 404, 'NOT_FOUND', 'Shop not found'); return; }

  const cancelled = await prisma.$transaction(async (tx) => {
    const r = await tx.reservation.findFirst({ where: { id: req.params.id, shopId: shop.id } });
    if (!r) return null;
    const upd = await tx.reservation.updateMany({
      where: { id: r.id, status: ReservationStatus.reserved },
      data: { status: ReservationStatus.cancelled, cancelledAt: new Date(), cancelledBy: 'shop', cancelReason: req.body.reason },
    });
    if (upd.count === 1) {
      await tx.item.update({ where: { id: r.itemId }, data: { qty: { increment: r.qty } } });
      await tx.notification.create({
        data: { userId: r.customerId, title: 'রিজার্ভেশন বাতিল', body: `দোকান আপনার রিজার্ভেশন বাতিল করেছে: ${req.body.reason}`, link: `/reservations/${r.id}` },
      });
    }
    return upd.count;
  });

  if (cancelled === null) { fail(res, 404, 'NOT_FOUND', 'Reservation not found'); return; }
  if (cancelled === 0) { fail(res, 409, 'ALREADY_CLOSED', 'Reservation already finalized'); return; }
  ok(res, { cancelled: true });
}));

shopRouter.post('/reservations/:id/report', validate(z.object({ note: z.string().min(3).max(300) }).strict()), asyncHandler(async (req, res) => {
  const shop = await getMyShop(req.user!.id);
  if (!shop) { fail(res, 404, 'NOT_FOUND', 'Shop not found'); return; }
  const r = await prisma.reservation.findFirst({ where: { id: req.params.id, shopId: shop.id } });
  if (!r) { fail(res, 404, 'NOT_FOUND', 'Reservation not found'); return; }
  const report = await prisma.report.create({
    data: { reporterId: req.user!.id, reservationId: r.id, type: ReportType.customer_behavior, note: req.body.note },
  });
  ok(res, report, 201);
}));

shopRouter.post('/donations', validate(z.object({
  itemId: z.string().min(1),
  qty: z.number().int().min(1).max(500),
  safeUntil: z.string().datetime().optional(),
}).strict()), asyncHandler(async (req, res) => {
  const shop = await getMyShop(req.user!.id);
  if (!shop) { fail(res, 404, 'NOT_FOUND', 'Shop not found'); return; }
  if (shop.status !== OrgStatus.approved) {
    fail(res, 403, 'SHOP_NOT_APPROVED', 'অনুমোদনের অপেক্ষায়—এখন অনুদান তৈরি করা যাবে না');
    return;
  }
  const item = await prisma.item.findFirst({
    where: { id: req.body.itemId, shopId: shop.id, deletedAt: null },
    include: { donations: { select: { charityId: true } } },
  });
  if (!item || item.qty < req.body.qty) {
    fail(res, 409, 'OUT_OF_STOCK', 'স্টক পর্যাপ্ত নয়');
    return;
  }
  if (item.donationState === 'open') {
    fail(res, 409, 'DONATION_ALREADY_OPEN', 'এই খাবারের জন্য ইতিমধ্যে একটি অনুদান অফার চালু আছে');
    return;
  }
  const now = new Date();
  const collectBy = req.body.safeUntil ? new Date(req.body.safeUntil) : item.safeUntil;
  if (collectBy <= now) {
    fail(res, 400, 'VALIDATION_ERROR', 'নিরাপদ সময় ভবিষ্যতের হতে হবে');
    return;
  }

  const offeredIds = item.donations.map((d) => d.charityId);
  const charities = await prisma.charity.findMany({
    where: { status: OrgStatus.approved, areaId: shop.areaId, id: { notIn: offeredIds } },
    include: {
      _count: {
        select: { donations: { where: { status: { in: [DonationStatus.accepted, DonationStatus.collected] } } } },
      },
    },
    orderBy: { createdAt: 'asc' },
  });
  charities.sort((a, b) => a._count.donations - b._count.donations || a.createdAt.getTime() - b.createdAt.getTime());
  const nextCharity = charities[0];
  if (!nextCharity) {
    fail(res, 409, 'NO_CHARITY_AVAILABLE', 'আপনার এলাকায় বর্তমানে কোনো অনুমোদিত এনজিও নেই');
    return;
  }

  const respondBy = new Date(Math.min(now.getTime() + 30 * 60_000, collectBy.getTime()));
  const created = await prisma.$transaction(async (tx) => {
    const don = await tx.donation.create({
      data: {
        itemId: item.id,
        charityId: nextCharity.id,
        qty: req.body.qty,
        status: DonationStatus.pending,
        respondBy,
        collectBy,
      },
      include: { item: { select: { name: true } }, charity: { select: { name: true, address: true } } },
    });
    await tx.item.update({
      where: { id: item.id },
      data: { donationState: 'open', qty: { decrement: req.body.qty } },
    });
    return don;
  });
  ok(res, created, 201);
}));

shopRouter.post('/donations/:id/collected', asyncHandler(async (req, res) => {
  const shop = await getMyShop(req.user!.id);
  if (!shop) { fail(res, 404, 'NOT_FOUND', 'Shop not found'); return; }
  const d = await prisma.donation.findFirst({ where: { id: req.params.id, item: { shopId: shop.id } } });
  if (!d) { fail(res, 404, 'NOT_FOUND', 'Donation not found'); return; }
  const upd = await prisma.donation.updateMany({
    where: { id: d.id, status: DonationStatus.accepted },
    data: { status: DonationStatus.collected, collectedAt: new Date() },
  });
  if (upd.count !== 1) { fail(res, 409, 'INVALID_STATE', 'Donation must be accepted first'); return; }
  await prisma.item.update({ where: { id: d.itemId }, data: { donationState: 'collected', qty: 0 } });
  ok(res, { collected: true });
}));
