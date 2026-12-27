import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STATUS_FINALISED_READ_ONLY,
  STATUS_SAVED_LOCALLY_NO_KEYS,
  STATUS_SAVED_LOCALLY_OFFLINE,
  STATUS_SAVED_TO_CLOUD,
  STATUS_SIGN_IN_TO_SHARE,
  buildGiftSupabaseRow,
  deleteGiftUnified,
  extractAllCloudinaryPublicIds,
  listAllGiftsUnified,
  loadGiftBySlug,
  mergeLocalAndCloudGifts,
  prepareGiftPayloadForCloud,
  saveGiftToCloudOrLocal,
  type SupabaseGiftRow,
  type SupabaseGiftsClientLike,
} from './giftStorage';
import {
  GIFT_EXPIRY_DAYS,
  cloneGiftAsNewDraft,
  computeGiftExpiryIso,
  createBouquetChapter,
  createDrawingChapter,
  createPolaroidsChapter,
  createProjectFromScratch,
  isGiftExpired,
  isGiftFinalised,
  loadGiftByIdFromStorage,
  saveDraftToStorage,
  type GiftProject,
} from '../utils/giftProject';
import { DEFAULT_PHOTO_CROP } from '../utils/chaptersMedia';

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, String(value));
    },
  };
}

function createMockSupabaseClient(options: {
  initialRows?: SupabaseGiftRow[];
  failUpsert?: boolean;
  failSelect?: boolean;
} = {}): {
  client: SupabaseGiftsClientLike;
  rows: Map<string, SupabaseGiftRow>;
} {
  const rows = new Map<string, SupabaseGiftRow>();
  for (const r of options.initialRows ?? []) {
    rows.set(r.slug, r);
  }

  const client: SupabaseGiftsClientLike = {
    from(table: string) {
      assert.equal(table, 'gifts');
      return {
        async upsert(row: SupabaseGiftRow) {
          if (options.failUpsert) {
            return { error: { message: 'Simulated network timeout' } };
          }
          rows.set(row.slug, row);
          return { error: null };
        },
        select() {
          return {
            eq(column: string, value: string) {
              return {
                async single() {
                  assert.equal(column, 'slug');
                  if (options.failSelect) {
                    return {
                      data: null,
                      error: { message: 'Simulated select error' },
                    };
                  }
                  const found = rows.get(value) ?? null;
                  if (!found) {
                    return {
                      data: null,
                      error: { code: 'PGRST116', message: '0 rows' },
                    };
                  }
                  return { data: found, error: null };
                },
                async maybeSingle() {
                  assert.equal(column, 'slug');
                  if (options.failSelect) {
                    return {
                      data: null,
                      error: { message: 'Simulated select error' },
                    };
                  }
                  return {
                    data: rows.get(value) ?? null,
                    error: null,
                  };
                },
                async order() {
                  assert.equal(column, 'user_id');
                  if (options.failSelect) {
                    return {
                      data: null,
                      error: { message: 'Simulated order query error' },
                    };
                  }
                  return {
                    data: Array.from(rows.values()).filter(
                      (r) => r.user_id === value
                    ),
                    error: null,
                  };
                },
              };
            },
          };
        },
        delete() {
          return {
            async eq(column: string, value: string) {
              assert.equal(column, 'slug');
              rows.delete(value);
              return { error: null };
            },
          };
        },
      };
    },
  };

  return { client, rows };
}

