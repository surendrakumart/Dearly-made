export interface MediaUploadResult {
  url: string;
  publicId?: string;
  mode: 'cloudinary' | 'local';
  isLocalFallback: boolean;
  errorMessage?: string;
  sizeKb: number;
  mimeType: string;
}

export const MAX_IMAGE_EDGE_PX = 1080;
export const DEFAULT_IMAGE_QUALITY = 0.82;
export const MAX_IMAGE_BYTES = 20 * 1024 * 1024; // 20 MB pre-compression safety ceiling
export const MAX_AUDIO_BYTES = 5 * 1024 * 1024; // 5 MB
export const CLOUDINARY_UPLOAD_TIMEOUT_MS = 35_000;

const ALLOWED_AUDIO_EXTENSIONS = ['.mp3', '.wav', '.m4a', '.ogg', '.webm', '.mp4', '.aac'];
const ALLOWED_IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif', '.heic', '.heif'];
const BLOCKED_IMAGE_MIME_TYPES = new Set(['image/svg+xml', 'image/tiff', 'image/bmp', 'image/x-icon']);

export const PREFERRED_AUDIO_MIME_TYPES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/mp4',
  'audio/ogg;codecs=opus',
] as const;

export const MIC_BLOCKED_NOTICE =
  "Microphone is blocked in this preview frame. Click 'Open in new tab' to record your voice, or use 'Upload Audio' right next to this button.";

export interface CloudinaryConfig {
  cloudName: string;
  uploadPreset: string;
}

export type CloudinaryResourceType = 'image' | 'video' | 'auto';

export function getCloudinaryConfig(): CloudinaryConfig | null {
  const env =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env as Record<string, string | undefined>)
      : {};
  const cloudName = env.VITE_CLOUDINARY_CLOUD_NAME?.trim() ?? '';
  const uploadPreset = env.VITE_CLOUDINARY_UPLOAD_PRESET?.trim() ?? '';

  if (!cloudName || !uploadPreset) {
    return null;
  }
  return { cloudName, uploadPreset };
}

export function isCloudinaryConfigured(): boolean {
  return getCloudinaryConfig() !== null;
}

export function buildCloudinaryUploadUrl(
  cloudName: string,
  resourceType: CloudinaryResourceType
): string {
  return `https://api.cloudinary.com/v1_1/${encodeURIComponent(
    cloudName
  )}/${resourceType}/upload`;
}

const CLOUDINARY_TRANSFORM_PREFIX =
  /^(a|ac|af|ar|b|bo|c|co|cs|d|dl|dn|dpr|du|e|eo|f|fl|fn|fps|g|h|if|ki|l|o|p|pg|q|r|so|sp|t|u|vc|vs|w|x|y|z)_/;

/**
 * Extracts a Cloudinary `public_id` (without file extension or transformation segments)
 * from a Cloudinary delivery URL (`https://res.cloudinary.com/<cloud>/<type>/upload/...`).
 * Returns `null` for non-Cloudinary or malformed URLs.
 */
export function extractCloudinaryPublicIdFromUrl(url?: unknown): string | null {
  if (typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed || !/^https?:\/\//i.test(trimmed)) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  if (host !== 'res.cloudinary.com' && !host.endsWith('.cloudinary.com')) {
    return null;
  }

  const segments = parsed.pathname.split('/').filter(Boolean);
  const uploadIdx = segments.findIndex(
    (seg) => seg === 'upload' || seg === 'authenticated' || seg === 'private'
  );
  if (uploadIdx === -1 || uploadIdx + 1 >= segments.length) {
    return null;
  }

  const afterUpload = segments.slice(uploadIdx + 1);
  // Skip optional signature (s--...--), transformation segments, and version (v12345)
  let startIdx = 0;
  const versionIdx = afterUpload.findIndex((seg) => /^v\d+$/.test(seg));
  if (versionIdx !== -1) {
    startIdx = versionIdx + 1;
  } else {
    while (startIdx < afterUpload.length - 1) {
      const seg = afterUpload[startIdx];
      if (
        /^s--[A-Za-z0-9_-]+--$/.test(seg) ||
        seg.includes(',') ||
        CLOUDINARY_TRANSFORM_PREFIX.test(seg)
      ) {
        startIdx += 1;
      } else {
        break;
      }
    }
  }

  const idSegments = afterUpload.slice(startIdx);
  if (idSegments.length === 0) return null;

  const decodedSegments: string[] = [];
  for (const seg of idSegments) {
    let decoded = seg;
    try {
      decoded = decodeURIComponent(seg);
    } catch {
      return null;
    }
    if (!decoded || decoded === '.' || decoded === '..' || decoded.includes('..')) {
      return null;
    }
    decodedSegments.push(decoded);
  }

  // Strip file extension from the final path segment (e.g., .webp, .jpg, .webm)
  const lastIdx = decodedSegments.length - 1;
  decodedSegments[lastIdx] = decodedSegments[lastIdx].replace(/\.[A-Za-z0-9]{1,8}$/, '');
  const publicId = decodedSegments.join('/').trim();
  return publicId.length > 0 ? publicId : null;
}

