import {
  deleteGiftFromStorage,
  getRecipientSummary,
  isValidGiftProject,
  listSavedGiftsFromStorage,
  loadGiftByIdFromStorage,
  normalizeGiftProject,
  saveDraftToStorage,
  updateBouquetChapterInProject,
  updateDrawingChapterInProject,
  updateLetterChapterInProject,
  updateMusicChapterInProject,
  updateOpenWhenChapterInProject,
  updatePolaroidsChapterInProject,
  type GiftChapter,
  type GiftProject,
} from '../utils/giftProject';
import { findDemoGiftById } from '../utils/demoGifts';
import { isLocalDrawingDataUrl } from '../utils/drawing';
import {
  dataUrlToBlob,
  isCloudinaryConfigured,
  uploadAudioMedia,
  uploadDataUrlImage,
} from './mediaUpload';
import { getSupabaseClient, isSupabaseConfigured } from './supabase';

export const SUPABASE_GIFTS_TABLE = 'gifts';

export const STATUS_SAVED_TO_CLOUD = 'Saved to Cloud';
export const STATUS_SAVED_LOCALLY_NO_KEYS =
  'Saved Locally — add Supabase keys to share across devices';
export const STATUS_SAVED_LOCALLY_OFFLINE =
  'Saved Locally — cloud sync unavailable right now';

export type GiftSaveSource = 'cloud' | 'local';
export type GiftLoadSource = 'demo' | 'cloud' | 'local' | 'none';

export interface SupabaseGiftRow {
  slug: string;
  title: string;
  recipient_name: string;
  payload: GiftProject;
  updated_at: string;
  user_id?: string | null;
}

export interface GiftSaveResult {
  ok: true;
  source: GiftSaveSource;
  slug: string;
  statusText: string;
  errorMessage?: string;
}

export interface GiftLoadResult {
  project: GiftProject | null;
  source: GiftLoadSource;
  errorMessage?: string;
}

export interface UnifiedGiftRecord {
  slug: string;
  project: GiftProject;
  /** True when synced to Supabase cloud OR marked published via Share Link */
  isShared: boolean;
  storageOrigin: 'cloud' | 'local' | 'both';
}

export interface ListUnifiedGiftsResult {
  items: UnifiedGiftRecord[];
  cloudSynced: boolean;
  errorMessage?: string;
}

/**
 * Minimal Supabase client subset used by `giftStorage` so cloud persistence
 * can be cleanly unit-tested without network calls.
 */
export interface SupabaseGiftsClientLike {
  from: (table: string) => {
    upsert: (
      row: SupabaseGiftRow,
      options?: { onConflict?: string }
    ) => PromiseLike<{ error: { message?: string } | null }>;
    select: (columns: string) => {
      eq: (
        column: string,
        value: string
      ) => {
        single?: () => PromiseLike<{
          data: Partial<SupabaseGiftRow> | null;
          error: { message?: string; code?: string } | null;
        }>;
        maybeSingle?: () => PromiseLike<{
          data: Partial<SupabaseGiftRow> | null;
          error: { message?: string; code?: string } | null;
        }>;
        order?: (
          column: string,
          options?: { ascending?: boolean }
        ) => PromiseLike<{
          data: Partial<SupabaseGiftRow>[] | null;
          error: { message?: string; code?: string } | null;
        }>;
      };
      order?: (
        column: string,
        options?: { ascending?: boolean }
      ) => PromiseLike<{
        data: Partial<SupabaseGiftRow>[] | null;
        error: { message?: string; code?: string } | null;
      }>;
    };
    delete?: () => {
      eq: (
        column: string,
        value: string
      ) => PromiseLike<{ error: { message?: string } | null }>;
    };
  };
}

export function isRemoteHttpUrl(url?: unknown): url is string {
  return typeof url === 'string' && /^https?:\/\//i.test(url.trim());
}

export function isBase64DataUrl(url?: unknown): url is string {
  return typeof url === 'string' && /^data:/i.test(url.trim());
}

/**
 * Picks a remote Cloudinary/HTTP URL over any temporary base64 data URL on an
 * object and strips temporary base64 fields so database payloads stay small.
 */
