import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STUDIO_PICKER_ITEMS,
  applySelectedItemsToProject,
  buildProjectForStudioEntry,
  canOpenStudio,
  formatSelectedItemsLabel,
  getContentDockTabs,
  migrateLegacyOpenWhenChapters,
  resolveInitialStudioRoute,
  toggleStudioItemInDock,
} from './studioPicker';
import { createOpenWhenChapter, createProjectFromScratch } from './giftProject';

test('defines 11 selectable items (with Open When moved inside Letter) and zero coming-soon items', () => {
  const selectable = STUDIO_PICKER_ITEMS.filter((i) => i.selectable).map((i) => i.id);
  const comingSoon = STUDIO_PICKER_ITEMS.filter((i) => !i.selectable).map((i) => i.id);

  assert.deepEqual(selectable, [
    'letter',
    'bouquet',
    'polaroids',
    'music',
    'drawing',
    'balloons',
    'love_notes',
    'scratch_card',
    'finale',
    'wrap',
    'lock',
  ]);
  assert.deepEqual(comingSoon, []);
});

test('canOpenStudio requires at least one content chapter', () => {
  assert.equal(canOpenStudio([]), false);
  assert.equal(canOpenStudio(['wrap']), false);
  assert.equal(canOpenStudio(['wrap', 'lock']), false);
  assert.equal(canOpenStudio(['letter']), true);
  assert.equal(canOpenStudio(['bouquet']), true);
  assert.equal(canOpenStudio(['polaroids']), true);
  assert.equal(canOpenStudio(['music']), true);
  assert.equal(canOpenStudio(['drawing']), true);
  assert.equal(canOpenStudio(['balloons']), true);
  assert.equal(canOpenStudio(['love_notes']), true);
  assert.equal(canOpenStudio(['scratch_card']), true);
  assert.equal(canOpenStudio(['finale']), true);
  assert.equal(formatSelectedItemsLabel(['lock', 'letter']), 'Letter, Secret Lock');
});

test('resolves query params for templates and presets including polaroids, music, drawing, and finale', () => {
  const plain = resolveInitialStudioRoute(null, null);
  assert.equal(plain.skipPicker, false);

  const tpl = resolveInitialStudioRoute('letter-midnight', null);
  assert.equal(tpl.skipPicker, true);
  assert.equal(tpl.templateId, 'letter-midnight');
  assert.deepEqual(tpl.items, ['letter', 'wrap']);

  const florist = resolveInitialStudioRoute('flowers-quick-florist', null);
  assert.equal(florist.skipPicker, true);
  assert.deepEqual(florist.items, ['letter', 'bouquet', 'wrap']);
  assert.equal(florist.initialCanvasTab, 'bouquet');

  const presetPolaroids = resolveInitialStudioRoute(null, 'polaroids');
  assert.equal(presetPolaroids.skipPicker, true);
  assert.deepEqual(presetPolaroids.items, ['polaroids']);
  assert.equal(presetPolaroids.initialCanvasTab, 'polaroids');

  const presetMusic = resolveInitialStudioRoute(null, 'music');
  assert.equal(presetMusic.skipPicker, true);
  assert.deepEqual(presetMusic.items, ['music']);
  assert.equal(presetMusic.initialCanvasTab, 'music');

  const presetDrawing = resolveInitialStudioRoute(null, 'drawing');
  assert.equal(presetDrawing.skipPicker, true);
  assert.deepEqual(presetDrawing.items, ['drawing']);
  assert.equal(presetDrawing.initialCanvasTab, 'drawing');

  const presetBalloons = resolveInitialStudioRoute(null, 'balloons');
  assert.equal(presetBalloons.skipPicker, true);
  assert.deepEqual(presetBalloons.items, ['balloons']);
  assert.equal(presetBalloons.initialCanvasTab, 'balloons');

  const presetLoveNotes = resolveInitialStudioRoute(null, 'love_notes');
  assert.equal(presetLoveNotes.skipPicker, true);
  assert.deepEqual(presetLoveNotes.items, ['love_notes']);
  assert.equal(presetLoveNotes.initialCanvasTab, 'love_notes');

  const presetScratch = resolveInitialStudioRoute(null, 'scratch_card');
  assert.equal(presetScratch.skipPicker, true);
  assert.deepEqual(presetScratch.items, ['scratch_card']);
  assert.equal(presetScratch.initialCanvasTab, 'scratch_card');

  const presetWrap = resolveInitialStudioRoute(null, 'wrap');
  assert.equal(presetWrap.skipPicker, true);
  assert.equal(presetWrap.initialStage, 'wrap_flow');
  assert.deepEqual(presetWrap.items, ['letter', 'wrap']);
  assert.equal(presetWrap.initialPopover, null);

  assert.deepEqual(
    getContentDockTabs(['lock', 'letter', 'wrap', 'bouquet', 'finale']),
    ['letter', 'bouquet', 'finale']
  );

  const draftRoute = resolveInitialStudioRoute(null, null, 'gift-123', null);
  assert.equal(draftRoute.skipPicker, true);
  assert.equal(draftRoute.draftId, 'gift-123');

  const demoRoute = resolveInitialStudioRoute(null, null, null, 'demo-memory-scrapbook');
  assert.equal(demoRoute.skipPicker, true);
  assert.equal(demoRoute.demoId, 'demo-memory-scrapbook');
  assert.deepEqual(demoRoute.items, ['polaroids', 'music', 'finale', 'wrap']);
  assert.equal(demoRoute.initialCanvasTab, 'polaroids');
});

