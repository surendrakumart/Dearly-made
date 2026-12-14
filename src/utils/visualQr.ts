import qrcode from 'qrcode-generator';
import jsQR from 'jsqr';
import type { GiftProject } from './giftProject';
import { extractProjectPhotos, normalizeCustomQrUrl, type ProjectPhotoChoice } from './qrStudio';

export const VISUAL_QR_CANVAS_SIZE = 900;
export const VISUAL_QR_QUIET_MODULES = 4;

export const MIN_VISUAL_QR_ZOOM = 0.5;
export const MAX_VISUAL_QR_ZOOM = 2.5;
export const MIN_VISUAL_QR_ZOOM_PERCENT = 50;
export const MAX_VISUAL_QR_ZOOM_PERCENT = 200;
export const DEFAULT_VISUAL_QR_ZOOM_PERCENT = 100;
export const MIN_VISUAL_QR_FILTER = 50;
export const MAX_VISUAL_QR_FILTER = 150;
export const MIN_VISUAL_QR_OPACITY = 20;
export const MAX_VISUAL_QR_OPACITY = 100;
export const MIN_SCAN_PROTECTION = 0.28;
export const MAX_SCAN_PROTECTION = 0.52;
export const SUBJECT_ELLIPSE_DOT_RATIO = 0.2;

export interface SubjectEllipse {
  enabled: boolean;
  /** Normalized center X within QR matrix bounds (0..1) */
  cx: number;
  /** Normalized center Y within QR matrix bounds (0..1) */
  cy: number;
  /** Normalized horizontal radius within QR matrix bounds (0.08..0.46) */
  rx: number;
  /** Normalized vertical radius within QR matrix bounds (0.08..0.46) */
  ry: number;
}

export interface VisualQrSettings {
  zoom: number;
  /** Pan offset X in -100..100 (% of matrix width) */
  posX: number;
  /** Pan offset Y in -100..100 (% of matrix height) */
  posY: number;
  /** Brightness percentage 50..150 */
  brightness: number;
  /** Contrast percentage 50..150 */
  contrast: number;
  /** Background image opacity percentage 20..100 */
  opacity: number;
  /** Center dot ratio of module cell width (0.28..0.52) */
  scanProtection: number;
  ellipse: SubjectEllipse;
}

export const DEFAULT_VISUAL_QR_SETTINGS: VisualQrSettings = {
  zoom: 1,
  posX: 0,
  posY: 0,
  brightness: 105,
  contrast: 105,
  opacity: 82,
  scanProtection: 0.38,
  ellipse: {
    enabled: true,
    cx: 0.5,
    cy: 0.48,
    rx: 0.22,
    ry: 0.24,
  },
};

export interface QrMatrixData {
  moduleCount: number;
  version: number;
  modules: boolean[][];
  alignmentCenters: Array<{ row: number; col: number }>;
}

export interface VisualQrScanCheck {
  ok: boolean;
  decodedText: string | null;
}

/**
 * Standard ISO/IEC 18004 Table E.1 alignment pattern center track coordinates for QR Versions 1..40.
 */
const ALIGNMENT_TRACKS_BY_VERSION: Record<number, number[]> = {
  1: [],
  2: [6, 18],
  3: [6, 22],
  4: [6, 26],
  5: [6, 30],
  6: [6, 34],
  7: [6, 22, 38],
  8: [6, 24, 42],
  9: [6, 26, 46],
  10: [6, 28, 50],
  11: [6, 30, 54],
  12: [6, 32, 58],
  13: [6, 34, 62],
  14: [6, 26, 46, 66],
  15: [6, 26, 48, 70],
  16: [6, 26, 50, 74],
  17: [6, 30, 54, 78],
  18: [6, 30, 56, 82],
  19: [6, 30, 58, 86],
  20: [6, 34, 62, 90],
  21: [6, 28, 50, 72, 94],
  22: [6, 26, 50, 74, 98],
  23: [6, 30, 54, 78, 102],
  24: [6, 28, 54, 80, 106],
  25: [6, 32, 58, 84, 110],
  26: [6, 30, 58, 86, 114],
  27: [6, 34, 62, 90, 118],
  28: [6, 26, 50, 74, 98, 122],
  29: [6, 30, 54, 78, 102, 126],
  30: [6, 26, 52, 78, 104, 130],
  31: [6, 30, 56, 82, 108, 134],
  32: [6, 34, 60, 86, 112, 138],
  33: [6, 30, 58, 86, 114, 142],
  34: [6, 34, 62, 90, 118, 146],
  35: [6, 30, 54, 78, 102, 126, 150],
  36: [6, 24, 50, 76, 102, 128, 154],
  37: [6, 28, 54, 80, 106, 132, 158],
  38: [6, 32, 58, 84, 110, 136, 162],
  39: [6, 26, 54, 82, 110, 138, 166],
  40: [6, 30, 58, 86, 114, 142, 170],
};

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