function stripTempBase64Fields<T extends Record<string, unknown>>(
  record: T,
  primaryUrlKey: keyof T
): T {
  const copy: Record<string, unknown> = { ...record };
  const primaryVal = copy[primaryUrlKey as string];
  const candidateRemote =
    isRemoteHttpUrl(primaryVal)
      ? primaryVal
      : isRemoteHttpUrl(copy.cloudinaryUrl)
        ? copy.cloudinaryUrl
        : isRemoteHttpUrl(copy.remoteUrl)
          ? copy.remoteUrl
          : null;

  if (candidateRemote) {
    copy[primaryUrlKey as string] = candidateRemote;
    for (const tempKey of [
      'localDataUrl',
      'previewDataUrl',
      'tempDataUrl',
      'base64Preview',
      'dataUrl',
    ]) {
      if (tempKey in copy && isBase64DataUrl(copy[tempKey])) {
        delete copy[tempKey];
      }
    }
  }

  return copy as T;
}

/**
 * Normalizes a full GiftProject for cloud serialization:
 * - Preserves all chapters, Cloudinary media URLs, photo `frameStyle` + `crop: { posX, posY, scale }`,
 *   `keepsakeBox`, `bouquet` wrap & flowers, `drawing` `strokes`, opening style, mood, lock, and gates.
 * - Strips temporary base64 data URLs whenever a remote/Cloudinary URL is already present.
 */
export function prepareGiftPayloadForCloud(project: GiftProject): GiftProject {
  const normalized = normalizeGiftProject(project);

  const sanitizedChapters: GiftChapter[] = normalized.chapters.map((chapter) => {
    if (chapter.type === 'polaroids') {
      const photos = chapter.data.photos.map((photo) =>
        stripTempBase64Fields(
          photo as unknown as Record<string, unknown>,
          'imageUrl'
        )
      ) as unknown as typeof chapter.data.photos;

      const locket = stripTempBase64Fields(
        chapter.data.locket as unknown as Record<string, unknown>,
        'photoUrl'
      ) as unknown as typeof chapter.data.locket;

      return {
        ...chapter,
        data: {
          ...chapter.data,
          photos,
          locket,
        },
      };
    }

    if (chapter.type === 'drawing') {
      const cleaned = stripTempBase64Fields(
        chapter.data as unknown as Record<string, unknown>,
        'imageUrl'
      ) as unknown as typeof chapter.data;

      // If strokes exist and a remote Cloudinary URL is already saved, keep both cleanly;
      // if uploadMode is cloudinary and a remote imageUrl is present, never leave stray base64 previews.
      return {
        ...chapter,
        data: cleaned,
      };
    }

    if (chapter.type === 'spotify_songs' && chapter.data.voiceNote) {
      const cleanedVoice = stripTempBase64Fields(
        chapter.data.voiceNote as unknown as Record<string, unknown>,
        'audioUrl'
      ) as unknown as typeof chapter.data.voiceNote;

      return {
        ...chapter,
        data: {
          ...chapter.data,
          voiceNote: cleanedVoice,
        },
      };
    }

    if (chapter.type === 'letter' && chapter.data.openWhen) {
      const cleanedEnvelopes = chapter.data.openWhen.envelopes.map((env) =>
        stripTempBase64Fields(
          env as unknown as Record<string, unknown>,
          'photoUrl'
        )
      ) as unknown as typeof chapter.data.openWhen.envelopes;

      return {
        ...chapter,
        data: {
          ...chapter.data,
          openWhen: {
            ...chapter.data.openWhen,
            envelopes: cleanedEnvelopes,
          },
        },
      };
    }

    return chapter;
  });

  return normalizeGiftProject({
    ...normalized,
    chapters: sanitizedChapters,
  });
}

export function buildGiftSupabaseRow(
  project: GiftProject,
  nowIso: string = new Date().toISOString(),
  userId: string | null = null
): SupabaseGiftRow {
  const payload = prepareGiftPayloadForCloud(project);
  return {
    slug: payload.id.trim(),
    title: payload.title.trim() || 'My Handmade Gift',
    recipient_name: getRecipientSummary(payload),
    payload,
    updated_at: nowIso,
    user_id: userId ?? null,
  };
}

function isMissingUserIdColumnError(message?: string): boolean {
  const lower = (message ?? '').toLowerCase();
  return lower.includes('user_id') && (lower.includes('column') || lower.includes('schema cache'));
}

