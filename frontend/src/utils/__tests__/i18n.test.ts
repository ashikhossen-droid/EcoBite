import { describe, expect, it } from 'vitest';
import {
  getFoodTitle,
  translateAllergen,
  translateDietaryTag,
  translatePricingReason,
} from '../dishLocalization';
import { formatBDT, formatDhakaDateTime, formatRemainingHms } from '../format';
import {
  formatDigits,
  getDhakaDateKey,
  pickText,
  toAsciiDigits,
  toBengaliDigits,
  translateArea,
  translateCategory,
  translateRole,
} from '../i18n';
import { isValidBdPhone } from '../validation';

describe('bilingual i18n and formatting helpers', () => {
  it('converts ASCII and Bengali digits cleanly and validates BD phones in both scripts', () => {
    expect(toBengaliDigits(1234567890)).toBe('১২৩৪৫৬৭৮৯০');
    expect(toBengaliDigits('BDT 250 / 02:15:09')).toBe('BDT ২৫০ / ০২:১৫:০৯');
    expect(toAsciiDigits('০১৭১১-০০০০০১')).toBe('01711-000001');
    expect(isValidBdPhone('০১৭১১০০০০০১')).toBe(true);
    expect(isValidBdPhone('01711000001')).toBe(true);
    expect(formatDigits('45%', 'en')).toBe('45%');
    expect(formatDigits('45%', 'bn')).toBe('45%');
    expect(getDhakaDateKey('2026-12-29T18:30:00.000Z')).toBe('2026-12-30');
  });

  it('translates areas, categories, and roles accurately', () => {
    expect(translateArea('Mirpur', 'en')).toBe('Mirpur');
    expect(translateArea('Mirpur', 'bn')).toBe('মিরপুর');
    expect(translateArea('Banani', 'bn')).toBe('বনানী');
    expect(translateArea('Bashundhara', 'bn')).toBe('বসুন্ধরা');
    expect(translateArea('All Areas', 'bn')).toBe('সব এলাকা');

    expect(translateCategory('Rice & Biryani', 'en')).toBe('Rice & Biryani');
    expect(translateCategory('Rice & Biryani', 'bn')).toBe('ভাত ও বিরিয়ানি');
    expect(translateCategory('Desserts', 'bn')).toBe('মিষ্টি ও ডেজার্ট');

    expect(translateRole('CUSTOMER', 'en')).toBe('CUSTOMER');
    expect(translateRole('CUSTOMER', 'bn')).toBe('ক্রেতা');
    expect(translateRole('RESTAURANT', 'bn')).toBe('রেস্তোরাঁ');
    expect(translateRole('NGO', 'bn')).toBe('এনজিও');
    expect(translateRole('ADMIN', 'bn')).toBe('অ্যাডমিন');
  });

  it('formats currency, Dhaka date/time, and remaining countdown in English and Bengali', () => {
    expect(formatBDT(320, 'en')).toBe('৳320');
    expect(formatBDT(320, 'bn')).toBe('৳320');

    const bnDate = formatDhakaDateTime('2026-12-29T10:30:00.000Z', 'bn');
    expect(bnDate).toContain('ডিসে');
    expect(bnDate).toContain('অপরাহ্ণ');
    expect(bnDate).toContain('29');

    const now = new Date('2026-12-29T10:00:00.000Z').getTime();
    const target = new Date(now + (1 * 3600 + 23 * 60 + 45) * 1000).toISOString();
    expect(formatRemainingHms(target, now, 'en')).toBe('01:23:45');
    expect(formatRemainingHms(target, now, 'bn')).toBe('01:23:45');
    expect(formatRemainingHms(new Date(now - 1000).toISOString(), now, 'bn')).toBe('00:00:00');
  });

  it('picks localized copy according to active language', () => {
    expect(pickText('en', 'Reserve', 'রিজার্ভ করুন')).toBe('Reserve');
    expect(pickText('bn', 'Reserve', 'রিজার্ভ করুন')).toBe('রিজার্ভ করুন');
  });

  it('localizes seeded food titles, allergens, dietary tags, and pricing reasons', () => {
    expect(getFoodTitle({ id: 'food-1', name: 'Kacchi Biryani Surplus Box' }, 'bn')).toBe(
      'কাচ্চি বিরিয়ানি সারপ্লাস বক্স'
    );
    expect(getFoodTitle({ id: 'food-1', name: 'Kacchi Biryani Surplus Box' }, 'en')).toBe(
      'Kacchi Biryani Surplus Box'
    );
    expect(translateAllergen('milk', 'bn')).toBe('দুধ');
    expect(translateDietaryTag('halal', 'bn')).toBe('হালাল');
    expect(translatePricingReason('Under 30 minutes before closing (60% tier)', 'bn')).toContain(
      '৬০% ধাপ'
    );
  });
});
