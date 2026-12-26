import {
  updateBouquetChapterInProject,
  updateDrawingChapterInProject,
  updateLetterChapterInProject,
  updateMusicChapterInProject,
  updateOpenWhenChapterInProject,
  updatePolaroidsChapterInProject,
  type GiftProject,
} from '../utils/giftProject';
import { isLocalDrawingDataUrl } from '../utils/drawing';
import {
  dataUrlToBlob,
  extractCloudinaryPublicIdFromUrl,
  isCloudinaryConfigured,
  uploadAudioMedia,
  uploadDataUrlImage,
  type MediaUploadResult,
  type UploadMediaOptions,
} from './mediaUpload';

export type MediaAssetLocation =
  | { kind: 'polaroid'; chapterId: string; photoId: string }
  | { kind: 'locket'; chapterId: string }
  | { kind: 'drawing'; chapterId: string }
  | { kind: 'open_when'; chapterId: string; envelopeId: string; nestedInLetter: boolean }
  | { kind: 'photo_petal'; chapterId: string; petalIndex: number }
  | { kind: 'popup_gif' }
  | { kind: 'lock_photo' }
  | { kind: 'digicam_cover' }
  | { kind: 'stamp_avatar' }
  | { kind: 'voice_note'; chapterId: string };

export interface FailedMediaUploadItem {
  id: string;
  label: string;
  previewUrl: string;
  isAudio?: boolean;
  errorMessage: string;
  location: MediaAssetLocation;
}

export interface MediaSyncDetailedResult {
  project: GiftProject;
  failedItems: FailedMediaUploadItem[];
  uploadedCount: number;
}

export interface RetryMediaResult {
  ok: boolean;
  project: GiftProject;
  errorMessage?: string;
}

export interface MediaSyncDeps {
  cloudinaryConfigured?: boolean;
  uploadDataUrl?: (
    dataUrl: string,
    fileName?: string,
    options?: UploadMediaOptions
  ) => Promise<MediaUploadResult>;
  uploadAudio?: (
    fileOrBlob: File | Blob,
    fallbackName?: string,
    options?: UploadMediaOptions
  ) => Promise<MediaUploadResult>;
}

function isRemoteHttpUrl(url?: unknown): url is string {
  return typeof url === 'string' && /^https?:\/\//i.test(url.trim());
}

function isBase64DataUrl(url?: unknown): url is string {
  return typeof url === 'string' && /^data:/i.test(url.trim());
}

function collectExistingPublicIds(project: GiftProject): Set<string> {
  const ids = new Set<string>();
  if (Array.isArray(project.mediaPublicIds)) {
    for (const id of project.mediaPublicIds) {
      if (typeof id === 'string' && id.trim()) ids.add(id.trim());
    }
  }
  const addFromUrl = (url?: unknown) => {
    const id = extractCloudinaryPublicIdFromUrl(url);
    if (id) ids.add(id);
  };
  for (const ch of project.chapters) {
    if (ch.type === 'polaroids') {
      ch.data.photos.forEach((p) => addFromUrl(p.imageUrl));
      addFromUrl(ch.data.locket.photoUrl);
    } else if (ch.type === 'drawing') {
      addFromUrl(ch.data.imageUrl);
    } else if (ch.type === 'spotify_songs') {
      addFromUrl(ch.data.voiceNote?.audioUrl);
    } else if (ch.type === 'open_when') {
      ch.data.envelopes.forEach((e) => addFromUrl(e.photoUrl));
    } else if (ch.type === 'letter' && ch.data.openWhen) {
      ch.data.openWhen.envelopes.forEach((e) => addFromUrl(e.photoUrl));
    } else if (ch.type === 'bouquet' && Array.isArray(ch.data.photoPetals)) {
      ch.data.photoPetals.forEach((u) => addFromUrl(u));
    }
  }
  addFromUrl(project.yesNoGate?.customGifUrl);
  addFromUrl(project.lock?.photoUrl);
  addFromUrl(project.digicamCover?.photoUrl);
  addFromUrl(project.ending?.coverAvatarUrl);
  return ids;
}

