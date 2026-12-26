import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STATUS_SAVED_LOCALLY_OFFLINE,
  STATUS_SIGN_IN_TO_SHARE,
  deleteGiftUnified,
  listAllGiftsUnified,
  loadGiftBySlug,
  mergeLocalAndCloudGifts,
  saveGiftToCloudOrLocal,
  type SupabaseGiftRow,
  type SupabaseGiftsClientLike,
} from '../lib/giftStorage';
import {
  cloneGiftAsNewDraft,
  createBouquetChapter,
  createPolaroidsChapter,
  createProjectFromScratch,
  isGiftExpired,
  isGiftFinalised,
  loadGiftByIdFromStorage,
  moveChapterInProject,
  saveDraftToStorage,
  type GiftProject,
} from './giftProject';
import {
  applyDashboardDeleteResult,
  buildMandatoryUnwrapSequence,
  canAdvanceUnwrapStep,
  canEditGiftInStudio,
  canExposeShareLink,
  resolveGiftPageViewState,
  resolveShareableGiftUrl,
  verifyGiftPasscode,
} from './giftBusinessRules';
import {
  mapPublishResultToSaveState,
  resolveStudioSaveStatusMeta,
} from './studioSaveStatus';
import { buildGiftSeoMeta } from './seo';
import { DEFAULT_GIFT_ENDING } from './scrapbookStationery';

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (key: string) => map.get(key) ?? null,
    key: (index: number) => Array.from(map.keys())[index] ?? null,
    removeItem: (key: string) => {
      map.delete(key);
    },
    setItem: (key: string, value: string) => {
      map.set(key, String(value));
    },
  };
}

// 1. Cloud-save failure & local fallback
test('Rule 1: Cloud-save failure persists draft to localStorage and surfaces retryable error state', async () => {
  const storage = createMemoryStorage();
  const draft = {
    ...createProjectFromScratch(),
    id: 'gift-offline-fallback',
    title: 'Saved Through Outage',
    status: 'draft' as const,
  };

  const failingClient: SupabaseGiftsClientLike = {
    from: () => ({
      upsert: async () => ({
        error: { message: '503 Service Unavailable — Supabase unreachable' },
      }),
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: null, error: null }),
        }),
      }),
    }),
  };

  const result = await saveGiftToCloudOrLocal(draft, {
    client: failingClient,
    storage,
    userId: 'user-owner-1',
  });

  // Draft was safely persisted in localStorage with zero data loss
  const persisted = loadGiftByIdFromStorage(draft.id, storage);
  assert.ok(persisted);
  assert.equal(persisted.title, 'Saved Through Outage');

  // Result indicates local fallback + network_error and maps to retryable studio UI state
  assert.equal(result.source, 'local');
  assert.equal(result.statusText, STATUS_SAVED_LOCALLY_OFFLINE);
  assert.equal(result.errorCode, 'network_error');

  const saveState = mapPublishResultToSaveState(result.source, result.errorCode);
  assert.equal(saveState, 'save_failed');
  const statusMeta = resolveStudioSaveStatusMeta(saveState, result.errorMessage);
  assert.equal(statusMeta.canRetry, true);
  assert.match(statusMeta.label, /retry/i);
});

// 2. Draft share blocking
test('Rule 2: Unpublished local or draft gifts cannot expose a live share link', () => {
  const draft = {
    ...createProjectFromScratch(),
    id: 'gift-private-draft',
    status: 'draft' as const,
  };

  assert.equal(canExposeShareLink(draft), false);
  assert.equal(resolveShareableGiftUrl(draft, 'https://adorelet.vercel.app'), null);

  const records = mergeLocalAndCloudGifts([draft], []);
  assert.equal(records.length, 1);
  assert.equal(records[0].lifecycleStatus, 'draft');
  assert.equal(records[0].isShared, false);

  // Only active finalised gifts expose a live share link
  const activeFinalised: GiftProject = {
    ...draft,
    status: 'finalised',
    finalisedAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
  };
  assert.equal(canExposeShareLink(activeFinalised), true);
  assert.equal(
    resolveShareableGiftUrl(activeFinalised, 'https://adorelet.vercel.app'),
    'https://adorelet.vercel.app/gift/gift-private-draft'
  );
});