/**
 * Picks the first MediaRecorder MIME type supported by the current browser,
 * or returns undefined so MediaRecorder uses its default container/codec.
 */
export function selectSupportedAudioMimeType(
  isTypeSupported?: (mime: string) => boolean
): string | undefined {
  const checker =
    isTypeSupported ??
    (typeof MediaRecorder !== 'undefined' &&
    typeof MediaRecorder.isTypeSupported === 'function'
      ? (mime: string) => MediaRecorder.isTypeSupported(mime)
      : null);

  if (!checker) {
    return undefined;
  }

  for (const candidate of PREFERRED_AUDIO_MIME_TYPES) {
    try {
      if (checker(candidate)) {
        return candidate;
      }
    } catch {
      // Ignore browser-specific errors from isTypeSupported
    }
  }
  return undefined;
}

export function audioExtensionForMimeType(mimeType?: string): string {
  const normalized = (mimeType ?? '').toLowerCase();
  if (normalized.includes('mp4') || normalized.includes('m4a')) return 'm4a';
  if (normalized.includes('ogg')) return 'ogg';
  if (normalized.includes('mpeg') || normalized.includes('mp3')) return 'mp3';
  if (normalized.includes('wav')) return 'wav';
  return 'webm';
}

export function classifyMicrophoneError(err: unknown): string {
  const name =
    err && typeof err === 'object' && 'name' in err
      ? String((err as { name?: unknown }).name ?? '')
      : '';
  const message =
    err && typeof err === 'object' && 'message' in err
      ? String((err as { message?: unknown }).message ?? '')
      : '';

  if (
    name === 'NotAllowedError' ||
    name === 'NotFoundError' ||
    name === 'SecurityError' ||
    name === 'PermissionDeniedError' ||
    name === 'NotReadableError' ||
    /permission|denied|blocked|not allowed|no device|not found/i.test(message)
  ) {
    return MIC_BLOCKED_NOTICE;
  }

  return MIC_BLOCKED_NOTICE;
}

export function computeResizedDimensions(
  width: number,
  height: number,
  maxEdge: number = MAX_IMAGE_EDGE_PX
): { width: number; height: number } {
  if (width <= 0 || height <= 0) {
    return { width: 1, height: 1 };
  }
  const longest = Math.max(width, height);
  if (longest <= maxEdge) {
    return { width: Math.round(width), height: Math.round(height) };
  }
  const scale = maxEdge / longest;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

export function validateAudioFile(file: Blob, fileName = ''): string | null {
  if (file.size === 0) {
    return 'The audio file appears to be empty.';
  }
  if (file.size > MAX_AUDIO_BYTES) {
    return 'Audio file must be 5 MB or smaller.';
  }
  const lowerName = fileName.toLowerCase();
  const hasAllowedExt =
    lowerName.length === 0 ||
    ALLOWED_AUDIO_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  const isAudioMime =
    !file.type ||
    file.type.startsWith('audio/') ||
    file.type === 'video/webm' ||
    file.type === 'video/mp4';

  if (!isAudioMime && !hasAllowedExt) {
    return 'Please choose an .mp3, .wav, .m4a, .ogg, or .webm audio file.';
  }
  return null;
}

export function validateImageFile(file: Blob, fileName = ''): string | null {
  if (file.size === 0) {
    return 'The selected image file appears to be empty.';
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return 'Please choose a photo smaller than 20 MB.';
  }
  const lower = fileName.toLowerCase();
  if (file.type && BLOCKED_IMAGE_MIME_TYPES.has(file.type.toLowerCase())) {
    return 'Please choose a JPG, PNG, WebP, GIF, or AVIF photo.';
  }
  if (
    lower.endsWith('.svg') ||
    lower.endsWith('.bmp') ||
    lower.endsWith('.tif') ||
    lower.endsWith('.tiff')
  ) {
    return 'Please choose a JPG, PNG, WebP, GIF, or AVIF photo.';
  }
  if (!isLikelyImageFile(file, fileName)) {
    return 'Please choose a valid JPG, PNG, WebP, GIF, or AVIF image file.';
  }
  return null;
}

function isLikelyImageFile(file: Blob, fileName = ''): boolean {
  if (!file.type) {
    const lower = fileName.toLowerCase();
    return (
      lower.length === 0 ||
      ALLOWED_IMAGE_EXTENSIONS.some((ext) => lower.endsWith(ext))
    );
  }
  if (BLOCKED_IMAGE_MIME_TYPES.has(file.type.toLowerCase())) {
    return false;
  }
  return file.type.startsWith('image/');
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  if (typeof FileReader !== 'undefined') {
    try {
      return await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            resolve(reader.result);
          } else {
            reject(new Error('Could not convert file to data URL.'));
          }
        };
        reader.onerror = () => reject(new Error('Failed to read media file.'));
        reader.readAsDataURL(blob);
      });
    } catch {
      // Fall through to Buffer/objectURL fallback below
    }
  }

  // Node/test or FileReader-unavailable fallback: encode base64 directly
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64 =
    typeof btoa === 'function'
      ? btoa(binary)
      : Buffer.from(bytes).toString('base64');
  const mime = blob.type || 'application/octet-stream';
  return `data:${mime};base64,${base64}`;
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image file.'));
    img.src = src;
  });
}