test('prepareGiftPayloadForCloud preserves full GiftProject state and strips temp base64 when Cloudinary URL exists', () => {
  const base = createProjectFromScratch();
  const bouquet = createBouquetChapter({ wrapStyle: 'muted_sage' });
  const polaroids = createPolaroidsChapter({
    layoutStyle: 'gallery_wall',
    photos: [
      {
        id: 'p1',
        imageUrl: 'https://res.cloudinary.com/demo/image/upload/v1/sample.webp',
        caption: 'Paris morning',
        date: 'May 12',
        tiltDeg: -2,
        washiTone: 'rose',
        uploadMode: 'cloudinary',
        frameStyle: 'heirloom_gold',
        crop: { posX: 35, posY: 65, scale: 1.75 },
        // @ts-expect-error simulating stale temp base64 property
        localDataUrl: 'data:image/webp;base64,HUGETEMPSTRING',
      },
    ],
  });
  const drawing = createDrawingChapter({
    imageUrl: 'https://res.cloudinary.com/demo/image/upload/v1/sketch.webp',
    uploadMode: 'cloudinary',
    strokes: [
      {
        kind: 'stroke',
        tool: 'pen',
        color: '#2C2627',
        size: 4,
        points: [
          { x: 0.1, y: 0.2 },
          { x: 0.5, y: 0.6 },
        ],
      },
    ],
  });

  const fullProject: GiftProject = {
    ...base,
    title: 'Anniversary Keepsake',
    openingVariant: 'gift_box_3tap',
    mood: 'cozy',
    chapters: [...base.chapters, bouquet, polaroids, drawing],
  };

  const cleaned = prepareGiftPayloadForCloud(fullProject);
  const polCh = cleaned.chapters.find((c) => c.type === 'polaroids');
  const bqCh = cleaned.chapters.find((c) => c.type === 'bouquet');
  const drCh = cleaned.chapters.find((c) => c.type === 'drawing');

  assert.ok(polCh && polCh.type === 'polaroids');
  assert.equal(polCh.data.photos[0].frameStyle, 'heirloom_gold');
  assert.deepEqual(polCh.data.photos[0].crop, { posX: 35, posY: 65, scale: 1.75 });
  assert.equal('localDataUrl' in polCh.data.photos[0], false);

  assert.ok(bqCh && bqCh.type === 'bouquet');
  assert.equal(bqCh.data.wrapStyle, 'muted_sage');

  assert.ok(drCh && drCh.type === 'drawing');
  assert.equal(drCh.data.strokes?.length, 1);

  const row = buildGiftSupabaseRow(fullProject, '2026-12-13T00:00:00.000Z');
  assert.equal(row.slug, fullProject.id);
  assert.equal(row.title, 'Anniversary Keepsake');
  assert.equal(row.recipient_name, 'Someone Special');
  assert.equal(row.updated_at, '2026-12-13T00:00:00.000Z');
});

test('saveGiftToCloudOrLocal upserts to Supabase by slug, supports re-saving edits, and falls back gracefully without keys or network', async () => {
  const storage = createMemoryStorage();
  const project = createProjectFromScratch();
  project.title = 'First Draft';

  // 1. Missing Supabase keys -> graceful localStorage fallback
  const localOnly = await saveGiftToCloudOrLocal(project, {
    client: null,
    storage,
  });
  assert.equal(localOnly.source, 'local');
  assert.equal(localOnly.statusText, STATUS_SAVED_LOCALLY_NO_KEYS);

  // 2. Cloud save succeeds and re-saving edits updates the exact same slug
  const { client, rows } = createMockSupabaseClient();
  const cloud1 = await saveGiftToCloudOrLocal(project, { client, storage });
  assert.equal(cloud1.source, 'cloud');
  assert.equal(cloud1.statusText, STATUS_SAVED_TO_CLOUD);
  assert.equal(rows.size, 1);
  assert.equal(rows.get(project.id)?.title, 'First Draft');

  const edited = { ...project, title: 'Updated Keepsake Title' };
  const cloud2 = await saveGiftToCloudOrLocal(edited, { client, storage });
  assert.equal(cloud2.source, 'cloud');
  assert.equal(cloud2.slug, project.id);
  assert.equal(rows.size, 1);
  assert.equal(rows.get(project.id)?.title, 'Updated Keepsake Title');

  // 3. Network failure falls back gracefully to localStorage without throwing
  const { client: failingClient } = createMockSupabaseClient({ failUpsert: true });
  const offlineRes = await saveGiftToCloudOrLocal(edited, {
    client: failingClient,
    storage,
  });
  assert.equal(offlineRes.source, 'local');
  assert.equal(offlineRes.statusText, STATUS_SAVED_LOCALLY_OFFLINE);
  assert.ok(offlineRes.errorMessage);
});