function applyUploadedUrlToProject(
  project: GiftProject,
  location: MediaAssetLocation,
  uploadedUrl: string,
  mode: 'cloudinary' | 'local' = 'cloudinary'
): GiftProject {
  switch (location.kind) {
    case 'drawing':
      return updateDrawingChapterInProject(project, location.chapterId, (prev) => ({
        ...prev,
        imageUrl: uploadedUrl,
        uploadMode: mode,
      }));

    case 'polaroid':
      return updatePolaroidsChapterInProject(project, location.chapterId, (prev) => ({
        ...prev,
        photos: prev.photos.map((p) =>
          p.id === location.photoId
            ? {
                ...p,
                imageUrl: uploadedUrl,
                uploadMode: mode,
                uploadStatus: 'ready',
                uploadError: undefined,
              }
            : p
        ),
      }));

    case 'locket':
      return updatePolaroidsChapterInProject(project, location.chapterId, (prev) => ({
        ...prev,
        locket: { ...prev.locket, photoUrl: uploadedUrl },
      }));

    case 'voice_note':
      return updateMusicChapterInProject(project, location.chapterId, (prev) =>
        prev.voiceNote
          ? {
              ...prev,
              voiceNote: {
                ...prev.voiceNote,
                audioUrl: uploadedUrl,
                uploadMode: mode,
              },
            }
          : prev
      );

    case 'open_when':
      if (location.nestedInLetter) {
        const target = project.chapters.find(
          (ch) => ch.id === location.chapterId && ch.type === 'letter'
        );
        const currentOw =
          target?.type === 'letter' ? target.data.openWhen : undefined;
        if (!currentOw) return project;
        return updateLetterChapterInProject(project, location.chapterId, {
          openWhen: {
            ...currentOw,
            envelopes: currentOw.envelopes.map((env) =>
              env.id === location.envelopeId ? { ...env, photoUrl: uploadedUrl } : env
            ),
          },
        });
      }
      return updateOpenWhenChapterInProject(project, location.chapterId, (prev) => ({
        ...prev,
        envelopes: prev.envelopes.map((env) =>
          env.id === location.envelopeId ? { ...env, photoUrl: uploadedUrl } : env
        ),
      }));

    case 'photo_petal':
      return updateBouquetChapterInProject(project, location.chapterId, (prev) => {
        const nextPetals = Array.isArray(prev.photoPetals) ? [...prev.photoPetals] : [];
        if (location.petalIndex >= 0 && location.petalIndex < nextPetals.length) {
          nextPetals[location.petalIndex] = uploadedUrl;
        }
        return { ...prev, photoPetals: nextPetals };
      });

    case 'popup_gif':
      return project.yesNoGate
        ? {
            ...project,
            yesNoGate: { ...project.yesNoGate, customGifUrl: uploadedUrl },
          }
        : project;

    case 'lock_photo':
      return {
        ...project,
        lock: { ...project.lock, photoUrl: uploadedUrl },
      };

    case 'digicam_cover':
      return project.digicamCover
        ? {
            ...project,
            digicamCover: { ...project.digicamCover, photoUrl: uploadedUrl },
          }
        : project;

    case 'stamp_avatar':
      return project.ending
        ? {
            ...project,
            ending: { ...project.ending, coverAvatarUrl: uploadedUrl },
          }
        : project;

    default:
      return project;
  }
}

function markPolaroidFailureInProject(
  project: GiftProject,
  location: MediaAssetLocation,
  errorMessage: string
): GiftProject {
  if (location.kind !== 'polaroid') return project;
  return updatePolaroidsChapterInProject(project, location.chapterId, (prev) => ({
    ...prev,
    photos: prev.photos.map((p) =>
      p.id === location.photoId
        ? { ...p, uploadStatus: 'failed', uploadError: errorMessage }
        : p
    ),
  }));
}

