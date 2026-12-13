import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BOUQUET_ANCHOR_BOTTOM_PERCENT,
  BOUQUET_ANCHOR_LEFT_PERCENT,
  BOUQUET_ARRANGEMENTS,
  GREENERY_SPRIG_COUNT,
  addBouquetStem,
  clearBouquetStems,
  computeGreeneryPlacements,
  computeStemPlacements,
  countStemsForItem,
  createDefaultBouquetData,
  createSeededRng,
  getNextArrangement,
  getNextBouquetSeed,
  getNextGreenery,
  getTotalVisualStemCount,
  getWatercolorBlobs,
  normalizeBouquetData,
  removeLastBouquetStem,
  updateStemColor,
  updateStemMemoryNote,
} from './bouquet';

test('default bouquet initializes a balanced 8-stem wrapped florist starter with silk bow and warm kraft paper', () => {
  const fresh = createDefaultBouquetData();
  assert.equal(fresh.mode, 'quick');
  assert.equal(fresh.arrangement, 'classic_cascade');
  assert.equal(fresh.wrapEnabled, true);
  assert.equal(fresh.wrapStyle, 'warm_kraft');
  assert.equal(fresh.greeneryId, 'eucalyptus');
  assert.equal(fresh.tie.type, 'bow');
  assert.equal(fresh.tie.id, 'dusty-pink');
  assert.equal(fresh.seed, 1);

  // 1 focal + 2 medium + 2 fillers + 3 greenery sprigs = 8 stems
  const flowers = fresh.items.filter((i) => i.kind === 'flower');
  const fillers = fresh.items.filter((i) => i.kind === 'filler');
  assert.equal(flowers.length, 3);
  assert.equal(fillers.length, 2);
  assert.equal(getTotalVisualStemCount(fresh), 8);
});

test('adds, removes, recolors, and clears stems cleanly', () => {
  let bouquet = clearBouquetStems(createDefaultBouquetData());
  assert.equal(bouquet.items.length, 0);
  assert.equal(bouquet.greeneryId, 'none');
  assert.equal(bouquet.userCleared, true);

  bouquet = addBouquetStem(bouquet, 'flower', 'rose', 'crimson');
  bouquet = addBouquetStem(bouquet, 'flower', 'rose', 'blush');
  bouquet = addBouquetStem(bouquet, 'filler', 'babys-breath', 'white');

  assert.equal(bouquet.items.length, 3);
  assert.equal(bouquet.userCleared, false);
  assert.equal(countStemsForItem(bouquet.items, 'flower', 'rose'), 2);
  assert.equal(countStemsForItem(bouquet.items, 'filler', 'babys-breath'), 1);

  // Removing with preferredColorId removes the matching color stem first
  bouquet = removeLastBouquetStem(bouquet, 'flower', 'rose', 'crimson');
  assert.equal(bouquet.items.length, 2);
  assert.equal(bouquet.items[0].colorId, 'blush');

  // Updating stem color & memory note keeps everything else untouched
  const uid = bouquet.items[0].uid;
  bouquet = updateStemColor(bouquet, uid, 'lavender');
  bouquet = updateStemMemoryNote(bouquet, uid, 'Remember Paris');
  assert.equal(bouquet.items[0].colorId, 'lavender');
  assert.equal(bouquet.items[0].memoryNote, 'Remember Paris');
});

test('all stems & greenery pin to ONE shared bottom-center convergence anchor with strict z-index bands', () => {
  const bouquet = createDefaultBouquetData();
  const greenery = computeGreeneryPlacements(
    bouquet.greeneryId,
    bouquet.arrangement,
    bouquet.seed
  );
  const stems = computeStemPlacements(
    bouquet.items,
    bouquet.arrangement,
    bouquet.seed
  );

  // 3 greenery sprigs strictly in z-index 10–19 anchored at (50%, 18%)
  assert.equal(greenery.length, GREENERY_SPRIG_COUNT);
  for (const sprig of greenery) {
    assert.equal(sprig.leftPercent, BOUQUET_ANCHOR_LEFT_PERCENT);
    assert.equal(sprig.bottomPercent, BOUQUET_ANCHOR_BOTTOM_PERCENT);
    assert.ok(sprig.zIndex >= 10 && sprig.zIndex <= 19);
  }

  // Every flower/filler stem pinned to (50%, 18%) with role-based z-index bands
  const focal = stems.filter((s) => s.role === 'focal');
  const medium = stems.filter((s) => s.role === 'medium');
  const fillers = stems.filter((s) => s.role === 'filler');

  assert.equal(focal.length, 1);
  assert.equal(medium.length, 2);
  assert.equal(fillers.length, 2);

  for (const f of fillers) {
    assert.equal(f.leftPercent, BOUQUET_ANCHOR_LEFT_PERCENT);
    assert.equal(f.bottomPercent, BOUQUET_ANCHOR_BOTTOM_PERCENT);
    assert.ok(f.zIndex >= 20 && f.zIndex <= 29);
  }
  for (const m of medium) {
    assert.equal(m.leftPercent, BOUQUET_ANCHOR_LEFT_PERCENT);
    assert.equal(m.bottomPercent, BOUQUET_ANCHOR_BOTTOM_PERCENT);
    assert.ok(m.zIndex >= 30 && m.zIndex <= 39);
  }
  for (const fc of focal) {
    assert.equal(fc.leftPercent, BOUQUET_ANCHOR_LEFT_PERCENT);
    assert.equal(fc.bottomPercent, BOUQUET_ANCHOR_BOTTOM_PERCENT);
    assert.ok(fc.zIndex >= 40 && fc.zIndex <= 49);
    assert.ok(Math.abs(fc.rotateDeg) <= 12);
  }
});

