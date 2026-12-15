import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_LOVE_NOTES,
  MIN_LOVE_NOTES,
  addLoveNote,
  createDefaultBalloonsData,
  createDefaultLoveNotesData,
  formatNotesDiscoveredText,
  getLoveNoteTiltDeg,
  normalizeBalloonsData,
  normalizeLoveNotesData,
  playSoftBalloonPop,
  removeLoveNote,
  splitMessageIntoBalloonChunks,
  updateLoveNote,
} from './interactiveSurprises';

test('splitMessageIntoBalloonChunks always produces 4 to 8 balanced chunks', () => {
  const standard = splitMessageIntoBalloonChunks(
    'You make every ordinary day feel like magic ♥'
  );
  assert.ok(standard.length >= 4 && standard.length <= 8);
  assert.equal(standard.join(' '), 'You make every ordinary day feel like magic ♥');

  const exactFive = splitMessageIntoBalloonChunks('I am so proud of');
  assert.deepEqual(exactFive, ['I', 'am', 'so', 'proud', 'of']);

  const longSentence = splitMessageIntoBalloonChunks(
    'Every single morning with you brings laughter, coffee, sunshine, warmth, and quiet magic together'
  );
  assert.equal(longSentence.length, 8);
  assert.equal(
    longSentence.join(' '),
    'Every single morning with you brings laughter, coffee, sunshine, warmth, and quiet magic together'
  );

  const threeWords = splitMessageIntoBalloonChunks('Love you always');
  assert.equal(threeWords.length, 4);

  const twoWords = splitMessageIntoBalloonChunks('Happy Birthday');
  assert.equal(twoWords.length, 4);

  const singleWord = splitMessageIntoBalloonChunks('Forevermore');
  assert.equal(singleWord.length, 4);

  const blank = splitMessageIntoBalloonChunks('   ');
  assert.ok(blank.length >= 4 && blank.length <= 8);
});

test('normalizeBalloonsData preserves valid values and repairs missing fields', () => {
  const defaults = createDefaultBalloonsData();
  assert.equal(defaults.palette, 'blush_gold');
  assert.ok(defaults.hiddenMessage.length > 0);

  const repaired = normalizeBalloonsData({
    heading: '',
    palette: 'invalid_palette' as never,
    hiddenMessage: '',
  });
  assert.equal(repaired.palette, 'blush_gold');
  assert.equal(repaired.heading, defaults.heading);
  assert.equal(repaired.hiddenMessage, defaults.hiddenMessage);
});

test('love notes starter data and CRUD enforce min 3 and max 9 notes', () => {
  let data = createDefaultLoveNotesData();
  assert.equal(data.notes.length, 4);
  assert.equal(data.style, 'wax_cards');

  // Remove down to 3 (allowed), then block removing below 3
  data = removeLoveNote(data, data.notes[3].id);
  assert.equal(data.notes.length, MIN_LOVE_NOTES);
  const blocked = removeLoveNote(data, data.notes[0].id);
  assert.equal(blocked.notes.length, MIN_LOVE_NOTES);

  // Add up to 9 (allowed), then cap at 9
  while (data.notes.length < MAX_LOVE_NOTES) {
    data = addLoveNote(data);
  }
  assert.equal(data.notes.length, MAX_LOVE_NOTES);
  const capped = addLoveNote(data);
  assert.equal(capped.notes.length, MAX_LOVE_NOTES);

  // Update note frontLabel & message
  const targetId = data.notes[0].id;
  const updated = updateLoveNote(data, targetId, {
    frontLabel: '01 · Sunday pancakes',
    message: 'Flipping blueberry pancakes before 9am.',
  });
  assert.equal(updated.notes[0].frontLabel, '01 · Sunday pancakes');
  assert.equal(updated.notes[0].message, 'Flipping blueberry pancakes before 9am.');
});

test('normalizeLoveNotesData pads below 3 notes and caps above 9 notes', () => {
  const tooFew = normalizeLoveNotesData({
    style: 'unknown' as never,
    notes: [
      { id: 'n1', frontLabel: 'One', message: 'Hi', accentColor: 'rose' },
    ],
  });
  assert.equal(tooFew.style, 'wax_cards');
  assert.equal(tooFew.notes.length, MIN_LOVE_NOTES);
  assert.equal(tooFew.notes[0].frontLabel, 'One');

  const tilts = [0, 1, 2, 3, 4].map(getLoveNoteTiltDeg);
  assert.ok(tilts.every((deg) => deg >= -1.5 && deg <= 1.5));

  assert.equal(formatNotesDiscoveredText(2, 4), '2 of 4 notes discovered');
  assert.equal(formatNotesDiscoveredText(7, 4), '4 of 4 notes discovered');
  assert.doesNotThrow(() => playSoftBalloonPop());
});
