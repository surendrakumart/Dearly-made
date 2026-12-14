import qrcode from 'qrcode-generator';
import jsQR from 'jsqr';
import { normalizeCustomQrUrl } from './qrStudio';

export const HEART_QR_CANVAS_SIZE = 900;

export type HeartQrPaletteId = 'velvet_rose' | 'blush_pink' | 'antique_gold';

export interface HeartQrPaletteOption {
  id: HeartQrPaletteId;
  label: string;
  swatchHex: string;
  /** Pure light backdrop inside the PNG & quiet zone */
  bgHex: string;
  /** High-contrast dark ink for the core scannable QR modules (guarantees instant camera + jsQR scan) */
  qrDarkHex: string;
  /** Decorative heart-edge module primary tone */
  decorPrimaryHex: string;
  /** Decorative heart-edge module secondary softer tone */
  decorSecondaryHex: string;
  /** Subtle heart border contour tint */
  contourHex: string;
}

export const HEART_QR_PALETTES: HeartQrPaletteOption[] = [
  {
    id: 'velvet_rose',
    label: 'Velvet Rose',
    swatchHex: '#7A1C32',
    bgHex: '#FCF8F4',
    qrDarkHex: '#6E162B',
    decorPrimaryHex: '#8E243D',
    decorSecondaryHex: '#C25971',
    contourHex: 'rgba(122, 28, 50, 0.16)',
  },
  {
    id: 'blush_pink',
    label: 'Blush Pink',
    swatchHex: '#C45B7A',
    bgHex: '#FFF9FA',
    qrDarkHex: '#8B2E4E',
    decorPrimaryHex: '#C45B7A',
    decorSecondaryHex: '#E39AB0',
    contourHex: 'rgba(196, 91, 122, 0.2)',
  },
  {
    id: 'antique_gold',
    label: 'Antique Gold',
    swatchHex: '#A67C37',
    bgHex: '#FAF7F0',
    qrDarkHex: '#5A4117',
    decorPrimaryHex: '#9C732C',
    decorSecondaryHex: '#CFA85E',
    contourHex: 'rgba(166, 124, 55, 0.22)',
  },
];

export function getHeartQrPalette(id?: HeartQrPaletteId): HeartQrPaletteOption {
  return (
    HEART_QR_PALETTES.find((palette) => palette.id === id) ??
    HEART_QR_PALETTES[0]
  );
}

export function getHeartQrFilename(slug: string): string {
  const safeSlug =
    slug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'keepsake';
  return `dearly-made-heart-qr-${safeSlug}.png`;
}

/**
 * Implicit algebraic heart curve: `(x^2 + y^2 - 1)^3 - x^2 * y^3 <= 0`
 * where +y points upward (so heart lobes sit at y > 0 and bottom point at y = -1).
 */
export function isInsideHeartShape(hx: number, hy: number): boolean {
  const r2 = hx * hx + hy * hy - 1;
  return r2 * r2 * r2 - hx * hx * hy * hy * hy <= 0;
}

/**
 * Deterministic hash in [0, 1) for decorative heart-edge pixel modules
 * outside the scannable QR quiet zone.
 */
