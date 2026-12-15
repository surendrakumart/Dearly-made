/**
 * Pure configuration and deterministic motion geometry for photorealistic
 * gift-opening celebration effects (Flowers, Sparkles, Butterflies, None)
 * and the cinematic two-stage Center-Bloom -> Curtain-Part intro transition.
 */

export type OpeningEffectId = 'flowers' | 'sparkles' | 'butterflies' | 'none';

export type FlowerCurtainThemeId =
  | 'lush_garden'
  | 'velvet_crimson_gold'
  | 'blush_white';

export const DEFAULT_OPENING_EFFECT: OpeningEffectId = 'flowers';
export const DEFAULT_FLOWER_CURTAIN_THEME: FlowerCurtainThemeId = 'lush_garden';

export const INTRO_CURTAIN_BLOOM_MS = 1100;
export const INTRO_CURTAIN_HOLD_MS = 250;
export const INTRO_CURTAIN_PART_MS = 1100;
export const INTRO_CURTAIN_TOTAL_MS =
  INTRO_CURTAIN_BLOOM_MS + INTRO_CURTAIN_HOLD_MS + INTRO_CURTAIN_PART_MS;

export interface OpeningEffectOption {
  id: OpeningEffectId;
  label: string;
  description: string;
}

export interface FlowerCurtainThemeOption {
  id: FlowerCurtainThemeId;
  label: string;
  description: string;
  assets: readonly string[];
  veilTintLeft: string;
  veilTintRight: string;
  swatchColors: readonly [string, string, string];
}

export const OPENING_EFFECT_OPTIONS: readonly OpeningEffectOption[] = [
  {
    id: 'flowers',
    label: 'Flowers',
    description: 'Blooming botanical curtains that part to unveil the gift',
  },
  {
    id: 'sparkles',
    label: 'Sparkles',
    description: 'Luminous golden bokeh & lens-flare veil sweeping open',
  },
  {
    id: 'butterflies',
    label: 'Butterflies',
    description: '3D-winged botanical butterflies blooming and parting outward',
  },
  {
    id: 'none',
    label: 'None',
    description: 'Quiet stationery reveal with no curtain effect',
  },
] as const;

export const FLOWER_CURTAIN_THEMES: readonly FlowerCurtainThemeOption[] = [
  {
    id: 'lush_garden',
    label: 'Lush Garden Mix',
    description: 'Multicolor ranunculus, garden roses, yellow wildflowers & eucalyptus',
    assets: [
      '/effects/peach-ranunculus.png',
      '/effects/blush-rose.png',
      '/effects/yellow-wildflower.png',
      '/effects/white-wildflower.png',
      '/effects/eucalyptus-leaf.png',
      '/effects/rose-petal.png',
    ],
    veilTintLeft:
      'radial-gradient(ellipse 95% 85% at 88% 50%, rgba(246, 232, 224, 0.95) 0%, rgba(226, 212, 200, 0.9) 52%, rgba(203, 214, 198, 0.86) 100%)',
    veilTintRight:
      'radial-gradient(ellipse 95% 85% at 12% 50%, rgba(246, 232, 224, 0.95) 0%, rgba(226, 212, 200, 0.9) 52%, rgba(203, 214, 198, 0.86) 100%)',
    swatchColors: ['#E6947A', '#E7B44A', '#6D8C71'],
  },
  {
    id: 'velvet_crimson_gold',
    label: 'Velvet Crimson & Gold',
    description: 'Deep red roses, blush petals & antique burnished gold leaves',
    assets: [
      '/effects/crimson-rose.png',
      '/effects/crimson-petal.png',
      '/effects/antique-gold-leaf.png',
      '/effects/blush-rose.png',
      '/effects/rose-petal.png',
    ],
    veilTintLeft:
      'radial-gradient(ellipse 95% 85% at 88% 50%, rgba(86, 16, 33, 0.96) 0%, rgba(56, 10, 22, 0.94) 54%, rgba(32, 6, 13, 0.92) 100%)',
    veilTintRight:
      'radial-gradient(ellipse 95% 85% at 12% 50%, rgba(86, 16, 33, 0.96) 0%, rgba(56, 10, 22, 0.94) 54%, rgba(32, 6, 13, 0.92) 100%)',
    swatchColors: ['#8E142B', '#D9A7A8', '#C6A156'],
  },
  {
    id: 'blush_white',
    label: 'Blush & White Blossoms',
    description: 'Soft pink peonies, ivory blooms, cream petals & sage foliage',
    assets: [
      '/effects/blush-rose.png',
      '/effects/white-wildflower.png',
      '/effects/cream-petal.png',
      '/effects/eucalyptus-leaf.png',
      '/effects/rose-petal.png',
    ],
    veilTintLeft:
      'radial-gradient(ellipse 95% 85% at 88% 50%, rgba(252, 245, 241, 0.96) 0%, rgba(242, 227, 228, 0.93) 54%, rgba(217, 224, 215, 0.9) 100%)',
    veilTintRight:
      'radial-gradient(ellipse 95% 85% at 12% 50%, rgba(252, 245, 241, 0.96) 0%, rgba(242, 227, 228, 0.93) 54%, rgba(217, 224, 215, 0.9) 100%)',
    swatchColors: ['#EBBAC4', '#FAF5EA', '#94AC98'],
  },
] as const;