function canvasToBlobSafe(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (blob: Blob | null) => {
      if (settled) return;
      settled = true;
      resolve(blob);
    };

    try {
      if (typeof canvas.toBlob !== 'function') {
        finish(null);
        return;
      }
      canvas.toBlob((blob) => finish(blob), mimeType, quality);
    } catch {
      finish(null);
    }
  });
}

function isHeicOrHeif(file: Blob, fileName = ''): boolean {
  const mime = (file.type || '').toLowerCase();
  const lower = fileName.toLowerCase();
  return (
    mime === 'image/heic' ||
    mime === 'image/heif' ||
    lower.endsWith('.heic') ||
    lower.endsWith('.heif')
  );
}

/**
 * Resizes an image to max 1080px on its longest edge and converts it to
 * image/webp (quality 0.82) using an offscreen HTML5 Canvas.
 * Uses `createImageBitmap(..., { imageOrientation: 'from-image' })` first so EXIF
 * rotation from mobile cameras is preserved accurately, then falls back cleanly to
 * `HTMLImageElement` -> JPEG -> original file so compression never hangs.
 */
export async function compressImageToWebP(
  file: Blob,
  maxEdge: number = MAX_IMAGE_EDGE_PX,
  quality: number = DEFAULT_IMAGE_QUALITY,
  fileName = ''
): Promise<Blob> {
  if (
    typeof document === 'undefined' ||
    typeof URL === 'undefined' ||
    typeof URL.createObjectURL !== 'function'
  ) {
    return file;
  }

  let bitmap: ImageBitmap | null = null;
  let objectUrl: string | null = null;

  try {
    let sourceWidth = 0;
    let sourceHeight = 0;
    let drawSource: CanvasImageSource | null = null;

    if (typeof createImageBitmap === 'function') {
      try {
        bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
        sourceWidth = bitmap.width;
        sourceHeight = bitmap.height;
        drawSource = bitmap;
      } catch {
        bitmap = null;
      }
    }

    if (!drawSource) {
      objectUrl = URL.createObjectURL(file);
      const img = await loadImageElement(objectUrl);
      sourceWidth = img.naturalWidth || img.width;
      sourceHeight = img.naturalHeight || img.height;
      drawSource = img;
    }

    const { width, height } = computeResizedDimensions(
      sourceWidth,
      sourceHeight,
      maxEdge
    );

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return file;
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(drawSource, 0, 0, width, height);

    const webpBlob = await canvasToBlobSafe(canvas, 'image/webp', quality);
    if (webpBlob && webpBlob.size > 0 && webpBlob.type === 'image/webp') {
      return webpBlob;
    }

    // Fallback for browsers where canvas WebP encoding returns null or PNG
    const jpegBlob = await canvasToBlobSafe(canvas, 'image/jpeg', quality);
    if (jpegBlob && jpegBlob.size > 0) {
      return jpegBlob;
    }

    return file;
  } catch {
    if (isHeicOrHeif(file, fileName)) {
      throw new Error(
        'This HEIC/HEIF photo cannot be decoded in this browser. Please select a JPG, PNG, or WebP photo.'
      );
    }
    // If image decoding or canvas export fails on any browser, keep the original file
    return file;
  } finally {
    if (bitmap && typeof bitmap.close === 'function') {
      bitmap.close();
    }
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
    }
  }
}

