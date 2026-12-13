import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SCRATCH_REVEAL_THRESHOLD,
  calculateClearedRatio,
  hasReachedScratchThreshold,
} from './scratchMath';

test('calculateClearedRatio returns 0 for fully opaque foil and 1 for fully cleared foil', () => {
  const opaque = new Uint8ClampedArray([
    200, 150, 160, 255,
    200, 150, 160, 255,
    200, 150, 160, 255,
    200, 150, 160, 255,
  ]);
  const cleared = new Uint8ClampedArray([
    0, 0, 0, 0,
    0, 0, 0, 0,
    0, 0, 0, 0,
    0, 0, 0, 0,
  ]);

  assert.equal(calculateClearedRatio(opaque, 128, 1), 0);
  assert.equal(calculateClearedRatio(cleared, 128, 1), 1);
  assert.equal(calculateClearedRatio([], 128, 1), 0);
});

test('hasReachedScratchThreshold triggers at 55% cleared', () => {
  const mixed = new Uint8ClampedArray(100 * 4);
  // 55 cleared pixels, 45 opaque pixels
  for (let i = 0; i < 100; i += 1) {
    mixed[i * 4 + 3] = i < 55 ? 0 : 255;
  }
  const ratio = calculateClearedRatio(mixed, 128, 1);
  assert.equal(ratio, 0.55);
  assert.equal(hasReachedScratchThreshold(ratio), true);
  assert.equal(hasReachedScratchThreshold(SCRATCH_REVEAL_THRESHOLD - 0.01), false);
});