function getFileNameForLocation(location: MediaAssetLocation, projectId: string): string {
  switch (location.kind) {
    case 'drawing':
      return `adorelet-sketch-${location.chapterId}.webp`;
    case 'polaroid':
      return `adorelet-photo-${location.photoId}.webp`;
    case 'locket':
      return `adorelet-locket-${location.chapterId}.webp`;
    case 'voice_note':
      return `adorelet-voice-${location.chapterId}.webm`;
    case 'open_when':
      return `adorelet-open-when-${location.envelopeId}.webp`;
    case 'photo_petal':
      return `adorelet-photo-petal-${location.chapterId}-${location.petalIndex}.webp`;
    case 'popup_gif':
      return `adorelet-popup-${projectId}.gif`;
    case 'lock_photo':
      return `adorelet-lock-photo-${projectId}.webp`;
    case 'digicam_cover':
      return `adorelet-digicam-cover-${projectId}.webp`;
    case 'stamp_avatar':
      return `adorelet-stamp-avatar-${projectId}.webp`;
  }
}

/**
 * Uploads all pending local base64 media in `project` to Cloudinary when configured.
 * Never drops failed items: keeps every local preview visible in the returned `project`
 * and returns a structured `failedItems` array so the UI can show per-item Retry Upload
 * and Retry All Failed controls before allowing finalisation.
 */
