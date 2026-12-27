import {
  computeGiftExpiryIso,
  deleteGiftFromStorage,
  getRecipientSummary,
  isGiftExpired,
  isGiftFinalised,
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
import { isLocalDrawingDataUrl } from '../utils/drawing';
import {
  dataUrlToBlob,
  extractCloudinaryPublicIdFromUrl,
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
export const STATUS_SIGN_IN_TO_SHARE =
  'Saved Locally — sign in to publish a 90-day cloud share link';
export const STATUS_FINALISED_READ_ONLY =
  'This keepsake is already finalised and read-only — duplicate it to create an editable copy';

export type GiftSaveSource = 'cloud' | 'local';
export type GiftLoadSource = 'cloud' | 'local' | 'none';
export type GiftLifecycleStatus = 'draft' | 'finalised' | 'expired';
export type GiftSaveErrorCode =
  | 'rls_auth_required'
  | 'rls_finalised_read_only'
  | 'network_error';

export interface SupabaseGiftRow {
  slug: string;
  title: string;
  recipient_name: string;
  payload: GiftProject;
  updated_at: string;
  user_id?: string | null;
  status?: 'draft' | 'finalised';
  finalised_at?: string | null;
  expires_at?: string | null;
  media_public_ids?: string[];
  view_count?: number | null;
  first_opened_at?: string | null;
}

export interface GiftSaveResult {
  ok: true;
  source: GiftSaveSource;
  slug: string;
  statusText: string;
  finalisedAt?: string | null;
  expiresAt?: string | null;
  mediaPublicIds?: string[];
  errorCode?: GiftSaveErrorCode;
  errorMessage?: string;
}

export interface GiftLoadResult {
  project: GiftProject | null;
  source: GiftLoadSource;
  isExpired?: boolean;
  unpublished?: boolean;
  errorMessage?: string;
}

export interface UnifiedGiftRecord {
  slug: string;
  project: GiftProject;
  /** True when finalised/published (active or expired) */
  isShared: boolean;
  lifecycleStatus: GiftLifecycleStatus;
  expiresAt: string | null;
  storageOrigin: 'cloud' | 'local' | 'both';
  viewCount?: number;
  firstOpenedAt?: string | null;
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
      ) => PromiseLike<{ error: { message?: string } | null }> & {
        eq?: (
          column: string,
          value: string
        ) => PromiseLike<{ error: { message?: string } | null }>;
      };
    };
  };
  rpc?: (
    fn: string,
    args?: Record<string, unknown>
  ) => PromiseLike<{
    data: Partial<SupabaseGiftRow>[] | Partial<SupabaseGiftRow> | null;
    error: { message?: string; code?: string } | null;
  }>;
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

/**
 * Extracts and deduplicates all Cloudinary `public_id` values referenced anywhere
 * in a `GiftProject` (including already-recorded `mediaPublicIds` and any
 * Cloudinary delivery URLs across chapters, lock, popup, digicam, and ending).
 */
export function extractAllCloudinaryPublicIds(project: GiftProject): string[] {
  const ids = new Set<string>();

  const addIfPresent = (value?: string | null) => {
    if (typeof value === 'string' && value.trim().length > 0) {
      ids.add(value.trim());
    }
  };
  const addFromUrl = (url?: unknown) => {
    const parsed = extractCloudinaryPublicIdFromUrl(url);
    if (parsed) ids.add(parsed);
  };

  if (Array.isArray(project.mediaPublicIds)) {
    for (const id of project.mediaPublicIds) {
      addIfPresent(id);
    }
  }

  for (const chapter of project.chapters) {
    if (chapter.type === 'polaroids') {
      for (const photo of chapter.data.photos) {
        addFromUrl(photo.imageUrl);
      }
      addFromUrl(chapter.data.locket?.photoUrl);
    } else if (chapter.type === 'drawing') {
      addFromUrl(chapter.data.imageUrl);
    } else if (chapter.type === 'spotify_songs') {
      addFromUrl(chapter.data.voiceNote?.audioUrl);
    } else if (chapter.type === 'open_when') {
      for (const env of chapter.data.envelopes) {
        addFromUrl(env.photoUrl);
      }
    } else if (chapter.type === 'letter' && chapter.data.openWhen) {
      for (const env of chapter.data.openWhen.envelopes) {
        addFromUrl(env.photoUrl);
      }
    } else if (chapter.type === 'bouquet' && Array.isArray(chapter.data.photoPetals)) {
      for (const petalUrl of chapter.data.photoPetals) {
        addFromUrl(petalUrl);
      }
    }
  }

  addFromUrl(project.yesNoGate?.customGifUrl);
  addFromUrl(project.lock?.photoUrl);
  addFromUrl(project.digicamCover?.photoUrl);
  addFromUrl(project.ending?.coverAvatarUrl);

  return Array.from(ids);
}

