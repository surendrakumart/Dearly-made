import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_POLAROIDS,
  MAX_SPOTIFY_TRACKS,
  addPolaroidPhoto,
  addSpotifyTrack,
  buildSpotifyEmbedUrl,
  createDefaultFinaleData,
  createDefaultMusicData,
  createDefaultPolaroidsData,
  extractSpotifyTrackId,
  movePolaroidPhoto,
  normalizeFinaleData,
  normalizeMusicData,
  normalizePolaroidsData,
  removePolaroidPhoto,
  removeSpotifyTrack,
  updatePolaroidPhoto,
} from './chaptersMedia';
import { computeResizedDimensions, validateAudioFile } from '../lib/mediaUpload';

test('computeResizedDimensions caps longest edge at 1080px while preserving aspect ratio', () => {
  assert.deepEqual(computeResizedDimensions(2160, 1080, 1080), {
    width: 1080,
    height: 540,
  });
  assert.deepEqual(computeResizedDimensions(900, 1800, 1080), {
    width: 540,
    height: 1080,
  });
  assert.deepEqual(computeResizedDimensions(800, 600, 1080), {
    width: 800,
    height: 600,
  });
});

test('validateAudioFile enforces 5 MB limit and supported audio formats', () => {
  const smallAudio = new Blob([new Uint8Array(1024)], { type: 'audio/mpeg' });
  assert.equal(validateAudioFile(smallAudio, 'voice.mp3'), null);

  const hugeAudio = new Blob([new Uint8Array(6 * 1024 * 1024)], { type: 'audio/wav' });
  assert.ok(validateAudioFile(hugeAudio, 'big.wav')?.includes('5 MB'));

  const badType = new Blob(['hello'], { type: 'text/plain' });
  assert.ok(validateAudioFile(badType, 'notes.txt'));
});

test('polaroids helpers enforce 1-8 limit, natural tilts (-5 to +5 deg), editing, reordering, and locket state', () => {
  let state = createDefaultPolaroidsData();
  assert.equal(state.photos.length, 0);
  assert.equal(state.locket.enabled, false);

  for (let i = 0; i < MAX_POLAROIDS + 2; i += 1) {
    state = addPolaroidPhoto(state, `data:image/webp;base64,img${i}`, {
      caption: `Memory ${i + 1}`,
    });
  }
  assert.equal(state.photos.length, MAX_POLAROIDS);
  for (const photo of state.photos) {
    assert.ok(photo.tiltDeg >= -5 && photo.tiltDeg <= 5);
  }

  const firstId = state.photos[0].id;
  const secondId = state.photos[1].id;
  state = updatePolaroidPhoto(state, firstId, {
    caption: 'Rainy Parisian cafe',
    date: 'Oct 14',
  });
  assert.equal(state.photos[0].caption, 'Rainy Parisian cafe');
  assert.equal(state.photos[0].date, 'Oct 14');

  state = movePolaroidPhoto(state, firstId, 'down');
  assert.equal(state.photos[0].id, secondId);
  assert.equal(state.photos[1].id, firstId);

  state = removePolaroidPhoto(state, firstId);
  assert.equal(state.photos.length, MAX_POLAROIDS - 1);

  const normalized = normalizePolaroidsData({
    photos: state.photos,
    locket: { enabled: true, photoUrl: 'data:image/webp;base64,special', engraving: 'Forever' },
  });
  assert.equal(normalized.locket.enabled, true);
  assert.equal(normalized.locket.engraving, 'Forever');
  assert.equal(normalized.layoutStyle, 'scrapbook');
});

test('polaroids layout helpers preserve layoutStyle, cycle museum frames, keep sway <= 2deg, and format time', async () => {
  const mod = await import('./chaptersMedia');
  assert.equal(mod.normalizePolaroidLayoutStyle(undefined), 'scrapbook');
  assert.equal(mod.normalizePolaroidLayoutStyle('unknown' as never), 'scrapbook');
  assert.equal(mod.normalizePolaroidLayoutStyle('clothesline'), 'clothesline');
  assert.equal(mod.normalizePolaroidLayoutStyle('gallery_wall'), 'gallery_wall');
  assert.equal(mod.normalizePolaroidLayoutStyle('memory_universe'), 'memory_universe');
  assert.ok(mod.POLAROID_LAYOUT_OPTIONS.some((o) => o.id === 'memory_universe'));

  assert.equal(
    mod.normalizePolaroidsData({ photos: [], layoutStyle: 'clothesline' }).layoutStyle,
    'clothesline'
  );
  assert.equal(
    mod.normalizePolaroidsData({ photos: [], layoutStyle: 'gallery_wall' }).layoutStyle,
    'gallery_wall'
  );
  assert.equal(
    mod.normalizePolaroidsData({ photos: [], layoutStyle: 'memory_universe' }).layoutStyle,
    'memory_universe'
  );

  assert.deepEqual(
    [0, 1, 2, 3, 4].map((i) => mod.getGalleryFrameVariant(i)),
    ['gold_oval', 'walnut_arch', 'brass_rect', 'cream_mat', 'gold_oval']
  );

  for (let i = 0; i < 6; i += 1) {
    const sway = mod.getClotheslineSwaySpec(i);
    assert.ok(Math.abs(sway.swayFromDeg) <= 2.1);
    assert.ok(Math.abs(sway.swayToDeg) <= 2.1);
    assert.ok(sway.durationSec >= 4);
  }

  assert.equal(mod.formatPlaybackTime(0), '0:00');
  assert.equal(mod.formatPlaybackTime(75), '1:15');
  assert.equal(mod.formatPlaybackTime(-3), '0:00');
});

