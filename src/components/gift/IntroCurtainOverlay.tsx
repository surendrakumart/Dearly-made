import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useReducedMotion } from 'framer-motion';
import {
  DEFAULT_FLOWER_CURTAIN_THEME,
  INTRO_CURTAIN_BLOOM_MS,
  INTRO_CURTAIN_HOLD_MS,
  INTRO_CURTAIN_PART_MS,
  INTRO_CURTAIN_TOTAL_MS,
  getFlowerCurtainThemeOption,
  normalizeFlowerCurtainTheme,
  normalizeOpeningEffect,
  type ButterflySpecies,
  type FlowerCurtainThemeId,
  type OpeningEffectId,
} from '../../utils/openingEffects';
import { scheduleEffectAssetPreload } from '../../utils/preloadAssets';

interface IntroCurtainOverlayProps {
  effect?: OpeningEffectId;
  curtainTheme?: FlowerCurtainThemeId;
  active: boolean;
  /** Kept for API compatibility; portal always fills full viewport cleanly */
  scope?: 'viewport' | 'container';
  onComplete: () => void;
}

/* ============================================================================
 * DETERMINISTIC PRNG & EASING CURVES
 * ============================================================================ */

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
}

function easeInOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean;
  const num = Number.parseInt(full, 16);
  if (Number.isNaN(num)) return `rgba(240, 210, 210, ${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
}

/* ============================================================================
 * 1. PROCEDURAL BOTANICAL BLOSSOM & EUCALYPTUS LEAF SPRITE BAKING
 * ============================================================================ */

interface FlowerPalette {
  outer: string;
  mid: string;
  inner: string;
  core: string;
  rim: string;
  stamen: string;
  stamenTip: string;
  leafLight: string;
  leafDark: string;
  leafVein: string;
  veilInner: string;
  veilMid: string;
  veilOuter: string;
}

const FLOWER_THEME_PALETTES: Record<FlowerCurtainThemeId, FlowerPalette[]> = {
  lush_garden: [
    {
      outer: '#E78C7A',
      mid: '#D96F5D',
      inner: '#B5473A',
      core: '#6B1C19',
      rim: '#FBE3DA',
      stamen: '#E8B84E',
      stamenTip: '#FFF3C4',
      leafLight: '#7E9C80',
      leafDark: '#4B6B51',
      leafVein: '#A9C2AA',
      veilInner: 'rgba(244, 218, 206, 0.99)',
      veilMid: 'rgba(218, 198, 186, 0.99)',
      veilOuter: 'rgba(136, 156, 134, 0.99)',
    },
    {
      outer: '#F2B9A8',
      mid: '#E18D92',
      inner: '#BD586B',
      core: '#742437',
      rim: '#FFF1EF',
      stamen: '#ECC463',
      stamenTip: '#FFF8D8',
      leafLight: '#84A387',
      leafDark: '#517056',
      leafVein: '#B2CCB4',
      veilInner: 'rgba(244, 218, 206, 0.99)',
      veilMid: 'rgba(218, 198, 186, 0.99)',
      veilOuter: 'rgba(136, 156, 134, 0.99)',
    },
    {
      outer: '#F3CD68',
      mid: '#E1AA3B',
      inner: '#B97C1C',
      core: '#6A3D0A',
      rim: '#FFF6D6',
      stamen: '#7C4B16',
      stamenTip: '#FFE799',
      leafLight: '#739478',
      leafDark: '#47654D',
      leafVein: '#A3BDA5',
      veilInner: 'rgba(244, 218, 206, 0.99)',
      veilMid: 'rgba(218, 198, 186, 0.99)',
      veilOuter: 'rgba(136, 156, 134, 0.99)',
    },
    {
      outer: '#F9F2EA',
      mid: '#EBDDD0',
      inner: '#CBB19E',
      core: '#845D47',
      rim: '#FFFFFF',
      stamen: '#E2AC44',
      stamenTip: '#FFF6C8',
      leafLight: '#7B9B7E',
      leafDark: '#4A6850',
      leafVein: '#AAC4AB',
      veilInner: 'rgba(244, 218, 206, 0.99)',
      veilMid: 'rgba(218, 198, 186, 0.99)',
      veilOuter: 'rgba(136, 156, 134, 0.99)',
    },
  ],
  velvet_crimson_gold: [
    {
      outer: '#9E1A36',
      mid: '#7A1026',
      inner: '#520718',
      core: '#28020A',
      rim: '#E07A8E',
      stamen: '#E4B865',
      stamenTip: '#FFF0C2',
      leafLight: '#C8A054',
      leafDark: '#7C5A22',
      leafVein: '#F2D798',
      veilInner: 'rgba(92, 16, 34, 0.99)',
      veilMid: 'rgba(60, 10, 23, 0.99)',
      veilOuter: 'rgba(34, 5, 13, 0.99)',
    },
    {
      outer: '#BA2746',
      mid: '#8C152F',
      inner: '#5E0A1D',
      core: '#2D030D',
      rim: '#F29AAE',
      stamen: '#DFB158',
      stamenTip: '#FFF1C8',
      leafLight: '#B68C44',
      leafDark: '#6A4C1B',
      leafVein: '#E9CA86',
      veilInner: 'rgba(92, 16, 34, 0.99)',
      veilMid: 'rgba(60, 10, 23, 0.99)',
      veilOuter: 'rgba(34, 5, 13, 0.99)',
    },
    {
      outer: '#DF9EA9',
      mid: '#C46C7E',
      inner: '#8F3147',
      core: '#4E1121',
      rim: '#FBE6EA',
      stamen: '#E2B45C',
      stamenTip: '#FFF3CE',
      leafLight: '#C39A4F',
      leafDark: '#75531E',
      leafVein: '#EDD092',
      veilInner: 'rgba(92, 16, 34, 0.99)',
      veilMid: 'rgba(60, 10, 23, 0.99)',
      veilOuter: 'rgba(34, 5, 13, 0.99)',
    },
  ],
  blush_white: [
    {
      outer: '#F7C9D3',
      mid: '#E79CAE',
      inner: '#C96980',
      core: '#7E2E44',
      rim: '#FFF7F9',
      stamen: '#E8BD68',
      stamenTip: '#FFF6D6',
      leafLight: '#98B29D',
      leafDark: '#627E68',
      leafVein: '#C4D7C7',
      veilInner: 'rgba(250, 238, 240, 0.99)',
      veilMid: 'rgba(236, 212, 217, 0.99)',
      veilOuter: 'rgba(192, 206, 194, 0.99)',
    },
    {
      outer: '#FCF8F4',
      mid: '#F0E3DA',
      inner: '#D4B9AE',
      core: '#946B5F',
      rim: '#FFFFFF',
      stamen: '#DFB25C',
      stamenTip: '#FFF8D8',
      leafLight: '#8EA893',
      leafDark: '#59745E',
      leafVein: '#BFD3C2',
      veilInner: 'rgba(250, 238, 240, 0.99)',
      veilMid: 'rgba(236, 212, 217, 0.99)',
      veilOuter: 'rgba(192, 206, 194, 0.99)',
    },
    {
      outer: '#F1B2C0',
      mid: '#DD8297',
      inner: '#B44F67',
      core: '#6A2135',
      rim: '#FFF0F3',
      stamen: '#ECC46E',
      stamenTip: '#FFF6D8',
      leafLight: '#93AD98',
      leafDark: '#5C7762',
      leafVein: '#C0D4C3',
      veilInner: 'rgba(250, 238, 240, 0.99)',
      veilMid: 'rgba(236, 212, 217, 0.99)',
      veilOuter: 'rgba(192, 206, 194, 0.99)',
    },
  ],
};

function createBotanicalBlossomSprite(
  palette: FlowerPalette,
  variantSeed: number
): HTMLCanvasElement {
  const size = 240;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  const rand = mulberry32(variantSeed);
  const cx = size / 2;
  const cy = size / 2;

  // Soft outer botanical ambient drop shadow
  ctx.save();
  const shadowGrad = ctx.createRadialGradient(cx + 4, cy + 7, 28, cx + 4, cy + 7, 108);
  shadowGrad.addColorStop(0, 'rgba(18, 12, 14, 0.34)');
  shadowGrad.addColorStop(0.7, 'rgba(18, 12, 14, 0.14)');
  shadowGrad.addColorStop(1, 'rgba(18, 12, 14, 0)');
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.arc(cx + 4, cy + 7, 108, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 5 staggered rings of organic scalloped/ruffled petals (outermost -> innermost)
  const ringConfigs = [
    { count: 10, maxR: 102, minR: 34, width: 46, colorA: palette.outer, colorB: palette.mid },
    { count: 9, maxR: 84, minR: 26, width: 40, colorA: palette.mid, colorB: palette.inner },
    { count: 8, maxR: 66, minR: 20, width: 34, colorA: palette.outer, colorB: palette.inner },
    { count: 7, maxR: 48, minR: 14, width: 27, colorA: palette.mid, colorB: palette.core },
    { count: 5, maxR: 31, minR: 8, width: 20, colorA: palette.inner, colorB: palette.core },
  ];

  ringConfigs.forEach((ring, rIdx) => {
    const angleOffset = rIdx * 0.42 + rand() * 0.5;
    for (let p = 0; p < ring.count; p += 1) {
      const baseAngle = angleOffset + (p / ring.count) * Math.PI * 2;
      const angle = baseAngle + (rand() - 0.5) * 0.16;
      const petalLen = ring.maxR * (0.9 + rand() * 0.16);
      const leftSpread = ring.width * (0.85 + rand() * 0.28);
      const rightSpread = ring.width * (0.85 + rand() * 0.28);
      const ruffleA = (rand() - 0.5) * 10;
      const ruffleB = (rand() - 0.5) * 10;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);

      // Subtle petal-to-petal drop shadow for depth
      ctx.shadowColor = 'rgba(22, 10, 14, 0.28)';
      ctx.shadowBlur = 7;
      ctx.shadowOffsetX = 1.5;
      ctx.shadowOffsetY = 2.5;

      // Radial inner-shadow darkening toward the core
      const pGrad = ctx.createLinearGradient(0, -ring.minR * 0.4, 0, -petalLen);
      pGrad.addColorStop(0, palette.core);
      pGrad.addColorStop(0.28, ring.colorB);
      pGrad.addColorStop(0.84, ring.colorA);
      pGrad.addColorStop(1, palette.rim);

      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.moveTo(0, -ring.minR * 0.25);
      // Left organic bezier flank
      ctx.bezierCurveTo(
        -leftSpread * 0.85,
        -petalLen * 0.32,
        -leftSpread,
        -petalLen * 0.78,
        -leftSpread * 0.36,
        -petalLen + ruffleA
      );
      // Scalloped / ruffled upper petal lobes
      ctx.bezierCurveTo(
        -leftSpread * 0.12,
        -petalLen - 7,
        rightSpread * 0.14,
        -petalLen - 6,
        rightSpread * 0.38,
        -petalLen + ruffleB
      );
      // Right organic bezier flank back to receptacle
      ctx.bezierCurveTo(
        rightSpread,
        -petalLen * 0.76,
        rightSpread * 0.82,
        -petalLen * 0.3,
        0,
        -ring.minR * 0.25
      );
      ctx.closePath();
      ctx.fill();

      // Crisp highlight rim along outer petal edge
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = hexToRgba(palette.rim, 0.52);
      ctx.lineWidth = 1.25;
      ctx.stroke();

      // Delicate central petal fold crease
      ctx.beginPath();
      ctx.moveTo(0, -ring.minR * 0.4);
      ctx.quadraticCurveTo(
        (rand() - 0.5) * 6,
        -petalLen * 0.62,
        (rand() - 0.5) * 5,
        -petalLen * 0.86
      );
      ctx.strokeStyle = hexToRgba(palette.core, 0.18);
      ctx.lineWidth = 0.9;
      ctx.stroke();

      ctx.restore();
    }
  });

  // Detailed textured stamen & golden pollen core
  ctx.save();
  const coreGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, 20);
  coreGrad.addColorStop(0, palette.core);
  coreGrad.addColorStop(0.65, hexToRgba(palette.inner, 0.85));
  coreGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 20, 0, Math.PI * 2);
  ctx.fill();

  const filamentCount = 22;
  for (let s = 0; s < filamentCount; s += 1) {
    const a = (s / filamentCount) * Math.PI * 2 + (rand() - 0.5) * 0.2;
    const len = 8 + rand() * 10;
    const tx = cx + Math.cos(a) * len;
    const ty = cy + Math.sin(a) * len;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(tx, ty);
    ctx.strokeStyle = hexToRgba(palette.stamen, 0.72);
    ctx.lineWidth = 0.95;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(tx, ty, 1.35 + rand() * 1.1, 0, Math.PI * 2);
    ctx.fillStyle = s % 3 === 0 ? palette.stamenTip : palette.stamen;
    ctx.fill();
  }

  for (let d = 0; d < 14; d += 1) {
    const a = rand() * Math.PI * 2;
    const r = rand() * 7;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1.2, 0, Math.PI * 2);
    ctx.fillStyle = palette.stamenTip;
    ctx.fill();
  }
  ctx.restore();

  return c;
}

function createBotanicalLeafSprite(
  palette: FlowerPalette,
  variantSeed: number
): HTMLCanvasElement {
  const size = 168;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  const rand = mulberry32(variantSeed);
  const cx = size / 2;
  const cy = size / 2;

  ctx.save();
  ctx.translate(cx, cy);

  // Cluster of 2 eucalyptus / botanical leaves
  const leaves = [
    { angle: -0.34, len: 66, wid: 26, shiftX: -8, shiftY: 8 },
    { angle: 0.44, len: 56, wid: 23, shiftX: 12, shiftY: -2 },
  ];

  for (const lf of leaves) {
    ctx.save();
    ctx.translate(lf.shiftX, lf.shiftY);
    ctx.rotate(lf.angle + (rand() - 0.5) * 0.14);
    ctx.shadowColor = 'rgba(16, 24, 18, 0.24)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;

    const grad = ctx.createLinearGradient(0, lf.len * 0.45, 0, -lf.len * 0.75);
    grad.addColorStop(0, palette.leafDark);
    grad.addColorStop(0.6, palette.leafLight);
    grad.addColorStop(1, palette.leafVein);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, lf.len * 0.42);
    ctx.bezierCurveTo(-lf.wid, lf.len * 0.1, -lf.wid * 0.9, -lf.len * 0.45, 0, -lf.len * 0.72);
    ctx.bezierCurveTo(lf.wid * 0.9, -lf.len * 0.45, lf.wid, lf.len * 0.1, 0, lf.len * 0.42);
    ctx.closePath();
    ctx.fill();

    // Central midrib + fine lateral veins
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = hexToRgba(palette.leafVein, 0.58);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, lf.len * 0.4);
    ctx.lineTo(0, -lf.len * 0.64);
    for (let v = -2; v <= 2; v += 1) {
      const y = v * (lf.len * 0.14);
      ctx.moveTo(0, y);
      ctx.lineTo(-lf.wid * 0.52, y - 9);
      ctx.moveTo(0, y);
      ctx.lineTo(lf.wid * 0.52, y - 9);
    }
    ctx.stroke();

    ctx.restore();
  }

  ctx.restore();
  return c;
}

/* ============================================================================
 * 2. PROCEDURAL BUTTERFLY WING SPRITE BAKING (DOUBLE-LOBED FOREWING + VEINS)
 * ============================================================================ */

type CurtainButterflyKind = ButterflySpecies | 'rose_morpho';

interface ButterflyColorSpec {
  foreA: string;
  foreB: string;
  hindA: string;
  hindB: string;
  border: string;
  vein: string;
  spot: string;
  accent: string;
}

const BUTTERFLY_COLOR_SPECS: Record<CurtainButterflyKind, ButterflyColorSpec> = {
  monarch: {
    foreA: '#F5B552',
    foreB: '#C74F19',
    hindA: '#F6BE62',
    hindB: '#B84414',
    border: '#231812',
    vein: '#261A14',
    spot: '#FFF7E8',
    accent: '#F8D48C',
  },
  swallowtail: {
    foreA: '#FDF7E6',
    foreB: '#D2AA54',
    hindA: '#FAF0D0',
    hindB: '#C99E48',
    border: '#2F271E',
    vein: '#473B2D',
    spot: '#FFFDF7',
    accent: '#5B8A84',
  },
  sage_ivory: {
    foreA: '#FAF7EF',
    foreB: '#9DB7A2',
    hindA: '#F3F6EF',
    hindB: '#85A38C',
    border: '#2B3E32',
    vein: '#3C5446',
    spot: '#FFFFFF',
    accent: '#D8C39E',
  },
  rose_morpho: {
    foreA: '#F9DCE3',
    foreB: '#C86D82',
    hindA: '#F5CDD7',
    hindB: '#B6566E',
    border: '#3C1B25',
    vein: '#4F2430',
    spot: '#FFF8FA',
    accent: '#E8C58E',
  },
};

function createButterflyLeftWingSprite(kind: CurtainButterflyKind): HTMLCanvasElement {
  const w = 80;
  const h = 112;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  const col = BUTTERFLY_COLOR_SPECS[kind];

  // Forewing (double-lobed scalloped silhouette anchored at thorax x = w - 2)
  const fGrad = ctx.createLinearGradient(w - 2, 46, 8, 12);
  fGrad.addColorStop(0, col.foreA);
  fGrad.addColorStop(1, col.foreB);

  ctx.save();
  ctx.fillStyle = fGrad;
  ctx.strokeStyle = col.border;
  ctx.lineWidth = 2.1;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(w - 1.5, 45);
  ctx.bezierCurveTo(w - 6, 26, 48, 8, 22, 7);
  ctx.bezierCurveTo(8, 6.5, 4, 15, 7.5, 25);
  ctx.bezierCurveTo(4, 30, 6.5, 39, 14, 43);
  ctx.bezierCurveTo(25, 50, 52, 55, w - 1.5, 52);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Hindwing (scalloped lower wing margin)
  const hGrad = ctx.createLinearGradient(w - 2, 54, 18, 96);
  hGrad.addColorStop(0, col.hindA);
  hGrad.addColorStop(1, col.hindB);

  ctx.fillStyle = hGrad;
  ctx.beginPath();
  ctx.moveTo(w - 1.5, 53);
  ctx.bezierCurveTo(54, 53, 30, 56, 21, 65);
  ctx.bezierCurveTo(15, 72, 16, 82, 23, 87);
  ctx.bezierCurveTo(26, 95, 36, 99, 44, 93);
  ctx.bezierCurveTo(52, 97, 63, 91, 69, 80);
  ctx.bezierCurveTo(75, 71, w - 2, 62, w - 1.5, 53);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Dark outer apical margin + delicate white/gold marginal spots
  ctx.fillStyle = hexToRgba(col.border, kind === 'monarch' ? 0.78 : 0.34);
  ctx.beginPath();
  ctx.moveTo(27, 8);
  ctx.bezierCurveTo(11, 8, 6.5, 16, 9, 25);
  ctx.bezierCurveTo(12, 34, 21, 41, 30, 45);
  ctx.bezierCurveTo(22, 35, 20, 22, 27, 8);
  ctx.closePath();
  ctx.fill();

  // Delicate wing venation radiating from thorax
  ctx.strokeStyle = hexToRgba(col.vein, 0.72);
  ctx.lineWidth = 1.15;
  ctx.lineCap = 'round';
  const veins: Array<[number, number, number, number, number, number]> = [
    [w - 4, 47, 52, 30, 18, 14],
    [w - 4, 49, 46, 38, 12, 27],
    [w - 4, 51, 48, 46, 17, 40],
    [w - 4, 56, 48, 62, 23, 72],
    [w - 4, 58, 55, 72, 34, 88],
    [w - 4, 60, 64, 76, 54, 89],
  ];
  for (const [x0, y0, cx1, cy1, x1, y1] of veins) {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx1, cy1, x1, y1);
    ctx.stroke();
  }

  // Marginal spots & accent eyespot
  const spots: Array<[number, number, number]> = [
    [14.5, 15.5, 2.1],
    [11.5, 23.5, 1.7],
    [15.5, 32.5, 1.5],
  ];
  ctx.fillStyle = col.spot;
  for (const [sx, sy, sr] of spots) {
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.beginPath();
  ctx.arc(36, 81, 3.6, 0, Math.PI * 2);
  ctx.fillStyle = hexToRgba(col.accent, 0.88);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(36, 81, 1.4, 0, Math.PI * 2);
  ctx.fillStyle = col.spot;
  ctx.fill();

  ctx.restore();
  return c;
}

/* ============================================================================
 * 3. PARTICLE GENERATORS FOR FULL-VIEWPORT DENSE 3-PHASE CURTAINS
 * ============================================================================ */

interface FlowerCurtainItem {
  kind: 'flower' | 'leaf';
  spriteIdx: number;
  targetXNorm: number;
  targetYNorm: number;
  side: 'left' | 'right';
  sizePx: number;
  bloomDelay: number; // 0..0.42 fraction of Phase 1
  spiralSign: 1 | -1;
  spiralStrength: number;
  rotStart: number;
  rotEnd: number;
  partSpeed: number;
  lingering: boolean;
  lingerVx: number;
  lingerVy: number;
}

interface ButterflyCurtainItem {
  speciesIdx: number;
  targetXNorm: number;
  targetYNorm: number;
  side: 'left' | 'right';
  sizePx: number;
  bloomDelay: number;
  spiralSign: 1 | -1;
  spiralStrength: number;
  flapPhase: number;
  flapSpeed: number;
  headingRad: number;
  partSpeed: number;
  lingering: boolean;
  lingerVx: number;
  lingerVy: number;
}

interface SparkleCurtainItem {
  kind: 'bokeh' | 'glow' | 'flare';
  hue: 'gold' | 'champagne' | 'ivory' | 'rose';
  targetXNorm: number;
  targetYNorm: number;
  side: 'left' | 'right';
  radiusPx: number;
  bloomDelay: number;
  spiralSign: 1 | -1;
  spiralStrength: number;
  twinklePhase: number;
  twinkleSpeed: number;
  baseAlpha: number;
  rotRad: number;
  partSpeed: number;
  lingering: boolean;
  lingerVx: number;
  lingerVy: number;
}

function buildFlowerCurtainItems(
  themeId: FlowerCurtainThemeId,
  flowerSpriteCount: number,
  leafSpriteCount: number
): FlowerCurtainItem[] {
  const rand = mulberry32(
    themeId === 'velvet_crimson_gold'
      ? 5109
      : themeId === 'blush_white'
        ? 7321
        : 3847
  );

  const items: FlowerCurtainItem[] = [];

  // 1) 100 tucked botanical / eucalyptus leaves behind blossoms
  const leafCols = 10;
  const leafRows = 10;
  for (let i = 0; i < leafCols * leafRows; i += 1) {
    const c = i % leafCols;
    const r = Math.floor(i / leafCols);
    const tx = -0.04 + ((c + 0.5 + (rand() - 0.5) * 0.72) / leafCols) * 1.08;
    const ty = -0.04 + ((r + 0.5 + (rand() - 0.5) * 0.72) / leafRows) * 1.08;
    const dist = Math.min(1, Math.hypot(tx - 0.5, ty - 0.5) / 0.76);
    items.push({
      kind: 'leaf',
      spriteIdx: i % leafSpriteCount,
      targetXNorm: tx,
      targetYNorm: ty,
      side: tx < 0.5 ? 'left' : 'right',
      sizePx: 86 + rand() * 58,
      bloomDelay: dist * 0.34 + rand() * 0.06,
      spiralSign: i % 2 === 0 ? 1 : -1,
      spiralStrength: 0.45 + rand() * 0.55,
      rotStart: rand() * Math.PI * 2,
      rotEnd: rand() * Math.PI * 2,
      partSpeed: 0.92 + rand() * 0.22,
      lingering: false,
      lingerVx: 0,
      lingerVy: 0,
    });
  }

  // 2) 240 densely overlapping botanical blossoms (16 x 15 stratified grid + extra seam density)
  const cols = 16;
  const rows = 15;
  const totalGrid = cols * rows; // 240 blossoms (> 220+)
  for (let i = 0; i < totalGrid; i += 1) {
    const c = i % cols;
    const r = Math.floor(i / cols);
    const tx = -0.04 + ((c + 0.5 + (rand() - 0.5) * 0.65) / cols) * 1.08;
    const ty = -0.04 + ((r + 0.5 + (rand() - 0.5) * 0.65) / rows) * 1.08;
    const dist = Math.min(1, Math.hypot(tx - 0.5, ty - 0.5) / 0.76);
    const lingering = i % 18 === 4;
    items.push({
      kind: 'flower',
      spriteIdx: Math.floor(rand() * flowerSpriteCount),
      targetXNorm: tx,
      targetYNorm: ty,
      side: tx < 0.5 ? 'left' : 'right',
      sizePx: 76 + rand() * 74, // 76px - 150px
      bloomDelay: dist * 0.36 + rand() * 0.07,
      spiralSign: rand() > 0.5 ? 1 : -1,
      spiralStrength: 0.5 + rand() * 0.65,
      rotStart: (rand() - 0.5) * 2.2,
      rotEnd: (rand() - 0.5) * 3.4,
      partSpeed: 0.9 + rand() * 0.25,
      lingering,
      lingerVx: (rand() - 0.5) * 55,
      lingerVy: 48 + rand() * 65,
    });
  }

  // Sort by bloomDelay & size so larger foreground blooms sit naturally layered
  return items.sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === 'leaf' ? -1 : 1;
    return a.sizePx - b.sizePx;
  });
}

function buildButterflyCurtainItems(speciesCount: number): ButterflyCurtainItem[] {
  const rand = mulberry32(8842);
  const cols = 13;
  const rows = 12; // 156 butterflies (> 140+)
  const items: ButterflyCurtainItem[] = [];

  for (let i = 0; i < cols * rows; i += 1) {
    const c = i % cols;
    const r = Math.floor(i / cols);
    const tx = -0.03 + ((c + 0.5 + (rand() - 0.5) * 0.72) / cols) * 1.06;
    const ty = -0.03 + ((r + 0.5 + (rand() - 0.5) * 0.72) / rows) * 1.06;
    const dist = Math.min(1, Math.hypot(tx - 0.5, ty - 0.5) / 0.76);
    const side: 'left' | 'right' = tx < 0.5 ? 'left' : 'right';
    const lingering = i % 14 === 2;

    items.push({
      speciesIdx: i % speciesCount,
      targetXNorm: tx,
      targetYNorm: ty,
      side,
      sizePx: 42 + rand() * 52, // 42px - 94px
      bloomDelay: dist * 0.36 + rand() * 0.07,
      spiralSign: side === 'left' ? -1 : 1,
      spiralStrength: 0.45 + rand() * 0.6,
      flapPhase: rand() * Math.PI * 2,
      flapSpeed: 18 + rand() * 10,
      headingRad: Math.atan2(ty - 0.5, tx - 0.5) + Math.PI * 0.5,
      partSpeed: 0.92 + rand() * 0.28,
      lingering,
      lingerVx: (side === 'left' ? -1 : 1) * (35 + rand() * 45),
      lingerVy: -35 + (rand() - 0.5) * 60,
    });
  }

  return items.sort((a, b) => a.sizePx - b.sizePx);
}

function buildSparkleCurtainItems(): SparkleCurtainItem[] {
  const rand = mulberry32(9617);
  const cols = 17;
  const rows = 16; // 272 light elements (> 240+)
  const hues: SparkleCurtainItem['hue'][] = ['gold', 'champagne', 'ivory', 'rose'];
  const items: SparkleCurtainItem[] = [];

  for (let i = 0; i < cols * rows; i += 1) {
    const c = i % cols;
    const r = Math.floor(i / cols);
    const tx = -0.02 + ((c + 0.5 + (rand() - 0.5) * 0.78) / cols) * 1.04;
    const ty = -0.02 + ((r + 0.5 + (rand() - 0.5) * 0.78) / rows) * 1.04;
    const dist = Math.min(1, Math.hypot(tx - 0.5, ty - 0.5) / 0.76);
    const kindRoll = i % 5;
    const kind: SparkleCurtainItem['kind'] =
      kindRoll === 0 ? 'glow' : kindRoll === 1 || kindRoll === 3 ? 'bokeh' : 'flare';
    const radiusPx =
      kind === 'glow'
        ? 64 + rand() * 76
        : kind === 'bokeh'
          ? 26 + rand() * 42
          : 14 + rand() * 20;

    const side: 'left' | 'right' = tx < 0.5 ? 'left' : 'right';
    const lingering = i % 17 === 5;

    items.push({
      kind,
      hue: hues[i % hues.length],
      targetXNorm: tx,
      targetYNorm: ty,
      side,
      radiusPx,
      bloomDelay: dist * 0.34 + rand() * 0.08,
      spiralSign: side === 'left' ? -1 : 1,
      spiralStrength: 0.4 + rand() * 0.5,
      twinklePhase: rand() * Math.PI * 2,
      twinkleSpeed: 3.4 + rand() * 3.6,
      baseAlpha:
        kind === 'glow'
          ? 0.42 + rand() * 0.25
          : kind === 'bokeh'
            ? 0.34 + rand() * 0.28
            : 0.74 + rand() * 0.26,
      rotRad: rand() * Math.PI * 0.5,
      partSpeed: 0.94 + rand() * 0.22,
      lingering,
      lingerVx: (rand() - 0.5) * 34,
      lingerVy: -28 - rand() * 32,
    });
  }

  return items;
}

const SPARKLE_HUE_RGB: Record<
  SparkleCurtainItem['hue'],
  { core: string; mid: string; rim: string }
> = {
  gold: { core: '255, 251, 234', mid: '245, 208, 128', rim: '214, 166, 76' },
  champagne: { core: '255, 253, 244', mid: '242, 222, 182', rim: '212, 182, 130' },
  ivory: { core: '255, 255, 252', mid: '252, 242, 220', rim: '229, 209, 174' },
  rose: { core: '255, 249, 245', mid: '248, 214, 198', rim: '228, 174, 156' },
};

/* ============================================================================
 * PORTAL CANVAS COMPONENT
 * ============================================================================ */

function PortalCurtainCanvas({
  effect,
  curtainTheme,
  onComplete,
}: {
  effect: Exclude<OpeningEffectId, 'none'>;
  curtainTheme: FlowerCurtainThemeId;
  onComplete: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    // Pre-bake high-detail offscreen sprites once per curtain playback
    const themePalettes = FLOWER_THEME_PALETTES[curtainTheme];
    const flowerSprites =
      effect === 'flowers'
        ? Array.from({ length: 8 }, (_, idx) =>
            createBotanicalBlossomSprite(
              themePalettes[idx % themePalettes.length],
              1001 + idx * 313
            )
          )
        : [];
    const leafSprites =
      effect === 'flowers'
        ? Array.from({ length: 4 }, (_, idx) =>
            createBotanicalLeafSprite(
              themePalettes[idx % themePalettes.length],
              4001 + idx * 197
            )
          )
        : [];

    const butterflyKinds: CurtainButterflyKind[] = [
      'monarch',
      'swallowtail',
      'sage_ivory',
      'rose_morpho',
    ];
    const butterflyWingSprites =
      effect === 'butterflies'
        ? butterflyKinds.map((kind) => createButterflyLeftWingSprite(kind))
        : [];

    const flowerItems =
      effect === 'flowers'
        ? buildFlowerCurtainItems(
            curtainTheme,
            flowerSprites.length,
            leafSprites.length
          )
        : [];
    const butterflyItems =
      effect === 'butterflies'
        ? buildButterflyCurtainItems(butterflyWingSprites.length)
        : [];
    const sparkleItems =
      effect === 'sparkles' ? buildSparkleCurtainItems() : [];

    const primaryPal = themePalettes[0];

    let rafId = 0;
    let finished = false;
    const startTs = performance.now();

    const drawHalfVeil = (
      side: 'left' | 'right',
      bloomScale: number,
      partOffsetPx: number,
      alpha: number,
      fillBuilder: (cx: number, cy: number, maxR: number) => CanvasGradient
    ) => {
      if (alpha <= 0.005 || bloomScale <= 0.01) return;
      const halfW = width * 0.5;
      const cx = halfW + (side === 'left' ? -partOffsetPx : partOffsetPx);
      const cy = height * 0.5;
      const maxR = Math.hypot(halfW, height * 0.62) * Math.max(0.08, bloomScale);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      if (side === 'left') {
        ctx.rect(-width * 0.8, -40, halfW - partOffsetPx + width * 0.8 + 2, height + 80);
      } else {
        ctx.rect(halfW + partOffsetPx - 2, -40, halfW + width * 0.8, height + 80);
      }
      ctx.clip();

      ctx.fillStyle = fillBuilder(cx, cy, maxR);
      ctx.beginPath();
      ctx.arc(cx, cy, maxR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const computeItemTransform = (
      item: {
        targetXNorm: number;
        targetYNorm: number;
        side: 'left' | 'right';
        bloomDelay: number;
        spiralSign: 1 | -1;
        spiralStrength: number;
        partSpeed: number;
        lingering: boolean;
        lingerVx: number;
        lingerVy: number;
      },
      bloomGlobal: number,
      partEase: number,
      elapsedPartSec: number
    ) => {
      const localSpan = Math.max(0.2, 1 - item.bloomDelay);
      const localRaw = Math.max(0, Math.min(1, (bloomGlobal - item.bloomDelay) / localSpan));
      const p = easeOutCubic(localRaw);

      const cx = width * 0.5;
      const cy = height * 0.5;
      const destX = item.targetXNorm * width;
      const destY = item.targetYNorm * height;

      const dx = destX - cx;
      const dy = destY - cy;
      // Spiral outward smoothly from dead center
      const swirlAngle = (1 - p) * item.spiralSign * item.spiralStrength * 1.15;
      const cosA = Math.cos(swirlAngle);
      const sinA = Math.sin(swirlAngle);
      const rx = dx * cosA - dy * sinA;
      const ry = dx * sinA + dy * cosA;

      let x = cx + rx * p;
      let y = cy + ry * p;
      let alphaScale = Math.min(1, p * 2.2);

      if (partEase > 0) {
        if (item.lingering) {
          x += item.lingerVx * elapsedPartSec;
          y += item.lingerVy * elapsedPartSec;
          alphaScale *= Math.max(0, 1 - Math.max(0, (partEase - 0.55) / 0.45));
        } else {
          const shift = (width * 0.62 + 190) * partEase * item.partSpeed;
          x += item.side === 'left' ? -shift : shift;
        }
      }

      return { x, y, p, alphaScale };
    };

    const render = (now: number) => {
      const elapsedMs = now - startTs;
      const timeSec = now * 0.001;

      const bloomGlobal = Math.min(1, elapsedMs / INTRO_CURTAIN_BLOOM_MS);
      const partMs = Math.max(
        0,
        elapsedMs - INTRO_CURTAIN_BLOOM_MS - INTRO_CURTAIN_HOLD_MS
      );
      const partRaw = Math.min(1, partMs / INTRO_CURTAIN_PART_MS);
      const partEase = easeInOutCubic(partRaw);
      const elapsedPartSec = partMs * 0.001;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const veilBloom = easeOutCubic(Math.min(1, bloomGlobal * 1.08));
      const veilShift = partEase * (width * 0.6 + 180);
      const veilAlpha = partRaw > 0.85 ? Math.max(0, 1 - (partRaw - 0.85) / 0.15) : 1;

      if (effect === 'flowers') {
        // Solid botanical under-veil per curtain half (ensures zero background gaps during Hold)
        const fillMaker = (cx: number, cy: number, maxR: number) => {
          const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxR);
          g.addColorStop(0, primaryPal.veilInner);
          g.addColorStop(0.58, primaryPal.veilMid);
          g.addColorStop(1, primaryPal.veilOuter);
          return g;
        };
        drawHalfVeil('left', veilBloom * 1.15, veilShift, veilAlpha, fillMaker);
        drawHalfVeil('right', veilBloom * 1.15, veilShift, veilAlpha, fillMaker);

        for (const item of flowerItems) {
          const tf = computeItemTransform(item, bloomGlobal, partEase, elapsedPartSec);
          if (tf.p <= 0.01 || tf.alphaScale <= 0.01) continue;

          const scale = 0.18 + tf.p * 0.88;
          const drawSize = item.sizePx * scale;
          const sprite =
            item.kind === 'leaf'
              ? leafSprites[item.spriteIdx]
              : flowerSprites[item.spriteIdx];
          const rot = item.rotStart + (item.rotEnd - item.rotStart) * tf.p + partEase * (item.side === 'left' ? -0.45 : 0.45);

          ctx.save();
          ctx.globalAlpha = tf.alphaScale;
          ctx.translate(tf.x, tf.y);
          ctx.rotate(rot);
          ctx.drawImage(sprite, -drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);
          ctx.restore();
        }
      } else if (effect === 'butterflies') {
        const fillMaker = (cx: number, cy: number, maxR: number) => {
          const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxR);
          g.addColorStop(0, 'rgba(252, 246, 236, 0.99)');
          g.addColorStop(0.55, 'rgba(227, 235, 224, 0.99)');
          g.addColorStop(1, 'rgba(182, 198, 184, 0.99)');
          return g;
        };
        drawHalfVeil('left', veilBloom * 1.15, veilShift, veilAlpha * 0.96, fillMaker);
        drawHalfVeil('right', veilBloom * 1.15, veilShift, veilAlpha * 0.96, fillMaker);

        for (const item of butterflyItems) {
          const tf = computeItemTransform(item, bloomGlobal, partEase, elapsedPartSec);
          if (tf.p <= 0.01 || tf.alphaScale <= 0.01) continue;

          const wingSprite = butterflyWingSprites[item.speciesIdx];
          const wPx = item.sizePx * (0.25 + tf.p * 0.78);
          const hPx = wPx * 1.15;
          // Continuous sinusoidal wing-flap width oscillation via Math.cos(phase)
          const flapScale = 0.24 + 0.76 * Math.abs(Math.cos(timeSec * item.flapSpeed + item.flapPhase));
          const halfW = (wPx * 0.5) * flapScale;
          const partTilt = partEase * (item.side === 'left' ? -0.55 : 0.55);

          ctx.save();
          ctx.globalAlpha = tf.alphaScale;
          ctx.translate(tf.x, tf.y);
          ctx.rotate(item.headingRad + partTilt);

          // Soft shadow beneath wings
          ctx.save();
          ctx.globalAlpha = tf.alphaScale * 0.16;
          ctx.translate(5, 8);
          ctx.fillStyle = '#18241C';
          ctx.beginPath();
          ctx.ellipse(0, 0, halfW * 0.85, hPx * 0.38, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Left wing
          ctx.drawImage(wingSprite, -halfW, -hPx * 0.5, halfW, hPx);

          // Mirrored right wing
          ctx.save();
          ctx.scale(-1, 1);
          ctx.drawImage(wingSprite, -halfW, -hPx * 0.5, halfW, hPx);
          ctx.restore();

          // Slender dark butterfly body & delicate antennae
          ctx.fillStyle = '#251C16';
          ctx.beginPath();
          ctx.ellipse(0, 2, Math.max(1.4, wPx * 0.032), hPx * 0.22, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = '#251C16';
          ctx.lineWidth = Math.max(0.8, wPx * 0.016);
          ctx.beginPath();
          ctx.moveTo(-1, -hPx * 0.16);
          ctx.quadraticCurveTo(-wPx * 0.08, -hPx * 0.3, -wPx * 0.12, -hPx * 0.34);
          ctx.moveTo(1, -hPx * 0.16);
          ctx.quadraticCurveTo(wPx * 0.08, -hPx * 0.3, wPx * 0.12, -hPx * 0.34);
          ctx.stroke();

          ctx.restore();
        }
      } else {
        // Sparkles Curtain: Opaque warm golden-champagne base veil + additive luminous light cloud
        const fillMaker = (cx: number, cy: number, maxR: number) => {
          const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxR);
          g.addColorStop(0, 'rgba(255, 241, 198, 0.99)');
          g.addColorStop(0.45, 'rgba(222, 178, 96, 0.99)');
          g.addColorStop(0.8, 'rgba(138, 96, 36, 0.99)');
          g.addColorStop(1, 'rgba(54, 34, 14, 0.99)');
          return g;
        };
        drawHalfVeil('left', veilBloom * 1.15, veilShift, veilAlpha, fillMaker);
        drawHalfVeil('right', veilBloom * 1.15, veilShift, veilAlpha, fillMaker);

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        for (const item of sparkleItems) {
          const tf = computeItemTransform(item, bloomGlobal, partEase, elapsedPartSec);
          if (tf.p <= 0.01 || tf.alphaScale <= 0.01) continue;

          const twinkle =
            0.62 + 0.38 * Math.sin(timeSec * item.twinkleSpeed + item.twinklePhase);
          const alpha = Math.min(1, item.baseAlpha * tf.alphaScale * twinkle);
          const rgb = SPARKLE_HUE_RGB[item.hue];
          const r = item.radiusPx * (0.35 + tf.p * 0.72);

          if (item.kind === 'glow') {
            const g = ctx.createRadialGradient(tf.x, tf.y, 0, tf.x, tf.y, r);
            g.addColorStop(0, `rgba(${rgb.core}, ${(alpha * 0.65).toFixed(3)})`);
            g.addColorStop(0.42, `rgba(${rgb.mid}, ${(alpha * 0.36).toFixed(3)})`);
            g.addColorStop(1, `rgba(${rgb.rim}, 0)`);
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(tf.x, tf.y, r, 0, Math.PI * 2);
            ctx.fill();
          } else if (item.kind === 'bokeh') {
            const g = ctx.createRadialGradient(tf.x, tf.y, 0, tf.x, tf.y, r);
            g.addColorStop(0, `rgba(${rgb.mid}, ${(alpha * 0.34).toFixed(3)})`);
            g.addColorStop(0.65, `rgba(${rgb.mid}, ${(alpha * 0.24).toFixed(3)})`);
            g.addColorStop(0.84, `rgba(${rgb.core}, ${(alpha * 0.72).toFixed(3)})`);
            g.addColorStop(1, `rgba(${rgb.rim}, 0)`);
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(tf.x, tf.y, r, 0, Math.PI * 2);
            ctx.fill();
          } else {
            // Crisp 4-point optical lens-flare star + warm core halo
            const haloR = r * 2.1;
            const halo = ctx.createRadialGradient(tf.x, tf.y, 0, tf.x, tf.y, haloR);
            halo.addColorStop(0, `rgba(${rgb.core}, ${alpha.toFixed(3)})`);
            halo.addColorStop(0.3, `rgba(${rgb.mid}, ${(alpha * 0.48).toFixed(3)})`);
            halo.addColorStop(1, `rgba(${rgb.rim}, 0)`);
            ctx.fillStyle = halo;
            ctx.beginPath();
            ctx.arc(tf.x, tf.y, haloR, 0, Math.PI * 2);
            ctx.fill();

            const spikeLen = r * (2.15 + twinkle * 0.7);
            const drawRay = (ang: number, len: number, thick: number, factor: number) => {
              ctx.save();
              ctx.translate(tf.x, tf.y);
              ctx.rotate(ang);
              const rg = ctx.createLinearGradient(-len, 0, len, 0);
              rg.addColorStop(0, `rgba(${rgb.mid}, 0)`);
              rg.addColorStop(0.5, `rgba(${rgb.core}, ${(alpha * factor).toFixed(3)})`);
              rg.addColorStop(1, `rgba(${rgb.mid}, 0)`);
              ctx.fillStyle = rg;
              ctx.beginPath();
              ctx.moveTo(-len, 0);
              ctx.quadraticCurveTo(0, -thick, len, 0);
              ctx.quadraticCurveTo(0, thick, -len, 0);
              ctx.fill();
              ctx.restore();
            };

            drawRay(item.rotRad, spikeLen, 1.5, 0.98);
            drawRay(item.rotRad + Math.PI / 2, spikeLen, 1.5, 0.98);
            drawRay(item.rotRad + Math.PI / 4, spikeLen * 0.45, 0.8, 0.48);
            drawRay(item.rotRad - Math.PI / 4, spikeLen * 0.45, 0.8, 0.48);
          }
        }

        ctx.restore();
      }

      if (elapsedMs < INTRO_CURTAIN_TOTAL_MS) {
        rafId = window.requestAnimationFrame(render);
      } else if (!finished) {
        finished = true;
        onCompleteRef.current();
      }
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [effect, curtainTheme]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="intro-curtain-canvas"
      data-curtain-effect={effect}
      data-curtain-theme={curtainTheme}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100dvh',
        zIndex: 9999,
        pointerEvents: 'none',
      }}
    />
  );
}

/* ============================================================================
 * PUBLIC PORTAL OVERLAY COMPONENT
 * ============================================================================ */

export function IntroCurtainOverlay({
  effect,
  curtainTheme = DEFAULT_FLOWER_CURTAIN_THEME,
  active,
  onComplete,
}: IntroCurtainOverlayProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const normalizedEffect = normalizeOpeningEffect(effect);
  const normalizedTheme = normalizeFlowerCurtainTheme(curtainTheme);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (!active) return;

    if (normalizedEffect === 'none') {
      onCompleteRef.current();
      return;
    }

    const cancelPreload = scheduleEffectAssetPreload();

    if (prefersReducedMotion) {
      const timer = window.setTimeout(() => {
        onCompleteRef.current();
      }, 320);
      return () => {
        cancelPreload();
        window.clearTimeout(timer);
      };
    }

    // Safety fallback timer in case RAF is throttled in background tabs
    const fallbackTimer = window.setTimeout(() => {
      onCompleteRef.current();
    }, INTRO_CURTAIN_TOTAL_MS + 180);

    return () => {
      cancelPreload();
      window.clearTimeout(fallbackTimer);
    };
  }, [active, normalizedEffect, prefersReducedMotion]);

  if (!active || normalizedEffect === 'none' || typeof document === 'undefined') {
    return null;
  }

  if (prefersReducedMotion) {
    const theme = getFlowerCurtainThemeOption(normalizedTheme);
    return createPortal(
      <div
        data-testid="intro-curtain-overlay"
        data-curtain-effect={normalizedEffect}
        data-curtain-theme={normalizedTheme}
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          width: '100vw',
          height: '100dvh',
          zIndex: 9999,
          pointerEvents: 'none',
          background:
            normalizedEffect === 'flowers'
              ? theme.veilTintLeft
              : 'radial-gradient(circle at 50% 50%, rgba(250, 245, 232, 0.88), rgba(216, 195, 158, 0.6))',
          opacity: 0.85,
          transition: 'opacity 300ms ease-out',
        }}
      />,
      document.body
    );
  }

  return createPortal(
    <div
      data-testid="intro-curtain-overlay"
      data-curtain-effect={normalizedEffect}
      data-curtain-theme={normalizedTheme}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100dvh',
        zIndex: 9999,
        pointerEvents: 'none',
      }}
    >
      <PortalCurtainCanvas
        effect={normalizedEffect}
        curtainTheme={normalizedTheme}
        onComplete={() => onCompleteRef.current()}
      />
    </div>,
    document.body
  );
}
