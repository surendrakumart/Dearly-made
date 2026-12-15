import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_REVEAL_FLOW,
  REVEAL_PACING_OPTIONS,
  REVEAL_TRANSITION_OPTIONS,
  computeBookPageTurnCommit,
  computeMailerTearResult,
  expandChaptersForPagedDisplay,
  generateJaggedTearPath,
  generateJaggedTearPoints,
  getChapterEntranceMotion,
  getChapterFlowMeta,
  hasMultipleContentChapters,
  nextThreeTapState,
  normalizeRevealFlow,
  reorderListItems,
  splitLetterTextIntoPages,
} from './revealFlow';
import {
  createBouquetChapter,
  createDrawingChapter,
  createLetterChapter,
  createProjectFromScratch,
  moveChapterInProject,
  normalizeGiftProject,
  reorderChaptersInProject,
  updateRevealFlowInProject,
} from './giftProject';

test('exposes 4 interactive pacing modes, 3 entrance transitions, legacy migration, and keepsake_stack default', () => {
  assert.deepEqual(
    REVEAL_PACING_OPTIONS.map((p) => p.id),
    ['keepsake_stack', 'gift_box_hub', 'scroll_story', 'story_chapters']
  );
  assert.deepEqual(
    REVEAL_TRANSITION_OPTIONS.map((t) => t.id),
    ['fade_rise', 'paper_unfold', 'petal_drift']
  );
  assert.deepEqual(normalizeRevealFlow(undefined), DEFAULT_REVEAL_FLOW);
  assert.equal(DEFAULT_REVEAL_FLOW.pacing, 'keepsake_stack');

  // Legacy tap_to_unfold, stage_by_stage, and auto_cascade map cleanly to keepsake_stack
  assert.deepEqual(
    normalizeRevealFlow({ pacing: 'tap_to_unfold', transition: 'petal_drift' }),
    { pacing: 'keepsake_stack', transition: 'petal_drift' }
  );
  assert.deepEqual(
    normalizeRevealFlow({ pacing: 'stage_by_stage', transition: 'paper_unfold' }),
    { pacing: 'keepsake_stack', transition: 'paper_unfold' }
  );
  assert.deepEqual(
    normalizeRevealFlow({ pacing: 'auto_cascade', transition: 'petal_drift' }),
    { pacing: 'keepsake_stack', transition: 'petal_drift' }
  );
  assert.deepEqual(
    normalizeRevealFlow({ pacing: 'memory_universe' as never, transition: 'fade_rise' }),
    { pacing: 'keepsake_stack', transition: 'fade_rise' }
  );
  assert.deepEqual(
    normalizeRevealFlow({ pacing: 'invalid' as never, transition: 'paper_unfold' }),
    { pacing: 'keepsake_stack', transition: 'paper_unfold' }
  );
});

test('hasMultipleContentChapters activates sequence controls only for 2+ chapters', () => {
  assert.equal(hasMultipleContentChapters([]), false);
  assert.equal(hasMultipleContentChapters([createLetterChapter()]), false);
  assert.equal(
    hasMultipleContentChapters([createLetterChapter(), createBouquetChapter()]),
    true
  );
});

test('reorders chapters cleanly and persists revealFlow updates on GiftProject', () => {
  const base = createProjectFromScratch();
  const bouquet = createBouquetChapter();
  const drawing = createDrawingChapter();
  let project = normalizeGiftProject({
    ...base,
    chapters: [...base.chapters, bouquet, drawing],
  });

  assert.deepEqual(
    project.chapters.map((c) => c.type),
    ['letter', 'bouquet', 'drawing']
  );

  project = moveChapterInProject(project, bouquet.id, 'up');
  assert.deepEqual(
    project.chapters.map((c) => c.type),
    ['bouquet', 'letter', 'drawing']
  );

  project = reorderChaptersInProject(project, 2, 0);
  assert.deepEqual(
    project.chapters.map((c) => c.type),
    ['drawing', 'bouquet', 'letter']
  );

  project = updateRevealFlowInProject(project, {
    pacing: 'gift_box_hub',
    transition: 'paper_unfold',
  });
  assert.deepEqual(project.revealFlow, {
    pacing: 'gift_box_hub',
    transition: 'paper_unfold',
  });

  assert.deepEqual(reorderListItems(['a', 'b', 'c'], 0, 2), ['b', 'c', 'a']);
});

