import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BOTANICAL_EFFECT_ASSETS,
  DEFAULT_FLOWER_CURTAIN_THEME,
  DEFAULT_OPENING_EFFECT,
  FLOWER_CURTAIN_THEMES,
  INTRO_CURTAIN_BLOOM_MS,
  INTRO_CURTAIN_HOLD_MS,
  INTRO_CURTAIN_PART_MS,
  INTRO_CURTAIN_TOTAL_MS,
  OPENING_EFFECT_OPTIONS,
  generateBotanicalParticles,
  generateButterflyCurtainSpecs,
  generateButterflyFlights,
  generateFloralCurtainSpecs,
  generateSparkleCurtainParticles,
  generateSparkleParticles,
  normalizeFlowerCurtainTheme,
  normalizeOpeningEffect,
} from './openingEffects';

test('opening effect options and 3 flower curtain themes expose zero Unicode emojis', () => {
  assert.deepEqual(
    OPENING_EFFECT_OPTIONS.map((o) => o.id),
    ['flowers', 'sparkles', 'butterflies', 'none']
  );

  assert.deepEqual(
    FLOWER_CURTAIN_THEMES.map((t) => t.id),
    ['lush_garden', 'velvet_crimson_gold', 'blush_white']
  );

  // Strictly zero Unicode emoji codepoints in labels or descriptions
  const emojiRegex = /\p{Extended_Pictographic}/u;
  for (const opt of OPENING_EFFECT_OPTIONS) {
    assert.equal(emojiRegex.test(opt.label), false);
    assert.equal(emojiRegex.test(opt.description), false);
  }
  for (const theme of FLOWER_CURTAIN_THEMES) {
    assert.equal(emojiRegex.test(theme.label), false);
    assert.equal(emojiRegex.test(theme.description), false);
    assert.ok(theme.assets.length >= 4);
    for (const src of theme.assets) {
      assert.ok(src.startsWith('/effects/') && src.endsWith('.png'));
    }
  }
});

test('normalizeOpeningEffect and normalizeFlowerCurtainTheme fall back safely', () => {
  assert.equal(normalizeOpeningEffect(undefined), DEFAULT_OPENING_EFFECT);
  assert.equal(normalizeOpeningEffect('confetti'), DEFAULT_OPENING_EFFECT);
  assert.equal(normalizeOpeningEffect('sparkles'), 'sparkles');
  assert.equal(normalizeOpeningEffect('butterflies'), 'butterflies');
  assert.equal(normalizeOpeningEffect('none'), 'none');

  assert.equal(
    normalizeFlowerCurtainTheme(undefined),
    DEFAULT_FLOWER_CURTAIN_THEME
  );
  assert.equal(
    normalizeFlowerCurtainTheme('invalid'),
    DEFAULT_FLOWER_CURTAIN_THEME
  );
  assert.equal(
    normalizeFlowerCurtainTheme('velvet_crimson_gold'),
    'velvet_crimson_gold'
  );
  assert.equal(normalizeFlowerCurtainTheme('blush_white'), 'blush_white');
});

test('generateFloralCurtainSpecs populates balanced left and right curtain halves for every theme', () => {
  for (const theme of FLOWER_CURTAIN_THEMES) {
    const specs = generateFloralCurtainSpecs(theme.id, 18);
    assert.equal(specs.length, 36);
    const leftCount = specs.filter((s) => s.side === 'left').length;
    const rightCount = specs.filter((s) => s.side === 'right').length;
    assert.equal(leftCount, 18);
    assert.equal(rightCount, 18);
    for (const spec of specs) {
      assert.ok(theme.assets.includes(spec.assetSrc));
      assert.ok(spec.sizePx >= 70);
      if (spec.side === 'left') {
        assert.ok(spec.partExtraXvw < 0);
      } else {
        assert.ok(spec.partExtraXvw > 0);
      }
    }
  }
});

test('generateButterflyCurtainSpecs and generateSparkleCurtainParticles split cleanly left/right', () => {
  const butterflies = generateButterflyCurtainSpecs(12);
  assert.equal(butterflies.length, 24);
  assert.equal(butterflies.filter((b) => b.side === 'left').length, 12);
  assert.equal(butterflies.filter((b) => b.side === 'right').length, 12);
  assert.ok(butterflies.filter((b) => b.side === 'left').every((b) => b.exitXPct < 0));
  assert.ok(butterflies.filter((b) => b.side === 'right').every((b) => b.exitXPct > 100));

  const sparkles = generateSparkleCurtainParticles(60);
  assert.equal(sparkles.length, 60);
  assert.equal(sparkles.filter((s) => s.side === 'left').length, 30);
  assert.equal(sparkles.filter((s) => s.side === 'right').length, 30);
});

test('generateBotanicalParticles uses photorealistic /effects PNGs across depth layers', () => {
  const petals = generateBotanicalParticles(20, 4201, 'velvet_crimson_gold');
  assert.equal(petals.length, 20);

  const depths = new Set(petals.map((p) => p.depth));
  assert.ok(depths.has('foreground'));
  assert.ok(depths.has('midground'));
  assert.ok(depths.has('background'));

  for (const petal of petals) {
    assert.ok(BOTANICAL_EFFECT_ASSETS.includes(petal.assetSrc));
    assert.ok(petal.assetSrc.startsWith('/effects/') && petal.assetSrc.endsWith('.png'));
    if (petal.depth === 'foreground') {
      assert.ok(petal.blurPx > 0);
    }
    if (petal.depth === 'midground') {
      assert.equal(petal.blurPx, 0);
    }
  }
});

test('generateButterflyFlights builds multi-species smooth curved flight paths', () => {
  const flights = generateButterflyFlights(6);
  assert.equal(flights.length, 6);

  const species = new Set(flights.map((f) => f.species));
  assert.ok(species.has('monarch'));
  assert.ok(species.has('swallowtail'));
  assert.ok(species.has('sage_ivory'));

  for (const f of flights) {
    assert.equal(f.waypoints.length, 7);
    assert.ok(f.flapDurationSec > 0.1 && f.flapDurationSec < 0.35);
    for (const wp of f.waypoints) {
      assert.ok(Number.isFinite(wp.xPct));
      assert.ok(Number.isFinite(wp.yPct));
      assert.ok(Number.isFinite(wp.headingDeg));
    }
  }
});

test('generateSparkleParticles creates optical bokeh, sunlit motes, and four-point glints', () => {
  const sparkles = generateSparkleParticles(30);
  assert.equal(sparkles.length, 30);

  const kinds = new Set(sparkles.map((s) => s.kind));
  assert.ok(kinds.has('bokeh'));
  assert.ok(kinds.has('mote'));
  assert.ok(kinds.has('glint'));
  assert.ok(sparkles.every((s) => s.vy < 0));
});

test('intro curtain timing constants enforce 3-phase bloom, hold, and center part sequence', () => {
  assert.equal(INTRO_CURTAIN_BLOOM_MS, 1100);
  assert.equal(INTRO_CURTAIN_HOLD_MS, 250);
  assert.equal(INTRO_CURTAIN_PART_MS, 1100);
  assert.equal(INTRO_CURTAIN_TOTAL_MS, 2450);
});
