import { Router } from 'express';
import { z } from 'zod';
import { prisma, OrgStatus, ReportStatus, ReservationStatus, Role, StrikeType, UserStatus } from '@ecobite/db';
import { STRIKE_POINTS } from '@ecobite/db/dist/rules.js';
import { asyncHandler, fail, ok, validate } from '../lib/core.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

export const adminRouter = Router();
adminRouter.use(requireAuth, requireRole(Role.admin));

const orgStatusSchema = z.object({ status: z.enum(['approved', 'suspended']) }).strict();
const userStatusSchema = z.object({ status: z.enum(['active', 'suspended']) }).strict();
const areaSchema = z.object({ name: z.string().min(2).max(60) }).strict();

adminRouter.get('/pending', asyncHandler(async (_req, res) => {
  const [shops, charities] = await Promise.all([
    prisma.shop.findMany({ where: { status: OrgStatus.pending }, include: { area: true, owner: { select: { name: true, email: true, phone: true } } } }),
    prisma.charity.findMany({ where: { status: OrgStatus.pending }, include: { area: true, user: { select: { name: true, email: true, phone: true } } } }),
  ]);
  ok(res, { shops, charities });
}));

adminRouter.get('/users', asyncHandler(async (_req, res) => {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
    take: 100,
    select: {
      id: true, name: true, email: true, phone: true, role: true, status: true,
      areaId: true, emailVerifiedAt: true, createdAt: true,
      area: { select: { id: true, name: true } },
      shop: { select: { id: true, name: true, address: true, status: true } },
      charity: { select: { id: true, name: true, address: true, status: true } },
    },
  });
  ok(res, users);
}));

adminRouter.get('/stats', asyncHandler(async (_req, res) => {
  const [users, shops, charities, items, reservations, donations, openReports] = await Promise.all([
    prisma.user.count(),
    prisma.shop.count({ where: { status: OrgStatus.approved } }),
    prisma.charity.count({ where: { status: OrgStatus.approved } }),
    prisma.item.count({ where: { deletedAt: null } }),
    prisma.reservation.groupBy({ by: ['status'], _count: true }),
    prisma.donation.groupBy({ by: ['status'], _count: true }),
    prisma.report.count({ where: { status: ReportStatus.open } }),
  ]);
  ok(res, { users, shops, charities, items, reservations, donations, openReports });
}));

adminRouter.get('/reservations', asyncHandler(async (_req, res) => {
  const rows = await prisma.reservation.findMany({
    orderBy: { createdAt: 'desc' },
    take: 100,
    include: {
      item: { select: { id: true, name: true, closesAt: true } },
      shop: { select: { id: true, name: true, address: true, area: { select: { name: true } } } },
      customer: { select: { name: true } },
    },
  });
  ok(res, rows.map(({ codeHash: _h, codeEncrypted: _e, ...r }) => r));
}));

adminRouter.get('/donations', asyncHandler(async (_req, res) => {
  const rows = await prisma.donation.findMany({
    orderBy: { createdAt: 'desc' },
    take: 100,
    include: { item: { select: { name: true, shop: { select: { id: true, name: true, address: true, area: { select: { name: true } } } } } }, charity: { select: { id: true, name: true } } },
  });
  ok(res, rows);
}));

adminRouter.get('/pricing-logs', asyncHandler(async (_req, res) => {
  const rows = await prisma.pricingLog.findMany({
    orderBy: { changedAt: 'desc' },
    take: 100,
    include: { item: { select: { id: true, name: true, shop: { select: { name: true } } } } },
  });
  ok(res, rows);
}));

adminRouter.get('/reports', asyncHandler(async (_req, res) => {
  const rows = await prisma.report.findMany({
    orderBy: { createdAt: 'desc' },
    include: { reporter: { select: { name: true, role: true } }, reservation: { select: { id: true, customerId: true, shopId: true } } },
  });
  ok(res, rows);
}));

adminRouter.get('/appeals', asyncHandler(async (_req, res) => {
  const rows = await prisma.strike.findMany({
    where: { appealedAt: { not: null }, removedAt: null },
    orderBy: { appealedAt: 'desc' },
    include: { customer: { select: { name: true, email: true } } },
  });
  ok(res, rows);
}));

adminRouter.get('/flags', asyncHandler(async (_req, res) => {
  const since = new Date(Date.now() - 7 * 24 * 3600_000);
  const ipGroups = await prisma.abuseEvent.groupBy({
    by: ['ipHash'],
    where: { type: 'register', createdAt: { gte: since } },
    _count: true,
    having: { ipHash: { _count: { gt: 2 } } },
  });
  const cancelGroups = await prisma.abuseEvent.groupBy({
    by: ['userId'],
    where: { type: 'cancel', createdAt: { gte: since } },
    _count: true,
    having: { userId: { _count: { gte: 3 } } },
  });
  ok(res, { sharedIps: ipGroups, frequentCancels: cancelGroups });
}));

adminRouter.patch('/shops/:id', validate(orgStatusSchema), asyncHandler(async (req, res) => {
  const shop = await prisma.shop.findUnique({ where: { id: req.params.id } });
  if (!shop) { fail(res, 404, 'NOT_FOUND', 'Shop not found'); return; }

  const updated = await prisma.$transaction(async (tx) => {
    const s = await tx.shop.update({ where: { id: shop.id }, data: { status: req.body.status as OrgStatus } });
    if (req.body.status === 'suspended') {
      const active = await tx.reservation.findMany({ where: { shopId: shop.id, status: ReservationStatus.reserved } });
      for (const r of active) {
        const upd = await tx.reservation.updateMany({
          where: { id: r.id, status: ReservationStatus.reserved },
          data: { status: ReservationStatus.cancelled, cancelledAt: new Date(), cancelledBy: 'admin', cancelReason: 'Shop suspended' },
        });
        if (upd.count === 1) {
          await tx.item.update({ where: { id: r.itemId }, data: { qty: { increment: r.qty } } });
          await tx.notification.create({
            data: { userId: r.customerId, title: 'রিজার্ভেশন বাতিল', body: 'দোকানটি স্থগিত হওয়ায় আপনার রিজার্ভেশন বাতিল হয়েছে।', link: `/reservations/${r.id}` },
          });
        }
      }
    }
    return s;
  });
  ok(res, updated);
}));