export function clampVisualQrZoomPercent(percent: number): number {
  if (!Number.isFinite(percent)) return DEFAULT_VISUAL_QR_ZOOM_PERCENT;
  return Math.round(
    clamp(percent, MIN_VISUAL_QR_ZOOM_PERCENT, MAX_VISUAL_QR_ZOOM_PERCENT)
  );
}

export function clampSubjectEllipse(ellipse: SubjectEllipse): SubjectEllipse {
  const rx = Number(clamp(ellipse.rx, 0.08, 0.46).toFixed(4));
  const ry = Number(clamp(ellipse.ry, 0.08, 0.46).toFixed(4));
  const cx = Number(clamp(ellipse.cx, 0.08, 0.92).toFixed(4));
  const cy = Number(clamp(ellipse.cy, 0.08, 0.92).toFixed(4));
  return {
    enabled: Boolean(ellipse.enabled),
    cx,
    cy,
    rx,
    ry,
  };
}

export function clampVisualQrSettings(
  settings: Partial<VisualQrSettings>
): VisualQrSettings {
  return {
    zoom: Number(
      clamp(
        settings.zoom ?? DEFAULT_VISUAL_QR_SETTINGS.zoom,
        MIN_VISUAL_QR_ZOOM,
        MAX_VISUAL_QR_ZOOM
      ).toFixed(2)
    ),
    posX: Math.round(clamp(settings.posX ?? DEFAULT_VISUAL_QR_SETTINGS.posX, -100, 100)),
    posY: Math.round(clamp(settings.posY ?? DEFAULT_VISUAL_QR_SETTINGS.posY, -100, 100)),
    brightness: Math.round(
      clamp(
        settings.brightness ?? DEFAULT_VISUAL_QR_SETTINGS.brightness,
        MIN_VISUAL_QR_FILTER,
        MAX_VISUAL_QR_FILTER
      )
    ),
    contrast: Math.round(
      clamp(
        settings.contrast ?? DEFAULT_VISUAL_QR_SETTINGS.contrast,
        MIN_VISUAL_QR_FILTER,
        MAX_VISUAL_QR_FILTER
      )
    ),
    opacity: Math.round(
      clamp(
        settings.opacity ?? DEFAULT_VISUAL_QR_SETTINGS.opacity,
        MIN_VISUAL_QR_OPACITY,
        MAX_VISUAL_QR_OPACITY
      )
    ),
    scanProtection: Number(
      clamp(
        settings.scanProtection ?? DEFAULT_VISUAL_QR_SETTINGS.scanProtection,
        MIN_SCAN_PROTECTION,
        MAX_SCAN_PROTECTION
      ).toFixed(2)
    ),
    ellipse: clampSubjectEllipse(
      settings.ellipse ?? DEFAULT_VISUAL_QR_SETTINGS.ellipse
    ),
  };
}

/**
 * Computes QR version (1..40) from module count (`4 * version + 17`).
 */
export function getQrVersionFromModuleCount(moduleCount: number): number {
  const version = Math.round((moduleCount - 17) / 4);
  return Math.max(1, Math.min(40, version));
}

