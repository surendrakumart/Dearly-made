import qrcode from 'qrcode-generator';
import {
  getRecipientSummary,
  type GiftProject,
} from './giftProject';

export type QrDestinationMode = 'gift_link' | 'custom_link';

export type QrCenterMode =
  | 'gold_seal'
  | 'custom_image'
  | 'botanical_leaf'
  | 'crimson_heart'
  | 'plain';

export type QrImageShape = 'circle' | 'rounded_square';

export type QrColorPresetId =
  | 'botanical_linen'
  | 'muted_sage'
  | 'classic_print';

export interface QrColorPreset {
  id: QrColorPresetId;
  label: string;
  dark: string;
  light: string;
  border: string;
  captionInk: string;
  subInk: string;
  accent: string;
}

export const QR_COLOR_PRESETS: readonly QrColorPreset[] = [
  {
    id: 'botanical_linen',
    label: 'Botanical Linen',
    dark: '#233329',
    light: '#FAF7F0',
    border: '#D8C39E',
    captionInk: '#233329',
    subInk: '#536358',
    accent: '#C4A468',
  },
  {
    id: 'muted_sage',
    label: 'Muted Sage',
    dark: '#233329',
    light: '#DCE5DD',
    border: '#B3C3B5',
    captionInk: '#233329',
    subInk: '#3E4F44',
    accent: '#233529',
  },
  {
    id: 'classic_print',
    label: 'Classic Print',
    dark: '#1A1F1C',
    light: '#FFFFFF',
    border: '#D6DCD8',
    captionInk: '#1A1F1C',
    subInk: '#536358',
    accent: '#1A1F1C',
  },
] as const;

export function getQrColorPreset(id: QrColorPresetId): QrColorPreset {
  return (
    QR_COLOR_PRESETS.find((preset) => preset.id === id) ?? QR_COLOR_PRESETS[0]
  );
}

/**
 * Normalizes a custom destination URL for QR encoding.
 * Automatically prepends `https://` if the user omits the protocol.
 */
