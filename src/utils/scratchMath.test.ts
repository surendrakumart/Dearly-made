import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SCRATCH_COVER_PROMPT,
  SCRATCH_MESSAGE_MAX_CHARS,
  SCRATCH_REVEAL_THRESHOLD,
  calculateClearedRatio,
  clampScratchMessage,
  createDefaultScratchCardData,
  hasReachedScratchThreshold,
  normalizeScratchCardData,
  resolveScratchDisplayPrompt,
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

test('scratch card data clamps secret message to 220 chars and preserves default cover prompt fallback', () => {
  const longText = 'A'.repeat(260);
  assert.equal(clampScratchMessage(longText).length, SCRATCH_MESSAGE_MAX_CHARS);

  const defaults = createDefaultScratchCardData();
  assert.equal(defaults.coverPrompt, '');
  assert.equal(defaults.secretMessage, '');
  assert.equal(resolveScratchDisplayPrompt(defaults.coverPrompt), DEFAULT_SCRATCH_COVER_PROMPT);

  const normalized = normalizeScratchCardData({
    secretMessage: longText,
    coverPrompt: '',
  });
  assert.equal(normalized.secretMessage.length, 220);
  assert.equal(normalized.coverPrompt, '');
  assert.equal(
    resolveScratchDisplayPrompt(normalized.coverPrompt),
    DEFAULT_SCRATCH_COVER_PROMPT
  );
  assert.equal(
    resolveScratchDisplayPrompt('Rub the gold foil gently'),
    'Rub the gold foil gently'
  );
});
