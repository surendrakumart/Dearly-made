import {
  normalizeAmbientTrackId,
  type AmbientBgmTrackId,
} from './ambientChime';

export const MAX_POLAROIDS = 8;
export const MAX_SPOTIFY_TRACKS = 6;
export const MAX_VOICE_SECONDS = 30;

export type PolaroidWashiTone = 'rose' | 'sage' | 'gold' | 'teal';

export type PolaroidLayoutStyle =
  | 'scrapbook'
  | 'scattered_wall'
  | 'clothesline'
  | 'gallery_wall'
  | 'photo_booth_strip'
  | 'memory_universe';

export interface PolaroidLayoutOption {
  id: PolaroidLayoutStyle;
  label: string;
  shortLabel: string;
  description: string;
}

export const POLAROID_LAYOUT_OPTIONS: PolaroidLayoutOption[] = [
  {
    id: 'scrapbook',
    label: 'Washi-Taped Polaroids',
    shortLabel: 'Washi Polaroids',
    description: 'Tilted prints pinned with pastel washi tape',
  },
  {
    id: 'scattered_wall',
    label: 'Scattered Polaroid Wall',
    shortLabel: 'Scattered Wall',
    description: 'Overlapping taped snapshots with paper-cut scrapbook title',
  },
  {
    id: 'clothesline',
    label: 'Fairy-Light Clothesline',
    shortLabel: 'Clothesline',
    description: 'Swinging wooden clothespins on glowing twine',
  },
  {
    id: 'gallery_wall',
    label: 'Vintage Gallery Wall',
    shortLabel: 'Gallery Wall',
    description: 'Curated heirloom frames with plaque captions',
  },
  {
    id: 'photo_booth_strip',
    label: 'Photo-Booth Film Strip',
    shortLabel: 'Film Strip',
    description: 'Freshly dispensed 4-frame darkroom strip & tilted side prints',
  },
  {
    id: 'memory_universe',
    label: 'Memory Universe (3D Galaxy)',
    shortLabel: '3D Galaxy',
    description: 'Interactive 3D particle heart & orbiting star galaxy (always shown last)',
  },
];

export type GalleryFrameVariant =
  | 'gold_oval'
  | 'walnut_arch'
  | 'brass_rect'
  | 'cream_mat';

const GALLERY_FRAME_CYCLE: GalleryFrameVariant[] = [
  'gold_oval',
  'walnut_arch',
  'brass_rect',
  'cream_mat',
];

export function getGalleryFrameVariant(index: number): GalleryFrameVariant {
  return GALLERY_FRAME_CYCLE[Math.abs(index) % GALLERY_FRAME_CYCLE.length];
}

export interface ClotheslineSwaySpec {
  swayFromDeg: number;
  swayToDeg: number;
  durationSec: number;
  dropPx: number;
}

export function getClotheslineSwaySpec(index: number): ClotheslineSwaySpec {
  const direction = index % 2 === 0 ? 1 : -1;
  const amp = 1.6 + (index % 3) * 0.2; // stays gently within -2deg .. +2deg
  return {
    swayFromDeg: Number((-amp * direction).toFixed(2)),
    swayToDeg: Number((amp * direction).toFixed(2)),
    durationSec: 4.2 + (index % 4) * 0.65,
    dropPx: index % 2 === 1 ? 8 : 0,
  };
}

export function formatPlaybackTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const whole = Math.floor(sec);
  const mins = Math.floor(whole / 60);
  const rem = whole % 60;
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}

export type PolaroidFrameStyle =
  | 'classic_polaroid'
  | 'deckled_vintage'
  | 'darkroom_film'
  | 'heirloom_gold'
  | 'linen_mat'
  | 'frameless';

export interface PolaroidFrameOption {
  id: PolaroidFrameStyle;
  label: string;
  description: string;
  swatchBg: string;
  swatchBorder: string;
  swatchAccent?: string;
  isDark?: boolean;
}