export async function extractCloudinaryErrorMessage(
  response: Response
): Promise<string> {
  try {
    const rawText = await response.text();
    if (rawText) {
      try {
        const parsed = JSON.parse(rawText) as {
          error?: { message?: unknown } | string;
          message?: unknown;
        };
        if (
          parsed.error &&
          typeof parsed.error === 'object' &&
          typeof parsed.error.message === 'string' &&
          parsed.error.message.trim()
        ) {
          return parsed.error.message.trim();
        }
        if (typeof parsed.error === 'string' && parsed.error.trim()) {
          return parsed.error.trim();
        }
        if (typeof parsed.message === 'string' && parsed.message.trim()) {
          return parsed.message.trim();
        }
      } catch {
        const compact = rawText.trim().slice(0, 140);
        if (compact) return compact;
      }
    }
  } catch {
    // Ignore body read error
  }
  return `HTTP ${response.status}${response.statusText ? ` ${response.statusText}` : ''}`;
}

interface CloudinaryUploadResponse {
  secureUrl: string;
  publicId?: string;
}

async function uploadBlobToCloudinary(
  blob: Blob,
  fileName: string,
  resourceType: CloudinaryResourceType,
  config: CloudinaryConfig,
  fetchImpl: typeof fetch = fetch
): Promise<CloudinaryUploadResponse> {
  const endpoint = buildCloudinaryUploadUrl(config.cloudName, resourceType);

  const formData = new FormData();
  formData.append('file', blob, fileName);
  formData.append('upload_preset', config.uploadPreset);

  const controller =
    typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeoutId =
    controller !== null
      ? setTimeout(() => controller.abort(), CLOUDINARY_UPLOAD_TIMEOUT_MS)
      : null;

  let response: Response;
  try {
    response = await fetchImpl(endpoint, {
      method: 'POST',
      body: formData,
      ...(controller ? { signal: controller.signal } : {}),
    });
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Upload timed out — please check your connection and retry.');
    }
    throw err;
  } finally {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
    }
  }

  if (!response.ok) {
    const reason = await extractCloudinaryErrorMessage(response);
    throw new Error(reason);
  }

  let payload: {
    secure_url?: unknown;
    public_id?: unknown;
    error?: { message?: unknown };
  };
  try {
    payload = (await response.json()) as {
      secure_url?: unknown;
      public_id?: unknown;
      error?: { message?: unknown };
    };
  } catch {
    throw new Error('Invalid JSON response from Cloudinary.');
  }

  if (typeof payload.secure_url !== 'string' || !payload.secure_url) {
    const reason =
      typeof payload.error?.message === 'string' && payload.error.message.trim()
        ? payload.error.message.trim()
        : 'Cloudinary did not return a secure_url.';
    throw new Error(reason);
  }

  const publicId =
    typeof payload.public_id === 'string' && payload.public_id.trim().length > 0
      ? payload.public_id.trim()
      : extractCloudinaryPublicIdFromUrl(payload.secure_url) ?? undefined;

  return {
    secureUrl: payload.secure_url,
    ...(publicId ? { publicId } : {}),
  };
}

export interface UploadMediaOptions {
  cloudinaryConfig?: CloudinaryConfig | null;
  fetchImpl?: typeof fetch;
}

/**
 * Compresses an image client-side (max 1080px, WebP 0.82 -> JPEG -> original)
 * and keeps it strictly in browser memory as a local data URL without
 * uploading to Cloudinary. Used during Stage 2 editing & Preview so cloud
 * uploads only occur when the user explicitly publishes/shares their keepsake.
 */
export async function prepareLocalImageMedia(
  file: File | Blob
): Promise<MediaUploadResult> {
  const fileName = file instanceof File && file.name ? file.name : '';
  const validationError = validateImageFile(file, fileName);
  if (validationError) {
    throw new Error(validationError);
  }

  const isAnimatedGif =
    file.type === 'image/gif' || fileName.toLowerCase().endsWith('.gif');
  const prepared = isAnimatedGif
    ? file
    : await compressImageToWebP(file, MAX_IMAGE_EDGE_PX, DEFAULT_IMAGE_QUALITY, fileName);
  const sizeKb = Math.max(1, Math.round(prepared.size / 1024));
  const mimeType = isAnimatedGif
    ? 'image/gif'
    : prepared.type || file.type || 'image/webp';
  const dataUrl = await blobToDataUrl(prepared);

  return {
    url: dataUrl,
    mode: 'local',
    isLocalFallback: false,
    sizeKb,
    mimeType,
  };
}

