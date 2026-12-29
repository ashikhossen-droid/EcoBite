import { CheckCircle2, Clock, ShieldCheck, XCircle } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export type BadgeStatus =
  | 'CONFIRMED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'EXPIRED'
  | 'PENDING'
  | 'ACCEPTED'
  | 'RECEIVED'
  | 'VERIFIED'
  | 'UNVERIFIED'
  | 'ACTIVE'
  | 'SUSPENDED';

const STATUS_STYLE: Record<
  BadgeStatus,
  { classes: string; labelEn: string; labelBn: string; icon: 'check' | 'clock' | 'x' | 'shield' }
> = {
  CONFIRMED: {
    classes: 'bg-fresh-green/10 text-primary-green border-fresh-green/30',
    labelEn: 'Confirmed',
    labelBn: 'নিশ্চিত',
    icon: 'clock',
  },
  COMPLETED: {
    classes: 'bg-primary-green text-white border-primary-green',
    labelEn: 'Completed',
    labelBn: 'সম্পন্ন',
    icon: 'check',
  },
  CANCELLED: {
    classes: 'bg-slate-100 text-dark-text/75 border-slate-200',
    labelEn: 'Cancelled',
    labelBn: 'বাতিল',
    icon: 'x',
  },
  EXPIRED: {
    classes: 'bg-red-50 text-red-700 border-red-200',
    labelEn: 'Expired',
    labelBn: 'মেয়াদ শেষ',
    icon: 'x',
  },
  PENDING: {
    classes: 'bg-discount-gold/25 text-dark-text border-discount-gold',
    labelEn: 'Pending',
    labelBn: 'অপেক্ষমাণ',
    icon: 'clock',
  },
  ACCEPTED: {
    classes: 'bg-fresh-green/10 text-primary-green border-fresh-green/30',
    labelEn: 'Accepted',
    labelBn: 'গৃহীত',
    icon: 'check',
  },
  RECEIVED: {
    classes: 'bg-primary-green text-white border-primary-green',
    labelEn: 'Received',
    labelBn: 'সংগৃহীত',
    icon: 'check',
  },
  VERIFIED: {
    classes: 'bg-fresh-green/10 text-primary-green border-fresh-green/30',
    labelEn: 'Verified',
    labelBn: 'যাচাইকৃত',
    icon: 'shield',
  },
  UNVERIFIED: {
    classes: 'bg-discount-gold/25 text-dark-text border-discount-gold',
    labelEn: 'Pending Verification',
    labelBn: 'অনুমোদনের অপেক্ষায়',
    icon: 'clock',
  },
  ACTIVE: {
    classes: 'bg-fresh-green/10 text-primary-green border-fresh-green/30',
    labelEn: 'Active',
    labelBn: 'সক্রিয়',
    icon: 'check',
  },
  SUSPENDED: {
    classes: 'bg-red-50 text-red-700 border-red-200',
    labelEn: 'Suspended',
    labelBn: 'স্থগিত',
    icon: 'x',
  },
};

export interface StatusBadgeProps {
  status: BadgeStatus;
  label?: string;
}

export function StatusBadge({ status, label }: StatusBadgeProps) {
  const { isBn } = useLanguage();
  const cfg = STATUS_STYLE[status];

  const Icon =
    cfg.icon === 'check'
      ? CheckCircle2
      : cfg.icon === 'shield'
        ? ShieldCheck
        : cfg.icon === 'x'
          ? XCircle
          : Clock;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cfg.classes}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label ?? (isBn ? cfg.labelBn : cfg.labelEn)}</span>
    </span>
  );
}