test('applySelectedItemsToProject keeps only selected chapters, preserves custom order, and syncs lock state', () => {
  const base = createProjectFromScratch();
  const combo = applySelectedItemsToProject(base, [
    'finale',
    'polaroids',
    'music',
    'drawing',
    'lock',
  ]);
  assert.deepEqual(
    combo.chapters.map((c) => c.type),
    ['polaroids', 'spotify_songs', 'drawing', 'finale']
  );
  assert.equal(combo.lock.enabled, true);

  // Reverse custom order then toggle lock off -> custom order must stay preserved!
  const reordered = { ...combo, chapters: [...combo.chapters].reverse() };
  const afterUnlock = applySelectedItemsToProject(reordered, [
    'polaroids',
    'music',
    'drawing',
    'finale',
  ]);
  assert.deepEqual(
    afterUnlock.chapters.map((c) => c.type),
    ['finale', 'drawing', 'spotify_songs', 'polaroids']
  );
  assert.equal(afterUnlock.lock.enabled, false);

  const letterOnly = applySelectedItemsToProject(afterUnlock, ['letter']);
  assert.deepEqual(
    letterOnly.chapters.map((c) => c.type),
    ['letter']
  );
});

test('toggleStudioItemInDock protects the last remaining content item and updates canvas tab', () => {
  const blocked = toggleStudioItemInDock(['letter', 'wrap'], 'letter', 'letter');
  assert.deepEqual(blocked.items, ['letter', 'wrap']);
  assert.equal(blocked.nextCanvasTab, 'letter');

  const addedDrawing = toggleStudioItemInDock(['letter'], 'drawing', 'letter');
  assert.deepEqual(addedDrawing.items, ['letter', 'drawing']);
  assert.equal(addedDrawing.nextCanvasTab, 'drawing');

  const removedDrawing = toggleStudioItemInDock(
    ['letter', 'drawing'],
    'drawing',
    'drawing'
  );
  assert.deepEqual(removedDrawing.items, ['letter']);
  assert.equal(removedDrawing.nextCanvasTab, 'letter');
});

test('routes open_when preset into Letter open_when mode and migrates legacy standalone open_when chapters', () => {
  const resolution = resolveInitialStudioRoute(null, 'open_when');
  assert.equal(resolution.skipPicker, true);
  assert.equal(resolution.initialCanvasTab, 'letter');
  assert.deepEqual(resolution.items, ['letter']);

  const built = buildProjectForStudioEntry(resolution, null, 'open_when');
  assert.equal(built.chapters.length, 1);
  assert.equal(built.chapters[0].type, 'letter');
  if (built.chapters[0].type === 'letter') {
    assert.equal(built.chapters[0].data.letterMode, 'open_when');
    assert.ok((built.chapters[0].data.openWhen?.envelopes.length ?? 0) >= 1);
  }

  const legacyOnly = {
    ...createProjectFromScratch(),
    chapters: [createOpenWhenChapter({ heading: 'Custom Envelopes' })],
  };
  const migrated = migrateLegacyOpenWhenChapters(legacyOnly);
  assert.equal(migrated.chapters.length, 1);
  assert.equal(migrated.chapters[0].type, 'letter');
  if (migrated.chapters[0].type === 'letter') {
    assert.equal(migrated.chapters[0].data.letterMode, 'open_when');
    assert.equal(migrated.chapters[0].data.openWhen?.heading, 'Custom Envelopes');
  }
});