// 3. Passcode lock check
test('Rule 3: Wrong passcodes remain locked and the exact passcode unlocks the gift', () => {
  // Incomplete entry stays idle/locked
  const partial = verifyGiftPasscode('14', '1402', 4);
  assert.equal(partial.unlocked, false);
  assert.equal(partial.status, 'idle');

  // Wrong 4-digit code stays locked with wrong feedback
  const wrong4 = verifyGiftPasscode('9999', '1402', 4);
  assert.equal(wrong4.unlocked, false);
  assert.equal(wrong4.status, 'wrong');

  // Exact 4-digit code unlocks
  const right4 = verifyGiftPasscode('1402', '1402', 4);
  assert.equal(right4.unlocked, true);
  assert.equal(right4.status, 'unlocking');

  // 6-digit passcodes enforce full 6-digit exact match
  assert.equal(verifyGiftPasscode('123455', '123456', 6).unlocked, false);
  assert.equal(verifyGiftPasscode('123456', '123456', 6).unlocked, true);
});

// 4. Finalised read-only lock & clean duplication
test('Rule 4: Finalised gifts block editing in Studio and duplicate into a fresh draft with a new ID and no published slug', () => {
  const finalised: GiftProject = {
    ...createProjectFromScratch(),
    id: 'gift-sealed-anniversary',
    title: 'Our First Year',
    status: 'finalised',
    finalisedAt: '2026-10-01T10:00:00.000Z',
    expiresAt: '2026-12-30T10:00:00.000Z',
    viewCount: 12,
    firstOpenedAt: '2026-10-02T14:00:00.000Z',
  };

  assert.equal(isGiftFinalised(finalised), true);
  assert.equal(canEditGiftInStudio(finalised), false);

  const duplicate = cloneGiftAsNewDraft(finalised);
  assert.equal(duplicate.status, 'draft');
  assert.equal(isGiftFinalised(duplicate), false);
  assert.equal(canEditGiftInStudio(duplicate), true);
  assert.notEqual(duplicate.id, finalised.id);
  assert.equal(duplicate.finalisedAt, undefined);
  assert.equal(duplicate.expiresAt, undefined);
  assert.equal(duplicate.viewCount, undefined);
  assert.equal(duplicate.firstOpenedAt, undefined);
  assert.equal(resolveShareableGiftUrl(duplicate), null);
});

// 5. Ownership isolation
test('Rule 5: Unauthenticated publish/delete are blocked and cloud queries strictly scope to user_id', async () => {
  const storage = createMemoryStorage();
  const gift = {
    ...createProjectFromScratch(),
    id: 'gift-owner-scoped',
    title: 'Private Keepsake',
    status: 'finalised' as const,
  };
  saveDraftToStorage(gift, storage);

  const recordedFilters: Array<{ op: string; column: string; value: string }> = [];
  let upsertCalled = false;

  const trackedClient: SupabaseGiftsClientLike = {
    from: () => ({
      upsert: async () => {
        upsertCalled = true;
        return { error: null };
      },
      select: () => ({
        eq: (column: string, value: string) => {
          recordedFilters.push({ op: 'select', column, value });
          return {
            order: async () => ({
              data: [
                {
                  slug: gift.id,
                  title: gift.title,
                  recipient_name: 'Sam',
                  payload: gift,
                  updated_at: gift.updatedAt,
                  user_id: 'user-alice',
                  status: 'finalised',
                },
                {
                  slug: 'gift-belonging-to-bob',
                  title: 'Bob Private Gift',
                  recipient_name: 'Bob',
                  payload: { ...gift, id: 'gift-belonging-to-bob' },
                  updated_at: gift.updatedAt,
                  user_id: 'user-bob',
                  status: 'finalised',
                },
              ],
              error: null,
            }),
          };
        },
      }),
      delete: () => ({
        eq: (col1: string, val1: string) => {
          recordedFilters.push({ op: 'delete', column: col1, value: val1 });
          const promise = Promise.resolve({ error: null }) as Promise<{
            error: { message?: string } | null;
          }> & {
            eq: (
              col2: string,
              val2: string
            ) => Promise<{ error: { message?: string } | null }>;
          };
          promise.eq = async (col2: string, val2: string) => {
            recordedFilters.push({ op: 'delete', column: col2, value: val2 });
            return { error: null };
          };
          return promise;
        },
      }),
    }),
  };

  // Unauthenticated cloud publish is blocked before calling Supabase upsert
  const unauthPublish = await saveGiftToCloudOrLocal(gift, {
    client: trackedClient,
    storage,
    userId: null,
    requireAuth: true,
  });
  assert.equal(upsertCalled, false);
  assert.equal(unauthPublish.source, 'local');
  assert.equal(unauthPublish.errorCode, 'rls_auth_required');
  assert.equal(unauthPublish.statusText, STATUS_SIGN_IN_TO_SHARE);

  // Unauthenticated cloud delete is blocked
  const unauthDelete = await deleteGiftUnified(gift.id, {
    client: trackedClient,
    storage,
    userId: null,
    isCloudBacked: true,
  });
  assert.equal(unauthDelete.ok, false);
  assert.equal(unauthDelete.deletedCloud, false);
  assert.equal(unauthDelete.deletedLocal, false);

  // Authenticated list query strictly scopes to user_id and drops other users' rows
  const listed = await listAllGiftsUnified({
    client: trackedClient,
    storage,
    userId: 'user-alice',
  });
  assert.ok(
    recordedFilters.some(
      (f) => f.op === 'select' && f.column === 'user_id' && f.value === 'user-alice'
    )
  );
  assert.equal(
    listed.items.some((item) => item.slug === 'gift-belonging-to-bob'),
    false
  );

  // Authenticated delete query strictly scopes to BOTH slug and user_id
  const authDelete = await deleteGiftUnified(gift.id, {
    client: trackedClient,
    storage,
    userId: 'user-alice',
    isCloudBacked: true,
  });
  assert.equal(authDelete.ok, true);
  assert.ok(
    recordedFilters.some(
      (f) => f.op === 'delete' && f.column === 'slug' && f.value === gift.id
    )
  );
  assert.ok(
    recordedFilters.some(
      (f) => f.op === 'delete' && f.column === 'user_id' && f.value === 'user-alice'
    )
  );
});

