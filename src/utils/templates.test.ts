import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GIFT_TEMPLATES,
  HOW_IT_WORKS_STEPS,
  OCCASIONS,
  filterTemplates,
  findGiftTemplateById,
  getActiveCategories,
  getComingNextCategories,
} from './templates';

test('exposes all 6 requested occasion chips and 6 exact template IDs', () => {
  assert.deepEqual(OCCASIONS, [
    'Love',
    'Birthday',
    'Sorry',
    'Best Friend',
    'Anniversary',
    'Thank You',
  ]);

  assert.deepEqual(
    GIFT_TEMPLATES.map((t) => t.id),
    [
      'letter-classic',
      'letter-vintage',
      'letter-midnight',
      'flowers-quick-florist',
      'allinone-love-story',
      'allinone-birthday-story',
    ]
  );
});

test('separates active categories from coming-next categories accurately', () => {
  assert.deepEqual(
    getActiveCategories().map((c) => c.name),
    ['Letters', 'Flowers', 'All-in-One']
  );
  assert.deepEqual(
    getComingNextCategories().map((c) => c.name),
    ['Cute Gifts', 'Music', 'Magical', 'Interactive']
  );
});

test('every occasion chip filters down to at least one matching template', () => {
  for (const occasion of OCCASIONS) {
    const matches = filterTemplates(GIFT_TEMPLATES, occasion);
    assert.ok(matches.length >= 1, `Expected templates for occasion: ${occasion}`);
    assert.ok(matches.every((t) => t.occasions.includes(occasion)));
  }

  // Null occasion returns all templates
  assert.equal(filterTemplates(GIFT_TEMPLATES, null).length, GIFT_TEMPLATES.length);
});

test('supports combined occasion and category filtering and template ID lookup', () => {
  const birthdayAllInOne = filterTemplates(GIFT_TEMPLATES, 'Birthday', 'all-in-one');
  assert.deepEqual(
    birthdayAllInOne.map((t) => t.id),
    ['allinone-birthday-story']
  );

  const match = findGiftTemplateById('flowers-quick-florist');
  assert.ok(match);
  assert.equal(match.title, 'Quick Florist Bouquet');
  assert.equal(findGiftTemplateById('nonexistent'), undefined);
});

test('how it works defines Create, Personalise, Preview, Share in order', () => {
  assert.deepEqual(
    HOW_IT_WORKS_STEPS.map((s) => s.title),
    ['Create', 'Personalise', 'Preview', 'Share']
  );
});
