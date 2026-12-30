import { Language } from '../context/LanguageContext';
import { Area, FoodCategory, UserRole } from '../types';

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
const BN_TO_ASCII: Partial<Record<string, string>> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

export function toBengaliDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function toAsciiDigits(input: string | number): string {
  return String(input).replace(/[০-৯]/g, (d) => BN_TO_ASCII[d] ?? d);
}

export function getDhakaDateKey(input: string | number | Date): string {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function formatDigits(input: string | number, lang: Language): string {
  return lang === 'bn' ? toBengaliDigits(input) : String(input);
}

const AREA_BN: Record<Area | 'All Areas', string> = {
  'All Areas': 'সব এলাকা',
  Mirpur: 'মিরপুর',
  Pallabi: 'পল্লবী',
  Uttara: 'উত্তরা',
  Dhanmondi: 'ধানমন্ডি',
  Gulshan: 'গুলশান',
  Banani: 'বনানী',
  Mohammadpur: 'মোহাম্মদপুর',
  Bashundhara: 'বসুন্ধরা',
  Badda: 'বাড্ডা',
  Motijheel: 'মতিঝিল',
};

const CATEGORY_BN: Record<FoodCategory | 'All Categories', string> = {
  'All Categories': 'সব ক্যাটাগরি',
  'Rice & Biryani': 'ভাত ও বিরিয়ানি',
  Bakery: 'বেকারি',
  'Fast Food': 'ফাস্ট ফুড',
  Snacks: 'স্ন্যাকস',
  Desserts: 'মিষ্টি ও ডেজার্ট',
  Beverages: 'পানীয়',
};

const ROLE_BN: Record<UserRole, string> = {
  CUSTOMER: 'ক্রেতা',
  RESTAURANT: 'রেস্তোরাঁ',
  NGO: 'এনজিও',
  ADMIN: 'অ্যাডমিন',
};

export function translateArea(area: string, lang: Language): string {
  if (lang === 'en') return area;
  const map: Partial<Record<string, string>> = AREA_BN;
  return map[area] ?? area;
}

export function translateCategory(category: string, lang: Language): string {
  if (lang === 'en') return category;
  const map: Partial<Record<string, string>> = CATEGORY_BN;
  return map[category] ?? category;
}

export function translateRole(role: UserRole, lang: Language): string {
  if (lang === 'en') return role;
  return ROLE_BN[role];
}

export function pickText(lang: Language, en: string, bn: string): string {
  return lang === 'bn' ? bn : en;
}
