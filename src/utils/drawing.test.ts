import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DRAWING_BRUSHES,
  DRAWING_COLORS,
  DRAWING_PAGE_STYLES,
  DRAWING_SIZES,
  DRAWING_STAMPS,
  canRedoHistory,
  canUndoHistory,
  computeStrokeStyle,
  createDefaultDrawingData,
  createHistoryState,
  getMidpoint,
  isLocalDrawingDataUrl,
  normalizeDrawingData,
  pushHistoryEntry,
  stepHistoryBack,
  stepHistoryForward,
} from './drawing';

test('exposes curated sketchbook palette, 4 brushes, 4 sizes, 4 stamps, and 3 page styles', () => {
  assert.equal(DRAWING_COLORS.length, 8);
  assert.equal(DRAWING_COLORS[0].hex, '#2C2627');
  assert.equal(DRAWING_COLORS[1].hex, '#E68FA3');
  assert.equal(DRAWING_COLORS[2].hex, '#2B6F71');
  assert.equal(DRAWING_COLORS[3].hex, '#C99B53');

  assert.deepEqual(
    DRAWING_BRUSHES.map((b) => b.id),
    ['ink', 'pencil', 'watercolor', 'eraser']
  );
  assert.deepEqual(
    DRAWING_SIZES.map((s) => s.id),
    ['fine', 'medium', 'bold', 'marker']
  );
  assert.deepEqual(
    DRAWING_STAMPS.map((s) => s.id),
    ['heart', 'sparkle', 'flower', 'star']
  );
  assert.deepEqual(
    DRAWING_PAGE_STYLES.map((p) => p.id),
    ['cream-sketch', 'dotted-journal', 'warm-lined']
  );
});

test('normalizes drawing chapter data with safe defaults for legacy or partial payloads', () => {
  const def = createDefaultDrawingData();
  assert.equal(def.imageUrl, '');
  assert.equal(def.caption, 'Drew this for you ♥');
  assert.equal(def.pageStyle, 'cream-sketch');

  const normalized = normalizeDrawingData({
    imageUrl: 'data:image/webp;base64,abc',
    caption: 'A little heart',
    pageStyle: 'dotted-journal',
  });
  assert.equal(normalized.pageStyle, 'dotted-journal');
  assert.equal(normalized.caption, 'A little heart');
  assert.equal(isLocalDrawingDataUrl(normalized.imageUrl), true);

  const fallback = normalizeDrawingData({ pageStyle: 'invalid' as never });
  assert.equal(fallback.pageStyle, 'cream-sketch');
});

test('computes smooth quadratic midpoints and distinct brush stroke physics', () => {
  assert.deepEqual(getMidpoint({ x: 10, y: 20 }, { x: 30, y: 50 }), { x: 20, y: 35 });

  const ink = computeStrokeStyle('ink', 'medium');
  const pencil = computeStrokeStyle('pencil', 'medium');
  const watercolor = computeStrokeStyle('watercolor', 'medium');
  const eraser = computeStrokeStyle('eraser', 'medium');

  assert.equal(ink.compositeOp, 'source-over');
  assert.equal(pencil.grainPasses > 0, true);
  assert.equal(watercolor.useOffscreenBuffer, true);
  assert.equal(watercolor.layerAlpha < 0.5, true);
  assert.equal(eraser.compositeOp, 'destination-out');
});

test('undo/redo history stack truncates forward branch on new stroke and enforces max cap', () => {
  let state = createHistoryState('snap-0');
  assert.equal(canUndoHistory(state), false);
  assert.equal(canRedoHistory(state), false);

  state = pushHistoryEntry(state, 'snap-1', 3);
  state = pushHistoryEntry(state, 'snap-2', 3);
  assert.equal(state.index, 2);
  assert.equal(canUndoHistory(state), true);

  state = stepHistoryBack(state);
  assert.equal(state.entries[state.index], 'snap-1');
  assert.equal(canRedoHistory(state), true);

  state = stepHistoryForward(state);
  assert.equal(state.entries[state.index], 'snap-2');

  // Undo once then draw new stroke -> discards old redo branch
  state = stepHistoryBack(state);
  state = pushHistoryEntry(state, 'snap-branch', 3);
  assert.deepEqual(state.entries, ['snap-0', 'snap-1', 'snap-branch']);
  assert.equal(canRedoHistory(state), false);

  // Exceed cap -> trims oldest snapshot
  state = pushHistoryEntry(state, 'snap-4', 3);
  assert.deepEqual(state.entries, ['snap-1', 'snap-branch', 'snap-4']);
  assert.equal(state.index, 2);
});