export const BOTANICAL_EFFECT_ASSETS: readonly string[] = [
  '/effects/blush-rose.png',
  '/effects/white-wildflower.png',
  '/effects/rose-petal.png',
  '/effects/cream-petal.png',
  '/effects/eucalyptus-leaf.png',
  '/effects/crimson-rose.png',
  '/effects/crimson-petal.png',
  '/effects/peach-ranunculus.png',
  '/effects/yellow-wildflower.png',
  '/effects/antique-gold-leaf.png',
] as const;

const VALID_OPENING_EFFECTS: readonly OpeningEffectId[] = [
  'flowers',
  'sparkles',
  'butterflies',
  'none',
];

const VALID_CURTAIN_THEMES: readonly FlowerCurtainThemeId[] = [
  'lush_garden',
  'velvet_crimson_gold',
  'blush_white',
];

export function normalizeOpeningEffect(raw?: unknown): OpeningEffectId {
  if (
    typeof raw === 'string' &&
    VALID_OPENING_EFFECTS.includes(raw as OpeningEffectId)
  ) {
    return raw as OpeningEffectId;
  }
  return DEFAULT_OPENING_EFFECT;
}

export function normalizeFlowerCurtainTheme(raw?: unknown): FlowerCurtainThemeId {
  if (
    typeof raw === 'string' &&
    VALID_CURTAIN_THEMES.includes(raw as FlowerCurtainThemeId)
  ) {
    return raw as FlowerCurtainThemeId;
  }
  return DEFAULT_FLOWER_CURTAIN_THEME;
}

export function getOpeningEffectOption(id?: unknown): OpeningEffectOption {
  const normalized = normalizeOpeningEffect(id);
  return (
    OPENING_EFFECT_OPTIONS.find((opt) => opt.id === normalized) ??
    OPENING_EFFECT_OPTIONS[0]
  );
}

export function getFlowerCurtainThemeOption(
  id?: unknown
): FlowerCurtainThemeOption {
  const normalized = normalizeFlowerCurtainTheme(id);
  return (
    FLOWER_CURTAIN_THEMES.find((theme) => theme.id === normalized) ??
    FLOWER_CURTAIN_THEMES[0]
  );
}

/** Deterministic PRNG (Mulberry32) so animations never jitter across renders. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type BotanicalDepthLayer = 'background' | 'midground' | 'foreground';

export interface BotanicalPetalSpec {
  id: string;
  assetSrc: string;
  depth: BotanicalDepthLayer;
  leftPct: number;
  sizePx: number;
  blurPx: number;
  opacity: number;
  durationSec: number;
  delaySec: number;
  swayAmpPx: number;
  swayDirection: 1 | -1;
  rotateZStart: number;
  rotateZEnd: number;
  rotateXPeak: number;
  rotateYPeak: number;
}

/**
 * Generates layered falling botanical blossoms & petals with realistic
 * air-resistance sway, 3D tumble angles, and depth-of-field blur.
 */