test('loadGiftBySlug resolves Supabase cloud with normalization, then localStorage fallback', async () => {
  const storage = createMemoryStorage();

  // 1. Remote Supabase gift (finalised) loads and normalizes legacy photos missing crop/frameStyle
  const legacyProject = createProjectFromScratch();
  legacyProject.id = 'gift-cloud-slug-1';
  legacyProject.status = 'finalised';
  legacyProject.chapters.push({
    id: 'ch-pol-legacy',
    type: 'polaroids',
    data: {
      photos: [
        {
          id: 'old-photo',
          imageUrl: 'https://res.cloudinary.com/demo/image/upload/v1/old.webp',
          caption: 'Summer',
          date: '2023',
          tiltDeg: -3,
          washiTone: 'gold',
        },
      ],
      locket: { enabled: false, photoUrl: '', engraving: 'Always' },
    },
  });

  // Unpublished cloud draft must be blocked on public /gift/:id loads
  const cloudDraft = createProjectFromScratch();
  cloudDraft.id = 'gift-cloud-draft-secret';
  cloudDraft.status = 'draft';

  const { client } = createMockSupabaseClient({
    initialRows: [buildGiftSupabaseRow(legacyProject), buildGiftSupabaseRow(cloudDraft)],
  });

  const cloudLoad = await loadGiftBySlug('gift-cloud-slug-1', {
    client,
    storage,
  });
  assert.equal(cloudLoad.source, 'cloud');
  assert.ok(cloudLoad.project);
  const loadedPol = cloudLoad.project.chapters.find((c) => c.type === 'polaroids');
  assert.ok(loadedPol && loadedPol.type === 'polaroids');
  assert.equal(loadedPol.data.photos[0].frameStyle, 'classic_polaroid');
  assert.deepEqual(loadedPol.data.photos[0].crop, DEFAULT_PHOTO_CROP);

  // 2. Cloud draft is blocked publicly (returns unpublished: true), allowed only with allowDraft: true
  const blockedCloudDraft = await loadGiftBySlug('gift-cloud-draft-secret', {
    client,
    storage,
  });
  assert.equal(blockedCloudDraft.source, 'none');
  assert.equal(blockedCloudDraft.project, null);
  assert.equal(blockedCloudDraft.unpublished, true);

  const allowedCloudDraft = await loadGiftBySlug('gift-cloud-draft-secret', {
    client,
    storage,
    allowDraft: true,
  });
  assert.equal(allowedCloudDraft.source, 'cloud');
  assert.equal(allowedCloudDraft.project?.id, 'gift-cloud-draft-secret');

  // 3. Falls back to localStorage for finalised gifts when remote slug is absent
  const localOnlyProject = createProjectFromScratch();
  localOnlyProject.id = 'gift-local-only-2';
  localOnlyProject.status = 'finalised';
  await saveGiftToCloudOrLocal(localOnlyProject, { client: null, storage });

  const localLoad = await loadGiftBySlug('gift-local-only-2', {
    client,
    storage,
  });
  assert.equal(localLoad.source, 'local');
  assert.equal(localLoad.project?.id, 'gift-local-only-2');

  // 3b. Unpublished localStorage draft is strictly blocked on public /gift/:id loads
  const localDraftOnly = createProjectFromScratch();
  localDraftOnly.id = 'gift-local-draft-blocked';
  localDraftOnly.status = 'draft';
  await saveGiftToCloudOrLocal(localDraftOnly, { client: null, storage });

  const blockedLocalDraft = await loadGiftBySlug('gift-local-draft-blocked', {
    client,
    storage,
  });
  assert.equal(blockedLocalDraft.source, 'none');
  assert.equal(blockedLocalDraft.project, null);
  assert.equal(blockedLocalDraft.unpublished, true);

  // 4. Unknown slug returns source: 'none'
  const missingLoad = await loadGiftBySlug('does-not-exist-999', {
    client,
    storage,
  });
  assert.equal(missingLoad.source, 'none');
  assert.equal(missingLoad.project, null);
  assert.equal(missingLoad.unpublished, undefined);
});