export const POLAROID_FRAME_OPTIONS: PolaroidFrameOption[] = [
  {
    id: 'classic_polaroid',
    label: 'Classic Polaroid',
    description: 'Warm ivory instant-film border with thicker chin',
    swatchBg: '#FFFDF9',
    swatchBorder: '#E2D7C0',
  },
  {
    id: 'deckled_vintage',
    label: 'Vintage Deckled',
    description: 'Aged cream parchment with organic torn paper edge',
    swatchBg: '#F6ECD8',
    swatchBorder: '#D5C2A1',
  },
  {
    id: 'darkroom_film',
    label: '35mm Darkroom',
    description: 'Matte charcoal film frame with amber frame stamp',
    swatchBg: '#23201F',
    swatchBorder: '#433C39',
    swatchAccent: '#E4A857',
    isDark: true,
  },
  {
    id: 'heirloom_gold',
    label: 'Heirloom Gold',
    description: 'Warm cream card with brushed-gold hairline inlay',
    swatchBg: '#FBF6EB',
    swatchBorder: '#C99B53',
    swatchAccent: '#C99B53',
  },
  {
    id: 'linen_mat',
    label: 'Linen Mat',
    description: 'Woven cream mat board with recessed inner bevel',
    swatchBg: '#F1E8D8',
    swatchBorder: '#CFC0A7',
  },
  {
    id: 'frameless',
    label: 'Minimal Print',
    description: 'Thin crisp white border with soft lifted paper shadow',
    swatchBg: '#FFFFFF',
    swatchBorder: '#E6E2DA',
  },
];

export interface PhotoCrop {
  posX: number;
  posY: number;
  scale: number;
}

export type LegacyPhotoCropInput = Partial<PhotoCrop> & {
  x?: number;
  y?: number;
};

export const MIN_PHOTO_ZOOM = 1;
export const MAX_PHOTO_ZOOM = 2.5;

export const DEFAULT_PHOTO_CROP: PhotoCrop = {
  posX: 50,
  posY: 50,
  scale: 1,
};

const VALID_FRAME_STYLES: PolaroidFrameStyle[] = [
  'classic_polaroid',
  'deckled_vintage',
  'darkroom_film',
  'heirloom_gold',
  'linen_mat',
  'frameless',
];

export function normalizePolaroidFrameStyle(raw: unknown): PolaroidFrameStyle {
  if (typeof raw === 'string' && VALID_FRAME_STYLES.includes(raw as PolaroidFrameStyle)) {
    return raw as PolaroidFrameStyle;
  }
  return 'classic_polaroid';
}

function clampFocalPercent(value: number): number {
  const clamped = Number(Math.max(0, Math.min(100, value)).toFixed(2));
  return clamped === 0 ? 0 : clamped;
}

/**
 * Normalizes and clamps photo framing to `{ posX: 0..100, posY: 0..100, scale: 1..2.5 }`.
 * Migrates older `{ x, y, scale }` drafts smoothly into focal percentage coordinates.
 */
export function clampPhotoCrop(crop?: LegacyPhotoCropInput | null): PhotoCrop {
  const rawScale =
    typeof crop?.scale === 'number' && Number.isFinite(crop.scale)
      ? crop.scale
      : MIN_PHOTO_ZOOM;
  const scale = Number(
    Math.max(MIN_PHOTO_ZOOM, Math.min(MAX_PHOTO_ZOOM, rawScale)).toFixed(2)
  );

  let rawPosX = 50;
  if (typeof crop?.posX === 'number' && Number.isFinite(crop.posX)) {
    rawPosX = crop.posX;
  } else if (typeof crop?.x === 'number' && Number.isFinite(crop.x)) {
    rawPosX = 50 - crop.x;
  }

  let rawPosY = 50;
  if (typeof crop?.posY === 'number' && Number.isFinite(crop.posY)) {
    rawPosY = crop.posY;
  } else if (typeof crop?.y === 'number' && Number.isFinite(crop.y)) {
    rawPosY = 50 - crop.y;
  }

  return {
    posX: clampFocalPercent(rawPosX),
    posY: clampFocalPercent(rawPosY),
    scale,
  };
}

