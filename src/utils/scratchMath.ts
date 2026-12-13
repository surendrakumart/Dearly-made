/**
 * Pure canvas alpha math for Scratch-to-Reveal foil cards.
 */
export const SCRATCH_REVEAL_THRESHOLD = 0.55;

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
