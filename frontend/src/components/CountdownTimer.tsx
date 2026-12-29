import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { formatRemainingHms } from '../utils/format';

export interface CountdownTimerProps {
  closingTime: string;
  nowMs?: number;
  prefix?: string;
  className?: string;
}

export function CountdownTimer({
  closingTime,
  nowMs,
  prefix,
  className = '',
}: CountdownTimerProps) {
  const { lang, isBn } = useLanguage();
  const [internalNow, setInternalNow] = useState<number>(() => Date.now());

  useEffect(() => {
    if (nowMs !== undefined) return;
    const id = window.setInterval(() => {
      setInternalNow(Date.now());
    }, 1000);
    return () => {
      window.clearInterval(id);
    };
  }, [nowMs]);

  const activeNow = nowMs ?? internalNow;
  const targetMs = new Date(closingTime).getTime();
  const remainingMs = Number.isNaN(targetMs) ? 0 : Math.max(0, targetMs - activeNow);
  const isExpired = remainingMs <= 0;
  const isUrgent = remainingMs > 0 && remainingMs <= 30 * 60 * 1000;

  const badgeTone = isExpired
    ? 'bg-red-50 text-red-700 border-red-200'
    : isUrgent
      ? 'bg-discount-gold/25 text-dark-text border-discount-gold'
      : 'bg-fresh-green/10 text-primary-green border-fresh-green/30';

  const resolvedPrefix = prefix ?? (isBn ? 'সময় বাকি' : 'Closes in');
  const hms = formatRemainingHms(closingTime, activeNow, lang);

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold tabular-nums ${badgeTone} ${className}`}
    >
      <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>
        {isExpired
          ? isBn
            ? 'সময় শেষ (০০:০০:০০)'
            : 'Expired (00:00:00)'
          : `${resolvedPrefix} ${hms}`}
      </span>
    </span>
  );
}