/**
 * Exact inline image styles for clipped `object-cover` frames.
 * Because `transformOrigin` matches `objectPosition`, edges can never pull inside
 * the clipped frame for any `posX/posY` in `0..100` and `scale` in `1..2.5`.
 */
export function getPhotoCropImageStyle(crop?: LegacyPhotoCropInput | null): {
  objectPosition: string;
  transform: string;
  transformOrigin: string;
} {
  const safe = clampPhotoCrop(crop);
  const focal = `${safe.posX}% ${safe.posY}%`;
  return {
    objectPosition: focal,
    transform: `scale(${safe.scale})`,
    transformOrigin: focal,
  };
}

/**
 * Computes next `{ posX, posY, scale }` from pointer drag pixel deltas (`dxPx`, `dyPx`),
 * supporting true 1:1 repositioning along any overflowing axis even at `1.0x` zoom
 * and along both X & Y axes whenever zoomed in (`scale > 1`).
 */
export function computeDraggedPhotoCrop(params: {
  startCrop: PhotoCrop;
  dxPx: number;
  dyPx: number;
  boxWidth: number;
  boxHeight: number;
  naturalWidth?: number;
  naturalHeight?: number;
  scale?: number;
}): PhotoCrop {
  const {
    startCrop,
    dxPx,
    dyPx,
    boxWidth,
    boxHeight,
    naturalWidth = 0,
    naturalHeight = 0,
  } = params;
  const nextScale = Number(
    Math.max(
      MIN_PHOTO_ZOOM,
      Math.min(MAX_PHOTO_ZOOM, params.scale ?? startCrop.scale)
    ).toFixed(2)
  );

  if (boxWidth <= 0 || boxHeight <= 0) {
    return clampPhotoCrop({ ...startCrop, scale: nextScale });
  }

  let coverWidth = boxWidth;
  let coverHeight = boxHeight;
  if (naturalWidth > 0 && naturalHeight > 0) {
    const coverScale = Math.max(
      boxWidth / naturalWidth,
      boxHeight / naturalHeight
    );
    coverWidth = naturalWidth * coverScale;
    coverHeight = naturalHeight * coverScale;
  }

  const totalRangeX = coverWidth * nextScale - boxWidth;
  const totalRangeY = coverHeight * nextScale - boxHeight;

  // Fallback range when natural dimensions aren't loaded yet so dragging never feels dead
  const fallbackRangeX =
    naturalWidth <= 0 && nextScale <= 1.001 ? boxWidth * 0.5 : 0;
  const fallbackRangeY =
    naturalHeight <= 0 && nextScale <= 1.001 ? boxHeight * 0.5 : 0;

  const effectiveRangeX = totalRangeX > 1 ? totalRangeX : fallbackRangeX;
  const effectiveRangeY = totalRangeY > 1 ? totalRangeY : fallbackRangeY;

  const nextPosX =
    effectiveRangeX > 0
      ? startCrop.posX - (dxPx / effectiveRangeX) * 100
      : startCrop.posX;
  const nextPosY =
    effectiveRangeY > 0
      ? startCrop.posY - (dyPx / effectiveRangeY) * 100
      : startCrop.posY;

  return clampPhotoCrop({
    posX: nextPosX,
    posY: nextPosY,
    scale: nextScale,
  });
}

export function isDefaultPhotoCrop(crop?: LegacyPhotoCropInput | null): boolean {
  const safe = clampPhotoCrop(crop);
  return (
    Math.abs(safe.posX - 50) < 0.01 &&
    Math.abs(safe.posY - 50) < 0.01 &&
    Math.abs(safe.scale - 1) < 0.01
  );
}

