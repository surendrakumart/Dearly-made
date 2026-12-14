import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BOTANICAL_EFFECT_ASSETS,
  DEFAULT_OPENING_EFFECT,
  OPENING_EFFECT_OPTIONS,
  generateBotanicalParticles,
  generateButterflyFlights,
  generateSparkleParticles,
  normalizeOpeningEffect,
} from './openingEffects';

test('opening effect options expose Flowers, Sparkles, Butterflies, None without emojis', () => {
  assert.deepEqual(
    OPENING_EFFECT_OPTIONS.map((o) => o.id),
    ['flowers', 'sparkles', 'butterflies', 'none']
  );

  // Ensure zero Unicode emoji codepoints appear in labels or descriptions
  const emojiRegex = /\p{Extended_Pictographic}/u;
  for (const opt of OPENING_EFFECT_OPTIONS) {
    assert.equal(emojiRegex.test(opt.label), false);
    assert.equal(emojiRegex.test(opt.description), false);
  }
});

test('normalizeOpeningEffect falls back to flowers for legacy or unknown values', () => {
  assert.equal(normalizeOpeningEffect(undefined), DEFAULT_OPENING_EFFECT);
  assert.equal(normalizeOpeningEffect('confetti'), DEFAULT_OPENING_EFFECT);
  assert.equal(normalizeOpeningEffect('sparkles'), 'sparkles');
  assert.equal(normalizeOpeningEffect('butterflies'), 'butterflies');
  assert.equal(normalizeOpeningEffect('none'), 'none');
});

test('generateBotanicalParticles uses photorealistic /effects PNGs across depth layers', () => {
  const petals = generateBotanicalParticles(20);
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