test('listAllGiftsUnified strictly isolates by user_id, never queries Supabase for guests, and deletes cleanly', async () => {
  const storage = createMemoryStorage();

  const localDraft = createProjectFromScratch();
  localDraft.id = 'gift-local-draft';
  localDraft.title = 'Local Work In Progress';
  localDraft.status = 'draft';
  localDraft.updatedAt = '2026-12-10T10:00:00.000Z';

  const sharedOlderLocal = createProjectFromScratch();
  sharedOlderLocal.id = 'gift-shared-slug';
  sharedOlderLocal.title = 'Old Local Version';
  sharedOlderLocal.status = 'draft';
  sharedOlderLocal.updatedAt = '2026-12-11T10:00:00.000Z';

  await saveGiftToCloudOrLocal(localDraft, { client: null, storage });
  await saveGiftToCloudOrLocal(sharedOlderLocal, { client: null, storage });

  const sharedNewerCloud: GiftProject = {
    ...sharedOlderLocal,
    title: 'Fresh Cloud Version',
    status: 'published',
    updatedAt: '2026-12-12T15:00:00.000Z',
  };

  const cloudOnlyGift = createProjectFromScratch();
  cloudOnlyGift.id = 'gift-cloud-only';
  cloudOnlyGift.title = 'Alice Other Device Gift';
  cloudOnlyGift.status = 'published';
  cloudOnlyGift.updatedAt = '2026-12-13T09:00:00.000Z';

  const strangerGift = createProjectFromScratch();
  strangerGift.id = 'gift-stranger-bob';
  strangerGift.title = 'Bob Private Gift';
  strangerGift.status = 'published';
  strangerGift.updatedAt = '2026-12-13T11:00:00.000Z';

  const anonymousCloudGift = createProjectFromScratch();
  anonymousCloudGift.id = 'gift-anon-null';
  anonymousCloudGift.title = 'Anonymous Cloud Gift';
  anonymousCloudGift.status = 'published';
  anonymousCloudGift.updatedAt = '2026-12-13T12:00:00.000Z';

  const { client, rows } = createMockSupabaseClient({
    initialRows: [
      buildGiftSupabaseRow(sharedNewerCloud, sharedNewerCloud.updatedAt, 'user-alice'),
      buildGiftSupabaseRow(cloudOnlyGift, cloudOnlyGift.updatedAt, 'user-alice'),
      buildGiftSupabaseRow(strangerGift, strangerGift.updatedAt, 'user-bob'),
      buildGiftSupabaseRow(anonymousCloudGift, anonymousCloudGift.updatedAt, null),
    ],
  });

  // 1. Guest (no userId) must NEVER query Supabase and only see own localStorage drafts
  const guestResult = await listAllGiftsUnified({ client, storage, userId: null });
  assert.equal(guestResult.cloudSynced, false);
  assert.deepEqual(
    guestResult.items.map((i) => i.slug),
    ['gift-shared-slug', 'gift-local-draft']
  );

  // 2. Signed-in user-alice sees ONLY her own cloud gifts + local drafts, NEVER Bob's or null user_id rows
  const unified = await listAllGiftsUnified({ client, storage, userId: 'user-alice' });
  assert.equal(unified.cloudSynced, true);
  assert.equal(unified.items.length, 3);
  assert.deepEqual(
    unified.items.map((item) => item.slug),
    ['gift-cloud-only', 'gift-shared-slug', 'gift-local-draft']
  );
  assert.equal(
    unified.items.some((i) => i.slug === 'gift-stranger-bob' || i.slug === 'gift-anon-null'),
    false
  );

  // Deduplicated slug uses newer cloud title & is marked Shared
  const mergedItem = unified.items.find((i) => i.slug === 'gift-shared-slug');
  assert.ok(mergedItem);
  assert.equal(mergedItem.project.title, 'Fresh Cloud Version');
  assert.equal(mergedItem.isShared, true);
  assert.equal(mergedItem.storageOrigin, 'both');

  const draftItem = unified.items.find((i) => i.slug === 'gift-local-draft');
  assert.ok(draftItem);
  assert.equal(draftItem.isShared, false);
  assert.equal(draftItem.storageOrigin, 'local');

  // Direct merge helper also tolerates empty cloud array
  const localOnlyMerged = mergeLocalAndCloudGifts([localDraft], []);
  assert.equal(localOnlyMerged.length, 1);

  // Unified delete removes from both localStorage and Supabase (with owner userId)
  const delRes = await deleteGiftUnified('gift-shared-slug', {
    client,
    storage,
    userId: 'user-alice',
    isCloudBacked: true,
  });
  assert.equal(delRes.ok, true);
  assert.equal(delRes.deletedLocal, true);
  assert.equal(delRes.deletedCloud, true);
  assert.equal(rows.has('gift-shared-slug'), false);

  const afterDelete = await listAllGiftsUnified({ client, storage, userId: 'user-alice' });
  assert.deepEqual(
    afterDelete.items.map((item) => item.slug),
    ['gift-cloud-only', 'gift-local-draft']
  );
});