test('extractSpotifyTrackId strictly parses valid Spotify track URLs and rejects invalid ones', () => {
  assert.equal(
    extractSpotifyTrackId('https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT?si=abc123'),
    '4cOdK2wGLETKBW3PvgPWqT'
  );
  assert.equal(
    extractSpotifyTrackId('https://open.spotify.com/intl-es/track/3n3Ppam7vgaVa1iaRUc9Lp'),
    '3n3Ppam7vgaVa1iaRUc9Lp'
  );
  assert.equal(
    extractSpotifyTrackId('spotify:track:7ouMYWpwJ422jRcDASZB7P'),
    '7ouMYWpwJ422jRcDASZB7P'
  );
  assert.equal(
    buildSpotifyEmbedUrl('4cOdK2wGLETKBW3PvgPWqT'),
    'https://open.spotify.com/embed/track/4cOdK2wGLETKBW3PvgPWqT?utm_source=generator&theme=0'
  );

  assert.equal(extractSpotifyTrackId('https://example.com/track/4cOdK2wGLETKBW3PvgPWqT'), null);
  assert.equal(extractSpotifyTrackId('https://open.spotify.com/album/4cOdK2wGLETKBW3PvgPWqT'), null);
  assert.equal(extractSpotifyTrackId('javascript:alert(1)'), null);
});

test('music chapter manages up to 6 unique Spotify tracks and normalizes voice notes + finale defaults', () => {
  let music = createDefaultMusicData();
  const r1 = addSpotifyTrack(
    music,
    'https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT?si=1'
  );
  assert.equal(r1.error, null);
  music = r1.data;
  assert.equal(music.tracks.length, 1);

  // Duplicate rejected
  const dup = addSpotifyTrack(music, 'https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT');
  assert.ok(dup.error);
  assert.equal(dup.data.tracks.length, 1);

  // Invalid rejected
  const bad = addSpotifyTrack(music, 'https://youtube.com/watch?v=123');
  assert.ok(bad.error);

  // Cap at MAX_SPOTIFY_TRACKS
  const sampleIds = [
    '3n3Ppam7vgaVa1iaRUc9Lp',
    '7ouMYWpwJ422jRcDASZB7P',
    '0VjIjW4GlUZAMYd2vXMi3b',
    '6habFhsOp2NvshLv26DqMb',
    '11dFghVXANMlKmJXsNCbNl',
    '5ChkMS8OtdzJeqyybCc9R5',
  ];
  for (const id of sampleIds) {
    music = addSpotifyTrack(music, `https://open.spotify.com/track/${id}`).data;
  }
  assert.equal(music.tracks.length, MAX_SPOTIFY_TRACKS);

  music = removeSpotifyTrack(music, music.tracks[0].id);
  assert.equal(music.tracks.length, MAX_SPOTIFY_TRACKS - 1);

  const normalizedMusic = normalizeMusicData({
    ...music,
    voiceNote: { audioUrl: 'data:audio/webm;base64,abc', label: 'Listen first ♥', source: 'recorded' },
    ambientEnabled: true,
  });
  assert.equal(normalizedMusic.voiceNote?.label, 'Listen first ♥');
  assert.equal(normalizedMusic.ambientEnabled, true);

  const finale = normalizeFinaleData(createDefaultFinaleData({ closingLine: 'Always yours.' }));
  assert.equal(finale.closingLine, 'Always yours.');
  assert.equal(finale.typewriter, true);
});

