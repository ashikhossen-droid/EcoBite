import assert from 'node:assert/strict';
import { test } from 'node:test';
import { generateOtp, hmacHash, normalizeDigits } from './core.js';
import { decryptPickupCode, encryptPickupCode, generatePickupCode, hashPickupCode } from './pickup.js';

test('normalizeDigits converts Bengali digits to ASCII', () => {
  assert.equal(normalizeDigits('০১৭১২৩৪৫৬৭৮'), '01712345678');
  assert.equal(normalizeDigits('৳২৫০'), '৳250');
  assert.equal(normalizeDigits('123'), '123');
});

test('generateOtp produces 6 numeric digits', () => {
  for (let i = 0; i < 20; i++) {
    assert.match(generateOtp(), /^\d{6}$/);
  }
});

test('hmacHash is deterministic and length 64 hex', () => {
  const a = hmacHash('test-value');
  const b = hmacHash('test-value');
  assert.equal(a, b);
  assert.match(a, /^[0-9a-f]{64}$/);
});

test('pickup code encrypt/decrypt roundtrip and hashing', () => {
  const code = generatePickupCode();
  assert.match(code, /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/);
  const enc = encryptPickupCode(code);
  assert.notEqual(enc, code);
  assert.equal(decryptPickupCode(enc), code);
  assert.equal(hashPickupCode(code), hashPickupCode(code.toLowerCase()));
});