function isMissingCreatedAtColumnError(message?: string): boolean {
  const lower = (message ?? '').toLowerCase();
  return lower.includes('created_at') && (lower.includes('column') || lower.includes('schema cache'));
}

function isNotFoundRowError(error?: { message?: string; code?: string } | null): boolean {
  if (!error) return false;
  if (error.code === 'PGRST116') return true;
  const lower = (error.message ?? '').toLowerCase();
  return lower.includes('0 rows') || lower.includes('no rows');
}

/**
 * When Cloudinary is configured, uploads any remaining local base64 images,
 * sketches, or voice notes so the cloud payload stores compact Cloudinary URLs.
 */
export async function syncLocalMediaToCloudinary(
  project: GiftProject
): Promise<GiftProject> {
  if (!isCloudinaryConfigured()) {
    return project;
  }

  let updated = project;

  for (const chapter of project.chapters) {
    if (chapter.type === 'drawing' && isLocalDrawingDataUrl(chapter.data.imageUrl)) {
      try {
        const res = await uploadDataUrlImage(
          chapter.data.imageUrl,
          `dearly-sketch-${chapter.id}.webp`
        );
        if (!res.isLocalFallback && isRemoteHttpUrl(res.url)) {
          updated = updateDrawingChapterInProject(updated, chapter.id, (prev) => ({
            ...prev,
            imageUrl: res.url,
            uploadMode: res.mode,
          }));
        }
      } catch {
        // Keep existing local drawing URL cleanly
      }
    }

    if (chapter.type === 'polaroids') {
      for (const photo of chapter.data.photos) {
        if (!isBase64DataUrl(photo.imageUrl)) continue;
        try {
          const res = await uploadDataUrlImage(
            photo.imageUrl,
            `dearly-photo-${photo.id}.webp`
          );
          if (!res.isLocalFallback && isRemoteHttpUrl(res.url)) {
            updated = updatePolaroidsChapterInProject(updated, chapter.id, (prev) => ({
              ...prev,
              photos: prev.photos.map((p) =>
                p.id === photo.id
                  ? { ...p, imageUrl: res.url, uploadMode: res.mode }
                  : p
              ),
            }));
          }
        } catch {
          // Keep local photo URL cleanly
        }
      }

      if (
        chapter.data.locket.enabled &&
        isBase64DataUrl(chapter.data.locket.photoUrl)
      ) {
        try {
          const res = await uploadDataUrlImage(
            chapter.data.locket.photoUrl,
            `dearly-locket-${chapter.id}.webp`
          );
          if (!res.isLocalFallback && isRemoteHttpUrl(res.url)) {
            updated = updatePolaroidsChapterInProject(updated, chapter.id, (prev) => ({
              ...prev,
              locket: { ...prev.locket, photoUrl: res.url },
            }));
          }
        } catch {
          // Keep local locket photo URL cleanly
        }
      }
    }

    if (
      chapter.type === 'spotify_songs' &&
      chapter.data.voiceNote &&
      isBase64DataUrl(chapter.data.voiceNote.audioUrl)
    ) {
      try {
        const blob = dataUrlToBlob(chapter.data.voiceNote.audioUrl);
        const res = await uploadAudioMedia(blob, `dearly-voice-${chapter.id}.webm`);
        if (!res.isLocalFallback && isRemoteHttpUrl(res.url)) {
          updated = updateMusicChapterInProject(updated, chapter.id, (prev) =>
            prev.voiceNote
              ? {
                  ...prev,
                  voiceNote: {
                    ...prev.voiceNote,
                    audioUrl: res.url,
                    uploadMode: res.mode,
                  },
                }
              : prev
          );
        }
      } catch {
        // Keep local audio URL cleanly
      }
    }

    if (chapter.type === 'open_when') {
      for (const envelope of chapter.data.envelopes) {
        if (!isBase64DataUrl(envelope.photoUrl)) continue;
        try {
          const res = await uploadDataUrlImage(
            envelope.photoUrl,
            `dearly-open-when-${envelope.id}.webp`
          );
          if (!res.isLocalFallback && isRemoteHttpUrl(res.url)) {
            updated = updateOpenWhenChapterInProject(updated, chapter.id, (prev) => ({
              ...prev,
              envelopes: prev.envelopes.map((env) =>
                env.id === envelope.id ? { ...env, photoUrl: res.url } : env
              ),
            }));
          }
        } catch {
          // Keep local envelope photo URL cleanly
        }
      }
    }

    if (chapter.type === 'letter' && chapter.data.openWhen) {
      for (const envelope of chapter.data.openWhen.envelopes) {
        if (!isBase64DataUrl(envelope.photoUrl)) continue;
        try {
          const res = await uploadDataUrlImage(
            envelope.photoUrl,
            `dearly-open-when-${envelope.id}.webp`
          );
          if (!res.isLocalFallback && isRemoteHttpUrl(res.url)) {
            const latestLetter = updated.chapters.find(
              (ch) => ch.id === chapter.id && ch.type === 'letter'
            );
            const currentOw =
              latestLetter?.type === 'letter' && latestLetter.data.openWhen
                ? latestLetter.data.openWhen
                : chapter.data.openWhen;
            updated = updateLetterChapterInProject(updated, chapter.id, {
              openWhen: {
                ...currentOw,
                envelopes: currentOw.envelopes.map((env) =>
                  env.id === envelope.id ? { ...env, photoUrl: res.url } : env
                ),
              },
            });
          }
        } catch {
          // Keep local envelope photo URL cleanly
        }
      }
    }

    if (chapter.type === 'bouquet' && Array.isArray(chapter.data.photoPetals)) {
      const nextPetals = [...chapter.data.photoPetals];
      let changed = false;
      for (let i = 0; i < nextPetals.length; i += 1) {
        if (!isBase64DataUrl(nextPetals[i])) continue;
        try {
          const res = await uploadDataUrlImage(
            nextPetals[i],
            `dearly-photo-petal-${chapter.id}-${i}.webp`
          );
          if (!res.isLocalFallback && isRemoteHttpUrl(res.url)) {
            nextPetals[i] = res.url;
            changed = true;
          }
        } catch {
          // Keep local petal photo cleanly
        }
      }
      if (changed) {
        updated = updateBouquetChapterInProject(updated, chapter.id, (prev) => ({
          ...prev,
          photoPetals: nextPetals,
        }));
      }
    }
  }

  // Upload optional custom opening popup GIF when publishing
  if (isBase64DataUrl(updated.yesNoGate?.customGifUrl)) {
    try {
      const res = await uploadDataUrlImage(
        updated.yesNoGate!.customGifUrl!,
        `dearly-popup-${updated.id}.gif`
      );
      if (!res.isLocalFallback && isRemoteHttpUrl(res.url)) {
        updated = {
          ...updated,
          yesNoGate: {
            ...updated.yesNoGate!,
            customGifUrl: res.url,
          },
        };
      }
    } catch {
      // Keep local popup GIF cleanly
    }
  }

  // Upload optional Heart-Photo Keypad Lock portrait when publishing
  if (isBase64DataUrl(updated.lock?.photoUrl)) {
    try {
      const res = await uploadDataUrlImage(
        updated.lock.photoUrl!,
        `dearly-lock-photo-${updated.id}.webp`
      );
      if (!res.isLocalFallback && isRemoteHttpUrl(res.url)) {
        updated = {
          ...updated,
          lock: {
            ...updated.lock,
            photoUrl: res.url,
          },
        };
      }
    } catch {
      // Keep local lock photo cleanly
    }
  }

  // Upload optional Retro Digicam Cover photo when publishing
  if (isBase64DataUrl(updated.digicamCover?.photoUrl)) {
    try {
      const res = await uploadDataUrlImage(
        updated.digicamCover!.photoUrl,
        `dearly-digicam-cover-${updated.id}.webp`
      );
      if (!res.isLocalFallback && isRemoteHttpUrl(res.url)) {
        updated = {
          ...updated,
          digicamCover: {
            ...updated.digicamCover!,
            photoUrl: res.url,
          },
        };
      }
    } catch {
      // Keep local digicam cover photo cleanly
    }
  }

  // Upload optional Keepsake Stamp Cover Avatar when publishing
  if (isBase64DataUrl(updated.ending?.coverAvatarUrl)) {
    try {
      const res = await uploadDataUrlImage(
        updated.ending!.coverAvatarUrl,
        `dearly-stamp-avatar-${updated.id}.webp`
      );
      if (!res.isLocalFallback && isRemoteHttpUrl(res.url)) {
        updated = {
          ...updated,
          ending: {
            ...updated.ending!,
            coverAvatarUrl: res.url,
          },
        };
      }
    } catch {
      // Keep local stamp avatar cleanly
    }
  }

  return updated;
}

