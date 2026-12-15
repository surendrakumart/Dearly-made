import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_FINALE_BANNER_THEME,
  FINALE_BANNER_THEMES,
  buildCutoutTitleTiles,
  buildStoryChapterScreens,
  computeRunawayPosition,
  getFinaleBannerTheme,
  normalizeDigicamCoverConfig,
  normalizeFinaleBannerTheme,
  normalizeGiftEndingConfig,
  normalizeOpeningQuoteConfig,
  parseHighlighterSegments,
  pickRunawayMicroText,
} from './scrapbookStationery';
import {
  createBalloonsChapter,
  createLetterChapter,
  createPolaroidsChapter,
  createProjectFromScratch,
} from './giftProject';

test('parseHighlighterSegments parses multiple ==highlighted== phrases and cycles colors', () => {
  const input = 'You are my favorite ==smile==, my ==peace==, and my ==home==.';
  const segments = parseHighlighterSegments(input);

  assert.equal(segments.length, 7);
  assert.deepEqual(segments[0], {
    text: 'You are my favorite ',
    highlighted: false,
    colorIndex: -1,
  });
  assert.deepEqual(segments[1], {
    text: 'smile',
    highlighted: true,
    colorIndex: 0,
  });
  assert.deepEqual(segments[3], {
    text: 'peace',
    highlighted: true,
    colorIndex: 1,
  });
  assert.deepEqual(segments[5], {
    text: 'home',
    highlighted: true,
    colorIndex: 2,
  });
  assert.equal(segments[6].text, '.');
  assert.equal(segments[6].highlighted, false);
});

test('parseHighlighterSegments handles plain text without markers safely', () => {
  const segments = parseHighlighterSegments('Just plain text here.');
  assert.equal(segments.length, 1);
  assert.equal(segments[0].highlighted, false);
  assert.equal(segments[0].text, 'Just plain text here.');
});

test('computeRunawayPosition stays strictly inside container bounds and moves away from previous spot', () => {
  const cardWidth = 320;
  const cardHeight = 160;
  const buttonWidth = 84;
  const buttonHeight = 40;

  let prevX = 18;
  let prevY = 18;
  for (let i = 1; i <= 8; i += 1) {
    const pos = computeRunawayPosition({
      cardWidth,
      cardHeight,
      buttonWidth,
      buttonHeight,
      prevX,
      prevY,
      seed: i * 17.5,
    });
    assert.ok(pos.x >= 12 && pos.x <= cardWidth - buttonWidth - 12);
    assert.ok(pos.y >= 12 && pos.y <= cardHeight - buttonHeight - 12);
    assert.ok(Math.hypot(pos.x - prevX, pos.y - prevY) > 20);
    prevX = pos.x;
    prevY = pos.y;
  }
});

test('pickRunawayMicroText cycles deterministically through cheeky messages', () => {
  assert.equal(pickRunawayMicroText(0), 'Nice try!');
  assert.equal(pickRunawayMicroText(1), 'Almost got it!');
  assert.ok(pickRunawayMicroText(15).length > 0);
});

test('buildStoryChapterScreens organizes cover, photos, letters, surprises, and ending in order', () => {
  const project = createProjectFromScratch();
  project.digicamCover = normalizeDigicamCoverConfig({ enabled: true });
  project.openingQuote = normalizeOpeningQuoteConfig({ enabled: true });
  project.ending = normalizeGiftEndingConfig({ enabled: true });
  project.chapters = [
    createLetterChapter(),
    createPolaroidsChapter(),
    createBalloonsChapter(),
  ];

  const screens = buildStoryChapterScreens(project);
  assert.deepEqual(
    screens.map((s) => s.kind),
    ['cover', 'photos', 'letters', 'surprises', 'ending']
  );
  assert.equal(screens[1].chapters.length, 1);
  assert.equal(screens[2].chapters.length, 1);
  assert.equal(screens[3].chapters.length, 1);
});

test('buildCutoutTitleTiles returns deterministic tiles matching title characters', () => {
  const tiles = buildCutoutTitleTiles('Our Story');
  assert.equal(tiles.length, 9);
  assert.equal(tiles[0].char, 'O');
  assert.ok(tiles[0].bg.startsWith('#'));
});

test('FINALE_BANNER_THEMES exposes 5 seasonal themes and normalizeGiftEndingConfig preserves backgroundTheme', () => {
  assert.deepEqual(
    FINALE_BANNER_THEMES.map((t) => t.id),
    [
      'cherry_blossom',
      'autumn_maple',
      'velvet_rose',
      'starry_midnight',
      'candlelit_ivory',
    ]
  );

  assert.equal(normalizeFinaleBannerTheme(undefined), DEFAULT_FINALE_BANNER_THEME);
  assert.equal(normalizeFinaleBannerTheme('unknown'), DEFAULT_FINALE_BANNER_THEME);
  assert.equal(normalizeFinaleBannerTheme('autumn_maple'), 'autumn_maple');
  assert.equal(getFinaleBannerTheme('starry_midnight').isDark, true);
  assert.equal(getFinaleBannerTheme('cherry_blossom').isDark, false);

  const ending = normalizeGiftEndingConfig({ backgroundTheme: 'velvet_rose' });
  assert.equal(ending.backgroundTheme, 'velvet_rose');
});