test('saveGiftToCloudOrLocal attaches user_id and gracefully retries if remote table lacks user_id column', async () => {
  const storage = createMemoryStorage();
  const project = createProjectFromScratch();
  project.id = 'gift-user-sync-1';

  const capturedRows: SupabaseGiftRow[] = [];
  let attempt = 0;

  const legacyClient: SupabaseGiftsClientLike = {
    from: () => ({
      upsert: async (row) => {
        attempt += 1;
        capturedRows.push(row);
        if (attempt === 1 && 'user_id' in row) {
          return {
            error: {
              message: 'Could not find the user_id column of gifts in the schema cache',
            },
          };
        }
        return { error: null };
      },
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: null, error: null }),
        }),
      }),
    }),
  };

  const res = await saveGiftToCloudOrLocal(project, {
    client: legacyClient,
    storage,
    userId: 'user-abc-123',
  });

  assert.equal(res.source, 'cloud');
  assert.equal(attempt, 2);
  assert.equal(capturedRows[0].user_id, 'user-abc-123');
  assert.equal('user_id' in capturedRows[1], false);
});

test('buildGiftSupabaseRow sets finalised status, 90-day expires_at, and deduplicated media_public_ids', () => {
  const base = createProjectFromScratch();
  const polaroids = createPolaroidsChapter({
    photos: [
      {
        id: 'p1',
        imageUrl: 'https://res.cloudinary.com/demo/image/upload/v1/dearly/pic-1.webp',
        caption: 'First',
        date: 'May',
        tiltDeg: 0,
        washiTone: 'rose',
        frameStyle: 'classic_polaroid',
        crop: DEFAULT_PHOTO_CROP,
      },
    ],
    locket: {
      enabled: true,
      photoUrl: 'https://res.cloudinary.com/demo/image/upload/v2/dearly/locket-1.jpg',
      engraving: 'Always',
    },
  });
  const drawing = createDrawingChapter({
    imageUrl: 'https://res.cloudinary.com/demo/image/upload/v3/dearly/sketch-1.webp',
  });

  const draftProject: GiftProject = {
    ...base,
    id: 'gift-lifecycle-1',
    status: 'draft',
    lock: {
      ...base.lock,
      photoUrl: 'https://res.cloudinary.com/demo/image/upload/v4/dearly/lock-face.webp',
    },
    chapters: [...base.chapters, polaroids, drawing],
  };

  // Draft row has status='draft' and null finalised_at / expires_at
  const draftRow = buildGiftSupabaseRow(draftProject, '2026-12-15T12:00:00.000Z', 'user-1');
  assert.equal(draftRow.status, 'draft');
  assert.equal(draftRow.finalised_at, null);
  assert.equal(draftRow.expires_at, null);
  assert.deepEqual(
    draftRow.media_public_ids?.slice().sort(),
    ['dearly/lock-face', 'dearly/locket-1', 'dearly/pic-1', 'dearly/sketch-1']
  );

  // Finalised row sets status='finalised', finalised_at, and 90-day expires_at
  const finalisedProject: GiftProject = {
    ...draftProject,
    status: 'finalised',
  };
  const nowIso = '2026-12-15T12:00:00.000Z';
  const finalisedRow = buildGiftSupabaseRow(finalisedProject, nowIso, 'user-1');
  assert.equal(finalisedRow.status, 'finalised');
  assert.equal(finalisedRow.finalised_at, nowIso);
  assert.equal(
    finalisedRow.expires_at,
    computeGiftExpiryIso(nowIso, GIFT_EXPIRY_DAYS)
  );
  assert.equal(extractAllCloudinaryPublicIds(finalisedRow.payload).length, 4);

  // Duplicating a finalised gift produces a fresh editable draft with cleared expiry
  const copy = cloneGiftAsNewDraft(finalisedRow.payload, '2026-12-16T00:00:00.000Z');
  assert.notEqual(copy.id, finalisedRow.slug);
  assert.equal(copy.status, 'draft');
  assert.equal(isGiftFinalised(copy), false);
  assert.equal(copy.finalisedAt, undefined);
  assert.equal(copy.expiresAt, undefined);
});