export interface SaveGiftOptions {
  client?: SupabaseGiftsClientLike | null;
  storage?: Storage | null;
  userId?: string | null;
}

/**
 * Saves the GiftProject to localStorage immediately, and upserts to Supabase
 * `public.gifts` by unique `slug` when configured (attaching `user_id` when
 * signed in, with automatic fallback if the remote schema has not added
 * `user_id` yet). Never throws on missing keys or network outages.
 */
export async function saveGiftToCloudOrLocal(
  project: GiftProject,
  options: SaveGiftOptions = {}
): Promise<GiftSaveResult> {
  const row = buildGiftSupabaseRow(
    project,
    new Date().toISOString(),
    options.userId ?? null
  );
  const storage =
    options.storage !== undefined
      ? options.storage
      : typeof window !== 'undefined'
        ? window.localStorage
        : null;

  saveDraftToStorage(row.payload, storage);

  const client =
    options.client !== undefined
      ? options.client
      : (getSupabaseClient() as unknown as SupabaseGiftsClientLike | null);

  if (!client) {
    return {
      ok: true,
      source: 'local',
      slug: row.slug,
      statusText: STATUS_SAVED_LOCALLY_NO_KEYS,
    };
  }

  try {
    let { error } = await client
      .from(SUPABASE_GIFTS_TABLE)
      .upsert(row, { onConflict: 'slug' });

    if (error && isMissingUserIdColumnError(error.message)) {
      const { user_id: _omitted, ...legacyRow } = row;
      void _omitted;
      const retry = await client
        .from(SUPABASE_GIFTS_TABLE)
        .upsert(legacyRow, { onConflict: 'slug' });
      error = retry.error;
    }

    if (error) {
      const reason = error.message || 'Supabase upsert failed';
      console.error('[Dearly Made] Supabase gift save failed:', reason);
      return {
        ok: true,
        source: 'local',
        slug: row.slug,
        statusText: STATUS_SAVED_LOCALLY_OFFLINE,
        errorMessage: reason,
      };
    }

    return {
      ok: true,
      source: 'cloud',
      slug: row.slug,
      statusText: STATUS_SAVED_TO_CLOUD,
    };
  } catch (err) {
    const reason =
      err instanceof Error && err.message ? err.message : 'Network error';
    console.error('[Dearly Made] Supabase gift save error:', reason, err);
    return {
      ok: true,
      source: 'local',
      slug: row.slug,
      statusText: STATUS_SAVED_LOCALLY_OFFLINE,
      errorMessage: reason,
    };
  }
}