export interface PolaroidPhotoItem {
  id: string;
  imageUrl: string;
  caption: string;
  date: string;
  tiltDeg: number;
  washiTone: PolaroidWashiTone;
  uploadMode?: 'cloudinary' | 'local';
  uploadStatus?: 'ready' | 'failed';
  uploadError?: string;
  frameStyle?: PolaroidFrameStyle;
  crop?: PhotoCrop;
}

export interface KeepsakeLocketData {
  enabled: boolean;
  photoUrl: string;
  engraving: string;
}

export interface PolaroidsChapterData {
  photos: PolaroidPhotoItem[];
  locket: KeepsakeLocketData;
  layoutStyle?: PolaroidLayoutStyle;
  stripCaption?: string;
  stripDate?: string;
  scrapbookHeadline?: string;
  cutoutHeadlineEnabled?: boolean;
}

export interface SpotifyTrackItem {
  id: string;
  trackId: string;
  url: string;
  note?: string;
}

export interface YouTubeEmbedData {
  url: string;
  videoId: string;
  label: string;
}

export const DEFAULT_YOUTUBE_LABEL = 'A song that reminds me of us';

export interface VoiceNoteData {
  audioUrl: string;
  label: string;
  durationSec?: number;
  source?: 'recorded' | 'uploaded';
  uploadMode?: 'cloudinary' | 'local';
}

export interface MusicChapterData {
  voiceNote: VoiceNoteData | null;
  tracks: SpotifyTrackItem[];
  youtubeTrack?: YouTubeEmbedData | null;
  ambientEnabled: boolean;
  ambientTrack?: AmbientBgmTrackId;
}

export interface FinaleChapterData {
  closingLine: string;
  subLine: string;
  typewriter: boolean;
}

const NATURAL_TILTS = [-4.2, 3.4, -2.6, 4.6, -3.5, 2.3, -4.8, 3.8];
const WASHI_TONES: PolaroidWashiTone[] = ['rose', 'gold', 'sage', 'teal'];

let mediaUidCounter = 0;
function nextMediaUid(prefix: string): string {
  mediaUidCounter += 1;
  const stamp = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 5);
  return `${prefix}-${stamp}-${rand}-${mediaUidCounter}`;
}

export function getPolaroidTiltDeg(index: number): number {
  return NATURAL_TILTS[Math.abs(index) % NATURAL_TILTS.length];
}

export function getPolaroidWashiTone(index: number): PolaroidWashiTone {
  return WASHI_TONES[Math.abs(index) % WASHI_TONES.length];
}

export function normalizePolaroidLayoutStyle(raw: unknown): PolaroidLayoutStyle {
  if (
    raw === 'clothesline' ||
    raw === 'gallery_wall' ||
    raw === 'scrapbook' ||
    raw === 'scattered_wall' ||
    raw === 'photo_booth_strip' ||
    raw === 'memory_universe'
  ) {
    return raw;
  }
  return 'scrapbook';
}

// ============================================================================
// POLAROIDS & KEEPSAKE LOCKET
// ============================================================================

export function createDefaultPolaroidsData(
  overrides: Partial<PolaroidsChapterData> = {}
): PolaroidsChapterData {
  return {
    photos: [],
    locket: {
      enabled: false,
      photoUrl: '',
      engraving: 'Always',
    },
    layoutStyle: 'scrapbook',
    stripCaption: 'Captured moments, kept forever',
    stripDate: '',
    ...overrides,
  };
}

