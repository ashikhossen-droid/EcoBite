import { Router } from 'express';
import { z } from 'zod';
import { prisma, DonationStatus, ItemStatus, OrgStatus, ReservationStatus } from '@ecobite/db';
import { asyncHandler, fail, normalizeCategory, ok, resolveAreaId, validate } from '../lib/core.js';
import { fetchPrices } from '../lib/pricing.js';

export const publicRouter = Router();

publicRouter.get('/areas', asyncHandler(async (_req, res) => {
  const areas = await prisma.area.findMany({ orderBy: { name: 'asc' } });
  ok(res, areas);
}));

publicRouter.get('/items', asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page || 1));
  const limit = Math.min(50, Math.max(1, Number(req.query.limit || 20)));
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const rawArea =
    typeof req.query.areaId === 'string' && req.query.areaId
      ? req.query.areaId
      : typeof req.query.area === 'string'
        ? req.query.area
        : '';
  const areaId = rawArea ? await resolveAreaId(rawArea) : undefined;
  if (rawArea && !areaId) {
    ok(res, [], 200, { page, limit, total: 0 });
    return;
  }
  const category = normalizeCategory(typeof req.query.category === 'string' ? req.query.category : '');
  const surpriseBag = req.query.surpriseBag === 'true';
  const sort =
    req.query.sort === 'price'
      ? 'price'
      : req.query.sort === 'discount'
        ? 'discount'
        : 'ending';
  const now = new Date();

  const where = {
    status: ItemStatus.active,
    deletedAt: null,
    qty: { gt: 0 },
    closesAt: { gt: now },
    shop: { status: OrgStatus.approved, ...(areaId ? { areaId } : {}) },
    ...(category ? { category } : {}),
    ...(surpriseBag ? { isSurpriseBag: true } : {}),
    ...(q ? { OR: [{ name: { contains: q, mode: 'insensitive' as const } }, { description: { contains: q, mode: 'insensitive' as const } }] } : {}),
  };

  const orderBy =
    sort === 'price'
      ? { currentPrice: 'asc' as const }
      : sort === 'discount'
        ? { discountPercentage: 'desc' as const }
        : { closesAt: 'asc' as const };

  const [total, items] = await Promise.all([
    prisma.item.count({ where }),
    prisma.item.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy,
      include: { shop: { select: { id: true, name: true, address: true, area: { select: { id: true, name: true } } } } },
    }),
  ]);

  const data = items.map((it) => {
    const fresh =
      it.priceVerifiedAt &&
      now.getTime() - it.priceVerifiedAt.getTime() <= 90_000 &&
      it.nextChangeAt &&
      now < it.nextChangeAt;
    return { ...it, priceAvailable: Boolean(fresh) };
  });

  ok(res, data, 200, { page, limit, total });
}));

publicRouter.get('/items/:id', asyncHandler(async (req, res) => {
  const now = new Date();
  const item = await prisma.item.findFirst({
    where: { id: req.params.id, deletedAt: null, shop: { status: OrgStatus.approved } },
    include: { shop: { select: { id: true, name: true, address: true, phone: true, area: { select: { id: true, name: true } } } } },
  });
  if (!item) {
    fail(res, 404, 'NOT_FOUND', 'Item not found');
    return;
  }

  let schedule: Array<{ discount: number; price: number; at: string }> = [];
  let priceAvailable = Boolean(
    item.priceVerifiedAt &&
    now.getTime() - item.priceVerifiedAt.getTime() <= 90_000 &&
    item.nextChangeAt &&
    now < item.nextChangeAt
  );

  try {
    const [priced] = await fetchPrices([item], 2000);
    if (priced) {
      schedule = priced.schedule;
      priceAvailable = priced.sellable;
    }
  } catch {
    // Keep stored freshness flag if pricing service is temporarily unreachable
  }

  ok(res, { ...item, priceAvailable, schedule });
}));

publicRouter.get('/impact', asyncHandler(async (_req, res) => {
  const [pickups, donations, activeRestaurants, partnerNgos] = await Promise.all([
    prisma.reservation.findMany({
      where: { status: ReservationStatus.picked_up },
      select: { qty: true, unitPrice: true, item: { select: { basePrice: true } } },
    }),
    prisma.donation.aggregate({
      where: { status: DonationStatus.collected },
      _sum: { qty: true },
    }),
    prisma.shop.count({ where: { status: OrgStatus.approved } }),
    prisma.charity.count({ where: { status: OrgStatus.approved } }),
  ]);

  const pickedUnits = pickups.reduce((s, r) => s + r.qty, 0);
  const moneySaved = pickups.reduce((s, r) => s + Math.max(0, r.item.basePrice - r.unitPrice) * r.qty, 0);
  const mealsDonated = donations._sum.qty ?? 0;

  ok(res, {
    mealsSaved: pickedUnits + mealsDonated,
    moneySaved,
    mealsDonated,
    activeRestaurants,
    partnerNgos,
  });
}));

publicRouter.get('/reviews', asyncHandler(async (_req, res) => {
  const rows = await prisma.review.findMany({
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  ok(res, rows);
}));

publicRouter.get('/store-requests', asyncHandler(async (_req, res) => {
  const rows = await prisma.storeRequest.findMany({
    orderBy: [{ votes: 'desc' }, { createdAt: 'desc' }],
    take: 30,
  });
  ok(res, rows);
}));

const storeRequestSchema = z.object({
  shopName: z.string().min(2).max(120),
  areaName: z.string().min(2).max(80),
  note: z.string().max(300).optional().default(''),
}).strict();

publicRouter.post('/store-requests', validate(storeRequestSchema), asyncHandler(async (req, res) => {
  const created = await prisma.storeRequest.create({
    data: {
      shopName: req.body.shopName.trim(),
      areaName: req.body.areaName.trim(),
      note: req.body.note.trim(),
    },
  });
  ok(res, created, 201);
}));

publicRouter.post('/store-requests/:id/vote', asyncHandler(async (req, res) => {
  const existing = await prisma.storeRequest.findUnique({ where: { id: req.params.id } });
  if (!existing) {
    fail(res, 404, 'NOT_FOUND', 'Store request not found');
    return;
  }
  const updated = await prisma.storeRequest.update({
    where: { id: existing.id },
    data: { votes: { increment: 1 } },
  });
  ok(res, updated);
}));
