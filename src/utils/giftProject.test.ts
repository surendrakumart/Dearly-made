import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHAPTER_CATALOG,
  OPENING_VARIANTS,
  PAPER_STYLES,
  STUDIO_STEPS,
  addChapterToProject,
  createBouquetChapter,
  createLetterChapter,
  createPolaroidsChapter,
  createProjectFromScratch,
  createProjectFromTemplate,
  deleteGiftFromStorage,
  duplicateGiftInStorage,
  formatRelativeEditedTime,
  getDefaultVariantForMode,
  getMoodConfig,
  getRecipientSummary,
  getVariantsForMode,
  hasActiveMemoryUniverse,
  isMemoryUniversePolaroidsChapter,
  isPasscodeComplete,
  listSavedGiftsFromStorage,
  loadDraftFromStorage,
  loadGiftByIdFromStorage,
  migrateOpeningVariant,
  moveChapterInProject,
  normalizeGiftProject,
  partitionChaptersWithUniverse,
  removeChapterFromProject,
  reorderChaptersInProject,
  resolveInitialOpeningStage,
  resolveStageAfterPopup,
  sanitizePasscodeInput,
  saveDraftToStorage,
  setActiveDraftFromStorage,
  resolveProjectAmbientTrack,
  updateAmbientTrackInProject,
  updateBackgroundPresetInProject,
  updateFlowerCurtainThemeInProject,
  updateLetterChapterInProject,
  updatePolaroidsChapterInProject,
  updateYesNoGateInProject,
  type GiftProject,
} from './giftProject';
import { addPolaroidPhoto } from './chaptersMedia';

class MemoryStorage implements Storage {
  private map = new Map<string, string>();
  get length() {
    return this.map.size;
  }
  clear() {
    this.map.clear();
  }
  getItem(key: string) {
    return this.map.get(key) ?? null;
  }
  key(index: number) {
    return Array.from(this.map.keys())[index] ?? null;
  }
  removeItem(key: string) {
    this.map.delete(key);
  }
  setItem(key: string, value: string) {
    this.map.set(key, value);
  }
}

test('defines all 6 studio steps, 7 CSS paper styles, and 4 tactile opening variants', () => {
  assert.deepEqual(
    STUDIO_STEPS.map((s) => s.label),
    ['Start', 'Chapters', 'Customize', 'Opening Style', 'Preview', 'Publish']
  );
  assert.equal(STUDIO_STEPS[5].disabled, true);
  assert.equal(PAPER_STYLES.length, 7);
  assert.deepEqual(
    OPENING_VARIANTS.map((v) => v.id),
    ['gift_box_3tap', 'keepsake_book', 'vintage_mailer', 'embossed_seal']
  );

  const enabledChapters = CHAPTER_CATALOG.filter((c) => c.enabled).map((c) => c.type);
  assert.deepEqual(enabledChapters, ['letter', 'balloons', 'love_notes']);
  assert.equal(CHAPTER_CATALOG.length, 8);
});

test('maps openingMode to valid tactile openingVariant options and migrates legacy IDs', () => {
  assert.deepEqual(
    getVariantsForMode('classic').map((v) => v.id),
    ['gift_box_3tap', 'embossed_seal']
  );
  assert.deepEqual(
    getVariantsForMode('interactive').map((v) => v.id),
    ['vintage_mailer']
  );
  assert.deepEqual(
    getVariantsForMode('cinematic').map((v) => v.id),
    ['keepsake_book']
  );
  assert.equal(getDefaultVariantForMode('classic'), 'gift_box_3tap');
  assert.equal(getDefaultVariantForMode('interactive'), 'vintage_mailer');
  assert.equal(getDefaultVariantForMode('cinematic'), 'keepsake_book');

  // Legacy opening IDs must map cleanly onto the 4 new tactile openings
  assert.equal(migrateOpeningVariant('wax_envelope'), 'embossed_seal');
  assert.equal(migrateOpeningVariant('wax_seal'), 'embossed_seal');
  assert.equal(migrateOpeningVariant('ribbon_parcel'), 'gift_box_3tap');
  assert.equal(migrateOpeningVariant('gift_box'), 'gift_box_3tap');
  assert.equal(migrateOpeningVariant('scratch_card'), 'vintage_mailer');
  assert.equal(migrateOpeningVariant('floral_curtain'), 'keepsake_book');

  // Legacy draft with old IDs should normalize safely without crashing
  const legacy = createProjectFromScratch();
  const mutated = {
    ...legacy,
    openingMode: 'interactive',
    openingVariant: 'scratch_card',
  } as unknown as GiftProject;
  const normalized = normalizeGiftProject(mutated);
  assert.equal(normalized.openingVariant, 'vintage_mailer');
  assert.equal(normalized.openingMode, 'interactive');

  const missingVariant = {
    ...legacy,
    openingMode: 'cinematic',
    openingVariant: undefined,
  } as unknown as GiftProject;
  assert.equal(normalizeGiftProject(missingVariant).openingVariant, 'keepsake_book');
});