function decorHash(gx: number, gy: number): number {
  let n = Math.imul(gx * 374761393 + gy * 668265263, 1274126177);
  n = (n ^ (n >>> 13)) >>> 0;
  return (n % 1000) / 1000;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export interface HeartQrScanResult {
  ok: boolean;
  decodedText: string | null;
}

export interface HeartQrMatrix {
  moduleCount: number;
  modules: boolean[][];
}

export function generateHeartQrMatrix(rawUrl: string): HeartQrMatrix {
  const targetUrl =
    normalizeCustomQrUrl(rawUrl) || 'https://dearly-made.vercel.app/';
  const qr = qrcode(0, 'H');
  qr.addData(targetUrl);
  qr.make();

  const moduleCount = qr.getModuleCount();
  const modules: boolean[][] = [];
  for (let r = 0; r < moduleCount; r += 1) {
    const row: boolean[] = [];
    for (let c = 0; c < moduleCount; c += 1) {
      row.push(qr.isDark(r, c));
    }
    modules.push(row);
  }
  return { moduleCount, modules };
}

/**
 * Shared geometric parameters placing a 45°-rotated QR matrix cleanly inside
 * a sculpted heart silhouette with a generous quiet-zone moat and decorative
 * heart-edge pixel modules filling the upper lobes and lower point.
 */
interface HeartQrGeometry {
  size: number;
  centerX: number;
  centerY: number;
  /** Scale from algebraic heart units to pixels */
  heartScalePx: number;
  /** Pixel width of one QR module in rotated local space */
  cellSize: number;
  /** Total pixel side length of the rotated QR core */
  qrSidePx: number;
  /** Quiet zone width (in modules) separating the QR core from decorative heart-edge pixels */
  quietModules: number;
  /** Center of the rotated QR diamond in heart coordinates */
  qrCenterHeartY: number;
  /** Canvas pixel Y of the rotated QR center */
  qrCenterPxY: number;
}

function computeHeartQrGeometry(
  size: number,
  moduleCount: number
): HeartQrGeometry {
  // Heart spans hx in [-1.14, 1.14] and hy in [-1.0, 1.24] -> midpoint hy = 0.12
  const heartScalePx = size * 0.378;
  const centerX = size * 0.5;
  const centerY = size * 0.5 + 0.12 * heartScalePx;

  // Center the 45°-rotated QR diamond slightly above hy=0 so both upper lobes
  // and the lower point cradle the diamond harmoniously.
  const qrCenterHeartY = 0.04;
  const qrCenterPxY = centerY - qrCenterHeartY * heartScalePx;

  // Quiet zone of 3 modules keeps decorative pixels completely clear of finders
  const quietModules = 3;
  // Total rotated square (QR + quiet zone) half-diagonal fits cleanly inside heart radius ~0.95
  const totalDiamondHalfDiagPx = heartScalePx * 0.935;
  const totalRotatedSidePx = totalDiamondHalfDiagPx * Math.SQRT2;
  const cellSize = totalRotatedSidePx / (moduleCount + quietModules * 2);
  const qrSidePx = cellSize * moduleCount;

  return {
    size,
    centerX,
    centerY,
    heartScalePx,
    cellSize,
    qrSidePx,
    quietModules,
    qrCenterHeartY,
    qrCenterPxY,
  };
}

/**
 * Renders the 900×900 Heart-Shaped Colored QR Code onto an HTML5 Canvas and
 * silently verifies scanability via `jsQR`.
 */
export function renderHeartQrToCanvas(params: {
  canvas: HTMLCanvasElement;
  url: string;
  paletteId: HeartQrPaletteId;
  size?: number;
}): { matrix: HeartQrMatrix; scan: HeartQrScanResult } {
  const { canvas, url, paletteId } = params;
  const size = params.size ?? HEART_QR_CANVAS_SIZE;
  const targetUrl =
    normalizeCustomQrUrl(url) || 'https://dearly-made.vercel.app/';
  const palette = getHeartQrPalette(paletteId);
  const matrix = generateHeartQrMatrix(targetUrl);
  const geom = computeHeartQrGeometry(size, matrix.moduleCount);

  canvas.width = size;
  canvas.height = size;

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return { matrix, scan: { ok: false, decodedText: null } };
  }

  ctx.save();
  // 1. Clean archival background
  ctx.fillStyle = palette.bgHex;
  ctx.fillRect(0, 0, size, size);

  // 2. Subtle sculpted heart backdrop contour (very gentle tint)
  ctx.save();
  ctx.beginPath();
  const contourSteps = 220;
  for (let i = 0; i <= contourSteps; i += 1) {
    const t = (i / contourSteps) * Math.PI * 2;
    // Smooth parametric heart matching the implicit heart silhouette closely
    const px = 16 * Math.pow(Math.sin(t), 3);
    const py =
      13 * Math.cos(t) -
      5 * Math.cos(2 * t) -
      2 * Math.cos(3 * t) -
      Math.cos(4 * t);
    // Normalize to implicit heart scale (~16 -> 1.14)
    const hx = (px / 16) * 1.135;
    const hy = ((py + 2.2) / 14.5) * 1.135;
    const sx = geom.centerX + hx * geom.heartScalePx;
    const sy = geom.centerY - hy * geom.heartScalePx;
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.closePath();
  ctx.strokeStyle = palette.contourHex;
  ctx.lineWidth = Math.max(2, size * 0.003);
  ctx.stroke();
  ctx.restore();

  // 3. Transform into the 45°-rotated QR lattice centered at (centerX, qrCenterPxY)
  ctx.save();
  ctx.translate(geom.centerX, geom.qrCenterPxY);
  ctx.rotate(Math.PI / 4);

  const halfQr = geom.qrSidePx / 2;
  const n = matrix.moduleCount;
  const qz = geom.quietModules;

  // Determine bounding grid span in rotated lattice coordinates that covers the whole heart
  const gridExtent = Math.ceil((geom.heartScalePx * 1.45) / geom.cellSize);
  const cos45 = Math.SQRT1_2;
  const sin45 = Math.SQRT1_2;

  // 3a. Decorative heart-edge pixel modules strictly OUTSIDE the quiet zone & INSIDE the heart
  for (let gy = -gridExtent; gy <= gridExtent; gy += 1) {
    for (let gx = -gridExtent; gx <= gridExtent; gx += 1) {
      const col = gx + Math.floor(n / 2);
      const row = gy + Math.floor(n / 2);

      // Skip the QR core and its mandatory quiet zone
      if (col >= -qz && col < n + qz && row >= -qz && row < n + qz) {
        continue;
      }

      const localX = (col + 0.5) * geom.cellSize - halfQr;
      const localY = (row + 0.5) * geom.cellSize - halfQr;

      // Rotate back (+45°) to canvas space and map to heart coordinates
      const canvasX = geom.centerX + localX * cos45 - localY * sin45;
      const canvasY = geom.qrCenterPxY + localX * sin45 + localY * cos45;

      const hx = (canvasX - geom.centerX) / geom.heartScalePx;
      const hy = (geom.centerY - canvasY) / geom.heartScalePx;

      // Require module center to sit comfortably inside the heart silhouette
      if (!isInsideHeartShape(hx * 1.015, hy * 1.015)) {
        continue;
      }

      // Sculpted heart outline + harmonious pixel fill density
      const nearBoundary = !isInsideHeartShape(hx * 1.11, hy * 1.11);
      const h = decorHash(col, row);

      if (nearBoundary) {
        // Crisp contour modules defining the heart's two upper curves and pointed base
        if (h < 0.78) {
          ctx.fillStyle = h < 0.48 ? palette.decorPrimaryHex : palette.decorSecondaryHex;
          const pad = geom.cellSize * 0.08;
          ctx.fillRect(
            col * geom.cellSize - halfQr + pad,
            row * geom.cellSize - halfQr + pad,
            geom.cellSize - pad * 2,
            geom.cellSize - pad * 2
          );
        }
      } else if (h < 0.54) {
        ctx.fillStyle = h < 0.3 ? palette.decorPrimaryHex : palette.decorSecondaryHex;
        const pad = geom.cellSize * 0.1;
        ctx.fillRect(
          col * geom.cellSize - halfQr + pad,
          row * geom.cellSize - halfQr + pad,
          geom.cellSize - pad * 2,
          geom.cellSize - pad * 2
        );
      }
    }
  }

  // 3b. Clean quiet-zone diamond backdrop behind the QR core
  const qzPx = qz * geom.cellSize;
  ctx.fillStyle = palette.bgHex;
  ctx.fillRect(
    -halfQr - qzPx,
    -halfQr - qzPx,
    geom.qrSidePx + qzPx * 2,
    geom.qrSidePx + qzPx * 2
  );

  // 3c. Crisp scannable QR core modules (pixel-snapped with slight overlap to prevent anti-alias hairlines)
  ctx.fillStyle = palette.qrDarkHex;
  const overlap = 0.45;
  for (let row = 0; row < n; row += 1) {
    for (let col = 0; col < n; col += 1) {
      if (!matrix.modules[row][col]) continue;
      const x = col * geom.cellSize - halfQr;
      const y = row * geom.cellSize - halfQr;
      ctx.fillRect(
        x - overlap * 0.5,
        y - overlap * 0.5,
        geom.cellSize + overlap,
        geom.cellSize + overlap
      );
    }
  }

  ctx.restore();
  ctx.restore();

  // 4. Silent jsQR scan verification
  const scan = verifyHeartQrCanvasScannable(ctx, size, targetUrl);
  return { matrix, scan };
}

function verifyHeartQrCanvasScannable(
  ctx: CanvasRenderingContext2D,
  size: number,
  expectedUrl: string
): HeartQrScanResult {
  try {
    const imgData = ctx.getImageData(0, 0, size, size);
    const direct = jsQR(imgData.data, imgData.width, imgData.height, {
      inversionAttempts: 'dontInvert',
    });
    if (direct && direct.data) {
      return {
        ok: direct.data.trim() === expectedUrl,
        decodedText: direct.data,
      };
    }

    // Also test deskewing by -45° on an offscreen canvas (matching real phone camera rotation invariance)
    if (typeof document !== 'undefined') {
      const probe = document.createElement('canvas');
      probe.width = size;
      probe.height = size;
      const pctx = probe.getContext('2d', { willReadFrequently: true });
      if (pctx) {
        pctx.fillStyle = '#FFFFFF';
        pctx.fillRect(0, 0, size, size);
        pctx.translate(size / 2, size / 2);
        pctx.rotate(-Math.PI / 4);
        pctx.drawImage(ctx.canvas, -size / 2, -size / 2);
        const rotData = pctx.getImageData(0, 0, size, size);
        const decoded = jsQR(rotData.data, rotData.width, rotData.height, {
          inversionAttempts: 'dontInvert',
        });
        if (decoded && decoded.data) {
          return {
            ok: decoded.data.trim() === expectedUrl,
            decodedText: decoded.data,
          };
        }
      }
    }
  } catch {
    // Ignore canvas read errors
  }
  return { ok: false, decodedText: null };
}

/**
 * Headless RGBA rasterizer for unit testing Heart QR Code generation and `jsQR`
 * decoding across all 3 palettes without requiring a DOM canvas.
 */
export function verifyHeartQrPipelineHeadless(params: {
  url: string;
  paletteId: HeartQrPaletteId;
  size?: number;
}): {
  matrix: HeartQrMatrix;
  directScan: HeartQrScanResult;
  scan: HeartQrScanResult;
  decorModuleCount: number;
} {
  const size = params.size ?? HEART_QR_CANVAS_SIZE;
  const targetUrl =
    normalizeCustomQrUrl(params.url) || 'https://dearly-made.vercel.app/';
  const palette = getHeartQrPalette(params.paletteId);
  const matrix = generateHeartQrMatrix(targetUrl);
  const geom = computeHeartQrGeometry(size, matrix.moduleCount);

  const bgRgb = hexToRgb(palette.bgHex);
  const darkRgb = hexToRgb(palette.qrDarkHex);
  const decor1Rgb = hexToRgb(palette.decorPrimaryHex);
  const decor2Rgb = hexToRgb(palette.decorSecondaryHex);

  const rgba = new Uint8ClampedArray(size * size * 4);
  const cos45 = Math.SQRT1_2;
  const sin45 = Math.SQRT1_2;
  const halfQr = geom.qrSidePx / 2;
  const n = matrix.moduleCount;
  const qz = geom.quietModules;

  // Rasterize every canvas pixel by inverse-rotating into the 45° QR lattice
  const decorCellsHit = new Set<string>();

  for (let py = 0; py < size; py += 1) {
    for (let px = 0; px < size; px += 1) {
      const dx = px + 0.5 - geom.centerX;
      const dy = py + 0.5 - geom.qrCenterPxY;
      // Rotate by -45° into QR local coordinates
      const lx = dx * cos45 + dy * sin45;
      const ly = -dx * sin45 + dy * cos45;

      const colFloat = (lx + halfQr) / geom.cellSize;
      const rowFloat = (ly + halfQr) / geom.cellSize;
      const col = Math.floor(colFloat);
      const row = Math.floor(rowFloat);

      let rgb: [number, number, number] = bgRgb;

      if (col >= 0 && col < n && row >= 0 && row < n) {
        rgb = matrix.modules[row][col] ? darkRgb : bgRgb;
      } else if (col >= -qz && col < n + qz && row >= -qz && row < n + qz) {
        rgb = bgRgb;
      } else {
        const localCenterX = (col + 0.5) * geom.cellSize - halfQr;
        const localCenterY = (row + 0.5) * geom.cellSize - halfQr;
        const cellCanvasX = geom.centerX + localCenterX * cos45 - localCenterY * sin45;
        const cellCanvasY = geom.qrCenterPxY + localCenterX * sin45 + localCenterY * cos45;
        const hx = (cellCanvasX - geom.centerX) / geom.heartScalePx;
        const hy = (geom.centerY - cellCanvasY) / geom.heartScalePx;

        if (isInsideHeartShape(hx * 1.015, hy * 1.015)) {
          const nearBoundary = !isInsideHeartShape(hx * 1.11, hy * 1.11);
          const h = decorHash(col, row);
          const fx = colFloat - col;
          const fy = rowFloat - row;

          if (nearBoundary && h < 0.78 && fx >= 0.08 && fx <= 0.92 && fy >= 0.08 && fy <= 0.92) {
            rgb = h < 0.48 ? decor1Rgb : decor2Rgb;
            decorCellsHit.add(`${col},${row}`);
          } else if (!nearBoundary && h < 0.54 && fx >= 0.1 && fx <= 0.9 && fy >= 0.1 && fy <= 0.9) {
            rgb = h < 0.3 ? decor1Rgb : decor2Rgb;
            decorCellsHit.add(`${col},${row}`);
          }
        }
      }

      const idx = (py * size + px) * 4;
      rgba[idx] = rgb[0];
      rgba[idx + 1] = rgb[1];
      rgba[idx + 2] = rgb[2];
      rgba[idx + 3] = 255;
    }
  }

  // 1. Direct jsQR decode on the 45°-rotated heart image
  const directDecoded = jsQR(rgba, size, size, { inversionAttempts: 'dontInvert' });
  const directScan: HeartQrScanResult = {
    ok: Boolean(directDecoded && directDecoded.data.trim() === targetUrl),
    decodedText: directDecoded?.data ?? null,
  };

  if (directScan.ok) {
    return {
      matrix,
      directScan,
      scan: directScan,
      decorModuleCount: decorCellsHit.size,
    };
  }

  // 2. Camera-orientation-invariant decode (rotate probe by -45° around QR center)
  const rotatedRgba = new Uint8ClampedArray(size * size * 4);
  for (let py = 0; py < size; py += 1) {
    for (let px = 0; px < size; px += 1) {
      const dx = px - geom.centerX;
      const dy = py - geom.qrCenterPxY;
      // Map back (+45°) into source heart RGBA
      const srcX = Math.round(geom.centerX + dx * cos45 - dy * sin45);
      const srcY = Math.round(geom.qrCenterPxY + dx * sin45 + dy * cos45);
      const dstIdx = (py * size + px) * 4;
      if (srcX >= 0 && srcX < size && srcY >= 0 && srcY < size) {
        const srcIdx = (srcY * size + srcX) * 4;
        rotatedRgba[dstIdx] = rgba[srcIdx];
        rotatedRgba[dstIdx + 1] = rgba[srcIdx + 1];
        rotatedRgba[dstIdx + 2] = rgba[srcIdx + 2];
        rotatedRgba[dstIdx + 3] = 255;
      } else {
        rotatedRgba[dstIdx] = bgRgb[0];
        rotatedRgba[dstIdx + 1] = bgRgb[1];
        rotatedRgba[dstIdx + 2] = bgRgb[2];
        rotatedRgba[dstIdx + 3] = 255;
      }
    }
  }

  const rotDecoded = jsQR(rotatedRgba, size, size, {
    inversionAttempts: 'dontInvert',
  });
  const scan: HeartQrScanResult = {
    ok: Boolean(rotDecoded && rotDecoded.data.trim() === targetUrl),
    decodedText: rotDecoded?.data ?? null,
  };

  return {
    matrix,
    directScan,
    scan,
    decorModuleCount: decorCellsHit.size,
  };
}