/**
 * Returns all valid 5×5 alignment pattern centers for a QR matrix, skipping
 * the three finder-pattern corner zones.
 */
export function getAlignmentPatternCenters(
  moduleCount: number
): Array<{ row: number; col: number }> {
  const version = getQrVersionFromModuleCount(moduleCount);
  const tracks = ALIGNMENT_TRACKS_BY_VERSION[version] ?? [];
  if (tracks.length === 0) return [];

  const centers: Array<{ row: number; col: number }> = [];
  for (const row of tracks) {
    for (const col of tracks) {
      const overlapsTopLeft = row <= 8 && col <= 8;
      const overlapsTopRight = row <= 8 && col >= moduleCount - 9;
      const overlapsBottomLeft = row >= moduleCount - 9 && col <= 8;
      if (overlapsTopLeft || overlapsTopRight || overlapsBottomLeft) {
        continue;
      }
      centers.push({ row, col });
    }
  }
  return centers;
}

/**
 * Returns true if `(row, col)` belongs to a solid structural pattern that must
 * remain 100% solid pure black/white for reliable camera lock-on:
 * - Three 7×7 finder patterns + 1-module white separator borders (8×8 corner blocks)
 * - Row 6 and Column 6 timing patterns
 * - All 5×5 alignment patterns for the generated QR version
 */
export function isStructuralQrModule(
  row: number,
  col: number,
  moduleCount: number,
  alignmentCenters: Array<{ row: number; col: number }> = getAlignmentPatternCenters(
    moduleCount
  )
): boolean {
  // Top-left 7x7 finder + 1-module white separator -> rows 0..7, cols 0..7
  if (row <= 7 && col <= 7) return true;
  // Top-right 7x7 finder + 1-module white separator -> rows 0..7, cols n-8..n-1
  if (row <= 7 && col >= moduleCount - 8) return true;
  // Bottom-left 7x7 finder + 1-module white separator -> rows n-8..n-1, cols 0..7
  if (row >= moduleCount - 8 && col <= 7) return true;

  // Timing patterns on row 6 and column 6
  if (row === 6 || col === 6) return true;

  // Standard 5x5 alignment patterns
  for (const center of alignmentCenters) {
    if (Math.abs(row - center.row) <= 2 && Math.abs(col - center.col) <= 2) {
      return true;
    }
  }

  return false;
}

/**
 * Returns true when a module center `(row + 0.5, col + 0.5)` falls inside the
 * normalized subject ellipse `(cx, cy, rx, ry)`.
 */
export function isModuleInsideSubjectEllipse(
  row: number,
  col: number,
  moduleCount: number,
  ellipse: SubjectEllipse
): boolean {
  if (!ellipse.enabled || moduleCount <= 0) return false;
  const nx = (col + 0.5) / moduleCount;
  const ny = (row + 0.5) / moduleCount;
  const dx = (nx - ellipse.cx) / Math.max(0.01, ellipse.rx);
  const dy = (ny - ellipse.cy) / Math.max(0.01, ellipse.ry);
  return dx * dx + dy * dy <= 1;
}

/**
 * Generates an Error Correction Level H QR matrix using `qrcode-generator`.
 */
export function generateVisualQrMatrix(rawValue: string): QrMatrixData {
  const normalized = normalizeCustomQrUrl(rawValue) || 'https://dearly-made.vercel.app/';
  const qr = qrcode(0, 'H');
  qr.addData(normalized);
  qr.make();

  const moduleCount = qr.getModuleCount();
  const version = getQrVersionFromModuleCount(moduleCount);
  const modules: boolean[][] = [];

  for (let row = 0; row < moduleCount; row += 1) {
    const line: boolean[] = [];
    for (let col = 0; col < moduleCount; col += 1) {
      line.push(qr.isDark(row, col));
    }
    modules.push(line);
  }

  return {
    moduleCount,
    version,
    modules,
    alignmentCenters: getAlignmentPatternCenters(moduleCount),
  };
}