export function generateBotanicalParticles(
  count = 22,
  seed = 4201,
  curtainTheme: FlowerCurtainThemeId = DEFAULT_FLOWER_CURTAIN_THEME
): BotanicalPetalSpec[] {
  const rand = mulberry32(seed);
  const safeCount = Math.max(0, Math.min(48, Math.floor(count)));
  const themeAssets = getFlowerCurtainThemeOption(curtainTheme).assets;
  const items: BotanicalPetalSpec[] = [];

  for (let i = 0; i < safeCount; i += 1) {
    const depthRoll = i % 5;
    const depth: BotanicalDepthLayer =
      depthRoll === 0
        ? 'foreground'
        : depthRoll === 4
          ? 'background'
          : 'midground';

    const assetSrc = themeAssets[i % themeAssets.length];

    const sizePx =
      depth === 'foreground'
        ? Math.round(48 + rand() * 18)
        : depth === 'midground'
          ? Math.round(30 + rand() * 16)
          : Math.round(20 + rand() * 10);

    const blurPx =
      depth === 'foreground' ? 1.5 : depth === 'background' ? 0.8 : 0;

    const opacity =
      depth === 'foreground' ? 0.84 : depth === 'midground' ? 0.94 : 0.68;

    const durationSec =
      depth === 'foreground'
        ? Number((9.5 + rand() * 3.5).toFixed(2))
        : depth === 'midground'
          ? Number((12.5 + rand() * 4.5).toFixed(2))
          : Number((16 + rand() * 5).toFixed(2));

    const bucketWidth = 92 / Math.max(1, safeCount);
    const leftPct = Number(
      Math.min(96, Math.max(2, 4 + i * bucketWidth + (rand() - 0.5) * 14)).toFixed(1)
    );

    const delaySec =
      i < 10
        ? Number((-(i * 0.95 + rand() * 0.8)).toFixed(2))
        : Number((rand() * durationSec * 0.75).toFixed(2));

    const swayDirection: 1 | -1 = rand() > 0.5 ? 1 : -1;
    const swayAmpPx = Math.round(24 + rand() * 38);
    const rotateZStart = Math.round(rand() * 360);
    const rotateZEnd =
      rotateZStart + Math.round((160 + rand() * 210) * swayDirection);
    const rotateXPeak = Math.round((28 + rand() * 38) * (rand() > 0.5 ? 1 : -1));
    const rotateYPeak = Math.round((32 + rand() * 46) * swayDirection);

    items.push({
      id: `petal-${i}`,
      assetSrc,
      depth,
      leftPct,
      sizePx,
      blurPx,
      opacity,
      durationSec,
      delaySec,
      swayAmpPx,
      swayDirection,
      rotateZStart,
      rotateZEnd,
      rotateXPeak,
      rotateYPeak,
    });
  }

  return items;
}

/* ============================================================================
 * CENTER-BLOOM -> CURTAIN-PART GEOMETRY (FLOWERS, BUTTERFLIES, SPARKLES)
 * ============================================================================ */

export interface FloralCurtainBlossomSpec {
  id: string;
  side: 'left' | 'right';
  assetSrc: string;
  /** Target position inside the full viewport (0..100%) once bloomed */
  targetXPct: number;
  targetYPct: number;
  sizePx: number;
  depth: BotanicalDepthLayer;
  blurPx: number;
  bloomDelaySec: number;
  rotateStartDeg: number;
  rotatePeakDeg: number;
  rotatePartDeg: number;
  /** Extra outward parallax push during curtain-part phase (vw) */
  partExtraXvw: number;
}

/**
 * Generates dense, overlapping photorealistic botanical blossoms distributed across
 * the left and right curtain halves (with extra overlap along x = 44%..56% seam)
 * so the flowers bloom outward from center to blanket the entire viewport, then
 * part cleanly down the vertical middle like theater curtains.
 */
