/**
 * Pure configuration and deterministic motion geometry for photorealistic
 * gift-opening celebration effects (Flowers, Sparkles, Butterflies, None).
 */

export type OpeningEffectId = 'flowers' | 'sparkles' | 'butterflies' | 'none';

export const DEFAULT_OPENING_EFFECT: OpeningEffectId = 'flowers';

export interface OpeningEffectOption {
  id: OpeningEffectId;
  label: string;
  description: string;
}

export const OPENING_EFFECT_OPTIONS: readonly OpeningEffectOption[] = [
  {
    id: 'flowers',
    label: 'Flowers',
    description: 'Drifting garden roses, wildflowers & eucalyptus petals',
  },
  {
    id: 'sparkles',
    label: 'Sparkles',
    description: 'Soft golden bokeh & sunlit crystalline glints',
  },
  {
    id: 'butterflies',
    label: 'Butterflies',
    description: '3D-winged botanical butterflies gliding over the page',
  },
  {
    id: 'none',
    label: 'None',
    description: 'Quiet stationery reveal with no floating particles',
  },
] as const;

export const BOTANICAL_EFFECT_ASSETS: readonly string[] = [
  '/effects/blush-rose.png',
  '/effects/white-wildflower.png',
  '/effects/rose-petal.png',
  '/effects/cream-petal.png',
  '/effects/eucalyptus-leaf.png',
] as const;

const VALID_OPENING_EFFECTS: readonly OpeningEffectId[] = [
  'flowers',
  'sparkles',
  'butterflies',
  'none',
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

export function getOpeningEffectOption(id?: unknown): OpeningEffectOption {
  const normalized = normalizeOpeningEffect(id);
  return (
    OPENING_EFFECT_OPTIONS.find((opt) => opt.id === normalized) ??
    OPENING_EFFECT_OPTIONS[0]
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
  seed = 4201
): BotanicalPetalSpec[] {
  const rand = mulberry32(seed);
  const safeCount = Math.max(0, Math.min(48, Math.floor(count)));
  const items: BotanicalPetalSpec[] = [];

  for (let i = 0; i < safeCount; i += 1) {
    // Spread across 3 natural optical depth planes
    const depthRoll = i % 5;
    const depth: BotanicalDepthLayer =
      depthRoll === 0
        ? 'foreground'
        : depthRoll === 4
          ? 'background'
          : 'midground';

    // Favor light petals slightly more than full blossoms for graceful density
    const assetIndex =
      depth === 'foreground'
        ? i % 2 === 0
          ? 2 // rose-petal
          : 3 // cream-petal
        : i % BOTANICAL_EFFECT_ASSETS.length;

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

    // Evenly stratified horizontal launch positions with organic jitter
    const bucketWidth = 92 / Math.max(1, safeCount);
    const leftPct = Number(
      Math.min(96, Math.max(2, 4 + i * bucketWidth + (rand() - 0.5) * 14)).toFixed(1)
    );

    // Stagger negative delays across the first wave so petals are already mid-drift on open/preview
    const delaySec =
      i < 10
        ? Number((-(i * 0.95 + rand() * 0.8)).toFixed(2))
        : Number((rand() * durationSec * 0.75).toFixed(2));

    const swayDirection: 1 | -1 = rand() > 0.5 ? 1 : -1;
    const swayAmpPx = Math.round(24 + rand() * 38);
    const rotateZStart = Math.round(rand() * 360);
    const rotateZEnd = rotateZStart + Math.round((160 + rand() * 210) * swayDirection);
    const rotateXPeak = Math.round((28 + rand() * 38) * (rand() > 0.5 ? 1 : -1));
    const rotateYPeak = Math.round((32 + rand() * 46) * swayDirection);

    items.push({
      id: `petal-${i}`,
      assetSrc: BOTANICAL_EFFECT_ASSETS[assetIndex],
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

const BUTTERFLY_SPECIES_CYCLE: readonly ButterflySpecies[] = [
  'monarch',
  'swallowtail',
  'sage_ivory',
];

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
      // SVG butterfly points upward (0deg = north), so add 90deg to atan2(dy, dx)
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
    // Negative delays on the opening butterflies so 3-4 are immediately gliding gracefully in view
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