export function getVisualQrFilename(slug: string): string {
  const safeSlug =
    slug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'keepsake';
  return `dearly-made-visual-qr-${safeSlug}.png`;
}

export function getVisualQrProjectPhotos(project: GiftProject): ProjectPhotoChoice[] {
  return extractProjectPhotos(project);
}

/**
 * Loads an image with `crossOrigin = 'anonymous'` for safe HTML5 Canvas export.
 */
export function loadVisualQrImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Renders the complete 900×900 Visual QR Code onto an HTML5 `<canvas>` and
 * verifies scanability immediately using `jsQR`.
 * Note: Never draws the dashed UI subject-ellipse guide onto the QR canvas.
 */
export function renderVisualQrToCanvas(params: {
  canvas: HTMLCanvasElement;
  url: string;
  image: HTMLImageElement | null;
  settings: VisualQrSettings;
  size?: number;
}): { matrix: QrMatrixData; scan: VisualQrScanCheck } {
  const { canvas, url, image } = params;
  const size = params.size ?? VISUAL_QR_CANVAS_SIZE;
  const safeSettings = clampVisualQrSettings(params.settings);
  const targetUrl = normalizeCustomQrUrl(url) || 'https://dearly-made.vercel.app/';
  const matrix = generateVisualQrMatrix(targetUrl);

  canvas.width = size;
  canvas.height = size;

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return {
      matrix,
      scan: { ok: false, decodedText: null },
    };
  }

  // 1. Crisp white quiet zone (4 modules around outer QR grid)
  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, size, size);

  const totalModules = matrix.moduleCount + VISUAL_QR_QUIET_MODULES * 2;
  const cellSize = size / totalModules;
  const matrixOrigin = VISUAL_QR_QUIET_MODULES * cellSize;
  const matrixPixelSize = matrix.moduleCount * cellSize;

  // 2. Draw user photo inside QR matrix bounds with zoom, pan, brightness, contrast, and opacity
  if (image && image.naturalWidth > 0 && image.naturalHeight > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(matrixOrigin, matrixOrigin, matrixPixelSize, matrixPixelSize);
    ctx.clip();

    // Cover-fit image into the square QR matrix bounds, then apply zoom & X/Y pan
    const coverScale = Math.max(
      matrixPixelSize / image.naturalWidth,
      matrixPixelSize / image.naturalHeight
    );
    const drawW = image.naturalWidth * coverScale * safeSettings.zoom;
    const drawH = image.naturalHeight * coverScale * safeSettings.zoom;
    const shiftX = (safeSettings.posX / 100) * matrixPixelSize * 0.5;
    const shiftY = (safeSettings.posY / 100) * matrixPixelSize * 0.5;
    const drawX = matrixOrigin + (matrixPixelSize - drawW) / 2 + shiftX;
    const drawY = matrixOrigin + (matrixPixelSize - drawH) / 2 + shiftY;

    ctx.globalAlpha = safeSettings.opacity / 100;
    ctx.filter = `brightness(${safeSettings.brightness}%) contrast(${safeSettings.contrast}%)`;
    ctx.drawImage(image, drawX, drawY, drawW, drawH);
    ctx.restore();
  } else {
    // Soft luminous linen tint inside the QR grid when no photo is selected yet
    ctx.save();
    ctx.fillStyle = '#FAF7F0';
    ctx.fillRect(matrixOrigin, matrixOrigin, matrixPixelSize, matrixPixelSize);
    ctx.restore();
  }

  // 3 & 4. Render solid structural modules + 3×3 sub-grid center-dot data modules
  for (let row = 0; row < matrix.moduleCount; row += 1) {
    for (let col = 0; col < matrix.moduleCount; col += 1) {
      const isDark = matrix.modules[row][col];
      const cellX = matrixOrigin + col * cellSize;
      const cellY = matrixOrigin + row * cellSize;
      const structural = isStructuralQrModule(
        row,
        col,
        matrix.moduleCount,
        matrix.alignmentCenters
      );

      ctx.fillStyle = isDark ? '#000000' : '#FFFFFF';

      if (structural) {
        // Full module fill (pixel-snapped seamlessly so zero gaps appear between finder modules)
        const x0 = Math.floor(cellX);
        const y0 = Math.floor(cellY);
        const x1 = Math.ceil(cellX + cellSize);
        const y1 = Math.ceil(cellY + cellSize);
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      } else {
        // 3×3 sub-grid: draw only the center dot in module color, letting the image show through the 8 outer sub-cells
        const insideEllipse = isModuleInsideSubjectEllipse(
          row,
          col,
          matrix.moduleCount,
          safeSettings.ellipse
        );
        const dotRatio = insideEllipse
          ? Math.min(SUBJECT_ELLIPSE_DOT_RATIO, safeSettings.scanProtection)
          : safeSettings.scanProtection;
        const dotSize = Math.max(2, cellSize * dotRatio);
        const dotX = cellX + (cellSize - dotSize) / 2;
        const dotY = cellY + (cellSize - dotSize) / 2;
        ctx.fillRect(dotX, dotY, dotSize, dotSize);
      }
    }
  }

  ctx.restore();

  // 5. Run live jsQR verification against the clean rendered pixels
  let scan: VisualQrScanCheck = { ok: false, decodedText: null };
  try {
    const imgData = ctx.getImageData(0, 0, size, size);
    const decoded = jsQR(imgData.data, imgData.width, imgData.height, {
      inversionAttempts: 'dontInvert',
    });
    if (decoded && decoded.data) {
      scan = {
        ok: decoded.data.trim() === targetUrl,
        decodedText: decoded.data,
      };
    }
  } catch {
    scan = { ok: false, decodedText: null };
  }

  return { matrix, scan };
}