export function normalizeCustomQrUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^(https?:|mailto:|tel:)/i.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed.replace(/^\/+/, '')}`;
}

/**
 * Resolves the exact URL encoded inside the QR code based on the selected mode.
 */
export function resolveQrDestinationUrl(
  mode: QrDestinationMode,
  giftUrl: string,
  customInput: string
): string {
  if (mode === 'custom_link') {
    const normalized = normalizeCustomQrUrl(customInput);
    if (normalized) return normalized;
  }
  return giftUrl.trim() || 'https://dearly-made.vercel.app/';
}

export interface ProjectPhotoChoice {
  id: string;
  url: string;
  label: string;
}

/**
 * Collects photos added in Stage 2 (Polaroids + Locket) so the sender can reuse
 * them in one tap as the QR center badge.
 */
export function extractProjectPhotos(project: GiftProject): ProjectPhotoChoice[] {
  const photos: ProjectPhotoChoice[] = [];
  const seen = new Set<string>();

  for (const chapter of project.chapters) {
    if (chapter.type === 'polaroids') {
      chapter.data.photos.forEach((photo, idx) => {
        const url = photo.imageUrl?.trim();
        if (!url || seen.has(url)) return;
        seen.add(url);
        photos.push({
          id: photo.id || `photo-${idx + 1}`,
          url,
          label: photo.caption?.trim() || `Photo ${idx + 1}`,
        });
      });

      const locketUrl = chapter.data.locket?.photoUrl?.trim();
      if (chapter.data.locket?.enabled && locketUrl && !seen.has(locketUrl)) {
        seen.add(locketUrl);
        photos.push({
          id: `${chapter.id}-locket`,
          url: locketUrl,
          label: 'Locket Photo',
        });
      }
    } else if (chapter.type === 'open_when') {
      chapter.data.envelopes.forEach((env, idx) => {
        const url = env.photoUrl?.trim();
        if (!url || seen.has(url)) return;
        seen.add(url);
        photos.push({
          id: `${env.id}-photo-${idx}`,
          url,
          label: env.label?.trim() || `Envelope ${idx + 1}`,
        });
      });
    } else if (chapter.type === 'letter' && chapter.data.openWhen) {
      chapter.data.openWhen.envelopes.forEach((env, idx) => {
        const url = env.photoUrl?.trim();
        if (!url || seen.has(url)) return;
        seen.add(url);
        photos.push({
          id: `${env.id}-photo-${idx}`,
          url,
          label: env.label?.trim() || `Envelope ${idx + 1}`,
        });
      });
    } else if (chapter.type === 'bouquet' && Array.isArray(chapter.data.photoPetals)) {
      chapter.data.photoPetals.forEach((petalUrl, idx) => {
        const url = typeof petalUrl === 'string' ? petalUrl.trim() : '';
        if (!url || seen.has(url)) return;
        seen.add(url);
        photos.push({
          id: `${chapter.id}-petal-${idx + 1}`,
          url,
          label: `Flower Photo ${idx + 1}`,
        });
      });
    }
  }

  return photos;
}

export function getQrExportFilename(slug: string): string {
  const safeSlug =
    slug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'keepsake';
  return `dearly-made-qr-${safeSlug}.png`;
}

export interface CenterBadgeGeometry {
  centerX: number;
  centerY: number;
  badgeSize: number;
  ringSize: number;
  cornerRadius: number;
  ringCornerRadius: number;
}

/**
 * Computes protective badge sizing (~22% of QR width) so errorCorrectionLevel 'H'
 * (30% recovery) always decodes reliably on mobile cameras.
 */
export function computeCenterBadgeGeometry(
  qrSize: number,
  ratio: number = 0.22
): CenterBadgeGeometry {
  const clampedRatio = Math.min(0.24, Math.max(0.18, ratio));
  const badgeSize = Math.round(qrSize * clampedRatio);
  const ringPadding = Math.max(6, Math.round(qrSize * 0.024));
  const ringSize = badgeSize + ringPadding * 2;
  return {
    centerX: qrSize / 2,
    centerY: qrSize / 2,
    badgeSize,
    ringSize,
    cornerRadius: Math.round(badgeSize * 0.22),
    ringCornerRadius: Math.round(ringSize * 0.24),
  };
}

export interface RenderKeepsakeQrOptions {
  url: string;
  presetId: QrColorPresetId;
  centerMode: QrCenterMode;
  imageShape: QrImageShape;
  customImageUrl?: string | null;
  showTagCaption: boolean;
  recipientName?: string;
  /** Output pixel width (default 1024 for crisp print/download; height becomes 1200 with tag) */
  outputWidth?: number;
}

function traceRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function loadImageWithCors(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const isRemote = /^https?:\/\//i.test(src.trim());
    if (isRemote) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function drawGoldWaxSeal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number
) {
  const radius = size / 2;

  ctx.save();
  // Soft drop shadow
  ctx.shadowColor = 'rgba(25, 39, 30, 0.26)';
  ctx.shadowBlur = size * 0.08;
  ctx.shadowOffsetY = size * 0.03;

  // Radial embossed gold wax fill
  const grad = ctx.createRadialGradient(
    cx - radius * 0.28,
    cy - radius * 0.3,
    radius * 0.1,
    cx,
    cy,
    radius
  );
  grad.addColorStop(0, '#E3C98E');
  grad.addColorStop(0.55, '#C4A468');
  grad.addColorStop(1, '#94743B');

  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.shadowColor = 'transparent';
  ctx.lineWidth = Math.max(2, size * 0.025);
  ctx.strokeStyle = '#896B35';
  ctx.stroke();

  // Inner stamped sheen ring
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.78, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(250, 240, 214, 0.85)';
  ctx.lineWidth = Math.max(1.5, size * 0.02);
  ctx.stroke();

  // Inner debossed ring
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.67, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(122, 93, 42, 0.55)';
  ctx.lineWidth = Math.max(1, size * 0.014);
  ctx.stroke();

  // Serif "D" Monogram
  ctx.fillStyle = '#FCF9F2';
  ctx.font = `600 ${Math.round(size * 0.52)}px "Cormorant Garamond", Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('D', cx, cy + size * 0.03);
  ctx.restore();
}