test('sanitizes and validates 4-digit and 6-digit numeric passcodes', () => {
  assert.equal(sanitizePasscodeInput('04a12b99', 4), '0412');
  assert.equal(sanitizePasscodeInput('14-02-2026', 6), '140220');
  assert.equal(isPasscodeComplete('0412', 4), true);
  assert.equal(isPasscodeComplete('041', 4), false);
  assert.equal(isPasscodeComplete('140226', 6), true);
  assert.equal(isPasscodeComplete('1402', 6), false);
});

test('mood configs expose 4 distinct moods, particle types, and speeds', () => {
  assert.equal(getMoodConfig('sweet').particleType, 'petals');
  assert.equal(getMoodConfig('cozy').particleType, 'petals');
  assert.equal(getMoodConfig('cozy').label, 'Cozy');
  assert.equal(getMoodConfig('playful').particleType, 'hearts');
  assert.equal(getMoodConfig('dramatic').particleType, 'sparkles');
  assert.ok(getMoodConfig('playful').speedMultiplier < getMoodConfig('dramatic').speedMultiplier);
});

test('supports cute reactive Yes/No popup first before Lock, plus background & curtain presets', () => {
  let project = createProjectFromScratch();
  assert.equal(project.yesNoGate?.enabled, true);
  assert.equal(project.yesNoGate?.mascot, 'bear');
  assert.equal(project.backgroundPreset, 'classic_botanical_sage');
  assert.equal(project.curtainTheme, 'lush_garden');
  assert.ok((project.yesNoGate?.question ?? '').length > 0);

  // Strict opening order: Popup FIRST -> Lock SECOND -> Opening THIRD
  assert.equal(
    resolveInitialOpeningStage({ hasPopup: true, hasPasscode: true }),
    'yesno'
  );
  assert.equal(resolveStageAfterPopup(true), 'locked');
  assert.equal(resolveStageAfterPopup(false), 'opening');
  assert.equal(
    resolveInitialOpeningStage({ hasPopup: false, hasPasscode: true }),
    'locked'
  );
  assert.equal(
    resolveInitialOpeningStage({ hasPopup: false, hasPasscode: false }),
    'opening'
  );

  project = updateYesNoGateInProject(project, {
    enabled: true,
    question: 'Ready for a small surprise?',
    noReaction: 'Try again, friend!',
    mascot: 'kitten',
  });
  project = updateBackgroundPresetInProject(project, 'velvet_crimson');
  project = updateFlowerCurtainThemeInProject(project, 'velvet_crimson_gold');
  project = {
    ...project,
    lock: {
      ...project.lock,
      enabled: true,
      code: '0412',
      style: 'heart_keypad',
      photoUrl: 'https://example.com/photo.jpg',
    },
  };

  const normalized = normalizeGiftProject(project);
  assert.equal(normalized.yesNoGate?.enabled, true);
  assert.equal(normalized.yesNoGate?.question, 'Ready for a small surprise?');
  assert.equal(normalized.yesNoGate?.noReaction, 'Try again, friend!');
  assert.equal(normalized.yesNoGate?.mascot, 'kitten');
  assert.equal(normalized.backgroundPreset, 'velvet_crimson');
  assert.equal(normalized.curtainTheme, 'velvet_crimson_gold');
  assert.equal(normalized.lock.style, 'heart_keypad');
  assert.equal(normalized.lock.photoUrl, 'https://example.com/photo.jpg');

  // Verify newly added Bunny & Shiba mascots and instrumental project BGM persist through normalization
  const bunnyProject = normalizeGiftProject(
    updateAmbientTrackInProject(
      updateYesNoGateInProject(project, { mascot: 'bunny' }),
      'harp_flute_serenade'
    )
  );
  assert.equal(bunnyProject.yesNoGate?.mascot, 'bunny');
  assert.equal(resolveProjectAmbientTrack(bunnyProject), 'harp_flute_serenade');

  const shibaProject = normalizeGiftProject(
    updateYesNoGateInProject(project, { mascot: 'shiba' })
  );
  assert.equal(shibaProject.yesNoGate?.mascot, 'shiba');
});