export async function syncLocalMediaToCloudinaryDetailed(
  project: GiftProject,
  deps: MediaSyncDeps = {}
): Promise<MediaSyncDetailedResult> {
  const configured =
    deps.cloudinaryConfigured !== undefined
      ? deps.cloudinaryConfigured
      : isCloudinaryConfigured();

  if (!configured) {
    return { project, failedItems: [], uploadedCount: 0 };
  }

  const uploadImg = deps.uploadDataUrl ?? uploadDataUrlImage;
  const uploadAud = deps.uploadAudio ?? uploadAudioMedia;

  let updated = project;
  let uploadedCount = 0;
  const failedItems: FailedMediaUploadItem[] = [];
  const collectedPublicIds = collectExistingPublicIds(project);

  const trackPublicId = (res: { publicId?: string; url?: string }) => {
    const id =
      res.publicId?.trim() || extractCloudinaryPublicIdFromUrl(res.url) || null;
    if (id) collectedPublicIds.add(id);
  };

  const attemptImage = async (
    id: string,
    label: string,
    dataUrl: string,
    location: MediaAssetLocation
  ) => {
    const fileName = getFileNameForLocation(location, updated.id);
    try {
      const res = await uploadImg(dataUrl, fileName);
      if (!res.isLocalFallback && isRemoteHttpUrl(res.url)) {
        trackPublicId(res);
        updated = applyUploadedUrlToProject(updated, location, res.url, res.mode);
        uploadedCount += 1;
        return;
      }
      const errMsg = res.errorMessage || 'Upload failed — check your connection and retry.';
      updated = markPolaroidFailureInProject(updated, location, errMsg);
      failedItems.push({
        id,
        label,
        previewUrl: dataUrl,
        errorMessage: errMsg,
        location,
      });
    } catch (err) {
      const errMsg =
        err instanceof Error && err.message
          ? err.message
          : 'Upload failed — check your connection and retry.';
      updated = markPolaroidFailureInProject(updated, location, errMsg);
      failedItems.push({
        id,
        label,
        previewUrl: dataUrl,
        errorMessage: errMsg,
        location,
      });
    }
  };

  for (const chapter of project.chapters) {
    if (chapter.type === 'drawing' && isLocalDrawingDataUrl(chapter.data.imageUrl)) {
      await attemptImage(
        `drawing:${chapter.id}`,
        'Hand-drawn sketch',
        chapter.data.imageUrl,
        { kind: 'drawing', chapterId: chapter.id }
      );
    }

    if (chapter.type === 'polaroids') {
      for (let i = 0; i < chapter.data.photos.length; i += 1) {
        const photo = chapter.data.photos[i];
        if (!isBase64DataUrl(photo.imageUrl)) continue;
        await attemptImage(
          `polaroid:${chapter.id}:${photo.id}`,
          photo.caption?.trim() || `Photo ${i + 1}`,
          photo.imageUrl,
          { kind: 'polaroid', chapterId: chapter.id, photoId: photo.id }
        );
      }

      if (
        chapter.data.locket.enabled &&
        isBase64DataUrl(chapter.data.locket.photoUrl)
      ) {
        await attemptImage(
          `locket:${chapter.id}`,
          'Keepsake Locket photo',
          chapter.data.locket.photoUrl,
          { kind: 'locket', chapterId: chapter.id }
        );
      }
    }

    if (
      chapter.type === 'spotify_songs' &&
      chapter.data.voiceNote &&
      isBase64DataUrl(chapter.data.voiceNote.audioUrl)
    ) {
      const location: MediaAssetLocation = {
        kind: 'voice_note',
        chapterId: chapter.id,
      };
      try {
        const blob = dataUrlToBlob(chapter.data.voiceNote.audioUrl);
        const res = await uploadAud(blob, getFileNameForLocation(location, updated.id));
        if (!res.isLocalFallback && isRemoteHttpUrl(res.url)) {
          trackPublicId(res);
          updated = applyUploadedUrlToProject(updated, location, res.url, res.mode);
          uploadedCount += 1;
        } else {
          failedItems.push({
            id: `voice:${chapter.id}`,
            label: chapter.data.voiceNote.label || 'Voice note',
            previewUrl: chapter.data.voiceNote.audioUrl,
            isAudio: true,
            errorMessage:
              res.errorMessage || 'Audio upload failed — tap retry to try again.',
            location,
          });
        }
      } catch (err) {
        failedItems.push({
          id: `voice:${chapter.id}`,
          label: chapter.data.voiceNote.label || 'Voice note',
          previewUrl: chapter.data.voiceNote.audioUrl,
          isAudio: true,
          errorMessage:
            err instanceof Error && err.message
              ? err.message
              : 'Audio upload failed — tap retry to try again.',
          location,
        });
      }
    }

    if (chapter.type === 'open_when') {
      for (const envelope of chapter.data.envelopes) {
        if (!isBase64DataUrl(envelope.photoUrl)) continue;
        await attemptImage(
          `open_when:${chapter.id}:${envelope.id}`,
          envelope.label?.trim() || 'Envelope photo',
          envelope.photoUrl,
          {
            kind: 'open_when',
            chapterId: chapter.id,
            envelopeId: envelope.id,
            nestedInLetter: false,
          }
        );
      }
    }

    if (chapter.type === 'letter' && chapter.data.openWhen) {
      for (const envelope of chapter.data.openWhen.envelopes) {
        if (!isBase64DataUrl(envelope.photoUrl)) continue;
        await attemptImage(
          `letter_open_when:${chapter.id}:${envelope.id}`,
          envelope.label?.trim() || 'Open When photo',
          envelope.photoUrl,
          {
            kind: 'open_when',
            chapterId: chapter.id,
            envelopeId: envelope.id,
            nestedInLetter: true,
          }
        );
      }
    }

    if (chapter.type === 'bouquet' && Array.isArray(chapter.data.photoPetals)) {
      for (let i = 0; i < chapter.data.photoPetals.length; i += 1) {
        const petalUrl = chapter.data.photoPetals[i];
        if (!isBase64DataUrl(petalUrl)) continue;
        await attemptImage(
          `petal:${chapter.id}:${i}`,
          `Photo-petal bloom ${i + 1}`,
          petalUrl,
          { kind: 'photo_petal', chapterId: chapter.id, petalIndex: i }
        );
      }
    }
  }

  if (isBase64DataUrl(updated.yesNoGate?.customGifUrl)) {
    await attemptImage(
      `popup_gif:${updated.id}`,
      'Opening popup GIF',
      updated.yesNoGate!.customGifUrl!,
      { kind: 'popup_gif' }
    );
  }

  if (isBase64DataUrl(updated.lock?.photoUrl)) {
    await attemptImage(
      `lock_photo:${updated.id}`,
      'Heart-photo keypad portrait',
      updated.lock.photoUrl!,
      { kind: 'lock_photo' }
    );
  }

  if (isBase64DataUrl(updated.digicamCover?.photoUrl)) {
    await attemptImage(
      `digicam_cover:${updated.id}`,
      'Retro digicam cover photo',
      updated.digicamCover!.photoUrl,
      { kind: 'digicam_cover' }
    );
  }

  if (isBase64DataUrl(updated.ending?.coverAvatarUrl)) {
    await attemptImage(
      `stamp_avatar:${updated.id}`,
      'Keepsake stamp portrait',
      updated.ending!.coverAvatarUrl,
      { kind: 'stamp_avatar' }
    );
  }

  return {
    project: {
      ...updated,
      mediaPublicIds: Array.from(collectedPublicIds),
    },
    failedItems,
    uploadedCount,
  };
}