test('loadGiftBySlug and mergeLocalAndCloudGifts hydrate finalised/expired statuses and respect read-only cloud snapshots', async () => {
  const storage = createMemoryStorage();
  const nowMs = Date.parse('2026-12-15T12:00:00.000Z');

  const expiredProject = createProjectFromScratch();
  expiredProject.id = 'gift-expired-1';
  expiredProject.title = 'Autumn Letter';
  expiredProject.status = 'finalised';
  expiredProject.finalisedAt = '2026-08-01T00:00:00.000Z';
  expiredProject.expiresAt = '2026-10-30T00:00:00.000Z';

  const activeProject = createProjectFromScratch();
  activeProject.id = 'gift-active-1';
  activeProject.title = 'Winter Keepsake';
  activeProject.status = 'finalised';
  activeProject.finalisedAt = '2026-12-10T00:00:00.000Z';
  activeProject.expiresAt = '2027-03-10T00:00:00.000Z';

  const expiredRow = buildGiftSupabaseRow(expiredProject, '2026-08-01T00:00:00.000Z', 'user-1');
  const activeRow = buildGiftSupabaseRow(activeProject, '2026-12-10T00:00:00.000Z', 'user-1');

  const { client } = createMockSupabaseClient({
    initialRows: [expiredRow, activeRow],
  });

  const loadedExpired = await loadGiftBySlug('gift-expired-1', { client, storage });
  assert.equal(loadedExpired.source, 'cloud');
  assert.equal(loadedExpired.isExpired, true);
  assert.equal(isGiftExpired(loadedExpired.project, nowMs), true);

  const loadedActive = await loadGiftBySlug('gift-active-1', { client, storage });
  assert.equal(loadedActive.source, 'cloud');
  assert.equal(loadedActive.isExpired, false);
  assert.equal(loadedActive.project?.status, 'finalised');

  // Local newer draft with same slug must NOT override an already-finalised cloud row
  const staleLocalEdit: GiftProject = {
    ...activeProject,
    status: 'draft',
    title: 'Attempted Local Edit',
    updatedAt: '2026-12-15T11:00:00.000Z',
  };
  const merged = mergeLocalAndCloudGifts(
    [staleLocalEdit],
    [activeRow, expiredRow],
    nowMs
  );
  const activeMerged = merged.find((r) => r.slug === 'gift-active-1');
  const expiredMerged = merged.find((r) => r.slug === 'gift-expired-1');

  assert.equal(activeMerged?.lifecycleStatus, 'finalised');
  assert.equal(activeMerged?.project.title, 'Winter Keepsake');
  assert.equal(expiredMerged?.lifecycleStatus, 'expired');
});