export function buildGiftSupabaseRow(
  project: GiftProject,
  nowIso: string = new Date().toISOString(),
  userId: string | null = null
): SupabaseGiftRow {
  const cleaned = prepareGiftPayloadForCloud(project);
  const finalised = isGiftFinalised(cleaned);
  const dbStatus: 'draft' | 'finalised' = finalised ? 'finalised' : 'draft';
  const finalisedAt = finalised ? cleaned.finalisedAt || nowIso : null;
  const expiresAt = finalised
    ? cleaned.expiresAt || computeGiftExpiryIso(finalisedAt ?? nowIso)
    : null;
  const mediaPublicIds = extractAllCloudinaryPublicIds(cleaned);

  const payload: GiftProject = normalizeGiftProject({
    ...cleaned,
    status: dbStatus,
    ...(finalisedAt ? { finalisedAt } : {}),
    ...(expiresAt ? { expiresAt } : {}),
    mediaPublicIds,
  });

  return {
    slug: payload.id.trim(),
    title: payload.title.trim() || 'My Handmade Gift',
    recipient_name: getRecipientSummary(payload),
    payload,
    updated_at: nowIso,
    user_id: userId ?? null,
    status: dbStatus,
    finalised_at: finalisedAt,
    expires_at: expiresAt,
    media_public_ids: mediaPublicIds,
  };
}

function isMissingUserIdColumnError(message?: string): boolean {
  const lower = (message ?? '').toLowerCase();
  return lower.includes('user_id') && (lower.includes('column') || lower.includes('schema cache'));
}

function isMissingLifecycleColumnError(message?: string): boolean {
  const lower = (message ?? '').toLowerCase();
  const mentionsColumn =
    lower.includes('column') || lower.includes('schema cache');
  if (!mentionsColumn) return false;
  return (
    lower.includes('finalised_at') ||
    lower.includes('expires_at') ||
    lower.includes('media_public_ids') ||
    lower.includes("'status'") ||
    lower.includes('"status"') ||
    lower.includes('status column')
  );
}