export function generateFloralCurtainSpecs(
  curtainTheme: FlowerCurtainThemeId = DEFAULT_FLOWER_CURTAIN_THEME,
  countPerSide = 26,
  seed = 5821
): FloralCurtainBlossomSpec[] {
  const rand = mulberry32(seed);
  const assets = getFlowerCurtainThemeOption(curtainTheme).assets;
  const safePerSide = Math.max(8, Math.min(40, Math.floor(countPerSide)));
  const items: FloralCurtainBlossomSpec[] = [];

  const sides: Array<'left' | 'right'> = ['left', 'right'];
  for (const side of sides) {
    for (let i = 0; i < safePerSide; i += 1) {
      // Stratified 5x5-ish grid per side so coverage is lush and edge-to-edge with zero holes
      const cols = 4;
      const rows = Math.ceil(safePerSide / cols);
      const col = i % cols;
      const row = Math.floor(i / cols);

      // Left side spans -4% .. 54% (overlapping center seam); Right spans 46% .. 104%
      const colNorm = (col + 0.5 + (rand() - 0.5) * 0.72) / cols;
      const rowNorm = (row + 0.5 + (rand() - 0.5) * 0.72) / rows;
      const targetXPct =
        side === 'left'
          ? Number((-4 + colNorm * 58).toFixed(1))
          : Number((46 + colNorm * 58).toFixed(1));
      const targetYPct = Number((-4 + rowNorm * 108).toFixed(1));

      // Radial distance from center determines bloom wave delay (center blooms first, edges fill by 0.9s)
      const dx = (targetXPct - 50) / 55;
      const dy = (targetYPct - 50) / 55;
      const distNorm = Math.min(1, Math.hypot(dx, dy));

      const depthRoll = i % 5;
      const depth: BotanicalDepthLayer =
        depthRoll === 0
          ? 'foreground'
          : depthRoll === 4
            ? 'background'
            : 'midground';

      const sizePx =
        depth === 'foreground'
          ? Math.round(135 + rand() * 52)
          : depth === 'midground'
            ? Math.round(98 + rand() * 44)
            : Math.round(78 + rand() * 34);

      const blurPx =
        depth === 'foreground' ? 1.4 : depth === 'background' ? 0.9 : 0;

      const bloomDelaySec = Number((distNorm * 0.28 + rand() * 0.08).toFixed(3));
      const rotateStartDeg = Math.round((rand() - 0.5) * 90);
      const rotatePeakDeg =
        rotateStartDeg + Math.round((rand() - 0.5) * 75);
      const rotatePartDeg =
        rotatePeakDeg +
        (side === 'left' ? -1 : 1) * Math.round(28 + rand() * 45);
      const partExtraXvw =
        (side === 'left' ? -1 : 1) * Number((10 + rand() * 18).toFixed(1));

      items.push({
        id: `curtain-${side}-${i}`,
        side,
        assetSrc: assets[(i + (side === 'right' ? 2 : 0)) % assets.length],
        targetXPct,
        targetYPct,
        sizePx,
        depth,
        blurPx,
        bloomDelaySec,
        rotateStartDeg,
        rotatePeakDeg,
        rotatePartDeg,
        partExtraXvw,
      });
    }
  }

  return items;
}

export type ButterflySpecies = 'monarch' | 'swallowtail' | 'sage_ivory';

export interface FlightWaypoint {
  xPct: number;
  yPct: number;
  headingDeg: number;
}

export interface ButterflyFlightSpec {
  id: string;
  species: ButterflySpecies;
  sizePx: number;
  flapDurationSec: number;
  flightDurationSec: number;
  delaySec: number;
  waypoints: FlightWaypoint[];
}

export interface ButterflyCurtainSpec {
  id: string;
  side: 'left' | 'right';
  species: ButterflySpecies;
  sizePx: number;
  bloomXPct: number;
  bloomYPct: number;
  exitXPct: number;
  exitYPct: number;
  bloomHeadingDeg: number;
  exitHeadingDeg: number;
  flapDurationSec: number;
  bloomDelaySec: number;
}

const BUTTERFLY_SPECIES_CYCLE: readonly ButterflySpecies[] = [
  'monarch',
  'swallowtail',
  'sage_ivory',
];

