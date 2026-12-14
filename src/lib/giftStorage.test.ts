import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STATUS_SAVED_LOCALLY_NO_KEYS,
  STATUS_SAVED_LOCALLY_OFFLINE,
  STATUS_SAVED_TO_CLOUD,
  buildGiftSupabaseRow,
  deleteGiftUnified,
  listAllGiftsUnified,
  loadGiftBySlug,
  mergeLocalAndCloudGifts,
  prepareGiftPayloadForCloud,
  saveGiftToCloudOrLocal,
  type SupabaseGiftRow,
  type SupabaseGiftsClientLike,
} from './giftStorage';
import {
  createBouquetChapter,
  createDrawingChapter,
  createPolaroidsChapter,
  createProjectFromScratch,
  type GiftProject,
} from '../utils/giftProject';
import { DEMO_GIFTS } from '../utils/demoGifts';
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
  assert.equal(row.recipient_name, 'My Dearest');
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

test('loadGiftBySlug resolves demo slugs first, then Supabase cloud with normalization, then localStorage fallback', async () => {
  const storage = createMemoryStorage();

  // 1. Built-in demo slug resolves immediately without touching Supabase
  const demoRes = await loadGiftBySlug(DEMO_GIFTS[0].id, {
    client: null,
    storage,
  });
  assert.equal(demoRes.source, 'demo');
  assert.ok(demoRes.project);

  // 2. Remote Supabase gift loads and normalizes legacy photos missing crop/frameStyle
  const legacyProject = createProjectFromScratch();
  legacyProject.id = 'gift-cloud-slug-1';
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

  const { client } = createMockSupabaseClient({
    initialRows: [buildGiftSupabaseRow(legacyProject)],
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

  // 3. Falls back to localStorage when remote slug is absent
  const localOnlyProject = createProjectFromScratch();
  localOnlyProject.id = 'gift-local-only-2';
  await saveGiftToCloudOrLocal(localOnlyProject, { client: null, storage });

  const localLoad = await loadGiftBySlug('gift-local-only-2', {
    client,
    storage,
  });
  assert.equal(localLoad.source, 'local');
  assert.equal(localLoad.project?.id, 'gift-local-only-2');

  // 4. Unknown slug returns source: 'none'
  const missingLoad = await loadGiftBySlug('does-not-exist-999', {
    client,
    storage,
  });
  assert.equal(missingLoad.source, 'none');
  assert.equal(missingLoad.project, null);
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

  // Unified delete removes from both localStorage and Supabase
  const delRes = await deleteGiftUnified('gift-shared-slug', { client, storage });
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