export const AUTO_VISUAL_QR_DOT_RATIOS = [0.36, 0.44, 0.5] as const;

/**
 * Simplified 900×900 halftone Visual QR renderer (Image + Zoom only):
 * - Level H error correction, 4-module pure white quiet zone, solid 7×7 corner
 *   finders + 1-module white separators, row/col 6 timing lines, and all 5×5
 *   alignment squares.
 * - With a chosen photo: center-crops and scales the photo by `zoomPercent`
 *   (50%..200%, default 100%) inside the inner QR grid, rendering 3×3 center
 *   micro-dots (~0.36) in `#000000` / `#FFFFFF` and silently bumping to `0.44`
 *   (or `0.50` fallback) if `jsQR` fails on an unusually low-contrast photo.
 * - Without a photo: renders clean Botanical Linen (#FAF7F0) and Deep Forest
 *   (#233329) styling verified automatically via `jsQR`.
 */
export function renderAutoVisualQrToCanvas(params: {
  canvas: HTMLCanvasElement;
  url: string;
  image: HTMLImageElement | null;
  zoomPercent?: number;
  size?: number;
}): { matrix: QrMatrixData; scan: VisualQrScanCheck; dotRatio: number } {
  const { canvas, url, image } = params;
  const size = params.size ?? VISUAL_QR_CANVAS_SIZE;
  const zoomScale =
    clampVisualQrZoomPercent(
      params.zoomPercent ?? DEFAULT_VISUAL_QR_ZOOM_PERCENT
    ) / 100;
  const targetUrl =
    normalizeCustomQrUrl(url) || 'https://dearly-made.vercel.app/';
  const matrix = generateVisualQrMatrix(targetUrl);

  canvas.width = size;
  canvas.height = size;

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return {
      matrix,
      scan: { ok: false, decodedText: null },
      dotRatio: AUTO_VISUAL_QR_DOT_RATIOS[0],
    };
  }

  const totalModules = matrix.moduleCount + VISUAL_QR_QUIET_MODULES * 2;
  const cellSize = size / totalModules;
  const matrixOrigin = VISUAL_QR_QUIET_MODULES * cellSize;
  const matrixPixelSize = matrix.moduleCount * cellSize;
  const hasPhoto = Boolean(
    image && image.naturalWidth > 0 && image.naturalHeight > 0
  );

  const drawPass = (dotRatio: number): VisualQrScanCheck => {
    ctx.save();
    // Crisp pure white 4-module quiet zone around outer QR grid
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, size, size);

    // Clean Botanical Linen base inside the inner QR grid
    ctx.fillStyle = '#FAF7F0';
    ctx.fillRect(matrixOrigin, matrixOrigin, matrixPixelSize, matrixPixelSize);

    if (hasPhoto && image) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(matrixOrigin, matrixOrigin, matrixPixelSize, matrixPixelSize);
      ctx.clip();

      const coverScale = Math.max(
        matrixPixelSize / image.naturalWidth,
        matrixPixelSize / image.naturalHeight
      );
      const drawW = image.naturalWidth * coverScale * zoomScale;
      const drawH = image.naturalHeight * coverScale * zoomScale;
      const drawX = matrixOrigin + (matrixPixelSize - drawW) / 2;
      const drawY = matrixOrigin + (matrixPixelSize - drawH) / 2;

      ctx.globalAlpha = 0.92;
      ctx.drawImage(image, drawX, drawY, drawW, drawH);
      ctx.restore();
    }

    const darkFill = hasPhoto ? '#000000' : '#233329';
    const lightFill = hasPhoto ? '#FFFFFF' : '#FAF7F0';

    for (let row = 0; row < matrix.moduleCount; row += 1) {
      for (let col = 0; col < matrix.moduleCount; col += 1) {
        const isDark = matrix.modules[row][col];
        const cellX = matrixOrigin + col * cellSize;
        const cellY = matrixOrigin + row * cellSize;
        const structural = isStructuralQrModule(
          row,
          col,
          matrix.moduleCount,
          matrix.alignmentCenters
        );

        if (structural) {
          ctx.fillStyle = isDark ? darkFill : lightFill;
          const x0 = Math.floor(cellX);
          const y0 = Math.floor(cellY);
          const x1 = Math.ceil(cellX + cellSize);
          const y1 = Math.ceil(cellY + cellSize);
          ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
        } else if (hasPhoto) {
          // 3x3 halftone sub-grid: center micro-dot only, leaving outer 8 sub-cells transparent
          ctx.fillStyle = isDark ? darkFill : lightFill;
          const dotSize = Math.max(2, cellSize * dotRatio);
          const dotX = cellX + (cellSize - dotSize) / 2;
          const dotY = cellY + (cellSize - dotSize) / 2;
          ctx.fillRect(dotX, dotY, dotSize, dotSize);
        } else if (isDark) {
          // Clean Botanical Linen & Deep Forest styling when no photo is chosen
          ctx.fillStyle = darkFill;
          const dotSize = Math.max(2, cellSize * 0.78);
          const dotX = cellX + (cellSize - dotSize) / 2;
          const dotY = cellY + (cellSize - dotSize) / 2;
          ctx.fillRect(dotX, dotY, dotSize, dotSize);
        }
      }
    }

    ctx.restore();

    try {
      const imgData = ctx.getImageData(0, 0, size, size);
      const decoded = jsQR(imgData.data, imgData.width, imgData.height, {
        inversionAttempts: 'dontInvert',
      });
      if (decoded && decoded.data) {
        return {
          ok: decoded.data.trim() === targetUrl,
          decodedText: decoded.data,
        };
      }
    } catch {
      // Ignore canvas read error
    }
    return { ok: false, decodedText: null };
  };

  if (!hasPhoto) {
    const scan = drawPass(0.78);
    return { matrix, scan, dotRatio: 0.78 };
  }

  let lastScan: VisualQrScanCheck = { ok: false, decodedText: null };
  let chosenRatio: number = AUTO_VISUAL_QR_DOT_RATIOS[0];

  for (const ratio of AUTO_VISUAL_QR_DOT_RATIOS) {
    chosenRatio = ratio;
    lastScan = drawPass(ratio);
    if (lastScan.ok) {
      break;
    }
  }

  return { matrix, scan: lastScan, dotRatio: chosenRatio };
}

