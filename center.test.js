'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('./center.js');

test('distance is euclidean and symmetric', () => {
  assert.equal(C.distance(0, 0, 3, 4), 5);
  assert.equal(C.distance(3, 4, 0, 0), 5);
  assert.equal(C.distance(10.5, 20.25, 10.5, 20.25), 0);
});

test('format gives 4 decimals', () => {
  assert.equal(C.format(0.42134), '0.4213');
  assert.equal(C.format(12), '12.0000');
  assert.equal(C.format(0.00004), '0.0000');
});

test('isWin only for 0.0000 after rounding', () => {
  assert.equal(C.isWin(0), true);
  assert.equal(C.isWin(0.00004), true);
  assert.equal(C.isWin(0.0001), false);
});

test('rating tiers by distance', () => {
  assert.equal(C.rating(0.05), 'Surgeon hands.');
  assert.equal(C.rating(0.1), 'Are you a robot?');
  assert.equal(C.rating(2), 'Okay, that was impressive.');
  assert.equal(C.rating(100), 'Were you even trying?');
  assert.equal(C.rating(5000), 'Were you even trying?');
  assert.equal(C.rating(0), C.WIN_LINE);
});

test('tiers are sorted ascending and end open-ended', () => {
  for (let i = 1; i < C.TIERS.length; i++) assert.ok(C.TIERS[i].max > C.TIERS[i - 1].max);
  assert.equal(C.TIERS[C.TIERS.length - 1].max, Infinity);
});

test('randomStart stays inside the viewport and away from center', () => {
  let seed = 1;
  const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 200; i++) {
    const p = C.randomStart(390, 800, 64, rng, 100);
    assert.ok(p.x >= 32 && p.x <= 358 && p.y >= 32 && p.y <= 768);
    assert.ok(C.distance(p.x, p.y, 195, 400) >= 100);
  }
});

test('randomStart avoids given rects, falls back when none fit', () => {
  let seed = 7;
  const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const rects = [{ left: 400, top: 50, right: 880, bottom: 200 }];
  for (let i = 0; i < 300; i++) {
    const p = C.randomStart(1280, 720, 64, rng, 180, rects, 16);
    assert.ok(!C.hitsAny(p.x, p.y, 64, rects, 16));
    assert.ok(p.x >= 32 && p.x <= 1248 && p.y >= 32 && p.y <= 688);
  }
  const all = [{ left: 0, top: 0, right: 1280, bottom: 720 }];
  const f = C.randomStart(1280, 720, 64, rng, 0, all, 16);
  assert.ok(f.x >= 32 && f.y >= 32);
});

test('clampCenter keeps the square on screen', () => {
  assert.deepEqual(C.clampCenter(-5, 9999, 400, 800, 64), { x: 32, y: 768 });
  assert.deepEqual(C.clampCenter(200, 400, 400, 800, 64), { x: 200, y: 400 });
});

test('isBetter: lower wins, empty best always loses', () => {
  assert.equal(C.isBetter(1, null), true);
  assert.equal(C.isBetter(1, 2), true);
  assert.equal(C.isBetter(2, 1), false);
  assert.equal(C.isBetter(1, NaN), true);
});

test('shareText includes score and link', () => {
  assert.equal(
    C.shareText(0.4213, 'https://x/'),
    'I was 0.4213 px off dead center. Nobody has ever won. Beat me: https://x/'
  );
});