test('seeded PRNG is deterministic per seed and reshuffles smoothly on new arrangement/seed', () => {
  const rngA = createSeededRng(42);
  const rngB = createSeededRng(42);
  assert.equal(rngA(), rngB());
  assert.equal(rngA(), rngB());

  const bouquet = createDefaultBouquetData();
  const run1 = computeStemPlacements(bouquet.items, 'classic_cascade', 1);
  const run1Again = computeStemPlacements(bouquet.items, 'classic_cascade', 1);
  assert.deepEqual(run1, run1Again);

  const nextSeed = getNextBouquetSeed(1);
  const run2 = computeStemPlacements(bouquet.items, 'wild_cluster', nextSeed);
  assert.notEqual(run1[0].rotateDeg, run2[0].rotateDeg);

  // Cycles cleanly through all 5 arrangements and shifts tightened halo blobs
  assert.equal(BOUQUET_ARRANGEMENTS.length, 5);
  let arr = BOUQUET_ARRANGEMENTS[0].id;
  const visited = [arr];
  for (let i = 0; i < 4; i += 1) {
    arr = getNextArrangement(arr);
    visited.push(arr);
  }
  assert.deepEqual(visited, [
    'classic_cascade',
    'wild_cluster',
    'crescent_arc',
    'tight_dome',
    'asymmetric_lean',
  ]);
  assert.equal(getNextArrangement(arr), 'classic_cascade');

  const blobsClassic = getWatercolorBlobs('classic_cascade');
  const blobsLean = getWatercolorBlobs('asymmetric_lean');
  assert.equal(blobsClassic.length, 4);
  assert.ok(blobsClassic.every((b) => b.widthPercent <= 32));
  assert.notEqual(blobsClassic[0].leftPercent, blobsLean[0].leftPercent);
});

test('greenery cycles independently and normalizeBouquetData upgrades legacy payloads safely', () => {
  assert.equal(computeGreeneryPlacements('none', 'classic_cascade', 1).length, 0);

  let g = getNextGreenery('none');
  assert.equal(g, 'eucalyptus');
  g = getNextGreenery(g);
  assert.equal(g, 'fern');
  g = getNextGreenery(g);
  assert.equal(g, 'leafy');
  g = getNextGreenery(g);
  assert.equal(g, 'willow');
  g = getNextGreenery(g);
  assert.equal(g, 'none');

  const normalized = normalizeBouquetData({ mode: 'memory', greeneryId: 'fern' });
  assert.equal(normalized.mode, 'memory');
  assert.equal(normalized.greeneryId, 'fern');
  assert.equal(normalized.wrapEnabled, true);
  assert.equal(normalized.wrapStyle, 'warm_kraft');
  assert.equal(normalized.seed, 1);
  assert.equal(normalized.items.length, 0);
  assert.equal(normalized.arrangement, 'classic_cascade');
});

test('getBouquetWrapAssets maps all 4 paper wraps to /wraps/{key}-back.png and -front.png', async () => {
  const { BOUQUET_WRAP_STYLES, getBouquetWrapAssets } = await import('./bouquet');
  assert.equal(BOUQUET_WRAP_STYLES.length, 4);

  const expected: Record<
    string,
    { key: string; backSrc: string; frontSrc: string }
  > = {
    warm_kraft: {
      key: 'kraft',
      backSrc: '/wraps/kraft-back.png',
      frontSrc: '/wraps/kraft-front.png',
    },
    blush_ivory: {
      key: 'blush',
      backSrc: '/wraps/blush-back.png',
      frontSrc: '/wraps/blush-front.png',
    },
    muted_sage: {
      key: 'sage',
      backSrc: '/wraps/sage-back.png',
      frontSrc: '/wraps/sage-front.png',
    },
    champagne_cotton: {
      key: 'champagne',
      backSrc: '/wraps/champagne-back.png',
      frontSrc: '/wraps/champagne-front.png',
    },
  };

  for (const style of BOUQUET_WRAP_STYLES) {
    assert.deepEqual(getBouquetWrapAssets(style.id), expected[style.id]);
  }
  assert.deepEqual(getBouquetWrapAssets(undefined), expected.warm_kraft);
});