test('photo frame styles, posX/posY crop math at 1.0x and zoom, and applyFrameStyleToAllPhotos stay backward compatible', async () => {
  const {
    POLAROID_FRAME_OPTIONS,
    DEFAULT_PHOTO_CROP,
    applyFrameStyleToAllPhotos,
    clampPhotoCrop,
    computeDraggedPhotoCrop,
    getPhotoCropImageStyle,
    isDefaultPhotoCrop,
    normalizePolaroidFrameStyle,
  } = await import('./chaptersMedia');

  assert.equal(POLAROID_FRAME_OPTIONS.length, 6);
  assert.equal(normalizePolaroidFrameStyle(undefined), 'classic_polaroid');
  assert.equal(normalizePolaroidFrameStyle('invalid_frame'), 'classic_polaroid');
  assert.equal(normalizePolaroidFrameStyle('darkroom_film'), 'darkroom_film');
  assert.equal(normalizePolaroidFrameStyle('heirloom_gold'), 'heirloom_gold');

  // Default focal crop is { posX: 50, posY: 50, scale: 1 }
  assert.deepEqual(DEFAULT_PHOTO_CROP, { posX: 50, posY: 50, scale: 1 });
  assert.deepEqual(clampPhotoCrop({ posX: -20, posY: 145, scale: 4 }), {
    posX: 0,
    posY: 100,
    scale: 2.5,
  });
  // Legacy { x, y, scale } drafts migrate cleanly into 0..100 focal coords
  assert.deepEqual(clampPhotoCrop({ x: 20, y: -15, scale: 1.5 }), {
    posX: 30,
    posY: 65,
    scale: 1.5,
  });
  assert.deepEqual(getPhotoCropImageStyle({ posX: 25, posY: 72.5, scale: 1.8 }), {
    objectPosition: '25% 72.5%',
    transform: 'scale(1.8)',
    transformOrigin: '25% 72.5%',
  });
  assert.equal(isDefaultPhotoCrop(DEFAULT_PHOTO_CROP), true);
  assert.equal(isDefaultPhotoCrop({ posX: 50, posY: 30, scale: 1 }), false);

  // Portrait photo (600x1200) inside square 300x300 frame can drag vertically even at 1.0x!
  const portraitDrag1x = computeDraggedPhotoCrop({
    startCrop: { posX: 50, posY: 50, scale: 1 },
    dxPx: 40,
    dyPx: 150, // dragging down by half of 300px vertical overflow reveals top -> posY = 0
    boxWidth: 300,
    boxHeight: 300,
    naturalWidth: 600,
    naturalHeight: 1200,
  });
  assert.deepEqual(portraitDrag1x, { posX: 50, posY: 0, scale: 1 });

  // Landscape photo (1200x600) inside square 300x300 frame can drag horizontally even at 1.0x!
  const landscapeDrag1x = computeDraggedPhotoCrop({
    startCrop: { posX: 50, posY: 50, scale: 1 },
    dxPx: -75, // dragging left exposes right side -> posX increases to 75
    dyPx: 40,
    boxWidth: 300,
    boxHeight: 300,
    naturalWidth: 1200,
    naturalHeight: 600,
  });
  assert.deepEqual(landscapeDrag1x, { posX: 75, posY: 50, scale: 1 });

  // Zoomed photo (2.0x) pans along BOTH X and Y axes and clamps cleanly to 0..100
  const zoomedDrag = computeDraggedPhotoCrop({
    startCrop: { posX: 50, posY: 50, scale: 2 },
    dxPx: 600,
    dyPx: -600,
    boxWidth: 300,
    boxHeight: 300,
    naturalWidth: 800,
    naturalHeight: 800,
  });
  assert.deepEqual(zoomedDrag, { posX: 0, posY: 100, scale: 2 });

  // Legacy saved photos without frameStyle or crop normalize safely
  const legacyNormalized = normalizePolaroidsData({
    photos: [
      {
        id: 'legacy-1',
        imageUrl: 'data:image/webp;base64,abc',
        caption: 'Old snapshot',
        date: '2024',
        tiltDeg: -2,
        washiTone: 'rose',
      },
    ],
  });
  assert.equal(legacyNormalized.photos[0].frameStyle, 'classic_polaroid');
  assert.deepEqual(legacyNormalized.photos[0].crop, DEFAULT_PHOTO_CROP);

  // Updating crop + applying frame style to all photos
  let state = addPolaroidPhoto(legacyNormalized, 'data:image/webp;base64,def', {
    caption: 'Second snapshot',
  });
  state = updatePolaroidPhoto(state, state.photos[0].id, {
    frameStyle: 'darkroom_film',
    crop: { posX: 120, posY: 15, scale: 1.6 },
  });
  assert.equal(state.photos[0].frameStyle, 'darkroom_film');
  assert.deepEqual(state.photos[0].crop, { posX: 100, posY: 15, scale: 1.6 });

  state = applyFrameStyleToAllPhotos(state, 'heirloom_gold');
  assert.ok(state.photos.every((p) => p.frameStyle === 'heirloom_gold'));
});