test('template pre-fills chapters, new tactile openingVariant, and styling accurately', () => {
  const midnight = createProjectFromTemplate('letter-midnight');
  assert.equal(midnight.templateId, 'letter-midnight');
  assert.equal(midnight.openingVariant, 'embossed_seal');
  assert.equal(midnight.chapters[0].type, 'letter');
  if (midnight.chapters[0].type === 'letter') {
    assert.equal(midnight.chapters[0].data.paperStyle, 'midnight');
  }

  const birthday = createProjectFromTemplate('allinone-birthday-story');
  assert.equal(birthday.openingMode, 'classic');
  assert.equal(birthday.openingVariant, 'gift_box_3tap');

  const flowers = createProjectFromTemplate('flowers-quick-florist');
  assert.equal(flowers.openingMode, 'classic');
  assert.equal(flowers.openingVariant, 'gift_box_3tap');

  const loveStory = createProjectFromTemplate('allinone-love-story');
  assert.equal(loveStory.openingMode, 'cinematic');
  assert.equal(loveStory.openingVariant, 'keepsake_book');
});

test('supports adding, reordering up/down, updating, and removing chapters', () => {
  let project = createProjectFromScratch();
  const firstId = project.chapters[0].id;

  project = addChapterToProject(project, 'bouquet');
  assert.equal(project.chapters.length, 1);

  project = addChapterToProject(project, 'letter');
  assert.equal(project.chapters.length, 2);
  const secondId = project.chapters[1].id;

  project = moveChapterInProject(project, secondId, 'up');
  assert.deepEqual(
    project.chapters.map((c) => c.id),
    [secondId, firstId]
  );

  project = updateLetterChapterInProject(project, firstId, {
    recipientName: 'Clara',
    paperStyle: 'burnt-edge',
    typewriter: true,
  });
  const updatedFirst = project.chapters.find((c) => c.id === firstId);
  assert.equal(updatedFirst?.type, 'letter');
  if (updatedFirst?.type === 'letter') {
    assert.equal(updatedFirst.data.recipientName, 'Clara');
    assert.equal(updatedFirst.data.paperStyle, 'burnt-edge');
  }

  project = removeChapterFromProject(project, secondId);
  assert.deepEqual(
    project.chapters.map((c) => c.id),
    [firstId]
  );
});

test('autosaves, duplicates, switches active draft, and deletes gifts cleanly in storage', () => {
  const storage = new MemoryStorage();
  const project = createProjectFromTemplate('letter-classic');
  saveDraftToStorage(project, storage);

  const restoredDraft = loadDraftFromStorage(storage);
  assert.ok(restoredDraft);
  assert.equal(restoredDraft.id, project.id);
  assert.equal(restoredDraft.openingVariant, 'embossed_seal');

  const loadedById = loadGiftByIdFromStorage(project.id, storage);
  assert.ok(loadedById);
  assert.equal(loadedById.title, 'Classic Wax-Sealed Letter');
  assert.equal(loadGiftByIdFromStorage('does-not-exist', storage), null);

  // Duplicate gift
  const copy = duplicateGiftInStorage(project.id, storage);
  assert.ok(copy);
  assert.notEqual(copy.id, project.id);
  assert.equal(copy.title, 'Classic Wax-Sealed Letter (Copy)');
  assert.equal(listSavedGiftsFromStorage(storage).length, 2);

  // Switch active draft
  const switched = setActiveDraftFromStorage(copy.id, storage);
  assert.equal(switched?.id, copy.id);
  assert.equal(loadDraftFromStorage(storage)?.id, copy.id);

  // Delete active copy -> removes both map entry and active draft
  const afterDelete = deleteGiftFromStorage(copy.id, storage);
  assert.equal(afterDelete.length, 1);
  assert.equal(afterDelete[0].id, project.id);
  assert.equal(loadDraftFromStorage(storage), null);

  // Recipient summary & relative timestamp helpers
  assert.equal(getRecipientSummary(project), 'My Favorite Person');
  const now = Date.parse('2026-06-01T12:00:00.000Z');
  assert.equal(formatRelativeEditedTime('2026-06-01T11:59:45.000Z', now), 'Edited just now');
  assert.equal(formatRelativeEditedTime('2026-06-01T11:55:00.000Z', now), 'Edited 5m ago');
  assert.equal(formatRelativeEditedTime('2026-06-01T09:00:00.000Z', now), 'Edited 3h ago');
  assert.equal(formatRelativeEditedTime('2026-05-30T12:00:00.000Z', now), 'Edited 2d ago');
});

