import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_OPEN_WHEN_ENVELOPES,
  OPEN_WHEN_MOOD_OPTIONS,
  addOpenWhenEnvelope,
  createDefaultOpenWhenData,
  normalizeOpenWhenData,
  removeOpenWhenEnvelope,
  updateOpenWhenEnvelope,
} from './openWhen';
import {
  extractYouTubeVideoId,
  normalizeMusicData,
  normalizePolaroidsData,
} from './chaptersMedia';
import { normalizeBouquetData } from './bouquet';

test('Open When starter library includes all 5 expected envelopes with distinct moods', () => {
  const data = createDefaultOpenWhenData();
  assert.equal(data.envelopes.length, 5);
  assert.deepEqual(
    data.envelopes.map((e) => e.label),
    [
      'Open when you miss me',
      "Open when you're sad",
      "Open when you're happy",
      'Open when you need a hug',
      'Open when we need peace',
    ]
  );
  assert.equal(OPEN_WHEN_MOOD_OPTIONS.length, 5);
});

test('Open When helpers add, edit, remove, and enforce bounds cleanly', () => {
  let data = createDefaultOpenWhenData();
  data = addOpenWhenEnvelope(data, {
    label: 'Open when you get good news',
    note: 'I knew you could do it!',
    mood: 'laughing',
    photoUrl: 'data:image/webp;base64,abc',
    photoCaption: 'Us celebrating',
  });
  assert.equal(data.envelopes.length, 6);
  const added = data.envelopes[5];
  assert.equal(added.mood, 'laughing');
  assert.equal(added.photoCaption, 'Us celebrating');

  data = updateOpenWhenEnvelope(data, added.id, {
    label: 'Open when you ace it',
    mood: 'cozy',
  });
  assert.equal(data.envelopes[5].label, 'Open when you ace it');
  assert.equal(data.envelopes[5].mood, 'cozy');

  // Remove down to 1 -> last remaining envelope cannot be removed
  while (data.envelopes.length > 1) {
    data = removeOpenWhenEnvelope(data, data.envelopes[data.envelopes.length - 1].id);
  }
  assert.equal(data.envelopes.length, 1);
  const protectedData = removeOpenWhenEnvelope(data, data.envelopes[0].id);
  assert.equal(protectedData.envelopes.length, 1);

  // Enforce MAX_OPEN_WHEN_ENVELOPES cap
  let capped = createDefaultOpenWhenData();
  for (let i = 0; i < 20; i += 1) {
    capped = addOpenWhenEnvelope(capped, { label: `Extra ${i}` });
  }
  assert.equal(capped.envelopes.length, MAX_OPEN_WHEN_ENVELOPES);

  // Normalization recovers safely from malformed data
  const recovered = normalizeOpenWhenData({ envelopes: [] });
  assert.equal(recovered.envelopes.length, 5);
});

test('extractYouTubeVideoId parses standard, short, shorts, music, and embed YouTube URLs', () => {
  assert.equal(
    extractYouTubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ'),
    'dQw4w9WgXcQ'
  );
  assert.equal(
    extractYouTubeVideoId('https://youtu.be/dQw4w9WgXcQ?si=abcdef'),
    'dQw4w9WgXcQ'
  );
  assert.equal(
    extractYouTubeVideoId('https://youtube.com/shorts/9bZkp7q19f0'),
    '9bZkp7q19f0'
  );
  assert.equal(
    extractYouTubeVideoId('https://music.youtube.com/watch?v=kJQP7kiw5Fk&feature=share'),
    'kJQP7kiw5Fk'
  );
  assert.equal(
    extractYouTubeVideoId('https://www.youtube.com/embed/3JZ_D3ELwOQ'),
    '3JZ_D3ELwOQ'
  );
  assert.equal(extractYouTubeVideoId('https://open.spotify.com/track/123'), null);
  assert.equal(extractYouTubeVideoId('not-a-url'), null);

  const music = normalizeMusicData({
    tracks: [],
    voiceNote: null,
    youtubeTrack: {
      url: 'https://youtu.be/dQw4w9WgXcQ',
      videoId: '',
      label: '',
    },
  });
  assert.equal(music.youtubeTrack?.videoId, 'dQw4w9WgXcQ');
  assert.equal(music.youtubeTrack?.label, 'A song that reminds me of us');
});

test('Photo-Booth Film Strip and Photo-Petal Bouquet normalize backward-compatibly', () => {
  const polaroids = normalizePolaroidsData({
    photos: [],
    layoutStyle: 'photo_booth_strip',
    stripCaption: 'Autumn booth prints',
    stripDate: 'Oct 14, 2026',
  });
  assert.equal(polaroids.layoutStyle, 'photo_booth_strip');
  assert.equal(polaroids.stripCaption, 'Autumn booth prints');
  assert.equal(polaroids.stripDate, 'Oct 14, 2026');

  const bouquet = normalizeBouquetData({
    bouquetStyle: 'photo_petal',
    photoPetals: ['a', 'b', 'c', 'd', 'e', 'f'],
    vaseLabel: 'For Maya',
  });
  assert.equal(bouquet.bouquetStyle, 'photo_petal');
  assert.equal(bouquet.photoPetals?.length, 5);
  assert.equal(bouquet.vaseLabel, 'For Maya');

  const legacyBouquet = normalizeBouquetData({
    mode: 'quick',
    items: [],
  });
  assert.equal(legacyBouquet.bouquetStyle, 'watercolor');
});