export function normalizePolaroidsData(raw: unknown): PolaroidsChapterData {
  if (!raw || typeof raw !== 'object') {
    return createDefaultPolaroidsData();
  }
  const candidate = raw as Partial<PolaroidsChapterData>;
  const photos: PolaroidPhotoItem[] = Array.isArray(candidate.photos)
    ? candidate.photos
        .filter(
          (item): item is PolaroidPhotoItem =>
            Boolean(item && typeof item === 'object' && typeof item.imageUrl === 'string' && item.imageUrl.length > 0)
        )
        .slice(0, MAX_POLAROIDS)
        .map((item, idx) => ({
          id: typeof item.id === 'string' && item.id ? item.id : nextMediaUid('pol'),
          imageUrl: item.imageUrl,
          caption: typeof item.caption === 'string' ? item.caption : '',
          date: typeof item.date === 'string' ? item.date : '',
          tiltDeg:
            typeof item.tiltDeg === 'number' && Number.isFinite(item.tiltDeg)
              ? Math.max(-5, Math.min(5, item.tiltDeg))
              : getPolaroidTiltDeg(idx),
          washiTone: WASHI_TONES.includes(item.washiTone)
            ? item.washiTone
            : getPolaroidWashiTone(idx),
          uploadMode: item.uploadMode === 'cloudinary' ? 'cloudinary' : 'local',
          ...(item.uploadStatus === 'failed' || item.uploadStatus === 'ready'
            ? { uploadStatus: item.uploadStatus }
            : {}),
          ...(typeof item.uploadError === 'string' && item.uploadError.trim()
            ? { uploadError: item.uploadError }
            : {}),
          frameStyle: normalizePolaroidFrameStyle(item.frameStyle),
          crop: clampPhotoCrop(item.crop),
        }))
    : [];

  const rawLocket =
    candidate.locket && typeof candidate.locket === 'object'
      ? candidate.locket
      : undefined;

  return {
    photos,
    layoutStyle: normalizePolaroidLayoutStyle(candidate.layoutStyle),
    stripCaption:
      typeof candidate.stripCaption === 'string'
        ? candidate.stripCaption
        : 'Captured moments, kept forever',
    stripDate: typeof candidate.stripDate === 'string' ? candidate.stripDate : '',
    scrapbookHeadline:
      typeof candidate.scrapbookHeadline === 'string'
        ? candidate.scrapbookHeadline
        : '',
    cutoutHeadlineEnabled: Boolean(candidate.cutoutHeadlineEnabled),
    locket: {
      enabled: Boolean(rawLocket?.enabled),
      photoUrl: typeof rawLocket?.photoUrl === 'string' ? rawLocket.photoUrl : '',
      engraving:
        typeof rawLocket?.engraving === 'string' && rawLocket.engraving.length > 0
          ? rawLocket.engraving
          : 'Always',
    },
  };
}

export function addPolaroidPhoto(
  data: PolaroidsChapterData,
  imageUrl: string,
  options: {
    caption?: string;
    date?: string;
    uploadMode?: 'cloudinary' | 'local';
    frameStyle?: PolaroidFrameStyle;
  } = {}
): PolaroidsChapterData {
  if (!imageUrl || data.photos.length >= MAX_POLAROIDS) {
    return data;
  }
  const idx = data.photos.length;
  const inheritedFrame =
    options.frameStyle ??
    (data.photos.length > 0
      ? normalizePolaroidFrameStyle(data.photos[data.photos.length - 1].frameStyle)
      : 'classic_polaroid');

  const nextPhoto: PolaroidPhotoItem = {
    id: nextMediaUid('pol'),
    imageUrl,
    caption: options.caption ?? '',
    date: options.date ?? '',
    tiltDeg: getPolaroidTiltDeg(idx),
    washiTone: getPolaroidWashiTone(idx),
    uploadMode: options.uploadMode ?? 'local',
    frameStyle: normalizePolaroidFrameStyle(inheritedFrame),
    crop: { ...DEFAULT_PHOTO_CROP },
  };
  return {
    ...data,
    photos: [...data.photos, nextPhoto],
  };
}