import {
  DEFAULT_ERASER_SIZE,
  DEFAULT_PEN_SIZE,
  ERASER_SIZE_MAX,
  ERASER_SIZE_MIN,
  PEN_SIZE_MAX,
  PEN_SIZE_MIN,
  clampBrushSizePx,
  computeContinuousStrokeStyle,
  computeDoodleReplayDurationMs,
  createDemoHeartSketchStrokes,
  getStampRadiusForSizePx,
} from './drawing';

test('supports continuous 1-48px pen and 4-64px eraser sizing with clamping and stamp scaling', () => {
  assert.equal(PEN_SIZE_MIN, 1);
  assert.equal(PEN_SIZE_MAX, 48);
  assert.equal(ERASER_SIZE_MIN, 4);
  assert.equal(ERASER_SIZE_MAX, 64);
  assert.equal(DEFAULT_PEN_SIZE < DEFAULT_ERASER_SIZE, true);

  assert.equal(clampBrushSizePx('ink', 0), 1);
  assert.equal(clampBrushSizePx('ink', 99), 48);
  assert.equal(clampBrushSizePx('eraser', 1), 4);
  assert.equal(clampBrushSizePx('eraser', 100), 64);

  const fineInk = computeContinuousStrokeStyle('ink', 1);
  const wideInk = computeContinuousStrokeStyle('ink', 48);
  const wideEraser = computeContinuousStrokeStyle('eraser', 56);
  const wash = computeContinuousStrokeStyle('watercolor', 20);

  assert.equal(fineInk.lineWidth, 1);
  assert.equal(wideInk.lineWidth, 48);
  assert.equal(wideEraser.lineWidth, 56);
  assert.equal(wideEraser.compositeOp, 'destination-out');
  assert.equal(wash.useOffscreenBuffer, true);
  assert.ok(getStampRadiusForSizePx(48) > getStampRadiusForSizePx(2));
});

test('caps fast-motion doodle replay duration at 3 seconds and provides normalized demo strokes', () => {
  assert.equal(computeDoodleReplayDurationMs([]), 0);

  const demoStrokes = createDemoHeartSketchStrokes();
  assert.ok(demoStrokes.length >= 3);

  const demoDuration = computeDoodleReplayDurationMs(demoStrokes);
  assert.ok(demoDuration >= 1000 && demoDuration <= 3000);

  // Even a huge 1000-point stroke caps strictly at <= 3000ms
  const hugePoints = Array.from({ length: 1000 }, (_, i) => ({
    x: (i % 100) / 100,
    y: Math.floor(i / 100) / 10,
  }));
  const cappedDuration = computeDoodleReplayDurationMs([
    {
      kind: 'stroke',
      tool: 'pen',
      color: '#2C2627',
      size: 4,
      points: hugePoints,
    },
  ]);
  assert.equal(cappedDuration, 3000);

  // Verify every demo stroke coordinate stays in normalized 0..1 space
  for (const stroke of demoStrokes) {
    if (stroke.kind === 'stamp') {
      assert.ok(
        typeof stroke.stampX === 'number' &&
          stroke.stampX >= 0 &&
          stroke.stampX <= 1 &&
          typeof stroke.stampY === 'number' &&
          stroke.stampY >= 0 &&
          stroke.stampY <= 1
      );
    } else {
      for (const pt of stroke.points) {
        assert.ok(pt.x >= 0 && pt.x <= 1 && pt.y >= 0 && pt.y <= 1);
      }
    }
  }
});