export interface LoadGiftOptions {
  client?: SupabaseGiftsClientLike | null;
  storage?: Storage | null;
  userId?: string | null;
}

/**
 * Loads a gift for `/gift/:id`:
 * 1. Built-in demo slugs first (instant)
 * 2. Supabase `public.gifts` (`select('*').eq('slug', id).maybeSingle()`)
 * 3. `localStorage` fallback
 * Always normalizes loaded gifts with safe defaults (e.g. `crop: { posX: 50, posY: 50, scale: 1 }`).
 */
export async function loadGiftBySlug(
  slug: string,
  options: LoadGiftOptions = {}
): Promise<GiftLoadResult> {
  const cleanSlug = slug.trim();
  if (!cleanSlug) {
    return { project: null, source: 'none' };
  }

  // 1. Built-in demo slugs first
  const demo = findDemoGiftById(cleanSlug);
  if (demo) {
    return { project: normalizeGiftProject(demo), source: 'demo' };
  }

  const storage =
    options.storage !== undefined
      ? options.storage
      : typeof window !== 'undefined'
        ? window.localStorage
        : null;

  const client =
    options.client !== undefined
      ? options.client
      : (getSupabaseClient() as unknown as SupabaseGiftsClientLike | null);

  let cloudError: string | undefined;

  // 2. Query Supabase `public.gifts` for a single exact slug only (never a list)
  if (client) {
    try {
      const slugQuery = client
        .from(SUPABASE_GIFTS_TABLE)
        .select('*')
        .eq('slug', cleanSlug);

      const { data, error } =
        typeof slugQuery.single === 'function'
          ? await slugQuery.single()
          : typeof slugQuery.maybeSingle === 'function'
            ? await slugQuery.maybeSingle()
            : { data: null, error: null };

      if (error && !isNotFoundRowError(error)) {
        cloudError = error.message || 'Could not query Supabase gifts table';
        console.error('[Dearly Made] Supabase gift load failed:', cloudError);
      } else if (data && isValidGiftProject(data.payload)) {
        const normalized = normalizeGiftProject({
          ...data.payload,
          id: data.slug || data.payload.id || cleanSlug,
          title: data.title || data.payload.title,
        });
        return { project: normalized, source: 'cloud' };
      }
    } catch (err) {
      cloudError =
        err instanceof Error && err.message ? err.message : 'Network error';
      console.error('[Dearly Made] Supabase gift load error:', cloudError, err);
    }
  }

  // 3. Fallback to localStorage
  const localGift = loadGiftByIdFromStorage(cleanSlug, storage);
  if (localGift) {
    return {
      project: normalizeGiftProject(localGift),
      source: 'local',
      ...(cloudError ? { errorMessage: cloudError } : {}),
    };
  }

  return {
    project: null,
    source: 'none',
    ...(cloudError ? { errorMessage: cloudError } : {}),
  };
}