/**
 * Validates a recorded voice blob or uploaded audio file (.mp3, .wav, .m4a,
 * .ogg, .webm, max 5 MB) and keeps it strictly local as a data URL without
 * uploading to Cloudinary until explicit share/publish.
 */
export async function prepareLocalAudioMedia(
  fileOrBlob: File | Blob,
  fallbackName?: string
): Promise<MediaUploadResult> {
  const resolvedExt = audioExtensionForMimeType(fileOrBlob.type);
  const defaultFallback = fallbackName || `voice-note-${Date.now()}.${resolvedExt}`;
  const fileName =
    fileOrBlob instanceof File && fileOrBlob.name
      ? fileOrBlob.name
      : defaultFallback;
  const validationError = validateAudioFile(fileOrBlob, fileName);
  if (validationError) {
    throw new Error(validationError);
  }

  const sizeKb = Math.max(1, Math.round(fileOrBlob.size / 1024));
  const mimeType = fileOrBlob.type || 'audio/webm';
  const dataUrl = await blobToDataUrl(fileOrBlob);

  return {
    url: dataUrl,
    mode: 'local',
    isLocalFallback: false,
    sizeKb,
    mimeType,
  };
}

/**
 * Compresses an image client-side (max 1080px, WebP 0.82 -> JPEG -> original)
 * and uploads to Cloudinary `/image/upload` when configured.
 * On any Cloudinary error, logs the exact error and automatically falls back
 * to a compressed local Base64 data URL with `{ isLocalFallback: true, errorMessage }`.
 */
export async function uploadImageMedia(
  file: File | Blob,
  options: UploadMediaOptions = {}
): Promise<MediaUploadResult> {
  const fileName = file instanceof File && file.name ? file.name : '';
  const validationError = validateImageFile(file, fileName);
  if (validationError) {
    throw new Error(validationError);
  }

  const compressed = await compressImageToWebP(
    file,
    MAX_IMAGE_EDGE_PX,
    DEFAULT_IMAGE_QUALITY,
    fileName
  );
  const sizeKb = Math.max(1, Math.round(compressed.size / 1024));
  const mimeType = compressed.type || file.type || 'image/webp';
  const ext =
    mimeType === 'image/webp'
      ? 'webp'
      : mimeType === 'image/png'
        ? 'png'
        : 'jpg';
  const baseName = fileName
    ? fileName.replace(/\.[^.]+$/, '')
    : `dearly-photo-${Date.now()}`;

  const config =
    options.cloudinaryConfig !== undefined
      ? options.cloudinaryConfig
      : getCloudinaryConfig();

  let errorMessage: string | undefined;

  if (config) {
    try {
      const uploaded = await uploadBlobToCloudinary(
        compressed,
        `${baseName}.${ext}`,
        'image',
        config,
        options.fetchImpl
      );
      return {
        url: uploaded.secureUrl,
        ...(uploaded.publicId ? { publicId: uploaded.publicId } : {}),
        mode: 'cloudinary',
        isLocalFallback: false,
        sizeKb,
        mimeType,
      };
    } catch (err) {
      errorMessage =
        err instanceof Error && err.message
          ? err.message
          : 'Network or upload error';
      console.error(
        `[Dearly Made] Cloudinary image upload failed: ${errorMessage}`,
        err
      );
    }
  }

  const dataUrl = await blobToDataUrl(compressed);
  return {
    url: dataUrl,
    mode: 'local',
    isLocalFallback: true,
    ...(errorMessage ? { errorMessage } : {}),
    sizeKb,
    mimeType,
  };
}

/**
 * Converts a base64 data URL (such as a canvas drawing export) into a Blob.
 */
