import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_PAGE_TITLE,
  buildGiftSeoMeta,
  getRouteSeoMeta,
  isPrivateNoIndexPath,
} from './seo';
import { createProjectFromScratch } from './giftProject';

describe('seo route helpers', () => {
  it('flags /gift/* and /preview routes as noindex, nofollow', () => {
    assert.equal(isPrivateNoIndexPath('/gift/my-secret-note'), true);
    assert.equal(isPrivateNoIndexPath('/preview'), true);
    assert.equal(isPrivateNoIndexPath('/preview/123'), true);
    assert.equal(isPrivateNoIndexPath('/'), false);
    assert.equal(isPrivateNoIndexPath('/create'), false);
    assert.equal(isPrivateNoIndexPath('/dashboard'), false);
    assert.equal(isPrivateNoIndexPath('/login'), false);
  });

  it('returns proper titles, robots directives, and canonical URLs per route', () => {
    const home = getRouteSeoMeta('/', 'https://dearly-made.vercel.app');
    assert.equal(home.title, DEFAULT_PAGE_TITLE);
    assert.equal(home.robots, null);
    assert.equal(home.canonicalUrl, 'https://dearly-made.vercel.app/');

    const gift = getRouteSeoMeta('/gift/sunday-letter', 'https://dearly-made.vercel.app');
    assert.equal(gift.robots, 'noindex, nofollow');
    assert.equal(gift.canonicalUrl, 'https://dearly-made.vercel.app/gift/sunday-letter');

    const preview = getRouteSeoMeta('/preview', 'https://dearly-made.vercel.app');
    assert.equal(preview.robots, 'noindex, nofollow');

    const privacy = getRouteSeoMeta('/privacy', 'https://dearly-made.vercel.app');
    assert.equal(privacy.title, 'Privacy Policy — Dearly Made');
    assert.equal(privacy.robots, null);
    assert.equal(privacy.canonicalUrl, 'https://dearly-made.vercel.app/privacy');

    const terms = getRouteSeoMeta('/terms', 'https://dearly-made.vercel.app');
    assert.equal(terms.title, 'Terms of Use — Dearly Made');
    assert.equal(terms.robots, null);
    assert.equal(terms.canonicalUrl, 'https://dearly-made.vercel.app/terms');
  });

  it('builds dynamic per-gift title and description while preserving noindex', () => {
    const project = createProjectFromScratch();
    project.id = 'gift-for-maya';
    project.occasion = 'Birthday';
    const firstLetter = project.chapters.find((c) => c.type === 'letter');
    if (firstLetter && firstLetter.type === 'letter') {
      firstLetter.data.recipientName = 'Maya';
    }

    const activeMeta = buildGiftSeoMeta(project, {
      origin: 'https://dearly-made.vercel.app',
    });
    assert.equal(activeMeta.title, 'A Keepsake For Maya — Dearly Made');
    assert.match(activeMeta.description, /birthday/i);
    assert.match(activeMeta.description, /Maya/);
    assert.equal(activeMeta.robots, 'noindex, nofollow');

    const expiredMeta = buildGiftSeoMeta(project, {
      isExpired: true,
      origin: 'https://dearly-made.vercel.app',
    });
    assert.equal(expiredMeta.title, 'Expired Keepsake — Dearly Made');
    assert.match(expiredMeta.description, /expired after 90 days/i);
    assert.equal(expiredMeta.robots, 'noindex, nofollow');
  });
});