test('computes 3D book page turn commit, strict mailer tear detachment, jagged SVG teeth, and 3-tap box steps', () => {
  assert.equal(computeBookPageTurnCommit(0.29), false);
  assert.equal(computeBookPageTurnCommit(0.3), true);
  assert.equal(computeBookPageTurnCommit(0.75), true);

  assert.equal(computeMailerTearResult(0.45), 'partial');
  assert.equal(computeMailerTearResult(0.95), 'partial');
  assert.equal(computeMailerTearResult(0.96), 'detached');
  assert.equal(computeMailerTearResult(1), 'detached');

  const pts = generateJaggedTearPoints(320, 44, 24);
  assert.equal(pts.length, 25);
  assert.ok(pts.some((p) => p.y !== 44), 'jagged path must not be a flat straight line');
  const svgPath = generateJaggedTearPath(320, 44, 24);
  assert.ok(svgPath.startsWith('M0 44 L'));

  assert.deepEqual(nextThreeTapState(0), {
    nextTap: 1,
    hint: 'Tap 2 more times',
    shouldOpen: false,
  });
  assert.deepEqual(nextThreeTapState(1), {
    nextTap: 2,
    hint: 'One last tap!',
    shouldOpen: false,
  });
  assert.deepEqual(nextThreeTapState(2), {
    nextTap: 3,
    hint: 'Opening gift box...',
    shouldOpen: true,
  });
});

test('provides handwritten parcel tags and reduced-motion-safe entrance specs', () => {
  assert.equal(getChapterFlowMeta({ type: 'letter' }).parcelTag, 'Read Me');
  assert.equal(getChapterFlowMeta({ type: 'bouquet' }).parcelTag, 'A Bouquet');
  assert.equal(getChapterFlowMeta({ type: 'polaroids' }).parcelTag, 'Memories');

  const cascade = getChapterEntranceMotion('petal_drift', {
    reducedMotion: false,
    index: 2,
    pacing: 'keepsake_stack',
    speedMultiplier: 1,
  });
  assert.equal(cascade.animate.opacity, 1);

  const reduced = getChapterEntranceMotion('paper_unfold', {
    reducedMotion: true,
    index: 2,
    pacing: 'gift_box_hub',
    speedMultiplier: 1,
  });
  assert.equal(reduced.transition.duration, 0);
  assert.equal(reduced.transition.delay, 0);
  assert.equal(reduced.initial.opacity, 1);
});

test('splitLetterTextIntoPages and expandChaptersForPagedDisplay split long letters cleanly without clipping', () => {
  assert.deepEqual(splitLetterTextIntoPages('Short note.', 420), ['Short note.']);

  const paragraphA = 'First cherished memory together. '.repeat(8).trim();
  const paragraphB = 'Second sunlit afternoon walk. '.repeat(8).trim();
  const paragraphC = 'Final warm closing wish. '.repeat(8).trim();
  const longMessage = `${paragraphA}\n\n${paragraphB}\n\n${paragraphC}`;

  const pages = splitLetterTextIntoPages(longMessage, 300);
  assert.ok(pages.length >= 2);
  assert.ok(pages.every((page) => page.length <= 300));
  assert.ok(pages.join(' ').includes('First cherished memory together.'));
  assert.ok(pages.join(' ').includes('Final warm closing wish.'));

  const letter = createLetterChapter();
  letter.data.message = longMessage;
  letter.data.recipientName = 'Clara';
  letter.data.signature = 'With love, Sam';
  const bouquet = createBouquetChapter();

  const expanded = expandChaptersForPagedDisplay([letter, bouquet], 300);
  assert.equal(expanded.length, pages.length + 1);
  assert.equal(expanded[0].id, `${letter.id}__page_1`);
  const firstPage = expanded[0];
  const lastPage = expanded[pages.length - 1];
  assert.equal(firstPage.type, 'letter');
  assert.equal(lastPage.type, 'letter');
  if (firstPage.type === 'letter' && lastPage.type === 'letter') {
    assert.equal(firstPage.data.message, pages[0]);
    assert.equal(firstPage.data.recipientName, 'Clara');
    assert.equal(firstPage.data.signature, 'Continued on next page →');
    assert.equal(lastPage.data.recipientName, `Continued (${pages.length}/${pages.length})`);
    assert.equal(lastPage.data.signature, 'With love, Sam');
  }
  assert.equal(expanded[expanded.length - 1].id, bouquet.id);
});
