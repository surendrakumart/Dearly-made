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
  it('flags private app, gift, preview, and callback query routes as noindex, nofollow', () => {
    assert.equal(isPrivateNoIndexPath('/gift/my-secret-note'), true);
    assert.equal(isPrivateNoIndexPath('/preview'), true);
    assert.equal(isPrivateNoIndexPath('/preview/123'), true);
    assert.equal(isPrivateNoIndexPath('/create'), true);
    assert.equal(isPrivateNoIndexPath('/dashboard'), true);
    assert.equal(isPrivateNoIndexPath('/login'), true);
    assert.equal(isPrivateNoIndexPath('/', '?payment=success&order=ord_123'), true);
    assert.equal(isPrivateNoIndexPath('/', '?preview=1'), true);
    assert.equal(isPrivateNoIndexPath('/', '?draft=local-1'), true);
    assert.equal(isPrivateNoIndexPath('/', '?checkout=pending'), true);

    assert.equal(isPrivateNoIndexPath('/'), false);
    assert.equal(isPrivateNoIndexPath('/terms'), false);
    assert.equal(isPrivateNoIndexPath('/privacy'), false);
    assert.equal(isPrivateNoIndexPath('/refunds'), false);
    assert.equal(isPrivateNoIndexPath('/contact'), false);
    assert.equal(isPrivateNoIndexPath('/support'), false);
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

    const create = getRouteSeoMeta('/create', 'https://dearly-made.vercel.app');
    assert.equal(create.robots, 'noindex, nofollow');
    assert.equal(create.canonicalUrl, 'https://dearly-made.vercel.app/create');

    const dashboard = getRouteSeoMeta('/dashboard', 'https://dearly-made.vercel.app');
    assert.equal(dashboard.robots, 'noindex, nofollow');

    const login = getRouteSeoMeta('/login', 'https://dearly-made.vercel.app');
    assert.equal(login.robots, 'noindex, nofollow');

    const paymentReturn = getRouteSeoMeta(
      '/',
      'https://dearly-made.vercel.app',
      '?payment=success&order=abc'
    );
    assert.equal(paymentReturn.robots, 'noindex, nofollow');

    const privacy = getRouteSeoMeta('/privacy', 'https://dearly-made.vercel.app');
    assert.equal(privacy.title, 'Privacy Policy — Dearly Made');
    assert.equal(privacy.robots, null);
    assert.equal(privacy.canonicalUrl, 'https://dearly-made.vercel.app/privacy');

    const terms = getRouteSeoMeta('/terms', 'https://dearly-made.vercel.app');
    assert.equal(terms.title, 'Terms of Service — Dearly Made');
    assert.equal(terms.robots, null);
    assert.equal(terms.canonicalUrl, 'https://dearly-made.vercel.app/terms');

    const refunds = getRouteSeoMeta('/refunds', 'https://dearly-made.vercel.app');
    assert.equal(refunds.title, 'Refund & Cancellation Policy — Dearly Made');
    assert.equal(refunds.robots, null);
    assert.equal(refunds.canonicalUrl, 'https://dearly-made.vercel.app/refunds');

    const contact = getRouteSeoMeta('/contact', 'https://dearly-made.vercel.app');
    assert.equal(contact.title, 'Contact & Support — Dearly Made');
    assert.equal(contact.robots, null);
    assert.equal(contact.canonicalUrl, 'https://dearly-made.vercel.app/contact');

    const support = getRouteSeoMeta('/support', 'https://dearly-made.vercel.app');
    assert.equal(support.title, 'Contact & Support — Dearly Made');
    assert.equal(support.robots, null);
    assert.equal(support.canonicalUrl, 'https://dearly-made.vercel.app/contact');
  });

  it('builds dynamic per-gift title and description, preserves noindex, and strips emails/phones', () => {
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

    if (firstLetter && firstLetter.type === 'letter') {
      firstLetter.data.recipientName = 'Maya maya@example.com +91 98765-43210';
    }
    const sanitizedMeta = buildGiftSeoMeta(project, {
      origin: 'https://dearly-made.vercel.app',
    });
    assert.doesNotMatch(sanitizedMeta.title, /maya@example\.com/);
    assert.doesNotMatch(sanitizedMeta.title, /98765/);
    assert.doesNotMatch(sanitizedMeta.description, /maya@example\.com/);
    assert.doesNotMatch(sanitizedMeta.description, /98765/);

    const expiredMeta = buildGiftSeoMeta(project, {
      isExpired: true,
      origin: 'https://dearly-made.vercel.app',
    });
    assert.equal(expiredMeta.title, 'Expired Keepsake — Dearly Made');
    assert.match(expiredMeta.description, /expired after 90 days/i);
    assert.equal(expiredMeta.robots, 'noindex, nofollow');
  });
});