export function generateButterflyCurtainSpecs(
  countPerSide = 16,
  seed = 8341
): ButterflyCurtainSpec[] {
  const rand = mulberry32(seed);
  const safePerSide = Math.max(6, Math.min(24, Math.floor(countPerSide)));
  const specs: ButterflyCurtainSpec[] = [];

  for (const side of ['left', 'right'] as const) {
    for (let i = 0; i < safePerSide; i += 1) {
      const cols = 4;
      const rows = Math.ceil(safePerSide / cols);
      const col = i % cols;
      const row = Math.floor(i / cols);

      const bloomXPct =
        side === 'left'
          ? Number((4 + ((col + 0.5) / cols) * 46 + (rand() - 0.5) * 10).toFixed(1))
          : Number((50 + ((col + 0.5) / cols) * 46 + (rand() - 0.5) * 10).toFixed(1));
      const bloomYPct = Number(
        (6 + ((row + 0.5) / rows) * 88 + (rand() - 0.5) * 10).toFixed(1)
      );

      const exitXPct =
        side === 'left'
          ? Number((-22 - rand() * 18).toFixed(1))
          : Number((122 + rand() * 18).toFixed(1));
      const exitYPct = Number(
        Math.max(-10, Math.min(110, bloomYPct + (rand() - 0.5) * 28)).toFixed(1)
      );

      const bloomHeadingDeg = Number(
        (
          (Math.atan2(bloomYPct - 50, bloomXPct - 50) * 180) / Math.PI +
          90
        ).toFixed(1)
      );
      const exitHeadingDeg = Number(
        (
          (Math.atan2(exitYPct - bloomYPct, exitXPct - bloomXPct) * 180) /
            Math.PI +
          90
        ).toFixed(1)
      );

      specs.push({
        id: `bf-curtain-${side}-${i}`,
        side,
        species:
          BUTTERFLY_SPECIES_CYCLE[
            (i + (side === 'right' ? 1 : 0)) % BUTTERFLY_SPECIES_CYCLE.length
          ],
        sizePx: Math.round(52 + rand() * 34),
        bloomXPct,
        bloomYPct,
        exitXPct,
        exitYPct,
        bloomHeadingDeg,
        exitHeadingDeg,
        flapDurationSec: Number((0.14 + rand() * 0.06).toFixed(3)),
        bloomDelaySec: Number((rand() * 0.22).toFixed(3)),
      });
    }
  }

  return specs;
}

function evaluateCubicBezier(
  t: number,
  p0: number,
  p1: number,
  p2: number,
  p3: number
): number {
  const u = 1 - t;
  return (
    u * u * u * p0 +
    3 * u * u * t * p1 +
    3 * u * t * t * p2 +
    t * t * t * p3
  );
}

/**
 * Generates smooth curved cubic-Bezier flight paths with natural banking
 * heading angles so butterflies glide organically across the keepsake.
 */
export function generateButterflyFlights(
  count = 7,
  seed = 7712
): ButterflyFlightSpec[] {
  const rand = mulberry32(seed);
  const safeCount = Math.max(0, Math.min(14, Math.floor(count)));
  const flights: ButterflyFlightSpec[] = [];

  for (let i = 0; i < safeCount; i += 1) {
    const leftToRight = i % 2 === 0;
    const x0 = leftToRight ? -10 : 110;
    const x3 = leftToRight ? 112 : -12;
    const x1 = leftToRight ? 26 + rand() * 20 : 74 - rand() * 20;
    const x2 = leftToRight ? 62 + rand() * 22 : 38 - rand() * 22;

    const y0 = 18 + rand() * 64;
    const y1 = 10 + rand() * 76;
    const y2 = 12 + rand() * 74;
    const y3 = 14 + rand() * 66;

    const samples = 7;
    const rawPts: Array<{ x: number; y: number }> = [];
    for (let s = 0; s < samples; s += 1) {
      const t = s / (samples - 1);
      rawPts.push({
        x: evaluateCubicBezier(t, x0, x1, x2, x3),
        y: evaluateCubicBezier(t, y0, y1, y2, y3),
      });
    }

    const waypoints: FlightWaypoint[] = rawPts.map((pt, idx) => {
      const prev = rawPts[Math.max(0, idx - 1)];
      const next = rawPts[Math.min(rawPts.length - 1, idx + 1)];
      const dx = next.x - prev.x;
      const dy = next.y - prev.y;
      const headingDeg = Number(
        ((Math.atan2(dy, dx) * 180) / Math.PI + 90).toFixed(1)
      );
      return {
        xPct: Number(pt.x.toFixed(1)),
        yPct: Number(pt.y.toFixed(1)),
        headingDeg,
      };
    });

    const flightDurationSec = Number((12.5 + rand() * 5.5).toFixed(2));
    const flapDurationSec = Number((0.17 + rand() * 0.07).toFixed(3));
    const delaySec =
      i < 4
        ? Number((-(2.4 + i * 2.3)).toFixed(2))
        : Number((0.8 + rand() * 5.5).toFixed(2));

    flights.push({
      id: `butterfly-${i}`,
      species: BUTTERFLY_SPECIES_CYCLE[i % BUTTERFLY_SPECIES_CYCLE.length],
      sizePx: Math.round(42 + rand() * 14),
      flapDurationSec,
      flightDurationSec,
      delaySec,
      waypoints,
    });
  }

  return flights;
}

