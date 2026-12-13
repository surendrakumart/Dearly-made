import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TEMPLATE_PREVIEWS,
  findTemplateById,
  formatGiftTitle,
  getPetalConfigs,
} from './giftSlug';

test('formatGiftTitle turns kebab and snake case slugs into title case', () => {
  assert.equal(formatGiftTitle('birthday-bloom'), 'Birthday Bloom');
  assert.equal(formatGiftTitle('love_letter_2026'), 'Love Letter 2026');
  assert.equal(formatGiftTitle('for%20maya'), 'For Maya');
});

test('formatGiftTitle falls back gracefully on empty or undefined input', () => {
  assert.equal(formatGiftTitle(undefined), 'Untitled Keepsake');
  assert.equal(formatGiftTitle('   '), 'Untitled Keepsake');
  assert.equal(formatGiftTitle('---'), 'Untitled Keepsake');
});

test('findTemplateById matches known preview templates case-insensitively', () => {
  const match = findTemplateById('Handwritten-Letter');
  assert.ok(match);
  assert.equal(match.title, 'Sealed Keepsake Letter');
  assert.equal(findTemplateById('unknown-gift'), undefined);
});

test('getPetalConfigs preserves motion normally and zeroes drift for reduced motion', () => {
  const animated = getPetalConfigs(false);
  const reduced = getPetalConfigs(true);

  assert.equal(animated.length, reduced.length);
  assert.ok(animated.every((petal) => petal.duration > 0));
  assert.ok(
    reduced.every(
      (petal) =>
        petal.driftX === 0 &&
        petal.driftY === 0 &&
        petal.rotateEnd === petal.rotateStart &&
        petal.duration === 0
    )
  );
  assert.ok(TEMPLATE_PREVIEWS.length >= 3);
});
