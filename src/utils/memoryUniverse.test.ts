import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addMilestonePlanet,
  buildGalaxyStarNodes,
  createDefaultMemoryUniverseConfig,
  generateConstellationHeartPoints,
  generateHeartParticleTargets,
  getNebulaPalette,
  normalizeMemoryUniverseConfig,
  removeMilestonePlanet,
  updateMilestonePlanet,
} from './memoryUniverse';
import {
  createPolaroidsChapter,
  createProjectFromScratch,
} from './giftProject';
import { addPolaroidPhoto } from './chaptersMedia';

test('normalizeMemoryUniverseConfig preserves valid palette and sanitizes invalid palette', () => {
  const valid = normalizeMemoryUniverseConfig({
    senderName: 'Ananya',
    recipientName: 'Arjun',
    paletteId: 'midnight_sapphire',
    milestones: [{ id: 'm1', date: 'June 2019', title: 'First Rain', story: 'Shared an umbrella.' }],
  });
  assert.equal(valid.senderName, 'Ananya');
  assert.equal(valid.recipientName, 'Arjun');
  assert.equal(valid.paletteId, 'midnight_sapphire');
  assert.equal(valid.milestones.length, 1);

  const fallback = normalizeMemoryUniverseConfig({
    paletteId: 'unknown' as never,
  });
  assert.equal(fallback.paletteId, 'rose_gold');
  assert.equal(getNebulaPalette(fallback.paletteId).label, 'Rose-Gold Nebula');
});

test('milestone CRUD helpers add, update, and remove planets cleanly', () => {
  let cfg = createDefaultMemoryUniverseConfig({ milestones: [] });
  cfg = addMilestonePlanet(cfg, { date: 'March 2022', title: 'Paris Walk', story: 'Warm croissants.' });
  assert.equal(cfg.milestones.length, 1);
  const id = cfg.milestones[0].id;

  cfg = updateMilestonePlanet(cfg, id, { title: 'Paris Evening Walk' });
  assert.equal(cfg.milestones[0].title, 'Paris Evening Walk');

  cfg = removeMilestonePlanet(cfg, id);
  assert.equal(cfg.milestones.length, 0);
});

test('buildGalaxyStarNodes merges gift photos and milestone planets onto deterministic 3D spiral arms', () => {
  const project = createProjectFromScratch();
  const pol = createPolaroidsChapter();
  pol.data = addPolaroidPhoto(pol.data, 'https://example.com/p1.jpg', { caption: 'Beach day' });
  pol.data = addPolaroidPhoto(pol.data, 'https://example.com/p2.jpg', { caption: 'Sunset roof' });
  project.chapters.push(pol);

  const cfg = createDefaultMemoryUniverseConfig({
    milestones: [
      { id: 'm1', date: 'June 2019', title: 'Met in Cafe', story: 'Two oat lattes.' },
      { id: 'm2', date: 'Dec 2023', title: 'Snowfall', story: 'Midnight train.' },
    ],
  });

  const nodes = buildGalaxyStarNodes(project, cfg);
  assert.equal(nodes.length, 4);
  const photos = nodes.filter((n) => n.kind === 'photo');
  const milestones = nodes.filter((n) => n.kind === 'milestone');
  assert.equal(photos.length, 2);
  assert.equal(milestones.length, 2);
  assert.equal(photos[0].totalInKind, 2);
  assert.equal(milestones[0].dateLabel, 'June 2019');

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