export type SparkleKind = 'bokeh' | 'mote' | 'glint';

export interface SparkleParticleState {
  kind: SparkleKind;
  xNorm: number;
  yNorm: number;
  radiusPx: number;
  vx: number;
  vy: number;
  phase: number;
  twinkleSpeed: number;
  baseAlpha: number;
  hue: 'gold' | 'champagne' | 'ivory' | 'rose';
}

export interface SparkleCurtainParticle {
  side: 'left' | 'right';
  kind: SparkleKind;
  targetXNorm: number;
  targetYNorm: number;
  radiusPx: number;
  phase: number;
  twinkleSpeed: number;
  baseAlpha: number;
  hue: 'gold' | 'champagne' | 'ivory' | 'rose';
  partSpeed: number;
}

export function generateSparkleCurtainParticles(
  count = 96,
  seed = 9411
): SparkleCurtainParticle[] {
  const rand = mulberry32(seed);
  const safeCount = Math.max(24, Math.min(140, Math.floor(count)));
  const hues: SparkleCurtainParticle['hue'][] = [
    'gold',
    'champagne',
    'ivory',
    'rose',
  ];
  const particles: SparkleCurtainParticle[] = [];

  for (let i = 0; i < safeCount; i += 1) {
    const side: 'left' | 'right' = i % 2 === 0 ? 'left' : 'right';
    const kind: SparkleKind =
      i % 4 === 0 ? 'bokeh' : i % 3 === 0 ? 'glint' : 'mote';
    const targetXNorm =
      side === 'left' ? rand() * 0.54 : 0.46 + rand() * 0.54;
    const targetYNorm = rand();
    const radiusPx =
      kind === 'bokeh'
        ? Number((26 + rand() * 44).toFixed(1))
        : kind === 'glint'
          ? Number((8 + rand() * 11).toFixed(1))
          : Number((3.5 + rand() * 5.5).toFixed(1));

    particles.push({
      side,
      kind,
      targetXNorm,
      targetYNorm,
      radiusPx,
      phase: rand() * Math.PI * 2,
      twinkleSpeed: 2.2 + rand() * 3.0,
      baseAlpha:
        kind === 'bokeh'
          ? 0.28 + rand() * 0.24
          : kind === 'glint'
            ? 0.65 + rand() * 0.3
            : 0.42 + rand() * 0.35,
      hue: hues[i % hues.length],
      partSpeed: 0.65 + rand() * 0.55,
    });
  }

  return particles;
}

export function generateSparkleParticles(
  count = 42,
  seed = 9183
): SparkleParticleState[] {
  const rand = mulberry32(seed);
  const safeCount = Math.max(0, Math.min(80, Math.floor(count)));
  const hues: SparkleParticleState['hue'][] = [
    'gold',
    'champagne',
    'ivory',
    'rose',
  ];
  const particles: SparkleParticleState[] = [];

  for (let i = 0; i < safeCount; i += 1) {
    const kind: SparkleKind =
      i % 5 === 0 ? 'bokeh' : i % 3 === 0 ? 'glint' : 'mote';
    const radiusPx =
      kind === 'bokeh'
        ? Number((14 + rand() * 24).toFixed(1))
        : kind === 'glint'
          ? Number((5 + rand() * 7).toFixed(1))
          : Number((2.2 + rand() * 3.8).toFixed(1));

    particles.push({
      kind,
      xNorm: rand(),
      yNorm: rand(),
      radiusPx,
      vx: (rand() - 0.5) * 0.012,
      vy: -(0.008 + rand() * 0.018),
      phase: rand() * Math.PI * 2,
      twinkleSpeed: 0.9 + rand() * 2.1,
      baseAlpha:
        kind === 'bokeh'
          ? 0.16 + rand() * 0.14
          : kind === 'glint'
            ? 0.45 + rand() * 0.35
            : 0.28 + rand() * 0.32,
      hue: hues[i % hues.length],
    });
  }

  return particles;
}
