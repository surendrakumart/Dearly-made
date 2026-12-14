import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  QR_COLOR_PRESETS,
  computeCenterBadgeGeometry,
  extractProjectPhotos,
  getQrColorPreset,
  getQrExportFilename,
  normalizeCustomQrUrl,
  resolveQrDestinationUrl,
} from './qrStudio';
import { createProjectFromScratch } from './giftProject';

describe('qrStudio utilities', () => {
  it('normalizes custom URLs and auto-prepends https:// when omitted', () => {
    assert.equal(normalizeCustomQrUrl(''), '');
    assert.equal(normalizeCustomQrUrl('   '), '');
    assert.equal(
      normalizeCustomQrUrl('open.spotify.com/track/123'),
      'https://open.spotify.com/track/123'
    );
    assert.equal(
      normalizeCustomQrUrl('https://youtu.be/abc'),
      'https://youtu.be/abc'
    );
    assert.equal(
      normalizeCustomQrUrl('http://example.com/album'),
      'http://example.com/album'
    );
  });

  it('resolves gift link vs custom link destination cleanly', () => {
    const giftUrl = 'https://dearly-made.vercel.app/gift/sunday-note';
    assert.equal(
      resolveQrDestinationUrl('gift_link', giftUrl, 'spotify.com/track/1'),
      giftUrl
    );
    assert.equal(
      resolveQrDestinationUrl('custom_link', giftUrl, 'spotify.com/track/1'),
      'https://spotify.com/track/1'
    );
    // Empty custom link gracefully falls back to giftUrl so QR always renders
    assert.equal(
      resolveQrDestinationUrl('custom_link', giftUrl, '   '),
      giftUrl
    );
  });

  it('provides all 3 required QR color presets', () => {
    assert.deepEqual(
      QR_COLOR_PRESETS.map((p) => p.id),
      ['botanical_linen', 'muted_sage', 'classic_print']
    );
    assert.equal(getQrColorPreset('botanical_linen').light, '#FAF7F0');
    assert.equal(getQrColorPreset('muted_sage').light, '#DCE5DD');
    assert.equal(getQrColorPreset('classic_print').light, '#FFFFFF');
  });

  it('computes safe ~22% center badge geometry for errorCorrectionLevel H scanning', () => {
    const geom = computeCenterBadgeGeometry(1024);
    assert.equal(geom.centerX, 512);
    assert.equal(geom.centerY, 512);
    assert.ok(geom.badgeSize >= 210 && geom.badgeSize <= 235);
    assert.ok(geom.ringSize > geom.badgeSize);
  });

  it('extracts Stage 2 Polaroid and locket photos without duplicates', () => {
    const project = createProjectFromScratch();
    project.chapters.push({
      id: 'pol-1',
      type: 'polaroids',
      data: {
        layoutStyle: 'scrapbook',
        photos: [
          {
            id: 'p1',
            imageUrl: 'https://res.cloudinary.com/demo/image/upload/p1.jpg',
            caption: 'Paris cafe',
            date: 'May 2026',
            tiltDeg: -3,
            washiTone: 'gold',
            frameStyle: 'classic_polaroid',
            crop: { posX: 50, posY: 50, scale: 1 },
          },
        ],
        locket: {
          enabled: true,
          photoUrl: 'https://res.cloudinary.com/demo/image/upload/locket.jpg',
          engraving: 'Always',
        },
      },
    });
    const choices = extractProjectPhotos(project);
    assert.equal(choices.length, 2);
    assert.equal(choices[0].label, 'Paris cafe');
    assert.equal(choices[1].label, 'Locket Photo');
  });

  it('generates clean download filenames', () => {
    assert.equal(
      getQrExportFilename('my-sunday-letter'),
      'dearly-made-qr-my-sunday-letter.png'
    );
    assert.equal(
      getQrExportFilename('  My Gift! 2026  '),
      'dearly-made-qr-my-gift-2026.png'
    );
  });
});