function drawBotanicalLeafBadge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  preset: QrColorPreset
) {
  const r = size / 2;
  ctx.save();
  // Linen medallion circle
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#FAF7F0';
  ctx.fill();
  ctx.lineWidth = Math.max(2, size * 0.026);
  ctx.strokeStyle = preset.border;
  ctx.stroke();

  // Minimalist Deep Forest botanical leaf
  ctx.translate(cx, cy);
  ctx.rotate(-Math.PI / 8);
  const leafH = r * 1.12;
  const leafW = r * 0.72;

  ctx.beginPath();
  ctx.moveTo(0, -leafH * 0.54);
  ctx.bezierCurveTo(
    leafW * 0.9,
    -leafH * 0.25,
    leafW * 0.85,
    leafH * 0.35,
    0,
    leafH * 0.52
  );
  ctx.bezierCurveTo(
    -leafW * 0.85,
    leafH * 0.35,
    -leafW * 0.9,
    -leafH * 0.25,
    0,
    -leafH * 0.54
  );
  ctx.closePath();
  ctx.fillStyle = '#233329';
  ctx.fill();

  // Delicate central stem & veins
  ctx.beginPath();
  ctx.moveTo(0, -leafH * 0.42);
  ctx.lineTo(0, leafH * 0.68);
  ctx.moveTo(0, -leafH * 0.12);
  ctx.lineTo(leafW * 0.32, -leafH * 0.26);
  ctx.moveTo(0, leafH * 0.08);
  ctx.lineTo(-leafW * 0.34, -leafH * 0.08);
  ctx.moveTo(0, leafH * 0.26);
  ctx.lineTo(leafW * 0.28, leafH * 0.12);
  ctx.strokeStyle = '#FAF7F0';
  ctx.lineWidth = Math.max(1.8, size * 0.022);
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

function drawCrimsonHeartBadge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  preset: QrColorPreset
) {
  const r = size / 2;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#FAF7F0';
  ctx.fill();
  ctx.lineWidth = Math.max(2, size * 0.026);
  ctx.strokeStyle = preset.border;
  ctx.stroke();

  const hs = r * 0.95;
  ctx.translate(cx, cy + hs * 0.08);
  ctx.beginPath();
  ctx.moveTo(0, hs * 0.48);
  ctx.bezierCurveTo(-hs * 0.92, -hs * 0.05, -hs * 0.88, -hs * 0.72, 0, -hs * 0.28);
  ctx.bezierCurveTo(hs * 0.88, -hs * 0.72, hs * 0.92, -hs * 0.05, 0, hs * 0.48);
  ctx.closePath();
  ctx.fillStyle = '#8B1E24';
  ctx.fill();
  ctx.restore();
}

/**
 * Renders the complete high-recovery QR code (errorCorrectionLevel: 'H', margin: 3),
 * center badge / cropped photo, and optional printable gift tag caption onto a canvas.
 */
