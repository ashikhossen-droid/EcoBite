import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calcPrice, priceItem } from './engine.js';

const NOW = Date.parse('2026-12-31T12:00:00.000Z');
const atMin = (m: number) => new Date(NOW + m * 60_000).toISOString();

test('5-tier discount boundaries (241, 240, 121, 120, 61, 60, 31, 30, 1, 0)', () => {
  const cases: Array<[number, number, boolean]> = [
    [241, 0, true],
    [240, 20, true],
    [121, 20, true],
    [120, 35, true],
    [61, 35, true],
    [60, 50, true],
    [31, 50, true],
    [30, 60, true],
    [1, 60, true],
    [0, 60, false],
    [-10, 60, false],
  ];

  for (const [mins, expectedDiscount, expectedSellable] of cases) {
    const res = priceItem({ id: 't1', basePrice: 200, minPrice: 50, closesAt: atMin(mins) }, NOW);
    assert.equal(res.discount, expectedDiscount, `minutes=${mins}`);
    assert.equal(res.sellable, expectedSellable, `sellable minutes=${mins}`);
  }
});

test('minimum price invariant is never violated', () => {
  const res = priceItem({ id: 't2', basePrice: 200, minPrice: 120, closesAt: atMin(15) }, NOW);
  assert.equal(res.discount, 60);
  assert.equal(res.price, 120); // 40% of 200 is 80, clamped to minPrice 120
});

test('calcPrice rounds half up accurately', () => {
  assert.equal(calcPrice(101, 10, 50), 51); // 50.5 -> 51
  assert.equal(calcPrice(200, 10, 60), 80);
  assert.equal(calcPrice(200, 100, 60), 100);
});