export function updatePolaroidPhoto(
  data: PolaroidsChapterData,
  photoId: string,
  patch: Partial<Pick<PolaroidPhotoItem, 'caption' | 'date' | 'frameStyle' | 'crop'>>
): PolaroidsChapterData {
  return {
    ...data,
    photos: data.photos.map((photo) => {
      if (photo.id !== photoId) return photo;
      const next: PolaroidPhotoItem = { ...photo };
      if (typeof patch.caption === 'string') next.caption = patch.caption;
      if (typeof patch.date === 'string') next.date = patch.date;
      if (patch.frameStyle !== undefined) {
        next.frameStyle = normalizePolaroidFrameStyle(patch.frameStyle);
      }
      if (patch.crop !== undefined) {
        next.crop = clampPhotoCrop(patch.crop);
      }
      return next;
    }),
  };
}

export function applyFrameStyleToAllPhotos(
  data: PolaroidsChapterData,
  frameStyle: PolaroidFrameStyle
): PolaroidsChapterData {
  const normalized = normalizePolaroidFrameStyle(frameStyle);
  return {
    ...data,
    photos: data.photos.map((photo) => ({
      ...photo,
      frameStyle: normalized,
    })),
  };
}

export function removePolaroidPhoto(
  data: PolaroidsChapterData,
  photoId: string
): PolaroidsChapterData {
  return {
    ...data,
    photos: data.photos.filter((photo) => photo.id !== photoId),
  };
}

export function movePolaroidPhoto(
  data: PolaroidsChapterData,
  photoId: string,
  direction: 'up' | 'down'
): PolaroidsChapterData {
  const idx = data.photos.findIndex((p) => p.id === photoId);
  if (idx === -1) return data;
  const target = direction === 'up' ? idx - 1 : idx + 1;
  if (target < 0 || target >= data.photos.length) return data;

  const next = [...data.photos];
  const [moved] = next.splice(idx, 1);
  next.splice(target, 0, moved);
  return {
    ...data,
    photos: next,
  };
}

// ============================================================================
// MUSIC & VOICE (VOICE NOTE + SPOTIFY EMBEDS + AMBIENCE)
// ============================================================================

const SPOTIFY_TRACK_ID_RE = /^[A-Za-z0-9]{22}$/;

/**
 * Strictly extracts a 22-character Spotify track ID from standard share URLs
 * (open.spotify.com/track/<id>, open.spotify.com/intl-xx/track/<id>, or
 * spotify:track:<id>). Returns null for any invalid or non-track URL.
 */
export function extractSpotifyTrackId(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Handle spotify:track:<id> URI
  const uriMatch = /^spotify:track:([A-Za-z0-9]{22})$/.exec(trimmed);
  if (uriMatch) {
    return uriMatch[1];
  }

  try {
    const withProtocol = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    const parsed = new URL(withProtocol);
    if (
      parsed.hostname !== 'open.spotify.com' &&
      parsed.hostname !== 'play.spotify.com'
    ) {
      return null;
    }

    const segments = parsed.pathname.split('/').filter(Boolean);
    const trackIdx = segments.findIndex((seg) => seg === 'track');
    if (trackIdx === -1 || trackIdx + 1 >= segments.length) {
      return null;
    }

    const candidateId = segments[trackIdx + 1];
    return SPOTIFY_TRACK_ID_RE.test(candidateId) ? candidateId : null;
  } catch {
    return null;
  }
}

export function buildSpotifyEmbedUrl(trackId: string): string {
  return `https://open.spotify.com/embed/track/${encodeURIComponent(
    trackId
  )}?utm_source=generator&theme=0`;
}

const YOUTUBE_VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/;

/**
 * Extracts an 11-character YouTube video ID from standard watch, short, share,
 * music, and embed URLs. Returns null for any invalid or non-YouTube URL.
 */
