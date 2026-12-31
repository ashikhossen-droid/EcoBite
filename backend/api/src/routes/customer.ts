import { Router } from 'express';
import { z } from 'zod';
import { prisma, ReportType, Role } from '@ecobite/db';
import { getCustomerTrust } from '@ecobite/db/dist/rules.js';
import { asyncHandler, fail, ok, validate } from '../lib/core.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

export const customerRouter = Router();

customerRouter.get('/trust/me', requireAuth, requireRole(Role.customer), asyncHandler(async (req, res) => {
  const [trust, strikes] = await Promise.all([
    getCustomerTrust(req.user!.id),
    prisma.strike.findMany({ where: { customerId: req.user!.id }, orderBy: { createdAt: 'desc' } }),
  ]);
  ok(res, { ...trust, strikes });
}));

customerRouter.post('/strikes/:id/appeal', requireAuth, requireRole(Role.customer), validate(z.object({ note: z.string().min(3).max(300) }).strict()), asyncHandler(async (req, res) => {
  const s = await prisma.strike.findFirst({ where: { id: req.params.id, customerId: req.user!.id } });
  if (!s) { fail(res, 404, 'NOT_FOUND', 'Strike not found'); return; }
  const updated = await prisma.strike.update({
    where: { id: s.id },
    data: { appealNote: req.body.note, appealedAt: new Date() },
  });
  ok(res, updated);
}));

customerRouter.post('/reports', requireAuth, requireRole(Role.customer), validate(z.object({
  reservationId: z.string().min(1),
  type: z.enum(['food_safety', 'shop_closed']),
  note: z.string().min(3).max(300),
}).strict()), asyncHandler(async (req, res) => {
  const r = await prisma.reservation.findFirst({ where: { id: req.body.reservationId, customerId: req.user!.id } });
  if (!r) { fail(res, 404, 'NOT_FOUND', 'Reservation not found'); return; }
  const report = await prisma.report.create({
    data: { reporterId: req.user!.id, reservationId: r.id, type: req.body.type as ReportType, note: req.body.note },
  });
  ok(res, report, 201);
}));

customerRouter.get('/favorites', requireAuth, requireRole(Role.customer), asyncHandler(async (req, res) => {
  const favs = await prisma.favorite.findMany({
    where: { customerId: req.user!.id },
    include: { shop: { include: { area: true } } },
  });
  ok(res, favs);
}));

customerRouter.put('/favorites/:shopId', requireAuth, requireRole(Role.customer), asyncHandler(async (req, res) => {
  const fav = await prisma.favorite.upsert({
    where: { customerId_shopId: { customerId: req.user!.id, shopId: req.params.shopId } },
    update: {},
    create: { customerId: req.user!.id, shopId: req.params.shopId },
  });
  ok(res, fav);
}));

customerRouter.delete('/favorites/:shopId', requireAuth, requireRole(Role.customer), asyncHandler(async (req, res) => {
  await prisma.favorite.deleteMany({ where: { customerId: req.user!.id, shopId: req.params.shopId } });
  ok(res, { removed: true });
}));

customerRouter.get('/notifications', requireAuth, asyncHandler(async (req, res) => {
  const rows = await prisma.notification.findMany({
    where: { userId: req.user!.id },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  ok(res, rows);
}));

customerRouter.post('/notifications/:id/read', requireAuth, asyncHandler(async (req, res) => {
  await prisma.notification.updateMany({
    where: { id: req.params.id, userId: req.user!.id },
    data: { readAt: new Date() },
  });
  ok(res, { read: true });
}));
