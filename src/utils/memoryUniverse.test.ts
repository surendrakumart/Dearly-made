import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGalaxyStarNodes,
  collectGiftPhotoItems,
  countGiftPhotos,
  createDefaultMemoryUniverseConfig,
  generateConstellationHeartPoints,
  generateHeartParticleTargets,
  getNebulaPalette,
  normalizeMemoryUniverseConfig,
} from './memoryUniverse';
import {
  createBouquetChapter,
  createOpenWhenChapter,
  createPolaroidsChapter,
  createProjectFromScratch,
} from './giftProject';
import { addPolaroidPhoto } from './chaptersMedia';
import { normalizeDigicamCoverConfig } from './scrapbookStationery';

test('normalizeMemoryUniverseConfig preserves valid palette and sanitizes invalid palette', () => {
  const valid = normalizeMemoryUniverseConfig({
    senderName: 'Ananya',
    recipientName: 'Arjun',
    paletteId: 'midnight_sapphire',
  });
  assert.equal(valid.senderName, 'Ananya');
  assert.equal(valid.recipientName, 'Arjun');
  assert.equal(valid.paletteId, 'midnight_sapphire');

  const fallback = normalizeMemoryUniverseConfig({
    paletteId: 'unknown' as never,
  });
  assert.equal(fallback.paletteId, 'rose_gold');
  assert.equal(getNebulaPalette(fallback.paletteId).label, 'Rose-Gold Nebula');

  const defaults = createDefaultMemoryUniverseConfig();
  assert.equal(defaults.senderName, 'Me');
  assert.equal(defaults.recipientName, 'You');
});

test('collectGiftPhotoItems & countGiftPhotos aggregate unique photos across Polaroids, Open When, Bouquet, and Digicam', () => {
  const project = createProjectFromScratch();
  assert.equal(countGiftPhotos(project), 0);

  const pol = createPolaroidsChapter();
  pol.data = addPolaroidPhoto(pol.data, 'https://example.com/p1.jpg', {
    caption: 'Beach day',
    date: 'June 2024',
  });
  pol.data = addPolaroidPhoto(pol.data, 'https://example.com/p2.jpg', {
    caption: 'Sunset roof',
  });
  // Duplicate URL should deduplicate
  pol.data = addPolaroidPhoto(pol.data, 'https://example.com/p1.jpg', {
    caption: 'Duplicate',
  });

  const ow = createOpenWhenChapter();
  ow.data.envelopes[0].photoUrl = 'https://example.com/ow1.jpg';

  const bouquet = createBouquetChapter();
  bouquet.data.photoPetals = ['https://example.com/petal1.jpg'];

  project.chapters.push(pol, ow, bouquet);
  project.digicamCover = normalizeDigicamCoverConfig({
    enabled: true,
    photoUrl: 'https://example.com/cover.jpg',
    dateStamp: '2025.02.14',
  });

  const items = collectGiftPhotoItems(project);
  assert.equal(items.length, 5);
  assert.equal(countGiftPhotos(project), 5);
  assert.equal(items[0].caption, 'Beach day');
  assert.equal(items[0].date, 'June 2024');
  assert.equal(items[4].caption, 'Captured 2025.02.14');
});

test('buildGalaxyStarNodes maps uploaded photos onto deterministic 3D spiral arms with zero milestones', () => {
  const emptyProject = createProjectFromScratch();
  assert.deepEqual(buildGalaxyStarNodes(emptyProject), []);

  const project = createProjectFromScratch();
  const pol = createPolaroidsChapter();
  pol.data = addPolaroidPhoto(pol.data, 'https://example.com/p1.jpg', {
    caption: 'Beach day',
    date: 'June 2024',
  });
  pol.data = addPolaroidPhoto(pol.data, 'https://example.com/p2.jpg', {
    caption: 'Sunset roof',
  });
  project.chapters.push(pol);

  const nodes = buildGalaxyStarNodes(project);
  assert.equal(nodes.length, 2);
  assert.ok(nodes.every((n) => n.kind === 'photo'));
  assert.equal(nodes[0].totalInKind, 2);
  assert.equal(nodes[0].dateLabel, 'June 2024');
  assert.equal(nodes[1].caption, 'Sunset roof');

  for (const node of nodes) {
    assert.ok(Number.isFinite(node.x) && Number.isFinite(node.y) && Number.isFinite(node.z));
    assert.ok(node.orbitRadius >= 100);
  }
});

test('generateHeartParticleTargets returns volumetric heart and Saturn ring points', () => {
  const pts = generateHeartParticleTargets(600);
  assert.equal(pts.length, 600);
  const heartPts = pts.filter((p) => p.layer === 'heart');
  const ringPts = pts.filter((p) => p.layer === 'ring');
  assert.ok(heartPts.length > 400);
  assert.ok(ringPts.length > 100);
});

test('generateConstellationHeartPoints produces bounded heart vertices', () => {
  const pts = generateConstellationHeartPoints(18);
  assert.equal(pts.length, 18);
  for (const pt of pts) {
    assert.ok(pt.nx >= -1.1 && pt.nx <= 1.1);
    assert.ok(pt.ny >= -1.2 && pt.ny <= 1.2);
  }
});