export function extractYouTubeVideoId(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (YOUTUBE_VIDEO_ID_RE.test(trimmed)) {
    return trimmed;
  }

  try {
    const withProtocol = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    const parsed = new URL(withProtocol);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');

    if (host === 'youtu.be') {
      const seg = parsed.pathname.split('/').filter(Boolean)[0] ?? '';
      return YOUTUBE_VIDEO_ID_RE.test(seg) ? seg : null;
    }

    if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'music.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      const vParam = parsed.searchParams.get('v');
      if (vParam && YOUTUBE_VIDEO_ID_RE.test(vParam)) {
        return vParam;
      }

      const segments = parsed.pathname.split('/').filter(Boolean);
      if (
        segments.length >= 2 &&
        (segments[0] === 'embed' ||
          segments[0] === 'shorts' ||
          segments[0] === 'live' ||
          segments[0] === 'v')
      ) {
        return YOUTUBE_VIDEO_ID_RE.test(segments[1]) ? segments[1] : null;
      }
    }

    return null;
  } catch {
    return null;
  }
}

export function buildYouTubeWatchUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
}

export function resolveAmbientTrack(
  data?: Partial<MusicChapterData> | null
): AmbientBgmTrackId {
  return normalizeAmbientTrackId(data?.ambientTrack, Boolean(data?.ambientEnabled));
}

export function createDefaultMusicData(
  overrides: Partial<MusicChapterData> = {}
): MusicChapterData {
  const ambientTrack = resolveAmbientTrack(overrides);
  const base: MusicChapterData = {
    voiceNote: null,
    tracks: [],
    youtubeTrack: null,
    ...overrides,
    ambientEnabled: ambientTrack !== 'none',
  };
  if (overrides.ambientTrack !== undefined || ambientTrack !== 'none') {
    base.ambientTrack = ambientTrack;
  }
  return base;
}

export function normalizeMusicData(raw: unknown): MusicChapterData {
  if (!raw || typeof raw !== 'object') {
    return createDefaultMusicData();
  }
  const candidate = raw as Partial<MusicChapterData>;

  const tracks: SpotifyTrackItem[] = Array.isArray(candidate.tracks)
    ? candidate.tracks
        .map((item): SpotifyTrackItem | null => {
          if (!item || typeof item !== 'object') return null;
          const trackId =
            typeof item.trackId === 'string' && SPOTIFY_TRACK_ID_RE.test(item.trackId)
              ? item.trackId
              : typeof item.url === 'string'
                ? extractSpotifyTrackId(item.url)
                : null;
          if (!trackId) return null;
          return {
            id: typeof item.id === 'string' && item.id ? item.id : nextMediaUid('trk'),
            trackId,
            url:
              typeof item.url === 'string' && item.url
                ? item.url
                : `https://open.spotify.com/track/${trackId}`,
            note: typeof item.note === 'string' ? item.note : undefined,
          };
        })
        .filter((item): item is SpotifyTrackItem => item !== null)
        .slice(0, MAX_SPOTIFY_TRACKS)
    : [];

  let voiceNote: VoiceNoteData | null = null;
  if (
    candidate.voiceNote &&
    typeof candidate.voiceNote === 'object' &&
    typeof candidate.voiceNote.audioUrl === 'string' &&
    candidate.voiceNote.audioUrl.length > 0
  ) {
    voiceNote = {
      audioUrl: candidate.voiceNote.audioUrl,
      label:
        typeof candidate.voiceNote.label === 'string'
          ? candidate.voiceNote.label
          : 'Listen before you read ♥',
      durationSec:
        typeof candidate.voiceNote.durationSec === 'number'
          ? candidate.voiceNote.durationSec
          : undefined,
      source:
        candidate.voiceNote.source === 'recorded' ? 'recorded' : 'uploaded',
      uploadMode:
        candidate.voiceNote.uploadMode === 'cloudinary' ? 'cloudinary' : 'local',
    };
  }

  let youtubeTrack: YouTubeEmbedData | null = null;
  if (candidate.youtubeTrack && typeof candidate.youtubeTrack === 'object') {
    const rawId =
      typeof candidate.youtubeTrack.videoId === 'string' &&
      YOUTUBE_VIDEO_ID_RE.test(candidate.youtubeTrack.videoId)
        ? candidate.youtubeTrack.videoId
        : typeof candidate.youtubeTrack.url === 'string'
          ? extractYouTubeVideoId(candidate.youtubeTrack.url)
          : null;
    if (rawId) {
      const label =
        typeof candidate.youtubeTrack.label === 'string' &&
        candidate.youtubeTrack.label.trim().length > 0
          ? candidate.youtubeTrack.label
          : DEFAULT_YOUTUBE_LABEL;
      youtubeTrack = {
        videoId: rawId,
        url:
          typeof candidate.youtubeTrack.url === 'string' &&
          candidate.youtubeTrack.url.trim().length > 0
            ? candidate.youtubeTrack.url.trim()
            : buildYouTubeWatchUrl(rawId),
        label,
      };
    }
  }

  const ambientTrack = resolveAmbientTrack(candidate);

  return {
    voiceNote,
    tracks,
    youtubeTrack,
    ambientTrack,
    ambientEnabled: ambientTrack !== 'none',
  };
}