/**
 * Headless RGBA rasterizer used by unit tests to verify that our structural +
 * 3×3 center-dot pipeline decodes accurately with `jsQR` over a patterned image.
 */
export function verifyVisualQrPipelineHeadless(params: {
  url: string;
  settings?: Partial<VisualQrSettings>;
  size?: number;
  backgroundLuminance?: (x: number, y: number) => number;
}): { matrix: QrMatrixData; scan: VisualQrScanCheck } {
  const size = params.size ?? VISUAL_QR_CANVAS_SIZE;
  const safeSettings = clampVisualQrSettings(params.settings ?? {});
  const targetUrl =
    normalizeCustomQrUrl(params.url) || 'https://dearly-made.vercel.app/';
  const matrix = generateVisualQrMatrix(targetUrl);

  const rgba = new Uint8ClampedArray(size * size * 4);
  rgba.fill(255); // White quiet zone

  const totalModules = matrix.moduleCount + VISUAL_QR_QUIET_MODULES * 2;
  const cellSize = size / totalModules;
  const matrixOrigin = VISUAL_QR_QUIET_MODULES * cellSize;
  const matrixEnd = matrixOrigin + matrix.moduleCount * cellSize;

  // Fill simulated background photo inside matrix bounds
  if (params.backgroundLuminance) {
    const xStart = Math.floor(matrixOrigin);
    const xEnd = Math.ceil(matrixEnd);
    for (let y = xStart; y < xEnd; y += 1) {
      for (let x = xStart; x < xEnd; x += 1) {
        const lum = Math.max(0, Math.min(255, Math.round(params.backgroundLuminance(x, y))));
        const idx = (y * size + x) * 4;
        rgba[idx] = lum;
        rgba[idx + 1] = lum;
        rgba[idx + 2] = lum;
        rgba[idx + 3] = 255;
      }
    }
  }

  const fillRect = (x0: number, y0: number, x1: number, y1: number, val: number) => {
    const minX = Math.max(0, Math.floor(x0));
    const maxX = Math.min(size, Math.ceil(x1));
    const minY = Math.max(0, Math.floor(y0));
    const maxY = Math.min(size, Math.ceil(y1));
    for (let y = minY; y < maxY; y += 1) {
      for (let x = minX; x < maxX; x += 1) {
        const idx = (y * size + x) * 4;
        rgba[idx] = val;
        rgba[idx + 1] = val;
        rgba[idx + 2] = val;
        rgba[idx + 3] = 255;
      }
    }
  };

  for (let row = 0; row < matrix.moduleCount; row += 1) {
    for (let col = 0; col < matrix.moduleCount; col += 1) {
      const val = matrix.modules[row][col] ? 0 : 255;
      const cellX = matrixOrigin + col * cellSize;
      const cellY = matrixOrigin + row * cellSize;
      const structural = isStructuralQrModule(
        row,
        col,
        matrix.moduleCount,
        matrix.alignmentCenters
      );

      if (structural) {
        fillRect(cellX, cellY, cellX + cellSize, cellY + cellSize, val);
      } else {
        const insideEllipse = isModuleInsideSubjectEllipse(
          row,
          col,
          matrix.moduleCount,
          safeSettings.ellipse
        );
        const dotRatio = insideEllipse
          ? Math.min(SUBJECT_ELLIPSE_DOT_RATIO, safeSettings.scanProtection)
          : safeSettings.scanProtection;
        const dotSize = Math.max(2, cellSize * dotRatio);
        const dotX = cellX + (cellSize - dotSize) / 2;
        const dotY = cellY + (cellSize - dotSize) / 2;
        fillRect(dotX, dotY, dotX + dotSize, dotY + dotSize, val);
      }
    }
  }

  const decoded = jsQR(rgba, size, size, { inversionAttempts: 'dontInvert' });
  return {
    matrix,
    scan: {
      ok: Boolean(decoded && decoded.data.trim() === targetUrl),
      decodedText: decoded?.data ?? null,
    },
  };
}