/**
 * Retries uploading a single failed local media item to Cloudinary while keeping
 * its local preview intact if the retry fails again.
 */
export async function retrySingleFailedMediaUpload(
  project: GiftProject,
  item: FailedMediaUploadItem,
  deps: MediaSyncDeps = {}
): Promise<RetryMediaResult> {
  const uploadImg = deps.uploadDataUrl ?? uploadDataUrlImage;
  const uploadAud = deps.uploadAudio ?? uploadAudioMedia;
  const fileName = getFileNameForLocation(item.location, project.id);

  try {
    const res = item.isAudio
      ? await uploadAud(dataUrlToBlob(item.previewUrl), fileName)
      : await uploadImg(item.previewUrl, fileName);

    if (!res.isLocalFallback && isRemoteHttpUrl(res.url)) {
      const publicIds = collectExistingPublicIds(project);
      const id =
        res.publicId?.trim() || extractCloudinaryPublicIdFromUrl(res.url) || null;
      if (id) publicIds.add(id);

      const nextProject = {
        ...applyUploadedUrlToProject(project, item.location, res.url, res.mode),
        mediaPublicIds: Array.from(publicIds),
      };
      return { ok: true, project: nextProject };
    }

    const errMsg = res.errorMessage || 'Upload failed again. Please retry.';
    return {
      ok: false,
      project: markPolaroidFailureInProject(project, item.location, errMsg),
      errorMessage: errMsg,
    };
  } catch (err) {
    const errMsg =
      err instanceof Error && err.message
        ? err.message
        : 'Upload failed again. Please retry.';
    return {
      ok: false,
      project: markPolaroidFailureInProject(project, item.location, errMsg),
      errorMessage: errMsg,
    };
  }
}

export async function retryAllFailedMediaUploads(
  project: GiftProject,
  items: FailedMediaUploadItem[],
  deps: MediaSyncDeps = {}
): Promise<{
  project: GiftProject;
  remainingFailures: FailedMediaUploadItem[];
}> {
  let currentProject = project;
  const remainingFailures: FailedMediaUploadItem[] = [];

  for (const item of items) {
    const result = await retrySingleFailedMediaUpload(currentProject, item, deps);
    currentProject = result.project;
    if (!result.ok) {
      remainingFailures.push({
        ...item,
        errorMessage: result.errorMessage || item.errorMessage,
      });
    }
  }

  return { project: currentProject, remainingFailures };
}