function isRlsPolicyViolationError(error?: { message?: string; code?: string } | null): boolean {
  if (!error) return false;
  if (error.code === '42501') return true;
  const lower = (error.message ?? '').toLowerCase();
  return (
    lower.includes('row-level security') ||
    lower.includes('violates row-level security') ||
    lower.includes('permission denied')
  );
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
  const collectedPublicIds = new Set<string>(extractAllCloudinaryPublicIds(project));
  const trackPublicId = (res: { publicId?: string; url?: string }) => {
    const id =
      res.publicId?.trim() || extractCloudinaryPublicIdFromUrl(res.url) || null;
    if (id) collectedPublicIds.add(id);
  };

  for (const chapter of project.chapters) {
    if (chapter.type === 'drawing' && isLocalDrawingDataUrl(chapter.data.imageUrl)) {
      try {
        const res = await uploadDataUrlImage(
          chapter.data.imageUrl,
          `adorelet-sketch-${chapter.id}.webp`
        );
        if (!res.isLocalFallback && isRemoteHttpUrl(res.url)) {
          trackPublicId(res);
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
            `adorelet-photo-${photo.id}.webp`
          );
          if (!res.isLocalFallback && isRemoteHttpUrl(res.url)) {
            trackPublicId(res);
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
            `adorelet-locket-${chapter.id}.webp`
          );
          if (!res.isLocalFallback && isRemoteHttpUrl(res.url)) {
            trackPublicId(res);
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
        const res = await uploadAudioMedia(blob, `adorelet-voice-${chapter.id}.webm`);
        if (!res.isLocalFallback && isRemoteHttpUrl(res.url)) {
          trackPublicId(res);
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
            `adorelet-open-when-${envelope.id}.webp`
          );
          if (!res.isLocalFallback && isRemoteHttpUrl(res.url)) {
            trackPublicId(res);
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
            `adorelet-open-when-${envelope.id}.webp`
          );
          if (!res.isLocalFallback && isRemoteHttpUrl(res.url)) {
            trackPublicId(res);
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
            `adorelet-photo-petal-${chapter.id}-${i}.webp`
          );
          if (!res.isLocalFallback && isRemoteHttpUrl(res.url)) {
            trackPublicId(res);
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
        `adorelet-popup-${updated.id}.gif`
      );
      if (!res.isLocalFallback && isRemoteHttpUrl(res.url)) {
        trackPublicId(res);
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
        `adorelet-lock-photo-${updated.id}.webp`
      );
      if (!res.isLocalFallback && isRemoteHttpUrl(res.url)) {
        trackPublicId(res);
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
        `adorelet-digicam-cover-${updated.id}.webp`
      );
      if (!res.isLocalFallback && isRemoteHttpUrl(res.url)) {
        trackPublicId(res);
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
        `adorelet-stamp-avatar-${updated.id}.webp`
      );
      if (!res.isLocalFallback && isRemoteHttpUrl(res.url)) {
        trackPublicId(res);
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

  return {
    ...updated,
    mediaPublicIds: Array.from(collectedPublicIds),
  };
}

export interface SaveGiftOptions {
  client?: SupabaseGiftsClientLike | null;
  storage?: Storage | null;
  userId?: string | null;
  /** Enforce authenticated userId before attempting cloud upsert (defaults to true for live client) */
  requireAuth?: boolean;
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
      finalisedAt: row.finalised_at ?? null,
      expiresAt: row.expires_at ?? null,
      mediaPublicIds: row.media_public_ids ?? [],
    };
  }

  // Require an authenticated session before writing to live Supabase (local drafts stay in localStorage)
  const signedInUserId =
    typeof options.userId === 'string' && options.userId.trim().length > 0
      ? options.userId.trim()
      : null;
  const shouldRequireAuth =
    options.requireAuth !== undefined
      ? options.requireAuth
      : options.client === undefined;
  if (shouldRequireAuth && !signedInUserId) {
    return {
      ok: true,
      source: 'local',
      slug: row.slug,
      statusText: STATUS_SIGN_IN_TO_SHARE,
      finalisedAt: row.finalised_at ?? null,
      expiresAt: row.expires_at ?? null,
      mediaPublicIds: row.media_public_ids ?? [],
      errorCode: 'rls_auth_required',
      errorMessage: 'Sign in required before publishing to cloud.',
    };
  }

  // Prevent browser clients from ever directly writing finalised status or expiry fields to Supabase.
  // Live cloud publishing happens strictly server-side via api/gifts/use-premium.js or api/payu/*.
  if (options.client === undefined && row.status === 'finalised') {
    return {
      ok: true,
      source: 'local',
      slug: row.slug,
      statusText: STATUS_FINALISED_READ_ONLY,
      finalisedAt: row.finalised_at ?? null,
      expiresAt: row.expires_at ?? null,
      mediaPublicIds: row.media_public_ids ?? [],
      errorCode: 'rls_finalised_read_only',
      errorMessage: 'Finalising gifts is only permitted through server verification.',
    };
  }

  try {
    let activeRow: SupabaseGiftRow =
      options.client === undefined
        ? {
            ...row,
            status: 'draft',
            finalised_at: null,
            expires_at: null,
            payload: normalizeGiftProject({
              ...row.payload,
              status: 'draft',
              finalisedAt: undefined,
              expiresAt: undefined,
            }),
          }
        : row;
    let { error } = await client
      .from(SUPABASE_GIFTS_TABLE)
      .upsert(activeRow, { onConflict: 'slug' });

    if (error && isMissingLifecycleColumnError(error.message)) {
      const {
        status: _status,
        finalised_at: _finalisedAt,
        expires_at: _expiresAt,
        media_public_ids: _mediaIds,
        ...withoutLifecycle
      } = activeRow;
      void _status;
      void _finalisedAt;
      void _expiresAt;
      void _mediaIds;
      activeRow = withoutLifecycle;
      const retry = await client
        .from(SUPABASE_GIFTS_TABLE)
        .upsert(activeRow, { onConflict: 'slug' });
      error = retry.error;
    }

    if (error && isMissingUserIdColumnError(error.message)) {
      const { user_id: _omitted, ...legacyRow } = activeRow;
      void _omitted;
      activeRow = legacyRow;
      const retry = await client
        .from(SUPABASE_GIFTS_TABLE)
        .upsert(activeRow, { onConflict: 'slug' });
      error = retry.error;
    }

    if (error) {
      const reason = error.message || 'Supabase upsert failed';
      console.error('[Adorelet] Supabase gift save failed:', reason);

      if (isRlsPolicyViolationError(error)) {
        const hasSignedInUser = Boolean(options.userId && options.userId.trim());
        const errorCode: GiftSaveErrorCode = hasSignedInUser
          ? 'rls_finalised_read_only'
          : 'rls_auth_required';
        return {
          ok: true,
          source: 'local',
          slug: row.slug,
          statusText: hasSignedInUser
            ? STATUS_FINALISED_READ_ONLY
            : STATUS_SIGN_IN_TO_SHARE,
          finalisedAt: row.finalised_at ?? null,
          expiresAt: row.expires_at ?? null,
          mediaPublicIds: row.media_public_ids ?? [],
          errorCode,
          errorMessage: reason,
        };
      }

      return {
        ok: true,
        source: 'local',
        slug: row.slug,
        statusText: STATUS_SAVED_LOCALLY_OFFLINE,
        finalisedAt: row.finalised_at ?? null,
        expiresAt: row.expires_at ?? null,
        mediaPublicIds: row.media_public_ids ?? [],
        errorCode: 'network_error',
        errorMessage: reason,
      };
    }

    return {
      ok: true,
      source: 'cloud',
      slug: row.slug,
      statusText: STATUS_SAVED_TO_CLOUD,
      finalisedAt: row.finalised_at ?? null,
      expiresAt: row.expires_at ?? null,
      mediaPublicIds: row.media_public_ids ?? [],
    };
  } catch (err) {
    const reason =
      err instanceof Error && err.message ? err.message : 'Network error';
    console.error('[Adorelet] Supabase gift save error:', reason, err);
    return {
      ok: true,
      source: 'local',
      slug: row.slug,
      statusText: STATUS_SAVED_LOCALLY_OFFLINE,
      finalisedAt: row.finalised_at ?? null,
      expiresAt: row.expires_at ?? null,
      mediaPublicIds: row.media_public_ids ?? [],
      errorCode: 'network_error',
      errorMessage: reason,
    };
  }
}

export interface LoadGiftOptions {
  client?: SupabaseGiftsClientLike | null;
  storage?: Storage | null;
  userId?: string | null;
  /** When false (default), unpublished/draft gifts are blocked and return { project: null, unpublished: true }. */
  allowDraft?: boolean;
}

/**
 * Loads a gift for `/gift/:id`:
 * 1. Supabase `public.gifts` (`get_public_gift_by_slug` / `select`)
 * 2. `localStorage` fallback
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
  let sawUnpublished = false;
  const allowDraft = Boolean(options.allowDraft);

  // 2. Query Supabase safely:
  // Prefer public safe RPC get_public_gift_by_slug (omits user_id, payment fields, emails),
  // falling back cleanly to explicit non-sensitive columns for owner previews or mock clients.
  if (client) {
    try {
      if (options.client === undefined && typeof client.rpc === 'function') {
        const rpcRes = await client.rpc('get_public_gift_by_slug', {
          gift_slug: cleanSlug,
        });
        const rpcRow = Array.isArray(rpcRes.data)
          ? rpcRes.data[0]
          : rpcRes.data;
        if (!rpcRes.error && rpcRow && isValidGiftProject(rpcRow.payload)) {
          const hydratedRpc = hydrateProjectFromSupabaseRow(rpcRow, cleanSlug);
          if (!allowDraft && !isGiftFinalised(hydratedRpc)) {
            sawUnpublished = true;
          } else {
            return {
              project: hydratedRpc,
              source: 'cloud',
              isExpired: isGiftExpired(hydratedRpc),
            };
          }
        }
      }

      const slugQuery = client
        .from(SUPABASE_GIFTS_TABLE)
        .select(
          'slug, title, recipient_name, payload, status, finalised_at, expires_at, view_count, first_opened_at, updated_at'
        )
        .eq('slug', cleanSlug);

      const { data, error } =
        typeof slugQuery.maybeSingle === 'function'
          ? await slugQuery.maybeSingle()
          : typeof slugQuery.single === 'function'
            ? await slugQuery.single()
            : { data: null, error: null };

      if (error && !isNotFoundRowError(error)) {
        cloudError = error.message || 'Could not query Supabase gifts table';
        console.error('[Adorelet] Supabase gift load failed:', cloudError);
      } else if (data && isValidGiftProject(data.payload)) {
        const hydrated = hydrateProjectFromSupabaseRow(data, cleanSlug);
        if (!allowDraft && !isGiftFinalised(hydrated)) {
          sawUnpublished = true;
        } else {
          return {
            project: hydrated,
            source: 'cloud',
            isExpired: isGiftExpired(hydrated),
          };
        }
      }
    } catch (err) {
      cloudError =
        err instanceof Error && err.message ? err.message : 'Network error';
      console.error('[Adorelet] Supabase gift load error:', cloudError, err);
    }
  }

  // 3. Fallback to localStorage (block unpublished drafts on public /gift/:id routes)
  const localGift = loadGiftByIdFromStorage(cleanSlug, storage);
  if (localGift) {
    const normalizedLocal = normalizeGiftProject(localGift);
    if (!allowDraft && !isGiftFinalised(normalizedLocal)) {
      sawUnpublished = true;
    } else {
      return {
        project: normalizedLocal,
        source: 'local',
        isExpired: isGiftExpired(normalizedLocal),
        ...(cloudError ? { errorMessage: cloudError } : {}),
      };
    }
  }

  return {
    project: null,
    source: 'none',
    isExpired: false,
    ...(sawUnpublished ? { unpublished: true } : {}),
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

function hydrateProjectFromSupabaseRow(
  row: Partial<SupabaseGiftRow>,
  fallbackSlug: string
): GiftProject {
  const payload = row.payload as GiftProject;
  const resolvedSlug = (row.slug || payload.id || fallbackSlug).trim();
  const resolvedStatus =
    row.status === 'finalised'
      ? 'finalised'
      : row.status === 'draft'
        ? 'draft'
        : isGiftFinalised(payload)
          ? 'finalised'
          : 'draft';
  const resolvedFinalisedAt = row.finalised_at ?? payload.finalisedAt ?? null;
  const resolvedExpiresAt = row.expires_at ?? payload.expiresAt ?? null;
  const resolvedMediaIds = Array.isArray(row.media_public_ids)
    ? row.media_public_ids
    : payload.mediaPublicIds;
  const resolvedViewCount =
    typeof row.view_count === 'number' && Number.isFinite(row.view_count) && row.view_count >= 0
      ? Math.floor(row.view_count)
      : typeof payload.viewCount === 'number' && Number.isFinite(payload.viewCount) && payload.viewCount >= 0
        ? Math.floor(payload.viewCount)
        : 0;
  const resolvedFirstOpenedAt =
    typeof row.first_opened_at === 'string' && row.first_opened_at.trim().length > 0
      ? row.first_opened_at.trim()
      : payload.firstOpenedAt ?? null;

  return normalizeGiftProject({
    ...payload,
    id: resolvedSlug,
    title: row.title || payload.title,
    updatedAt: row.updated_at || payload.updatedAt,
    status: resolvedStatus,
    ...(resolvedFinalisedAt ? { finalisedAt: resolvedFinalisedAt } : {}),
    ...(resolvedExpiresAt ? { expiresAt: resolvedExpiresAt } : {}),
    ...(resolvedMediaIds ? { mediaPublicIds: resolvedMediaIds } : {}),
    viewCount: resolvedViewCount,
    ...(resolvedFirstOpenedAt ? { firstOpenedAt: resolvedFirstOpenedAt } : {}),
  });
}

export function resolveGiftLifecycleStatus(
  project: Pick<GiftProject, 'status' | 'expiresAt'>,
  nowMs: number = Date.now()
): GiftLifecycleStatus {
  if (!isGiftFinalised(project)) {
    return 'draft';
  }
  return isGiftExpired(project, nowMs) ? 'expired' : 'finalised';
}

/**
 * Merges local `localStorage` drafts and Supabase `public.gifts` rows,
 * deduplicating by `slug` (keeping the finalised cloud version when sealed, or
 * the newest `updatedAt`), deriving lifecycle status (`draft` | `finalised` | `expired`),
 * and sorting newest-first.
 */
export function mergeLocalAndCloudGifts(
  localGifts: GiftProject[],
  cloudRows: Partial<SupabaseGiftRow>[],
  nowMs: number = Date.now()
): UnifiedGiftRecord[] {
  const bySlug = new Map<string, UnifiedGiftRecord>();

  for (const rawLocal of localGifts) {
    const normalized = normalizeGiftProject(rawLocal);
    const slug = normalized.id.trim();
    if (!slug) continue;
    const lifecycleStatus = resolveGiftLifecycleStatus(normalized, nowMs);
    bySlug.set(slug, {
      slug,
      project: normalized,
      isShared: lifecycleStatus !== 'draft',
      lifecycleStatus,
      expiresAt: normalized.expiresAt ?? null,
      storageOrigin: 'local',
      viewCount: normalized.viewCount ?? 0,
      firstOpenedAt: normalized.firstOpenedAt ?? null,
    });
  }

  for (const row of cloudRows) {
    if (!row || !isValidGiftProject(row.payload)) continue;
    const slug = (row.slug || row.payload.id || '').trim();
    if (!slug) continue;

    const cloudProject = hydrateProjectFromSupabaseRow(row, slug);
    const cloudLifecycle = resolveGiftLifecycleStatus(cloudProject, nowMs);

    const existing = bySlug.get(slug);
    if (!existing) {
      bySlug.set(slug, {
        slug,
        project: cloudProject,
        isShared: cloudLifecycle !== 'draft',
        lifecycleStatus: cloudLifecycle,
        expiresAt: cloudProject.expiresAt ?? null,
        storageOrigin: 'cloud',
        viewCount: cloudProject.viewCount ?? 0,
        firstOpenedAt: cloudProject.firstOpenedAt ?? null,
      });
      continue;
    }

    const localMs = parseTimestampMs(existing.project.updatedAt);
    const cloudMs = parseTimestampMs(cloudProject.updatedAt);
    // Once finalised in cloud, the cloud snapshot is authoritative and read-only
    const preferCloud =
      cloudLifecycle !== 'draft' || cloudMs >= localMs;
    const preferredProject = preferCloud ? cloudProject : existing.project;
    const preferredLifecycle = resolveGiftLifecycleStatus(preferredProject, nowMs);

    bySlug.set(slug, {
      slug,
      project: preferredProject,
      isShared: preferredLifecycle !== 'draft',
      lifecycleStatus: preferredLifecycle,
      expiresAt: preferredProject.expiresAt ?? null,
      storageOrigin: 'both',
      viewCount: cloudProject.viewCount ?? existing.viewCount ?? 0,
      firstOpenedAt: cloudProject.firstOpenedAt ?? existing.firstOpenedAt ?? null,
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
      console.error('[Adorelet] Supabase gifts list failed:', reason);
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
    console.error('[Adorelet] Supabase gifts list error:', reason, err);
    return {
      items: mergeLocalAndCloudGifts(localGifts, []),
      cloudSynced: false,
      errorMessage: reason,
    };
  }
}

export interface DeleteGiftOptions extends SaveGiftOptions {
  /** True when the gift exists in Supabase (requires auth & server confirmation before local removal) */
  isCloudBacked?: boolean;
}

export interface DeleteGiftResult {
  ok: boolean;
  deletedLocal: boolean;
  deletedCloud: boolean;
  errorMessage?: string;
}

/**
 * Safely deletes a gift:
 * - When Supabase is configured and the user is signed in (or the gift is cloud-backed),
 *   verifies `user_id` ownership and waits for server confirmation BEFORE removing from
 *   `localStorage` or the UI.
 * - Never deletes another user's row and never silently drops cloud cards on failure.
 */
export async function deleteGiftUnified(
  slug: string,
  options: DeleteGiftOptions = {}
): Promise<DeleteGiftResult> {
  const cleanSlug = slug.trim();
  if (!cleanSlug) {
    return {
      ok: false,
      deletedLocal: false,
      deletedCloud: false,
      errorMessage: 'Missing gift identifier.',
    };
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

  const signedInUserId =
    typeof options.userId === 'string' && options.userId.trim().length > 0
      ? options.userId.trim()
      : null;

  // Local-only environment (no Supabase configured)
  if (!client) {
    deleteGiftFromStorage(cleanSlug, storage);
    return { ok: true, deletedLocal: true, deletedCloud: false };
  }

  // Guest trying to delete: cloud-backed records require sign-in; local-only drafts can delete locally
  if (!signedInUserId) {
    if (options.isCloudBacked) {
      return {
        ok: false,
        deletedLocal: false,
        deletedCloud: false,
        errorMessage: 'Please sign in to delete cloud keepsakes.',
      };
    }
    deleteGiftFromStorage(cleanSlug, storage);
    return { ok: true, deletedLocal: true, deletedCloud: false };
  }

  try {
    const tableApi = client.from(SUPABASE_GIFTS_TABLE);
    if (typeof tableApi.delete !== 'function') {
      deleteGiftFromStorage(cleanSlug, storage);
      return { ok: true, deletedLocal: true, deletedCloud: false };
    }

    const slugQuery = tableApi.delete().eq('slug', cleanSlug);
    const { error } =
      typeof slugQuery.eq === 'function'
        ? await slugQuery.eq('user_id', signedInUserId)
        : await slugQuery;

    if (error) {
      const reason = error.message || 'Could not delete keepsake from cloud.';
      console.error('[Adorelet] Supabase gift delete failed:', reason);
      return {
        ok: false,
        deletedLocal: false,
        deletedCloud: false,
        errorMessage: reason,
      };
    }

    // Only remove from localStorage AFTER server confirmation succeeds
    deleteGiftFromStorage(cleanSlug, storage);
    return { ok: true, deletedLocal: true, deletedCloud: true };
  } catch (err) {
    const reason =
      err instanceof Error && err.message ? err.message : 'Network error';
    console.error('[Adorelet] Supabase gift delete error:', reason, err);
    return {
      ok: false,
      deletedLocal: false,
      deletedCloud: false,
      errorMessage: reason,
    };
  }
}
