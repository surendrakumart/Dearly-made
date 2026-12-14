import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_GIFT_BACKGROUND,
  GIFT_BACKGROUND_PRESETS,
  getGiftBackgroundPreset,
  normalizeGiftBackgroundPreset,
} from './giftBackgrounds';

test('exposes all 6 curated full-screen gift background presets without emojis', () => {
  assert.deepEqual(
    GIFT_BACKGROUND_PRESETS.map((p) => p.id),
    [
      'velvet_crimson',
      'midnight_obsidian',
      'soft_blush_rose',
      'candlelit_ivory',
      'classic_botanical_sage',
      'vintage_gingham',
    ]
  );

  const emojiRegex = /\p{Extended_Pictographic}/u;
  for (const preset of GIFT_BACKGROUND_PRESETS) {
    assert.equal(emojiRegex.test(preset.label), false);
    assert.equal(emojiRegex.test(preset.description), false);
    assert.ok(preset.primaryTextClass.length > 0);
    assert.ok(preset.secondaryTextClass.length > 0);
    assert.ok(preset.controlSurfaceClass.length > 0);
  }
});

test('marks dark vs light presets accurately for adaptive contrast', () => {
  assert.equal(getGiftBackgroundPreset('velvet_crimson').isDark, true);
  assert.equal(getGiftBackgroundPreset('midnight_obsidian').isDark, true);
  assert.equal(getGiftBackgroundPreset('soft_blush_rose').isDark, false);
  assert.equal(getGiftBackgroundPreset('candlelit_ivory').isDark, false);
  assert.equal(getGiftBackgroundPreset('classic_botanical_sage').isDark, false);
  assert.equal(getGiftBackgroundPreset('vintage_gingham').isDark, false);
});

test('normalizes missing or legacy background presets cleanly', () => {
  assert.equal(normalizeGiftBackgroundPreset(undefined), DEFAULT_GIFT_BACKGROUND);
  assert.equal(normalizeGiftBackgroundPreset('unknown'), DEFAULT_GIFT_BACKGROUND);
  assert.equal(
    normalizeGiftBackgroundPreset(undefined, 'dramatic'),
    'midnight_obsidian'
  );
  assert.equal(
    normalizeGiftBackgroundPreset('velvet_crimson', 'dramatic'),
    'velvet_crimson'
  );
  assert.equal(
    normalizeGiftBackgroundPreset('vintage_gingham'),
    'vintage_gingham'
  );
});
