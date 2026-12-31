import { prisma, DonationState, DonationStatus, ItemStatus, OrgStatus, ReservationStatus, StrikeType } from '@ecobite/db';
import { shouldAddStrike, STRIKE_POINTS } from '@ecobite/db/dist/rules.js';

const INTERVAL_MS = 30_000;
const PRICING_URL = process.env.PRICING_URL || 'http://localhost:4100';
const SERVICE_KEY = process.env.SERVICE_KEY || '';

async function expireReservations(now: Date) {
  const expired = await prisma.reservation.findMany({
    where: { status: ReservationStatus.reserved, expiresAt: { lte: now } },
    include: { shop: { select: { status: true } } },
  });

  for (const r of expired) {
    await prisma.$transaction(async (tx) => {
      const upd = await tx.reservation.updateMany({
        where: { id: r.id, status: ReservationStatus.reserved },
        data: { status: ReservationStatus.expired },
      });
      if (upd.count !== 1) return;
      await tx.item.update({ where: { id: r.itemId }, data: { qty: { increment: r.qty } } });
      if (r.shop.status !== OrgStatus.suspended && shouldAddStrike(r.createdAt, r.expiresAt)) {
        await tx.strike.createMany({
          data: [{ customerId: r.customerId, reservationId: r.id, type: StrikeType.no_show, points: STRIKE_POINTS[StrikeType.no_show] }],
          skipDuplicates: true,
        });
      }
    });
  }
}

async function closeListings(now: Date) {
  await prisma.item.updateMany({
    where: { status: ItemStatus.active, deletedAt: null, closesAt: { lte: now } },
    data: { status: ItemStatus.closed },
  });
}

async function repriceActiveItems(now: Date) {
  const items = await prisma.item.findMany({
    where: { status: ItemStatus.active, deletedAt: null, closesAt: { gt: now } },
    take: 100,
    select: { id: true, basePrice: true, minPrice: true, currentPrice: true, closesAt: true },
  });
  if (items.length === 0) return;

  try {
    const res = await fetch(`${PRICING_URL}/price`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(SERVICE_KEY ? { 'x-service-key': SERVICE_KEY } : {}) },
      body: JSON.stringify({
        items: items.map((it) => ({ id: it.id, basePrice: it.basePrice, minPrice: it.minPrice, closesAt: it.closesAt.toISOString() })),
      }),
    });
    if (!res.ok) return;
    const { data } = (await res.json()) as { data: Array<{ id: string; price: number; discount: number; nextChangeAt: string | null }> };
    const byId = new Map(items.map((it) => [it.id, it]));

    for (const p of data) {
      const old = byId.get(p.id);
      if (!old) continue;
      await prisma.item.update({
        where: { id: p.id },
        data: {
          currentPrice: p.price,
          discountPercentage: p.discount,
          priceVerifiedAt: now,
          nextChangeAt: p.nextChangeAt ? new Date(p.nextChangeAt) : null,
        },
      });
      if (old.currentPrice !== p.price) {
        await prisma.pricingLog.create({
          data: { itemId: p.id, oldPrice: old.currentPrice, newPrice: p.price, discountPercentage: p.discount },
        });
      }
    }
  } catch {
    console.warn('[worker] pricing service unreachable');
  }
}

async function processDonations(now: Date) {
  // 1. Timeout pending offers & unclaimed accepted offers
  const timedOut = await prisma.donation.findMany({
    where: { status: DonationStatus.pending, respondBy: { lte: now } },
    select: { id: true, itemId: true },
  });
  for (const d of timedOut) {
    await prisma.$transaction([
      prisma.donation.updateMany({ where: { id: d.id, status: DonationStatus.pending }, data: { status: DonationStatus.timed_out } }),
      prisma.item.update({ where: { id: d.itemId }, data: { donationState: DonationState.none } }),
    ]);
  }

  const unclaimed = await prisma.donation.findMany({
    where: { status: DonationStatus.accepted, collectBy: { lte: now } },
    select: { id: true, itemId: true },
  });
  for (const d of unclaimed) {
    await prisma.$transaction([
      prisma.donation.updateMany({ where: { id: d.id, status: DonationStatus.accepted }, data: { status: DonationStatus.unclaimed } }),
      prisma.item.update({ where: { id: d.itemId }, data: { donationState: DonationState.unclaimed } }),
    ]);
  }

  // 2. Offer closed items with qty > 0 and safeUntil >= closesAt + 30m
  const candidates = await prisma.item.findMany({
    where: { status: ItemStatus.closed, deletedAt: null, qty: { gt: 0 }, donationState: DonationState.none },
    include: { shop: { select: { areaId: true } }, donations: { select: { charityId: true } } },
  });

  for (const it of candidates) {
    const minSafe = it.closesAt.getTime() + 30 * 60_000;
    if (it.safeUntil.getTime() < minSafe) continue;

    const collectBy = new Date(Math.min(it.closesAt.getTime() + 2 * 3600_000, it.safeUntil.getTime()));
    if (collectBy <= now) {
      await prisma.item.update({ where: { id: it.id }, data: { donationState: DonationState.unclaimed } });
      continue;
    }

    const offeredIds = it.donations.map((d) => d.charityId);
    const charities = await prisma.charity.findMany({
      where: { status: OrgStatus.approved, areaId: it.shop.areaId, id: { notIn: offeredIds } },
      include: {
        _count: {
          select: { donations: { where: { status: { in: [DonationStatus.accepted, DonationStatus.collected] } } } },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    charities.sort((a, b) => a._count.donations - b._count.donations || a.createdAt.getTime() - b.createdAt.getTime());
    const next = charities[0];
    if (!next) {
      await prisma.item.update({ where: { id: it.id }, data: { donationState: DonationState.unclaimed } });
      continue;
    }

    const respondBy = new Date(Math.min(now.getTime() + 30 * 60_000, collectBy.getTime()));
    try {
      await prisma.$transaction([
        prisma.donation.create({
          data: { itemId: it.id, charityId: next.id, qty: it.qty, status: DonationStatus.pending, respondBy, collectBy },
        }),
        prisma.item.update({ where: { id: it.id }, data: { donationState: DonationState.open } }),
      ]);
    } catch {
      // Partial unique index guards against duplicate open donations
    }
  }
}

async function tick() {
  const now = new Date();
  try {
    await expireReservations(now);
    await closeListings(now);
    await repriceActiveItems(now);
    await processDonations(now);
  } catch (err) {
    console.error('[worker:error]', (err as Error).message);
  }
}

tick();
setInterval(tick, INTERVAL_MS);
console.log('[worker] started (30s interval)');
