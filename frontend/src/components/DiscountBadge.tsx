import { Tag } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { formatDigits } from '../utils/i18n';

export interface DiscountBadgeProps {
  discountPercent: number;
  className?: string;
}

export function DiscountBadge({ discountPercent, className = '' }: DiscountBadgeProps) {
  const { lang, isBn } = useLanguage();
  const rounded = Math.round(discountPercent);
  if (rounded <= 0) return null;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-discount-gold px-2.5 py-1 text-xs font-bold text-primary-green shadow-sm ${className}`}
    >
      <Tag className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{isBn ? `${formatDigits(rounded, lang)}% ছাড়` : `${String(rounded)}% OFF`}</span>
    </span>
  );
}
