import { Router } from 'express';
import { z } from 'zod';
import { prisma, DonationStatus, Role } from '@ecobite/db';
import { asyncHandler, fail, ok, validate } from '../lib/core.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

export const charityRouter = Router();
charityRouter.use(requireAuth, requireRole(Role.charity));

const profileSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  address: z.string().min(3).max(200).optional(),
  areaId: z.string().min(1).optional(),
}).strict();

async function getMyCharity(userId: string) {
  return prisma.charity.findUnique({ where: { userId }, include: { area: true } });
}

charityRouter.get('/profile', asyncHandler(async (req, res) => {
  const charity = await getMyCharity(req.user!.id);
  if (!charity) { fail(res, 404, 'NOT_FOUND', 'Charity not found'); return; }
  ok(res, charity);
}));

charityRouter.patch('/profile', validate(profileSchema), asyncHandler(async (req, res) => {
  const charity = await getMyCharity(req.user!.id);
  if (!charity) { fail(res, 404, 'NOT_FOUND', 'Charity not found'); return; }
  const updated = await prisma.charity.update({ where: { id: charity.id }, data: req.body });
  ok(res, updated);
}));

charityRouter.get('/donations', asyncHandler(async (req, res) => {
  const charity = await getMyCharity(req.user!.id);
  if (!charity) { fail(res, 404, 'NOT_FOUND', 'Charity not found'); return; }
  const rows = await prisma.donation.findMany({
    where: { charityId: charity.id, status: { in: [DonationStatus.pending, DonationStatus.accepted] } },
    orderBy: { respondBy: 'asc' },
    include: {
      item: { select: { name: true, safeUntil: true, shop: { select: { id: true, name: true, address: true, phone: true, area: { select: { name: true } } } } } },
      charity: { select: { id: true, name: true, userId: true } },
    },
  });
  ok(res, rows);
}));

charityRouter.get('/history', asyncHandler(async (req, res) => {
  const charity = await getMyCharity(req.user!.id);
  if (!charity) { fail(res, 404, 'NOT_FOUND', 'Charity not found'); return; }
  const rows = await prisma.donation.findMany({
    where: { charityId: charity.id, status: { notIn: [DonationStatus.pending, DonationStatus.accepted] } },
    orderBy: { createdAt: 'desc' },
    include: {
      item: { select: { name: true, shop: { select: { id: true, name: true, address: true, area: { select: { name: true } } } } } },
      charity: { select: { id: true, name: true, userId: true } },
    },
  });
  ok(res, rows);
}));

charityRouter.post('/donations/:id/accept', asyncHandler(async (req, res) => {
  const charity = await getMyCharity(req.user!.id);
  if (!charity) { fail(res, 404, 'NOT_FOUND', 'Charity not found'); return; }
  const now = new Date();
  const upd = await prisma.donation.updateMany({
    where: { id: req.params.id, charityId: charity.id, status: DonationStatus.pending, respondBy: { gt: now } },
    data: { status: DonationStatus.accepted, respondedAt: now },
  });
  if (upd.count !== 1) { fail(res, 409, 'OFFER_EXPIRED', 'Offer is no longer available'); return; }
  ok(res, { accepted: true });
}));

charityRouter.post('/donations/:id/reject', asyncHandler(async (req, res) => {
  const charity = await getMyCharity(req.user!.id);
  if (!charity) { fail(res, 404, 'NOT_FOUND', 'Charity not found'); return; }
  const upd = await prisma.donation.updateMany({
    where: { id: req.params.id, charityId: charity.id, status: DonationStatus.pending },
    data: { status: DonationStatus.rejected, respondedAt: new Date() },
  });
  if (upd.count !== 1) { fail(res, 409, 'INVALID_STATE', 'Offer cannot be rejected'); return; }
  ok(res, { rejected: true });
}));

const collectSchema = z.object({
  signature: z.string().min(2).max(100).optional(),
}).strict();

charityRouter.post('/donations/:id/collected', validate(collectSchema), asyncHandler(async (req, res) => {
  const charity = await getMyCharity(req.user!.id);
  if (!charity) { fail(res, 404, 'NOT_FOUND', 'Charity not found'); return; }
  const d = await prisma.donation.findFirst({ where: { id: req.params.id, charityId: charity.id } });
  if (!d) { fail(res, 404, 'NOT_FOUND', 'Donation not found'); return; }
  const now = new Date();
  const receiptNumber = `ECO-NGO-${String(Date.now()).slice(-6)}`;
  const collectorSignature = req.body.signature?.trim() || charity.name;
  const upd = await prisma.donation.updateMany({
    where: { id: d.id, charityId: charity.id, status: DonationStatus.accepted },
    data: { status: DonationStatus.collected, collectedAt: now, collectorSignature, receiptNumber },
  });
  if (upd.count !== 1) { fail(res, 409, 'INVALID_STATE', 'Donation must be accepted first'); return; }
  await prisma.item.update({ where: { id: d.itemId }, data: { donationState: 'collected', qty: 0 } });
  ok(res, {
    ...d,
    status: DonationStatus.collected,
    collectedAt: now.toISOString(),
    collectorSignature,
    receiptNumber,
  });
}));