test('saveGiftToCloudOrLocal classifies RLS read-only & auth violations cleanly and retries if lifecycle columns are missing', async () => {
  const storage = createMemoryStorage();
  const project = createProjectFromScratch();
  project.id = 'gift-rls-1';
  project.status = 'finalised';

  // 1. Guest RLS violation -> rls_auth_required
  const rlsClient: SupabaseGiftsClientLike = {
    from: () => ({
      upsert: async () => ({
        error: {
          message: 'new row violates row-level security policy for table "gifts"',
        },
      }),
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: null, error: null }),
        }),
      }),
    }),
  };

  const guestRes = await saveGiftToCloudOrLocal(project, {
    client: rlsClient,
    storage,
    userId: null,
  });
  assert.equal(guestRes.source, 'local');
  assert.equal(guestRes.errorCode, 'rls_auth_required');
  assert.equal(guestRes.statusText, STATUS_SIGN_IN_TO_SHARE);

  // 2. Signed-in user attempting to overwrite a finalised row -> rls_finalised_read_only
  const finalisedRes = await saveGiftToCloudOrLocal(project, {
    client: rlsClient,
    storage,
    userId: 'user-owner-1',
  });
  assert.equal(finalisedRes.source, 'local');
  assert.equal(finalisedRes.errorCode, 'rls_finalised_read_only');
  assert.equal(finalisedRes.statusText, STATUS_FINALISED_READ_ONLY);

  // 3. Remote schema missing lifecycle columns retries cleanly without them
  let attempts = 0;
  const captured: SupabaseGiftRow[] = [];
  const legacyLifecycleClient: SupabaseGiftsClientLike = {
    from: () => ({
      upsert: async (row) => {
        attempts += 1;
        captured.push(row);
        if (attempts === 1 && 'media_public_ids' in row) {
          return {
            error: {
              message: "Could not find the 'media_public_ids' column of 'gifts' in the schema cache",
            },
          };
        }
        return { error: null };
      },
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: null, error: null }),
        }),
      }),
    }),
  };

  const retryRes = await saveGiftToCloudOrLocal(project, {
    client: legacyLifecycleClient,
    storage,
    userId: 'user-owner-1',
  });
  assert.equal(retryRes.source, 'cloud');
  assert.equal(attempts, 2);
  assert.equal('media_public_ids' in captured[0], true);
  assert.equal('media_public_ids' in captured[1], false);
});

test('deleteGiftUnified verifies user_id ownership and waits for server confirmation before deleting locally', async () => {
  const storage = createMemoryStorage();
  const project = createProjectFromScratch();
  project.id = 'gift-owned-delete';
  project.title = 'Protected Keepsake';
  saveDraftToStorage(project, storage);

  const capturedFilters: Array<[string, string]> = [];
  let shouldFailCloud = true;

  const ownershipClient: SupabaseGiftsClientLike = {
    from: () => ({
      upsert: async () => ({ error: null }),
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: null, error: null }),
        }),
      }),
      delete: () => ({
        eq: (col1: string, val1: string) => {
          capturedFilters.push([col1, val1]);
          const resultPromise = Promise.resolve({
            error: shouldFailCloud ? { message: 'Permission denied by RLS' } : null,
          });
          return Object.assign(resultPromise, {
            eq: async (col2: string, val2: string) => {
              capturedFilters.push([col2, val2]);
              return {
                error: shouldFailCloud
                  ? { message: 'Permission denied by RLS' }
                  : null,
              };
            },
          });
        },
      }),
    }),
  };

  // 1. Unauthenticated delete of a cloud-backed gift fails without deleting locally
  const guestBlocked = await deleteGiftUnified('gift-owned-delete', {
    client: ownershipClient,
    storage,
    userId: null,
    isCloudBacked: true,
  });
  assert.equal(guestBlocked.ok, false);
  assert.equal(guestBlocked.deletedLocal, false);
  assert.equal(loadGiftByIdFromStorage('gift-owned-delete', storage)?.id, 'gift-owned-delete');

  // 2. Server error keeps local copy intact and reports errorMessage
  const failedServer = await deleteGiftUnified('gift-owned-delete', {
    client: ownershipClient,
    storage,
    userId: 'user-owner-99',
    isCloudBacked: true,
  });
  assert.equal(failedServer.ok, false);
  assert.equal(failedServer.deletedLocal, false);
  assert.equal(failedServer.deletedCloud, false);
  assert.match(failedServer.errorMessage ?? '', /Permission denied/);
  assert.deepEqual(capturedFilters, [
    ['slug', 'gift-owned-delete'],
    ['user_id', 'user-owner-99'],
  ]);
  assert.equal(loadGiftByIdFromStorage('gift-owned-delete', storage)?.id, 'gift-owned-delete');

  // 3. Server confirmation succeeds -> removes from localStorage cleanly
  shouldFailCloud = false;
  const confirmed = await deleteGiftUnified('gift-owned-delete', {
    client: ownershipClient,
    storage,
    userId: 'user-owner-99',
    isCloudBacked: true,
  });
  assert.equal(confirmed.ok, true);
  assert.equal(confirmed.deletedCloud, true);
  assert.equal(confirmed.deletedLocal, true);
  assert.equal(loadGiftByIdFromStorage('gift-owned-delete', storage), null);
});