// 6. 90-day expiry enforcement
test('Rule 6: Gifts with expires_at in the past route to the Expired Gift screen instead of unwrapping', async () => {
  const nowMs = Date.parse('2026-12-15T12:00:00.000Z');
  const expiredAt = '2026-12-10T12:00:00.000Z';
  const expiredGift: GiftProject = {
    ...createProjectFromScratch(),
    id: 'gift-expired-90d',
    title: 'Autumn Postcard',
    status: 'finalised',
    finalisedAt: '2026-09-11T12:00:00.000Z',
    expiresAt: expiredAt,
  };

  const cloudRow: SupabaseGiftRow = {
    slug: expiredGift.id,
    title: expiredGift.title,
    recipient_name: 'Maya',
    payload: expiredGift,
    updated_at: expiredGift.updatedAt,
    status: 'finalised',
    finalised_at: expiredGift.finalisedAt,
    expires_at: expiredAt,
  };

  const client: SupabaseGiftsClientLike = {
    from: () => ({
      upsert: async () => ({ error: null }),
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: cloudRow, error: null }),
        }),
      }),
    }),
  };

  const loaded = await loadGiftBySlug(expiredGift.id, {
    client,
    storage: createMemoryStorage(),
  });

  assert.ok(loaded.project);
  assert.equal(isGiftExpired(loaded.project, nowMs), true);
  assert.equal(loaded.isExpired, true);

  // GiftPage view state resolves to 'expired' rather than 'experience'
  const viewState = resolveGiftPageViewState({
    loading: false,
    project: loaded.project,
    isExpired: Boolean(loaded.isExpired),
    nowMs,
  });
  assert.equal(viewState, 'expired');
  assert.equal(canExposeShareLink(loaded.project, nowMs), false);

  const seo = buildGiftSeoMeta(loaded.project, { isExpired: true });
  assert.equal(seo.title, 'Expired Keepsake — Adorelet');
  assert.equal(seo.robots, 'noindex, nofollow');
});