test('Memory Universe in Polaroids locks as last chapter, requires photos, partitions cleanly, and migrates legacy pacing', () => {
  const pol = createPolaroidsChapter();
  pol.data = addPolaroidPhoto(pol.data, 'https://example.com/one.jpg', { caption: 'Us' });
  const letter = createLetterChapter();
  const bouquet = createBouquetChapter();

  let project = normalizeGiftProject({
    ...createProjectFromScratch(),
    chapters: [pol, letter, bouquet],
  });

  // Selecting memory_universe moves the Polaroids chapter to the very end
  project = updatePolaroidsChapterInProject(project, pol.id, (prev) => ({
    ...prev,
    layoutStyle: 'memory_universe',
  }));
  assert.equal(project.chapters[project.chapters.length - 1].id, pol.id);
  assert.equal(hasActiveMemoryUniverse(project), true);
  assert.equal(isMemoryUniversePolaroidsChapter(project.chapters[project.chapters.length - 1]), true);

  // Adding another chapter keeps Memory Universe locked at the end
  project = addChapterToProject(project, 'drawing');
  assert.equal(project.chapters[project.chapters.length - 1].id, pol.id);

  // Attempting to move or reorder Memory Universe away from last is blocked
  const movedUp = moveChapterInProject(project, pol.id, 'up');
  assert.equal(movedUp.chapters[movedUp.chapters.length - 1].id, pol.id);
  const reordered = reorderChaptersInProject(project, project.chapters.length - 1, 0);
  assert.equal(reordered.chapters[reordered.chapters.length - 1].id, pol.id);

  // Partitioning separates regular chapters from the final Memory Universe chapter
  const partitioned = partitionChaptersWithUniverse(project.chapters);
  assert.equal(partitioned.universeChapter?.id, pol.id);
  assert.equal(partitioned.regularChapters.some((c) => c.id === pol.id), false);

  // Removing all photos falls back from memory_universe to scrapbook automatically
  const clearedPol = updatePolaroidsChapterInProject(project, pol.id, (prev) => ({
    ...prev,
    photos: [],
  }));
  assert.equal(hasActiveMemoryUniverse(clearedPol), false);
  const updatedPol = clearedPol.chapters.find((c) => c.id === pol.id);
  assert.equal(updatedPol?.type, 'polaroids');
  if (updatedPol?.type === 'polaroids') {
    assert.equal(updatedPol.data.layoutStyle, 'scrapbook');
  }

  // Legacy pacing === 'memory_universe' migrates onto Polaroids layoutStyle + keepsake_stack
  const legacyPol = createPolaroidsChapter();
  legacyPol.data = addPolaroidPhoto(legacyPol.data, 'https://example.com/legacy.jpg');
  const legacyRaw = {
    ...createProjectFromScratch(),
    chapters: [legacyPol, createLetterChapter()],
    revealFlow: { pacing: 'memory_universe', transition: 'petal_drift' },
  } as unknown as GiftProject;
  const migrated = normalizeGiftProject(legacyRaw);
  assert.equal(migrated.revealFlow?.pacing, 'keepsake_stack');
  assert.equal(hasActiveMemoryUniverse(migrated), true);
  assert.equal(migrated.chapters[migrated.chapters.length - 1].id, legacyPol.id);
});