export function getInitialSaveStatusText(): string {
  return isSupabaseConfigured()
    ? STATUS_SAVED_TO_CLOUD
    : STATUS_SAVED_LOCALLY_NO_KEYS;
}

function parseTimestampMs(iso?: string): number {
  if (!iso) return 0;
  const parsed = Date.parse(iso);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Merges local `localStorage` drafts and Supabase `public.gifts` rows,
 * deduplicating by `slug` (keeping the newest `updatedAt`), marking shared status,
 * and sorting newest-first.
 */
export function mergeLocalAndCloudGifts(
  localGifts: GiftProject[],
  cloudRows: Partial<SupabaseGiftRow>[]
): UnifiedGiftRecord[] {
  const bySlug = new Map<string, UnifiedGiftRecord>();

  for (const rawLocal of localGifts) {
    const normalized = normalizeGiftProject(rawLocal);
    const slug = normalized.id.trim();
    if (!slug) continue;
    bySlug.set(slug, {
      slug,
      project: normalized,
      isShared: normalized.status === 'published',
      storageOrigin: 'local',
    });
  }

  for (const row of cloudRows) {
    if (!row || !isValidGiftProject(row.payload)) continue;
    const slug = (row.slug || row.payload.id || '').trim();
    if (!slug) continue;

    const cloudUpdatedAt = row.updated_at || row.payload.updatedAt || '';
    const cloudProject = normalizeGiftProject({
      ...row.payload,
      id: slug,
      title: row.title || row.payload.title,
      updatedAt: cloudUpdatedAt || row.payload.updatedAt,
    });

    const existing = bySlug.get(slug);
    if (!existing) {
      bySlug.set(slug, {
        slug,
        project: cloudProject,
        isShared: true,
        storageOrigin: 'cloud',
      });
      continue;
    }

    const localMs = parseTimestampMs(existing.project.updatedAt);
    const cloudMs = parseTimestampMs(cloudProject.updatedAt);
    const preferredProject = cloudMs >= localMs ? cloudProject : existing.project;

    bySlug.set(slug, {
      slug,
      project: preferredProject,
      isShared: true,
      storageOrigin: 'both',
    });
  }

  return Array.from(bySlug.values()).sort((a, b) => {
    const diff =
      parseTimestampMs(b.project.updatedAt) -
      parseTimestampMs(a.project.updatedAt);
    if (diff !== 0) return diff;
    return (b.project.updatedAt || '').localeCompare(a.project.updatedAt || '');
  });
}

/**
 * Loads the My Gifts list with strict per-user privacy isolation:
 * - Guest (no signed-in `userId`): NEVER queries Supabase; returns ONLY this browser's `localStorage` drafts.
 * - Signed-in user: strictly queries `.from('gifts').select('*').eq('user_id', userId).order('created_at', { ascending: false })`
 *   and drops any row whose `user_id` does not match `userId` (never exposing null or other accounts' gifts).
 */
export async function listAllGiftsUnified(
  options: LoadGiftOptions = {}
): Promise<ListUnifiedGiftsResult> {
  const storage =
    options.storage !== undefined
      ? options.storage
      : typeof window !== 'undefined'
        ? window.localStorage
        : null;

  const localGifts = listSavedGiftsFromStorage(storage);
  const signedInUserId =
    typeof options.userId === 'string' && options.userId.trim().length > 0
      ? options.userId.trim()
      : null;

  // Strict privacy guard: guests never fetch cloud gift lists from Supabase
  if (!signedInUserId) {
    return {
      items: mergeLocalAndCloudGifts(localGifts, []),
      cloudSynced: false,
    };
  }

  const client =
    options.client !== undefined
      ? options.client
      : (getSupabaseClient() as unknown as SupabaseGiftsClientLike | null);

  if (!client) {
    return {
      items: mergeLocalAndCloudGifts(localGifts, []),
      cloudSynced: false,
    };
  }

  try {
    const filteredQuery = client
      .from(SUPABASE_GIFTS_TABLE)
      .select('*')
      .eq('user_id', signedInUserId);

    if (typeof filteredQuery.order !== 'function') {
      return {
        items: mergeLocalAndCloudGifts(localGifts, []),
        cloudSynced: false,
      };
    }

    let { data, error } = await filteredQuery.order('created_at', {
      ascending: false,
    });

    // If the table orders by updated_at instead of created_at, retry STILL strictly scoped by eq('user_id', signedInUserId)
    if (error && isMissingCreatedAtColumnError(error.message)) {
      const retry = await client
        .from(SUPABASE_GIFTS_TABLE)
        .select('*')
        .eq('user_id', signedInUserId)
        .order?.('updated_at', { ascending: false });
      if (retry) {
        data = retry.data;
        error = retry.error;
      }
    }

    if (error) {
      const reason = error.message || 'Could not load cloud gifts';
      console.error('[Dearly Made] Supabase gifts list failed:', reason);
      return {
        items: mergeLocalAndCloudGifts(localGifts, []),
        cloudSynced: false,
        errorMessage: reason,
      };
    }

    // Defense-in-depth: never render rows where user_id is null or belongs to another account
    const ownedRows = (data ?? []).filter(
      (row) => typeof row?.user_id === 'string' && row.user_id === signedInUserId
    );

    return {
      items: mergeLocalAndCloudGifts(localGifts, ownedRows),
      cloudSynced: true,
    };
  } catch (err) {
    const reason =
      err instanceof Error && err.message ? err.message : 'Network error';
    console.error('[Dearly Made] Supabase gifts list error:', reason, err);
    return {
      items: mergeLocalAndCloudGifts(localGifts, []),
      cloudSynced: false,
      errorMessage: reason,
    };
  }
}

/**
 * Deletes a gift from `localStorage` immediately and removes it from Supabase
 * `public.gifts` when configured. Never throws on missing keys or offline state.
 */
export async function deleteGiftUnified(
  slug: string,
  options: SaveGiftOptions = {}
): Promise<{ deletedLocal: boolean; deletedCloud: boolean; errorMessage?: string }> {
  const cleanSlug = slug.trim();
  if (!cleanSlug) {
    return { deletedLocal: false, deletedCloud: false };
  }

  const storage =
    options.storage !== undefined
      ? options.storage
      : typeof window !== 'undefined'
        ? window.localStorage
        : null;

  deleteGiftFromStorage(cleanSlug, storage);

  const client =
    options.client !== undefined
      ? options.client
      : (getSupabaseClient() as unknown as SupabaseGiftsClientLike | null);

  if (!client) {
    return { deletedLocal: true, deletedCloud: false };
  }

  try {
    const tableApi = client.from(SUPABASE_GIFTS_TABLE);
    if (typeof tableApi.delete !== 'function') {
      return { deletedLocal: true, deletedCloud: false };
    }
    const { error } = await tableApi.delete().eq('slug', cleanSlug);
    if (error) {
      const reason = error.message || 'Supabase delete failed';
      console.error('[Dearly Made] Supabase gift delete failed:', reason);
      return { deletedLocal: true, deletedCloud: false, errorMessage: reason };
    }
    return { deletedLocal: true, deletedCloud: true };
  } catch (err) {
    const reason =
      err instanceof Error && err.message ? err.message : 'Network error';
    console.error('[Dearly Made] Supabase gift delete error:', reason, err);
    return { deletedLocal: true, deletedCloud: false, errorMessage: reason };
  }
}