export async function renderKeepsakeQrToCanvas(
  canvas: HTMLCanvasElement,
  options: RenderKeepsakeQrOptions
): Promise<void> {
  const qrSize = options.outputWidth ?? 1024;
  const tagHeight = options.showTagCaption ? Math.round(qrSize * (176 / 1024)) : 0;
  const totalHeight = qrSize + tagHeight;
  const preset = getQrColorPreset(options.presetId);

  canvas.width = qrSize;
  canvas.height = totalHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Fill entire background cleanly
  ctx.fillStyle = preset.light;
  ctx.fillRect(0, 0, qrSize, totalHeight);

  // Render high-recovery QR matrix directly via qrcode-generator (EC level 'H', 3-module quiet zone)
  const qr = qrcode(0, 'H');
  qr.addData(options.url);
  qr.make();
  const moduleCount = qr.getModuleCount();
  const quietModules = 3;
  const totalModules = moduleCount + quietModules * 2;
  const cellSize = qrSize / totalModules;

  ctx.fillStyle = preset.dark;
  for (let row = 0; row < moduleCount; row += 1) {
    for (let col = 0; col < moduleCount; col += 1) {
      if (!qr.isDark(row, col)) continue;
      const x = Math.floor((col + quietModules) * cellSize);
      const y = Math.floor((row + quietModules) * cellSize);
      const w = Math.ceil((col + quietModules + 1) * cellSize) - x;
      const h = Math.ceil((row + quietModules + 1) * cellSize) - y;
      ctx.fillRect(x, y, w, h);
    }
  }

  // Center emblem or uploaded/gift photo (~22% of QR width)
  if (options.centerMode !== 'plain') {
    const geom = computeCenterBadgeGeometry(qrSize, 0.22);
    const isCircle =
      options.centerMode !== 'custom_image' || options.imageShape === 'circle';

    // Crisp solid protective ring matching QR background so phone scanners never choke
    ctx.save();
    if (isCircle) {
      ctx.beginPath();
      ctx.arc(geom.centerX, geom.centerY, geom.ringSize / 2, 0, Math.PI * 2);
      ctx.fillStyle = preset.light;
      ctx.fill();
    } else {
      traceRoundedRect(
        ctx,
        geom.centerX - geom.ringSize / 2,
        geom.centerY - geom.ringSize / 2,
        geom.ringSize,
        geom.ringSize,
        geom.ringCornerRadius
      );
      ctx.fillStyle = preset.light;
      ctx.fill();
    }
    ctx.restore();

    if (options.centerMode === 'gold_seal') {
      drawGoldWaxSeal(ctx, geom.centerX, geom.centerY, geom.badgeSize);
    } else if (options.centerMode === 'botanical_leaf') {
      drawBotanicalLeafBadge(
        ctx,
        geom.centerX,
        geom.centerY,
        geom.badgeSize,
        preset
      );
    } else if (options.centerMode === 'crimson_heart') {
      drawCrimsonHeartBadge(
        ctx,
        geom.centerX,
        geom.centerY,
        geom.badgeSize,
        preset
      );
    } else if (options.centerMode === 'custom_image' && options.customImageUrl) {
      try {
        const img = await loadImageWithCors(options.customImageUrl);
        const side = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
        const sx = ((img.naturalWidth || img.width) - side) / 2;
        const sy = ((img.naturalHeight || img.height) - side) / 2;
        const bx = geom.centerX - geom.badgeSize / 2;
        const by = geom.centerY - geom.badgeSize / 2;

        ctx.save();
        if (options.imageShape === 'circle') {
          ctx.beginPath();
          ctx.arc(geom.centerX, geom.centerY, geom.badgeSize / 2, 0, Math.PI * 2);
        } else {
          traceRoundedRect(
            ctx,
            bx,
            by,
            geom.badgeSize,
            geom.badgeSize,
            geom.cornerRadius
          );
        }
        ctx.clip();
        ctx.drawImage(
          img,
          sx,
          sy,
          side,
          side,
          bx,
          by,
          geom.badgeSize,
          geom.badgeSize
        );
        ctx.restore();

        // Crisp hairline frame around photo badge
        ctx.save();
        if (options.imageShape === 'circle') {
          ctx.beginPath();
          ctx.arc(geom.centerX, geom.centerY, geom.badgeSize / 2, 0, Math.PI * 2);
        } else {
          traceRoundedRect(
            ctx,
            bx,
            by,
            geom.badgeSize,
            geom.badgeSize,
            geom.cornerRadius
          );
        }
        ctx.strokeStyle = preset.border;
        ctx.lineWidth = Math.max(2, qrSize * 0.0045);
        ctx.stroke();
        ctx.restore();
      } catch {
        // Fallback smoothly to gold seal if remote image fails to load
        drawGoldWaxSeal(ctx, geom.centerX, geom.centerY, geom.badgeSize);
      }
    } else if (options.centerMode === 'custom_image') {
      // Placeholder gold seal until user selects or uploads a photo
      drawGoldWaxSeal(ctx, geom.centerX, geom.centerY, geom.badgeSize);
    }
  }

  // Optional Printable Gift Tag Caption below QR code (1024 x 1200)
  if (options.showTagCaption && tagHeight > 0) {
    const dividerY = qrSize - Math.round(qrSize * 0.015);
    const padX = Math.round(qrSize * 0.11);

    ctx.save();
    // Subtle antique-gold hairline divider
    ctx.beginPath();
    ctx.moveTo(padX, dividerY);
    ctx.lineTo(qrSize - padX, dividerY);
    ctx.strokeStyle = preset.border;
    ctx.lineWidth = Math.max(1.5, qrSize * 0.0025);
    ctx.stroke();

    // Decorative outer inset border for printable keepsake tag
    const inset = Math.round(qrSize * 0.025);
    traceRoundedRect(
      ctx,
      inset,
      inset,
      qrSize - inset * 2,
      totalHeight - inset * 2,
      Math.round(qrSize * 0.03)
    );
    ctx.strokeStyle = preset.border;
    ctx.lineWidth = Math.max(1.5, qrSize * 0.0025);
    ctx.stroke();

    // "Scan to unseal" italic serif eyebrow
    const recipient = (options.recipientName ?? '').trim();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = preset.subInk;
    ctx.font = `italic 500 ${Math.round(qrSize * 0.044)}px "Cormorant Garamond", Georgia, serif`;
    ctx.fillText(
      'Scan to unseal',
      qrSize / 2,
      qrSize + Math.round(tagHeight * (recipient ? 0.3 : 0.48))
    );

    if (recipient) {
      ctx.fillStyle = preset.captionInk;
      ctx.font = `600 ${Math.round(qrSize * 0.056)}px "Cormorant Garamond", Georgia, serif`;
      ctx.fillText(
        `For ${recipient}`,
        qrSize / 2,
        qrSize + Math.round(tagHeight * 0.68)
      );
    }
    ctx.restore();
  }
}

export function getDefaultQrRecipientCaption(project: GiftProject): string {
  const summary = getRecipientSummary(project);
  return summary === 'Someone Special' ? '' : summary;
}
