import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COMING_NEXT_STRIP,
  CRAFT_POSTCARD_STEPS,
  CRAFT_TABLE_OBJECTS,
  OCCASION_FILTERS,
  getCraftObjectById,
  toNullableOccasion,
} from './craftTable';
import { GIFT_TEMPLATES, filterTemplates, findGiftTemplateById } from './templates';

test('defines all 6 scrapbook craft table objects with exact preset routes and demo templates', () => {
  assert.equal(CRAFT_TABLE_OBJECTS.length, 6);

  const letters = getCraftObjectById('letters');
  assert.equal(letters.status, 'active');
  assert.equal(letters.createHref, '/create?preset=letter');
  assert.ok(findGiftTemplateById(letters.demoTemplateId));

  const bouquets = getCraftObjectById('bouquets');
  assert.equal(bouquets.status, 'active');
  assert.equal(bouquets.createHref, '/create?preset=bouquet');
  assert.ok(findGiftTemplateById(bouquets.demoTemplateId));

  const surprises = getCraftObjectById('surprises');
  assert.equal(surprises.status, 'active');
  assert.equal(surprises.createHref, '/create?preset=wrap');
  assert.equal(surprises.primaryTagLabel, 'Unwrap 🎁');

  const polaroids = getCraftObjectById('polaroids');
  assert.equal(polaroids.status, 'active');
  assert.equal(polaroids.createHref, '/create?preset=polaroids');

  const soundtrack = getCraftObjectById('soundtrack');
  assert.equal(soundtrack.status, 'active');
  assert.equal(soundtrack.createHref, '/create?preset=music');

  const doodles = getCraftObjectById('doodles');
  assert.equal(doodles.status, 'active');
  assert.equal(doodles.createHref, '/create?preset=drawing');

  const comingSoonIds = CRAFT_TABLE_OBJECTS.filter((o) => o.status === 'coming-soon').map(
    (o) => o.id
  );
  assert.deepEqual(comingSoonIds, []);
});

test('occasion filter pills start with All and filter templates accurately', () => {
  assert.equal(OCCASION_FILTERS[0], 'All');
  assert.equal(OCCASION_FILTERS.length, 7);

  assert.equal(toNullableOccasion('All'), null);
  assert.equal(toNullableOccasion('Birthday'), 'Birthday');

  assert.equal(
    filterTemplates(GIFT_TEMPLATES, toNullableOccasion('All')).length,
    GIFT_TEMPLATES.length
  );
  assert.ok(
    filterTemplates(GIFT_TEMPLATES, toNullableOccasion('Birthday')).length >= 1
  );
});

test('coming next strip and 4-step postcard strip match requested copy', () => {
  assert.deepEqual(
    COMING_NEXT_STRIP.map((item) => `${item.label} ${item.emoji}`),
    ['Cute Gifts 🧸', 'Music 🎵', 'Magical ✨', 'Interactive 🎁']
  );

  assert.deepEqual(
    CRAFT_POSTCARD_STEPS.map((s) => s.title),
    ['Pick What’s Inside', 'Craft Live', 'Wrap & Lock', 'Share Link or QR']
  );
});