export function addSpotifyTrack(
  data: MusicChapterData,
  rawUrl: string
): { data: MusicChapterData; error: string | null } {
  if (data.tracks.length >= MAX_SPOTIFY_TRACKS) {
    return {
      data,
      error: `You can add up to ${MAX_SPOTIFY_TRACKS} Spotify songs.`,
    };
  }
  const trackId = extractSpotifyTrackId(rawUrl);
  if (!trackId) {
    return {
      data,
      error: 'Paste a valid Spotify track link (e.g. https://open.spotify.com/track/...).',
    };
  }
  if (data.tracks.some((t) => t.trackId === trackId)) {
    return {
      data,
      error: 'That song is already on your soundtrack.',
    };
  }

  const nextTrack: SpotifyTrackItem = {
    id: nextMediaUid('trk'),
    trackId,
    url: `https://open.spotify.com/track/${trackId}`,
  };
  return {
    data: {
      ...data,
      tracks: [...data.tracks, nextTrack],
    },
    error: null,
  };
}

export function removeSpotifyTrack(
  data: MusicChapterData,
  id: string
): MusicChapterData {
  return {
    ...data,
    tracks: data.tracks.filter((t) => t.id !== id),
  };
}

export function moveSpotifyTrack(
  data: MusicChapterData,
  id: string,
  direction: 'up' | 'down'
): MusicChapterData {
  const idx = data.tracks.findIndex((t) => t.id === id);
  if (idx === -1) return data;
  const target = direction === 'up' ? idx - 1 : idx + 1;
  if (target < 0 || target >= data.tracks.length) return data;
  const next = [...data.tracks];
  const [moved] = next.splice(idx, 1);
  next.splice(target, 0, moved);
  return {
    ...data,
    tracks: next,
  };
}

// ============================================================================
// FINALE SCREEN
// ============================================================================

export function createDefaultFinaleData(
  overrides: Partial<FinaleChapterData> = {}
): FinaleChapterData {
  return {
    closingLine: 'I love you, to the moon and back.',
    subLine: 'Keep this close whenever you need a smile.',
    typewriter: true,
    ...overrides,
  };
}

export function normalizeFinaleData(raw: unknown): FinaleChapterData {
  if (!raw || typeof raw !== 'object') {
    return createDefaultFinaleData();
  }
  const candidate = raw as Partial<FinaleChapterData>;
  return {
    closingLine:
      typeof candidate.closingLine === 'string'
        ? candidate.closingLine
        : 'I love you, to the moon and back.',
    subLine:
      typeof candidate.subLine === 'string'
        ? candidate.subLine
        : 'Keep this close whenever you need a smile.',
    typewriter: candidate.typewriter !== false,
  };
}
