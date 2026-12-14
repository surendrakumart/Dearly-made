/**
 * Pure data helpers and canvas alpha math for Interactive Foil Scratch Cards.
 */
export const SCRATCH_REVEAL_THRESHOLD = 0.55;
export const SCRATCH_MESSAGE_MAX_CHARS = 220;
export const SCRATCH_COVER_PROMPT_MAX_CHARS = 72;

export const DEFAULT_SCRATCH_COVER_PROMPT =
  'Scratch gently to reveal a secret note';

export const DEFAULT_SCRATCH_SECRET_MESSAGE =
  'There is a quiet warmth you bring to every ordinary day — thank you for being my favorite person.';

export interface ScratchCardChapterData {
  secretMessage: string;
  coverPrompt: string;
}

export function clampScratchMessage(raw: string): string {
  return raw.slice(0, SCRATCH_MESSAGE_MAX_CHARS);
}

export function clampScratchCoverPrompt(raw: string): string {
  return raw.slice(0, SCRATCH_COVER_PROMPT_MAX_CHARS);
}

export function createDefaultScratchCardData(
  overrides: Partial<ScratchCardChapterData> = {}
): ScratchCardChapterData {
  const secretMessage =
    typeof overrides.secretMessage === 'string'
      ? clampScratchMessage(overrides.secretMessage)
      : DEFAULT_SCRATCH_SECRET_MESSAGE;
  const coverPrompt =
    typeof overrides.coverPrompt === 'string'
      ? clampScratchCoverPrompt(overrides.coverPrompt)
      : DEFAULT_SCRATCH_COVER_PROMPT;

  return {
    secretMessage,
    coverPrompt,
  };
}

export function normalizeScratchCardData(
  raw?: Partial<ScratchCardChapterData> | null
): ScratchCardChapterData {
  if (!raw || typeof raw !== 'object') {
    return createDefaultScratchCardData();
  }

  return {
    secretMessage:
      typeof raw.secretMessage === 'string'
        ? clampScratchMessage(raw.secretMessage)
        : DEFAULT_SCRATCH_SECRET_MESSAGE,
    coverPrompt:
      typeof raw.coverPrompt === 'string'
        ? clampScratchCoverPrompt(raw.coverPrompt)
        : DEFAULT_SCRATCH_COVER_PROMPT,
  };
}

export function resolveScratchDisplayPrompt(prompt?: string | null): string {
  const trimmed = typeof prompt === 'string' ? prompt.trim() : '';
  return trimmed.length > 0 ? trimmed : DEFAULT_SCRATCH_COVER_PROMPT;
}

/**
 * Computes the fraction [0..1] of pixels whose alpha channel has been scratched
 * below `alphaCutoff` from a standard RGBA ImageData buffer.
 */
export function calculateClearedRatio(
  rgbaData: Uint8ClampedArray | number[],
  alphaCutoff = 128,
  sampleStride = 4
): number {
  const totalPixels = Math.floor(rgbaData.length / 4);
  if (totalPixels === 0) return 0;

  const step = Math.max(1, Math.floor(sampleStride));
  let sampled = 0;
  let cleared = 0;

  for (let pixel = 0; pixel < totalPixels; pixel += step) {
    sampled += 1;
    const alpha = rgbaData[pixel * 4 + 3];
    if (alpha < alphaCutoff) {
      cleared += 1;
    }
  }

  return sampled === 0 ? 0 : cleared / sampled;
}

export function hasReachedScratchThreshold(
  ratio: number,
  threshold = SCRATCH_REVEAL_THRESHOLD
): boolean {
  return ratio >= threshold;
}