adminRouter.patch('/charities/:id', validate(orgStatusSchema), asyncHandler(async (req, res) => {
  const charity = await prisma.charity.findUnique({ where: { id: req.params.id } });
  if (!charity) { fail(res, 404, 'NOT_FOUND', 'Charity not found'); return; }
  const updated = await prisma.charity.update({ where: { id: charity.id }, data: { status: req.body.status as OrgStatus } });
  ok(res, updated);
}));

adminRouter.patch('/users/:id', validate(userStatusSchema), asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.params.id } });
  if (!user) { fail(res, 404, 'NOT_FOUND', 'User not found'); return; }

  const updated = await prisma.$transaction(async (tx) => {
    const u = await tx.user.update({ where: { id: user.id }, data: { status: req.body.status as UserStatus }, select: { id: true, status: true, role: true } });
    if (req.body.status === 'suspended') {
      const active = await tx.reservation.findMany({ where: { customerId: user.id, status: ReservationStatus.reserved }, include: { shop: { select: { ownerId: true } } } });
      for (const r of active) {
        const upd = await tx.reservation.updateMany({
          where: { id: r.id, status: ReservationStatus.reserved },
          data: { status: ReservationStatus.cancelled, cancelledAt: new Date(), cancelledBy: 'admin', cancelReason: 'User suspended' },
        });
        if (upd.count === 1) {
          await tx.item.update({ where: { id: r.itemId }, data: { qty: { increment: r.qty } } });
          await tx.notification.create({
            data: { userId: r.shop.ownerId, title: 'রিজার্ভেশন বাতিল', body: 'ক্রেতার অ্যাকাউন্ট স্থগিত হওয়ায় রিজার্ভেশন বাতিল হয়েছে।', link: '/shop/reservations' },
          });
        }
      }
    }
    return u;
  });
  ok(res, updated);
}));

adminRouter.patch('/reports/:id', validate(z.object({ status: z.enum(['upheld', 'dismissed']) }).strict()), asyncHandler(async (req, res) => {
  const report = await prisma.report.findUnique({ where: { id: req.params.id }, include: { reservation: true } });
  if (!report) { fail(res, 404, 'NOT_FOUND', 'Report not found'); return; }

  await prisma.$transaction(async (tx) => {
    await tx.report.update({ where: { id: report.id }, data: { status: req.body.status as ReportStatus, resolvedById: req.user!.id } });
    if (req.body.status === 'upheld' && report.type === 'customer_behavior') {
      await tx.strike.createMany({
        data: [{ customerId: report.reservation.customerId, reservationId: report.reservationId, type: StrikeType.report_upheld, points: STRIKE_POINTS[StrikeType.report_upheld] }],
        skipDuplicates: true,
      });
    }
  });
  ok(res, { resolved: true });
}));

adminRouter.patch('/strikes/:id', validate(z.object({ remove: z.boolean() }).strict()), asyncHandler(async (req, res) => {
  const s = await prisma.strike.findUnique({ where: { id: req.params.id } });
  if (!s) { fail(res, 404, 'NOT_FOUND', 'Strike not found'); return; }
  const updated = await prisma.strike.update({
    where: { id: s.id },
    data: req.body.remove ? { removedAt: new Date(), removedById: req.user!.id } : {},
  });
  ok(res, updated);
}));

adminRouter.post('/areas', validate(areaSchema), asyncHandler(async (req, res) => {
  const area = await prisma.area.create({ data: { name: req.body.name } });
  ok(res, area, 201);
}));

adminRouter.patch('/areas/:id', validate(areaSchema), asyncHandler(async (req, res) => {
  const area = await prisma.area.update({ where: { id: req.params.id }, data: { name: req.body.name } });
  ok(res, area);
}));

adminRouter.delete('/areas/:id', asyncHandler(async (req, res) => {
  const inUse = await Promise.all([
    prisma.user.count({ where: { areaId: req.params.id } }),
    prisma.shop.count({ where: { areaId: req.params.id } }),
    prisma.charity.count({ where: { areaId: req.params.id } }),
  ]);
  if (inUse.some((c) => c > 0)) {
    fail(res, 409, 'AREA_IN_USE', 'Area is currently in use');
    return;
  }
  await prisma.area.delete({ where: { id: req.params.id } });
  ok(res, { deleted: true });
}));

adminRouter.get('/store-requests', asyncHandler(async (_req, res) => {
  const rows = await prisma.storeRequest.findMany({
    orderBy: [{ votes: 'desc' }, { createdAt: 'desc' }],
    take: 100,
  });
  ok(res, rows);
}));

adminRouter.patch('/store-requests/:id', validate(z.object({ status: z.enum(['pending', 'reviewed', 'onboarded']) }).strict()), asyncHandler(async (req, res) => {
  const existing = await prisma.storeRequest.findUnique({ where: { id: req.params.id } });
  if (!existing) { fail(res, 404, 'NOT_FOUND', 'Store request not found'); return; }
  const updated = await prisma.storeRequest.update({
    where: { id: existing.id },
    data: { status: req.body.status },
  });
  ok(res, updated);
}));
