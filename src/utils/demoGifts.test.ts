import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEMO_GIFTS,
  createEditableProjectFromDemo,
  createMidnightSketchSvgDataUrl,
  findDemoGiftById,
  getDemoRouteForCraftObject,
  getDemoRouteForTemplate,
  isDemoGiftId,
} from './demoGifts';
import { extractSpotifyTrackId } from './chaptersMedia';

test('defines all 6 live interactive demo gifts matching each template with distinct openings and themes', () => {
  assert.equal(DEMO_GIFTS.length, 6);
  assert.equal(isDemoGiftId('demo-sunday-letter'), true);
  assert.equal(isDemoGiftId('demo-wax-letter'), true);
  assert.equal(isDemoGiftId('demo-vintage-mailer'), true);
  assert.equal(isDemoGiftId('demo-memory-scrapbook'), true);
  assert.equal(isDemoGiftId('demo-birthday-box'), true);
  assert.equal(isDemoGiftId('demo-midnight-sketch'), true);
  assert.equal(isDemoGiftId('not-a-demo'), false);

  const sunday = findDemoGiftById('demo-sunday-letter');
  assert.ok(sunday);
  assert.equal(sunday.openingVariant, 'gift_box_3tap');
  assert.equal(sunday.keepsakeBox?.boxStyle, 'heirloom_clasp');
  assert.equal(sunday.revealFlow?.pacing, 'scroll_story');
  assert.deepEqual(
    sunday.chapters.map((c) => c.type),
    ['bouquet', 'letter', 'finale']
  );

  const wax = findDemoGiftById('demo-wax-letter');
  assert.ok(wax);
  assert.equal(wax.openingVariant, 'embossed_seal');

  const vintage = findDemoGiftById('demo-vintage-mailer');
  assert.ok(vintage);
  assert.equal(vintage.openingVariant, 'vintage_mailer');

  const scrapbook = findDemoGiftById('demo-memory-scrapbook');
  assert.ok(scrapbook);
  assert.equal(scrapbook.openingVariant, 'keepsake_book');
  const pol = scrapbook.chapters[0];
  if (pol.type === 'polaroids') {
    assert.equal(pol.data.photos.length, 3);
    assert.equal(pol.data.locket.enabled, true);
    assert.ok(pol.data.locket.photoUrl.startsWith('/src/assets/images/'));
  }
  const music = scrapbook.chapters[1];
  if (music.type === 'spotify_songs') {
    assert.equal(music.data.tracks.length, 2);
    assert.equal(music.data.ambientEnabled, true);
    for (const trk of music.data.tracks) {
      assert.ok(extractSpotifyTrackId(trk.url));
    }
  }

  const midnight = findDemoGiftById('demo-midnight-sketch');
  assert.ok(midnight);
  assert.equal(midnight.openingVariant, 'embossed_seal');
  assert.equal(midnight.mood, 'dramatic');
  const drawing = midnight.chapters[0];
  if (drawing.type === 'drawing') {
    assert.ok((drawing.data.strokes?.length ?? 0) > 0);
  }
  assert.ok(createMidnightSketchSvgDataUrl().startsWith('data:image/svg+xml'));
});

test('routes every Homepage template to a unique matched demo and clones cleanly', () => {
  const routes = [
    getDemoRouteForTemplate('letter-classic'),
    getDemoRouteForTemplate('letter-vintage'),
    getDemoRouteForTemplate('letter-midnight'),
    getDemoRouteForTemplate('allinone-love-story'),
    getDemoRouteForTemplate('allinone-birthday-story'),
    getDemoRouteForTemplate('flowers-quick-florist'),
  ];
  assert.equal(new Set(routes).size, 6);

  assert.equal(getDemoRouteForTemplate('letter-classic'), '/gift/demo-wax-letter');
  assert.equal(getDemoRouteForTemplate('letter-vintage'), '/gift/demo-vintage-mailer');
  assert.equal(getDemoRouteForTemplate('letter-midnight'), '/gift/demo-midnight-sketch');
  assert.equal(getDemoRouteForTemplate('allinone-love-story'), '/gift/demo-memory-scrapbook');
  assert.equal(getDemoRouteForTemplate('allinone-birthday-story'), '/gift/demo-birthday-box');
  assert.equal(getDemoRouteForTemplate('flowers-quick-florist'), '/gift/demo-sunday-letter');

  const cloned = createEditableProjectFromDemo('demo-memory-scrapbook');
  assert.ok(cloned);
  assert.notEqual(cloned.id, 'demo-memory-scrapbook');
  assert.equal(cloned.status, 'draft');
  assert.equal(cloned.openingVariant, 'keepsake_book');

  assert.equal(getDemoRouteForCraftObject('letters'), '/gift/demo-wax-letter');
  assert.equal(getDemoRouteForCraftObject('polaroids'), '/gift/demo-memory-scrapbook');
  assert.equal(getDemoRouteForCraftObject('doodles'), '/gift/demo-midnight-sketch');
});
