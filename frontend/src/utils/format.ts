import { Language } from '../context/LanguageContext';
import { toBengaliDigits } from './i18n';

const MONTH_BN: Partial<Record<string, string>> = {
  Jan: 'জানু',
  Feb: 'ফেব্রু',
  Mar: 'মার্চ',
  Apr: 'এপ্রিল',
  May: 'মে',
  Jun: 'জুন',
  Jul: 'জুলাই',
  Aug: 'আগস্ট',
  Sep: 'সেপ্টে',
  Oct: 'অক্টো',
  Nov: 'নভে',
  Dec: 'ডিসে',
};

function localizeFormattedDateText(formatted: string): string {
  const withMonth = formatted.replace(
    /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/g,
    (month) => MONTH_BN[month] ?? month
  );
  const withMeridiem = withMonth.replace(/\b(am|pm)\b/gi, (part) =>
    part.toLowerCase() === 'am' ? 'পূর্বাহ্ণ' : 'অপরাহ্ণ'
  );
  return toBengaliDigits(withMeridiem);
}

export function formatBDT(amount: number, lang: Language = 'en'): string {
  const rounded = Math.round(Number.isFinite(amount) ? amount : 0);
  const formatted = rounded.toLocaleString('en-US');
  return `৳${lang === 'bn' ? toBengaliDigits(formatted) : formatted}`;
}

export function formatDhakaDateTime(iso: string, lang: Language = 'en'): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  const formatted = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Dhaka',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
  return lang === 'bn' ? localizeFormattedDateText(formatted) : formatted;
}

export function formatDhakaTime(iso: string, lang: Language = 'en'): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  const formatted = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Dhaka',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
  return lang === 'bn' ? localizeFormattedDateText(formatted) : formatted;
}

export function formatRemainingHms(
  targetIso: string,
  nowMs: number,
  lang: Language = 'en'
): string {
  const targetMs = new Date(targetIso).getTime();
  if (Number.isNaN(targetMs)) return lang === 'bn' ? '০০:০০:০০' : '00:00:00';
  const remainingMs = Math.max(0, targetMs - nowMs);
  if (remainingMs <= 0) return lang === 'bn' ? '০০:০০:০০' : '00:00:00';

  const totalSeconds = Math.floor(remainingMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const text = [hours, minutes, seconds].map((n) => String(n).padStart(2, '0')).join(':');
  return lang === 'bn' ? toBengaliDigits(text) : text;
}
