import { prisma, ReservationStatus, StrikeType } from './index.js';

export type TrustLevel = 'Blocked' | 'Limited' | 'Trusted' | 'New';

export interface TrustInfo {
  level: TrustLevel;
  points: number;
  maxActive: number;
  maxUnits: number;
  completedPickups: number;
  blockedUntil: Date | null;
  reason: string;
}

const DAY_MS = 24 * 60 * 60_000;

export async function getCustomerTrust(customerId: string, now = new Date()): Promise<TrustInfo> {
  const since30d = new Date(now.getTime() - 30 * DAY_MS);

  const [strikes, completedPickups] = await Promise.all([
    prisma.strike.findMany({
      where: { customerId, removedAt: null, createdAt: { gte: since30d } },
      orderBy: { createdAt: 'asc' },
      select: { points: true, createdAt: true },
    }),
    prisma.reservation.count({
      where: { customerId, status: ReservationStatus.picked_up },
    }),
  ]);

  const points = strikes.reduce((sum, s) => sum + s.points, 0);

  // Check when points first reached 6 for the 7-day block window
  if (points >= 6) {
    let running = 0;
    let reachedAt = strikes[strikes.length - 1]?.createdAt ?? now;
    for (const s of strikes) {
      running += s.points;
      if (running >= 6) {
        reachedAt = s.createdAt;
        break;
      }
    }
    const blockedUntil = new Date(reachedAt.getTime() + 7 * DAY_MS);
    if (now < blockedUntil) {
      return {
        level: 'Blocked',
        points,
        maxActive: 0,
        maxUnits: 0,
        completedPickups,
        blockedUntil,
        reason: 'গত ৩০ দিনে ৬+ স্ট্রাইক পয়েন্টের কারণে ৭ দিনের জন্য সীমাবদ্ধ।',
      };
    }
  }

  if (points >= 4) {
    return {
      level: 'Limited',
      points,
      maxActive: 1,
      maxUnits: 1,
      completedPickups,
      blockedUntil: null,
      reason: 'গত ৩০ দিনে ৪+ স্ট্রাইক পয়েন্ট থাকায় সীমা কমানো হয়েছে।',
    };
  }

  if (completedPickups >= 3) {
    return {
      level: 'Trusted',
      points,
      maxActive: 3,
      maxUnits: 5,
      completedPickups,
      blockedUntil: null,
      reason: '৩+ সফল পিকআপ এবং ৪-এর কম স্ট্রাইক পয়েন্ট।',
    };
  }

  return {
    level: 'New',
    points,
    maxActive: 1,
    maxUnits: 2,
    completedPickups,
    blockedUntil: null,
    reason: 'নতুন অ্যাকাউন্ট—৩টি সফল পিকআপে Trusted লেভেল পাবেন।',
  };
}

export function shouldAddStrike(reservationCreatedAt: Date, expiresAt: Date): boolean {
  const windowMs = expiresAt.getTime() - reservationCreatedAt.getTime();
  return windowMs >= 20 * 60_000;
}

export const STRIKE_POINTS: Record<StrikeType, number> = {
  [StrikeType.no_show]: 2,
  [StrikeType.late_cancel]: 1,
  [StrikeType.report_upheld]: 2,
};