export function dataUrlToBlob(dataUrl: string): Blob {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) {
    throw new Error('Invalid data URL format.');
  }
  const header = dataUrl.slice(0, commaIdx);
  const body = dataUrl.slice(commaIdx + 1);
  const mimeMatch = header.match(/data:([^;]+)/i);
  const mimeType = mimeMatch?.[1] || 'image/png';

  const decoded =
    typeof atob === 'function'
      ? atob(body)
      : Buffer.from(body, 'base64').toString('binary');
  const bytes = new Uint8Array(decoded.length);
  for (let i = 0; i < decoded.length; i += 1) {
    bytes[i] = decoded.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

/**
 * Uploads an existing canvas data URL (e.g., a Sketchbook drawing) to Cloudinary
 * `/image/upload` when configured, preserving transparent WebP/PNG without
 * stripping alpha and falling back safely to the original data URL on error.
 */
export async function uploadDataUrlImage(
  dataUrl: string,
  fileName: string = `dearly-sketch-${Date.now()}.png`,
  options: UploadMediaOptions = {}
): Promise<MediaUploadResult> {
  const blob = dataUrlToBlob(dataUrl);
  const sizeKb = Math.max(1, Math.round(blob.size / 1024));
  const mimeType = blob.type || 'image/png';
  const ext =
    mimeType === 'image/gif'
      ? 'gif'
      : mimeType === 'image/webp'
        ? 'webp'
        : mimeType === 'image/jpeg'
          ? 'jpg'
          : 'png';
  const cleanName = fileName.replace(/\.[^.]+$/, '') + `.${ext}`;

  const config =
    options.cloudinaryConfig !== undefined
      ? options.cloudinaryConfig
      : getCloudinaryConfig();

  let errorMessage: string | undefined;

  if (config) {
    try {
      const uploaded = await uploadBlobToCloudinary(
        blob,
        cleanName,
        'image',
        config,
        options.fetchImpl
      );
      return {
        url: uploaded.secureUrl,
        ...(uploaded.publicId ? { publicId: uploaded.publicId } : {}),
        mode: 'cloudinary',
        isLocalFallback: false,
        sizeKb,
        mimeType,
      };
    } catch (err) {
      errorMessage =
        err instanceof Error && err.message
          ? err.message
          : 'Network or upload error';
      console.error(
        `[Dearly Made] Cloudinary drawing upload failed: ${errorMessage}`,
        err
      );
    }
  }

  return {
    url: dataUrl,
    mode: 'local',
    isLocalFallback: true,
    ...(errorMessage ? { errorMessage } : {}),
    sizeKb,
    mimeType,
  };
}


/**
 * Validates and uploads a recorded voice blob or uploaded audio file
 * (.mp3, .wav, .m4a, .ogg, .webm, max 5 MB) to Cloudinary `/video/upload`
 * (Cloudinary's endpoint for audio/video assets) when configured.
 * On any Cloudinary error, logs the exact error and automatically falls back
 * to a local Base64 data URL with `{ isLocalFallback: true, errorMessage }`.
 */
export async function uploadAudioMedia(
  fileOrBlob: File | Blob,
  fallbackName?: string,
  options: UploadMediaOptions = {}
): Promise<MediaUploadResult> {
  const resolvedExt = audioExtensionForMimeType(fileOrBlob.type);
  const defaultFallback = fallbackName || `voice-note-${Date.now()}.${resolvedExt}`;
  const fileName =
    fileOrBlob instanceof File && fileOrBlob.name
      ? fileOrBlob.name
      : defaultFallback;
  const validationError = validateAudioFile(fileOrBlob, fileName);
  if (validationError) {
    throw new Error(validationError);
  }

  const sizeKb = Math.max(1, Math.round(fileOrBlob.size / 1024));
  const mimeType = fileOrBlob.type || 'audio/webm';

  const config =
    options.cloudinaryConfig !== undefined
      ? options.cloudinaryConfig
      : getCloudinaryConfig();

  let errorMessage: string | undefined;

  if (config) {
    try {
      const uploaded = await uploadBlobToCloudinary(
        fileOrBlob,
        fileName,
        'video',
        config,
        options.fetchImpl
      );
      return {
        url: uploaded.secureUrl,
        ...(uploaded.publicId ? { publicId: uploaded.publicId } : {}),
        mode: 'cloudinary',
        isLocalFallback: false,
        sizeKb,
        mimeType,
      };
    } catch (err) {
      errorMessage =
        err instanceof Error && err.message
          ? err.message
          : 'Network or upload error';
      console.error(
        `[Dearly Made] Cloudinary audio upload failed: ${errorMessage}`,
        err
      );
    }
  }

  const dataUrl = await blobToDataUrl(fileOrBlob);
  return {
    url: dataUrl,
    mode: 'local',
    isLocalFallback: true,
    ...(errorMessage ? { errorMessage } : {}),
    sizeKb,
    mimeType,
  };
}