// 7. Safe deletion failure handling
test('Rule 7: If Supabase deletion fails, the gift remains in localStorage and Dashboard with an error message', async () => {
  const storage = createMemoryStorage();
  const gift: GiftProject = {
    ...createProjectFromScratch(),
    id: 'gift-delete-fail',
    title: 'Keepsake To Keep Safe',
    status: 'finalised',
    finalisedAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 80 * 24 * 60 * 60 * 1000).toISOString(),
  };
  saveDraftToStorage(gift, storage);

  const failingDeleteClient: SupabaseGiftsClientLike = {
    from: () => ({
      upsert: async () => ({ error: null }),
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: null, error: null }),
        }),
      }),
      delete: () => ({
        eq: () => {
          const promise = Promise.resolve({
            error: { message: 'Row-level security rejected delete' },
          }) as Promise<{ error: { message?: string } | null }> & {
            eq: () => Promise<{ error: { message?: string } | null }>;
          };
          promise.eq = async () => ({
            error: { message: 'Row-level security rejected delete' },
          });
          return promise;
        },
      }),
    }),
  };

  const initialRecords = mergeLocalAndCloudGifts([gift], []);
  const deleteResult = await deleteGiftUnified(gift.id, {
    client: failingDeleteClient,
    storage,
    userId: 'user-owner-1',
    isCloudBacked: true,
  });

  assert.equal(deleteResult.ok, false);
  assert.equal(deleteResult.deletedCloud, false);
  assert.equal(deleteResult.deletedLocal, false);
  assert.match(deleteResult.errorMessage ?? '', /rejected delete/i);

  // Local storage still preserves the gift
  assert.ok(loadGiftByIdFromStorage(gift.id, storage));

  // Dashboard list keeps the gift card visible and surfaces the error message
  const nextDashboard = applyDashboardDeleteResult(
    initialRecords,
    gift.id,
    deleteResult
  );
  assert.equal(nextDashboard.records.length, 1);
  assert.equal(nextDashboard.records[0].slug, gift.id);
  assert.match(nextDashboard.errorMessage ?? '', /rejected delete/i);
});

// 8. Mandatory recipient unwrapping sequence
test('Rule 8: Recipients follow Popup -> Lock -> Curtain Intro -> Chapters -> Locked Final Memory Universe -> Closing Card and cannot skip to Closing Card', () => {
  const base = createProjectFromScratch();
  const bouquet = createBouquetChapter();
  const universe = createPolaroidsChapter({
    layoutStyle: 'memory_universe',
    photos: [
      {
        id: 'star-photo-1',
        imageUrl: 'https://res.cloudinary.com/demo/image/upload/v1/star-1.jpg',
        caption: 'Stargazing',
        date: '2026-08-24',
        tiltDeg: 0,
        washiTone: 'gold',
        uploadMode: 'cloudinary',
        frameStyle: 'classic_polaroid',
        crop: { posX: 50, posY: 50, scale: 1 },
      },
    ],
  });

  let project: GiftProject = {
    ...base,
    yesNoGate: {
      enabled: true,
      question: 'Are you ready for a surprise?',
      noReaction: 'Come on, peek inside!',
      mascot: 'bear',
    },
    lock: {
      enabled: true,
      code: '2408',
      hint: 'Our anniversary',
      length: 4,
      placement: 'before_open',
    },
    openingEffect: 'flowers',
    ending: {
      ...DEFAULT_GIFT_ENDING,
      enabled: true,
    },
    chapters: [universe, base.chapters[0], bouquet],
  };

  // Attempting to reorder Memory Universe earlier keeps it locked last after regular chapters
  project = moveChapterInProject(project, universe.id, 'up');

  const sequence = buildMandatoryUnwrapSequence(project);
  assert.deepEqual(sequence, [
    'yesno',
    'locked',
    'curtain_opening',
    'chapters',
    'universe',
    'ending',
  ]);

  // Cannot skip directly to Closing Card from any earlier step
  assert.equal(canAdvanceUnwrapStep(sequence, 'yesno', 'ending'), false);
  assert.equal(canAdvanceUnwrapStep(sequence, 'locked', 'ending'), false);
  assert.equal(canAdvanceUnwrapStep(sequence, 'curtain_opening', 'ending'), false);
  assert.equal(canAdvanceUnwrapStep(sequence, 'chapters', 'ending'), false);

  // Cannot skip Lock from Popup
  assert.equal(canAdvanceUnwrapStep(sequence, 'yesno', 'curtain_opening'), false);

  // Must advance step-by-step in exact order
  assert.equal(canAdvanceUnwrapStep(sequence, 'yesno', 'locked'), true);
  assert.equal(canAdvanceUnwrapStep(sequence, 'locked', 'curtain_opening'), true);
  assert.equal(canAdvanceUnwrapStep(sequence, 'curtain_opening', 'chapters'), true);
  assert.equal(canAdvanceUnwrapStep(sequence, 'chapters', 'universe'), true);
  assert.equal(canAdvanceUnwrapStep(sequence, 'universe', 'ending'), true);
});
