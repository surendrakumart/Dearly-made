export type BouquetMode = 'quick' | 'memory';
export type BouquetStyle = 'watercolor' | 'photo_petal';
export const MAX_PHOTO_PETAL_PHOTOS = 5;

export type BouquetArrangementId =
  | 'classic_cascade'
  | 'wild_cluster'
  | 'crescent_arc'
  | 'tight_dome'
  | 'asymmetric_lean';

export type GreeneryId = 'none' | 'eucalyptus' | 'fern' | 'leafy' | 'willow';

export type BouquetTieType = 'none' | 'thread' | 'bow';

export type BouquetWrapStyle =
  | 'warm_kraft'
  | 'blush_ivory'
  | 'muted_sage'
  | 'champagne_cotton';

export type StemRole = 'focal' | 'medium' | 'filler';

export type BouquetWrapAssetKey = 'kraft' | 'blush' | 'sage' | 'champagne';

export interface BouquetWrapOption {
  id: BouquetWrapStyle;
  assetKey: BouquetWrapAssetKey;
  label: string;
  description: string;
  paperLight: string;
  paperMid: string;
  paperDark: string;
  foldShadow: string;
  edgeHighlight: string;
  ribbonHex: string;
}

export const BOUQUET_WRAP_STYLES: BouquetWrapOption[] = [
  {
    id: 'blush_ivory',
    assetKey: 'blush',
    label: 'Blush & Ivory',
    description: 'Layered cream tissue & soft dusty blush',
    paperLight: '#FAF3ED',
    paperMid: '#F1DDD9',
    paperDark: '#DEB8B4',
    foldShadow: '#BC8F8C',
    edgeHighlight: '#FFFDF9',
    ribbonHex: '#C67B88',
  },
  {
    id: 'champagne_cotton',
    assetKey: 'champagne',
    label: 'Champagne Cotton',
    description: 'Cream deckle cotton paper & antique gold silk',
    paperLight: '#FAF4E8',
    paperMid: '#EDE0C8',
    paperDark: '#D6C29F',
    foldShadow: '#B39B73',
    edgeHighlight: '#FFFDF8',
    ribbonHex: '#C9A462',
  },
  {
    id: 'warm_kraft',
    assetKey: 'kraft',
    label: 'Warm Kraft',
    description: 'Textured kraft butcher paper & blush silk bow',
    paperLight: '#E7D5BA',
    paperMid: '#D8BE9A',
    paperDark: '#BE9E76',
    foldShadow: '#9B7B54',
    edgeHighlight: '#F4E8D6',
    ribbonHex: '#D89AA4',
  },
  {
    id: 'muted_sage',
    assetKey: 'sage',
    label: 'Muted Sage',
    description: 'Botanical matte sage paper & ivory chiffon',
    paperLight: '#E4EBE2',
    paperMid: '#C7D4C3',
    paperDark: '#9EB09A',
    foldShadow: '#7A8D76',
    edgeHighlight: '#F4F7F2',
    ribbonHex: '#E8DFCF',
  },
];

export function getBouquetWrapMeta(style?: BouquetWrapStyle): BouquetWrapOption {
  const targetId = style ?? 'warm_kraft';
  return (
    BOUQUET_WRAP_STYLES.find((w) => w.id === targetId) ??
    BOUQUET_WRAP_STYLES.find((w) => w.id === 'warm_kraft') ??
    BOUQUET_WRAP_STYLES[0]
  );
}

export function getBouquetWrapAssets(style?: BouquetWrapStyle): {
  key: BouquetWrapAssetKey;
  backSrc: string;
  frontSrc: string;
} {
  const meta = getBouquetWrapMeta(style);
  return {
    key: meta.assetKey,
    backSrc: `/wraps/${meta.assetKey}-back.webp`,
    frontSrc: `/wraps/${meta.assetKey}-front.webp`,
  };
}

export interface BouquetTie {
  type: BouquetTieType;
  id: string;
}

export interface BouquetStemItem {
  uid: string;
  kind: 'flower' | 'filler';
  itemId: string;
  colorId: string;
  memoryNote?: string;
}

export interface BouquetCardNote {
  to: string;
  message: string;
  from: string;
}

export interface BouquetChapterData {
  bouquetStyle?: BouquetStyle;
  photoPetals?: string[];
  vaseLabel?: string;
  mode: BouquetMode;
  arrangement: BouquetArrangementId;
  greeneryId: GreeneryId;
  tie: BouquetTie;
  wrapEnabled: boolean;
  wrapStyle?: BouquetWrapStyle;
  seed: number;
  items: BouquetStemItem[];
  cardNote?: BouquetCardNote;
  userCleared?: boolean;
}

export interface FlowerColorVariant {
  id: string;
  label: string;
  hex: string;
  src: string;
}

export interface BotanicalCatalogItem {
  id: string;
  name: string;
  meaning: string;
  colors: FlowerColorVariant[];
}

export interface GreeneryCatalogItem {
  id: Exclude<GreeneryId, 'none'>;
  name: string;
  src: string;
}

export interface TieCatalogItem {
  id: string;
  name: string;
  hex: string;
  src: string;
}

export interface FlowersManifest {
  style: string;
  version: string;
  basePath: string;
  notes: string;
  flowers: BotanicalCatalogItem[];
  fillers: BotanicalCatalogItem[];
  greenery: GreeneryCatalogItem[];
  bows: TieCatalogItem[];
  threads: TieCatalogItem[];
}

export interface ArrangementMeta {
  id: BouquetArrangementId;
  label: string;
  description: string;
}

export const BOUQUET_ANCHOR_LEFT_PERCENT = 50;
export const BOUQUET_ANCHOR_BOTTOM_PERCENT = 24;
export const GREENERY_SPRIG_COUNT = 3;

export const BOUQUET_ARRANGEMENTS: ArrangementMeta[] = [
  {
    id: 'classic_cascade',
    label: 'Classic Cascade',
    description: 'Graceful fanned dome with a centered focal bloom',
  },
  {
    id: 'wild_cluster',
    label: 'Wild Cluster',
    description: 'Organic meadow fan with lively angles & airy heights',
  },
  {
    id: 'crescent_arc',
    label: 'Crescent Arc',
    description: 'Sweeping romantic lean from high left to soft right',
  },
  {
    id: 'tight_dome',
    label: 'Tight Dome',
    description: 'Lush, compact rounded florist posy',
  },
  {
    id: 'asymmetric_lean',
    label: 'Asymmetric Lean',
    description: 'Editorial modern tilt balanced by a gentle counterweight',
  },
];

export const GREENERY_ORDER: GreeneryId[] = [
  'none',
  'eucalyptus',
  'fern',
  'leafy',
  'willow',
];

export const GREENERY_LABELS: Record<GreeneryId, string> = {
  none: 'No Greenery',
  eucalyptus: 'Silver Eucalyptus',
  fern: 'Woodland Fern',
  leafy: 'Garden Ruscus',
  willow: 'Weeping Willow',
};

const FOCAL_FLOWER_PRIORITY = new Set(['peony', 'rose', 'sunflower', 'lotus']);

let stemUidCounter = 0;

export function generateStemUid(): string {
  stemUidCounter += 1;
  return `stem-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}-${stemUidCounter}`;
}

/**
 * Balanced 8-stem starter bouquet using verified assets from /flowers/manifest.json:
 * 1 focal flower (Peony), 2 medium flanking flowers (Garden Rose, Spring Tulip),
 * 2 fillers (Baby's Breath, Waxflower), and 3 greenery sprigs (Silver Eucalyptus).
 */
export function createStarterBouquetItems(): BouquetStemItem[] {
  return [
    {
      uid: generateStemUid(),
      kind: 'flower',
      itemId: 'peony',
      colorId: 'dusty-rose',
    },
    {
      uid: generateStemUid(),
      kind: 'flower',
      itemId: 'rose',
      colorId: 'blush',
    },
    {
      uid: generateStemUid(),
      kind: 'flower',
      itemId: 'tulip',
      colorId: 'cream',
    },
    {
      uid: generateStemUid(),
      kind: 'filler',
      itemId: 'babys-breath',
      colorId: 'white',
    },
    {
      uid: generateStemUid(),
      kind: 'filler',
      itemId: 'waxflower',
      colorId: 'blush',
    },
  ];
}

export function createDefaultBouquetData(
  overrides: Partial<BouquetChapterData> = {}
): BouquetChapterData {
  return {
    bouquetStyle: 'watercolor',
    photoPetals: [],
    vaseLabel: 'Picked with love',
    mode: 'quick',
    arrangement: 'classic_cascade',
    greeneryId: 'none',
    tie: { type: 'none', id: '' },
    wrapEnabled: true,
    wrapStyle: 'warm_kraft',
    seed: 1,
    items: [],
    cardNote: { to: '', message: '', from: '' },
    userCleared: false,
    ...overrides,
  };
}

export function getTotalVisualStemCount(data: BouquetChapterData): number {
  const greeneryCount = data.greeneryId !== 'none' ? GREENERY_SPRIG_COUNT : 0;
  return data.items.length + greeneryCount;
}

export function normalizeBouquetData(raw: unknown): BouquetChapterData {
  if (!raw || typeof raw !== 'object') {
    return createDefaultBouquetData();
  }
  const candidate = raw as Partial<BouquetChapterData>;
  const validArrangements = BOUQUET_ARRANGEMENTS.map((a) => a.id);
  const arrangement: BouquetArrangementId = validArrangements.includes(
    candidate.arrangement as BouquetArrangementId
  )
    ? (candidate.arrangement as BouquetArrangementId)
    : 'classic_cascade';

  const greeneryId: GreeneryId = GREENERY_ORDER.includes(candidate.greeneryId as GreeneryId)
    ? (candidate.greeneryId as GreeneryId)
    : 'none';

  const mode: BouquetMode = candidate.mode === 'memory' ? 'memory' : 'quick';

  const tieType: BouquetTieType =
    candidate.tie?.type === 'thread' || candidate.tie?.type === 'bow'
      ? candidate.tie.type
      : 'none';

  const tie: BouquetTie = {
    type: tieType,
    id: tieType === 'none' ? '' : candidate.tie?.id ?? '',
  };

  const validWrapStyles = BOUQUET_WRAP_STYLES.map((w) => w.id);
  const wrapStyle: BouquetWrapStyle = validWrapStyles.includes(
    candidate.wrapStyle as BouquetWrapStyle
  )
    ? (candidate.wrapStyle as BouquetWrapStyle)
    : 'warm_kraft';

  const wrapEnabled =
    typeof candidate.wrapEnabled === 'boolean' ? candidate.wrapEnabled : true;

  const seed =
    typeof candidate.seed === 'number' && Number.isFinite(candidate.seed) && candidate.seed > 0
      ? Math.floor(candidate.seed)
      : 1;

  const items: BouquetStemItem[] = Array.isArray(candidate.items)
    ? candidate.items
        .filter(
          (item): item is BouquetStemItem =>
            Boolean(item) &&
            typeof item.uid === 'string' &&
            (item.kind === 'flower' || item.kind === 'filler') &&
            typeof item.itemId === 'string' &&
            typeof item.colorId === 'string'
        )
        .map((item) => ({
          uid: item.uid,
          kind: item.kind,
          itemId: item.itemId,
          colorId: item.colorId,
          memoryNote: typeof item.memoryNote === 'string' ? item.memoryNote : undefined,
        }))
    : [];

  const bouquetStyle: BouquetStyle =
    candidate.bouquetStyle === 'photo_petal' ? 'photo_petal' : 'watercolor';

  const photoPetals: string[] = Array.isArray(candidate.photoPetals)
    ? candidate.photoPetals
        .filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
        .slice(0, MAX_PHOTO_PETAL_PHOTOS)
    : [];

  const vaseLabel =
    typeof candidate.vaseLabel === 'string'
      ? candidate.vaseLabel.slice(0, 60)
      : 'Picked with love';

  return {
    bouquetStyle,
    photoPetals,
    vaseLabel,
    mode,
    arrangement,
    greeneryId,
    tie,
    wrapEnabled,
    wrapStyle,
    seed,
    items,
    cardNote: {
      to: candidate.cardNote?.to ?? '',
      message: candidate.cardNote?.message ?? '',
      from: candidate.cardNote?.from ?? '',
    },
    userCleared: Boolean(candidate.userCleared),
  };
}

export function getArrangementMeta(id: BouquetArrangementId): ArrangementMeta {
  return BOUQUET_ARRANGEMENTS.find((a) => a.id === id) ?? BOUQUET_ARRANGEMENTS[0];
}

export function getNextArrangement(current: BouquetArrangementId): BouquetArrangementId {
  const idx = BOUQUET_ARRANGEMENTS.findIndex((a) => a.id === current);
  return BOUQUET_ARRANGEMENTS[(idx + 1) % BOUQUET_ARRANGEMENTS.length].id;
}

export function getNextBouquetSeed(currentSeed: number): number {
  const safe = Number.isFinite(currentSeed) && currentSeed > 0 ? Math.floor(currentSeed) : 1;
  return (safe % 999983) + 1;
}

export function getNextGreenery(current: GreeneryId): GreeneryId {
  const idx = GREENERY_ORDER.indexOf(current);
  return GREENERY_ORDER[(idx + 1) % GREENERY_ORDER.length];
}

export function addBouquetStem(
  data: BouquetChapterData,
  kind: 'flower' | 'filler',
  itemId: string,
  colorId: string
): BouquetChapterData {
  const nextItem: BouquetStemItem = {
    uid: generateStemUid(),
    kind,
    itemId,
    colorId,
  };
  return {
    ...data,
    items: [...data.items, nextItem],
    userCleared: false,
  };
}

export function removeLastBouquetStem(
  data: BouquetChapterData,
  kind: 'flower' | 'filler',
  itemId: string,
  preferredColorId?: string
): BouquetChapterData {
  let removeIndex = -1;
  if (preferredColorId) {
    for (let i = data.items.length - 1; i >= 0; i -= 1) {
      const it = data.items[i];
      if (it.kind === kind && it.itemId === itemId && it.colorId === preferredColorId) {
        removeIndex = i;
        break;
      }
    }
  }
  if (removeIndex === -1) {
    for (let i = data.items.length - 1; i >= 0; i -= 1) {
      const it = data.items[i];
      if (it.kind === kind && it.itemId === itemId) {
        removeIndex = i;
        break;
      }
    }
  }
  if (removeIndex === -1) return data;

  const nextItems = [...data.items];
  nextItems.splice(removeIndex, 1);
  return {
    ...data,
    items: nextItems,
    userCleared: nextItems.length === 0 ? true : data.userCleared,
  };
}

export function clearBouquetStems(data: BouquetChapterData): BouquetChapterData {
  return {
    ...data,
    items: [],
    greeneryId: 'none',
    userCleared: true,
  };
}

export function updateStemColor(
  data: BouquetChapterData,
  uid: string,
  colorId: string
): BouquetChapterData {
  return {
    ...data,
    items: data.items.map((item) =>
      item.uid === uid ? { ...item, colorId } : item
    ),
  };
}

export function updateStemMemoryNote(
  data: BouquetChapterData,
  uid: string,
  memoryNote: string
): BouquetChapterData {
  return {
    ...data,
    items: data.items.map((item) =>
      item.uid === uid ? { ...item, memoryNote } : item
    ),
  };
}

export function countStemsForItem(
  items: BouquetStemItem[],
  kind: 'flower' | 'filler',
  itemId: string
): number {
  return items.filter((item) => item.kind === kind && item.itemId === itemId).length;
}

export function resolveStemAsset(
  manifest: FlowersManifest | null,
  stem: BouquetStemItem
): { name: string; colorLabel: string; hex: string; src: string } {
  const list =
    stem.kind === 'flower' ? manifest?.flowers ?? [] : manifest?.fillers ?? [];
  const item = list.find((entry) => entry.id === stem.itemId);
  const color =
    item?.colors.find((c) => c.id === stem.colorId) ?? item?.colors[0];

  const fallbackFolder = stem.kind === 'flower' ? 'flowers' : 'fillers';
  return {
    name: item?.name ?? stem.itemId,
    colorLabel: color?.label ?? stem.colorId,
    hex: color?.hex ?? '#E68FA3',
    src:
      color?.src ??
      `/flowers/${fallbackFolder}/${stem.itemId}-${stem.colorId}.png`,
  };
}

export function resolveTieAsset(
  manifest: FlowersManifest | null,
  tie: BouquetTie
): TieCatalogItem | null {
  if (tie.type === 'none' || !tie.id) return null;
  const list =
    tie.type === 'bow' ? manifest?.bows ?? [] : manifest?.threads ?? [];
  const found = list.find((entry) => entry.id === tie.id);
  if (found) return found;
  return {
    id: tie.id,
    name: tie.id,
    hex: '#E68FA3',
    src: `/flowers/${tie.type === 'bow' ? 'bows' : 'threads'}/${tie.id}.png`,
  };
}

export interface StemPlacement {
  uid: string;
  role: StemRole;
  leftPercent: number;
  bottomPercent: number;
  xOffsetPercent: number;
  yOffsetPercent: number;
  rotateDeg: number;
  scale: number;
  zIndex: number;
}

export interface GreeneryPlacement {
  key: string;
  leftPercent: number;
  bottomPercent: number;
  xOffsetPercent: number;
  yOffsetPercent: number;
  rotateDeg: number;
  scale: number;
  zIndex: number;
  flipX?: boolean;
}

export interface WatercolorBlobPose {
  id: string;
  color: string;
  leftPercent: number;
  topPercent: number;
  widthPercent: number;
  heightPercent: number;
  scale: number;
  rotateDeg: number;
}

/**
 * Deterministic mulberry32 PRNG returning values in [0, 1).
 */
export function createSeededRng(seed: number): () => number {
  let a = (Math.floor(seed) || 1) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

function arrangementSeedOffset(arrangement: BouquetArrangementId): number {
  switch (arrangement) {
    case 'classic_cascade':
      return 101;
    case 'wild_cluster':
      return 211;
    case 'crescent_arc':
      return 307;
    case 'tight_dome':
      return 401;
    case 'asymmetric_lean':
      return 503;
  }
}

/**
 * Distributes indices 0..total-1 symmetrically across [-1, 1] on a fan arc.
 * For 2 items returns [-1, +1] (flanking left/right).
 * For 3 items returns [-1, 0, +1].
 */
function fanNormalizedPosition(index: number, total: number): number {
  if (total <= 1) return 0;
  return (index / (total - 1)) * 2 - 1;
}

/**
 * Splits flower stems into focal flower(s) (front & center) and medium flanking flowers.
 */
function partitionFlowerRoles(flowers: BouquetStemItem[]): {
  focal: BouquetStemItem[];
  medium: BouquetStemItem[];
} {
  if (flowers.length === 0) {
    return { focal: [], medium: [] };
  }

  const targetFocalCount = flowers.length >= 6 ? 2 : 1;
  const focalSet = new Set<string>();

  // Prioritize lush focal blooms (peony, rose, sunflower, lotus)
  for (const stem of flowers) {
    if (focalSet.size >= targetFocalCount) break;
    if (FOCAL_FLOWER_PRIORITY.has(stem.itemId)) {
      focalSet.add(stem.uid);
    }
  }
  // Fallback to first flower(s) if no priority focal bloom is present
  for (const stem of flowers) {
    if (focalSet.size >= targetFocalCount) break;
    focalSet.add(stem.uid);
  }

  return {
    focal: flowers.filter((s) => focalSet.has(s.uid)),
    medium: flowers.filter((s) => !focalSet.has(s.uid)),
  };
}

interface ArrangementProfile {
  greenerySpread: number;
  fillerSpread: number;
  mediumSpread: number;
  focalSpread: number;
  leanOffsetDeg: number;
  jitterWeight: number;
  domeHeightCurve: number;
}

const ARRANGEMENT_PROFILES: Record<BouquetArrangementId, ArrangementProfile> = {
  classic_cascade: {
    greenerySpread: 25,
    fillerSpread: 22,
    mediumSpread: 18,
    focalSpread: 6,
    leanOffsetDeg: 1.5,
    jitterWeight: 0.85,
    domeHeightCurve: 1.0,
  },
  wild_cluster: {
    greenerySpread: 28,
    fillerSpread: 24,
    mediumSpread: 20,
    focalSpread: 7,
    leanOffsetDeg: 2.5,
    jitterWeight: 1.0,
    domeHeightCurve: 0.85,
  },
  crescent_arc: {
    greenerySpread: 27,
    fillerSpread: 23,
    mediumSpread: 19,
    focalSpread: 6,
    leanOffsetDeg: 6,
    jitterWeight: 0.88,
    domeHeightCurve: 1.1,
  },
  tight_dome: {
    greenerySpread: 21,
    fillerSpread: 18,
    mediumSpread: 14,
    focalSpread: 5,
    leanOffsetDeg: -1,
    jitterWeight: 0.65,
    domeHeightCurve: 1.15,
  },
  asymmetric_lean: {
    greenerySpread: 27,
    fillerSpread: 23,
    mediumSpread: 19,
    focalSpread: 7,
    leanOffsetDeg: 8,
    jitterWeight: 0.92,
    domeHeightCurve: 0.95,
  },
};

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * Computes fan/dome stem placements anchored to ONE shared bottom-center
 * convergence point (left: 50%, bottom: 18%, transform-origin: bottom center),
 * with strict z-index bands and seeded deterministic PRNG jitter (±12°, ±8%).
 *
 * Strict z-index bands:
 * - Fillers: 20–29
 * - Medium flowers: 30–39
 * - Focal flowers: 40–49
 */
export function computeStemPlacements(
  items: BouquetStemItem[],
  arrangement: BouquetArrangementId,
  seed: number = 1
): StemPlacement[] {
  const profile = ARRANGEMENT_PROFILES[arrangement];
  const flowers = items.filter((item) => item.kind === 'flower');
  const fillers = items.filter((item) => item.kind === 'filler');
  const { focal, medium } = partitionFlowerRoles(flowers);

  const arrOffset = arrangementSeedOffset(arrangement);
  const placements: StemPlacement[] = [];

  const getStemJitter = (uid: string, idx: number, salt: number) => {
    const rng = createSeededRng(
      (Math.floor(seed) || 1) * 7919 + arrOffset * 31 + hashString(uid) + idx * 17 + salt
    );
    const rotRaw = (rng() * 2 - 1) * 12; // ±12°
    const scaleRaw = (rng() * 2 - 1) * 0.08; // ±8%
    const heightRaw = (rng() * 2 - 1) * 1.5;
    return { rotRaw, scaleRaw, heightRaw };
  };

  // 1. Fillers: airy tuck around outer & upper rim of paper pocket, z-index 20–29
  fillers.forEach((stem, idx) => {
    const t = fanNormalizedPosition(idx, fillers.length);
    const absT = Math.abs(t);
    const { rotRaw, scaleRaw, heightRaw } = getStemJitter(stem.uid, idx, 101);

    const baseAngle =
      fillers.length === 1
        ? (seed % 2 === 0 ? -18 : 18)
        : t * profile.fillerSpread;
    const rotateDeg = clamp(
      baseAngle + profile.leanOffsetDeg * 0.65 + rotRaw * profile.jitterWeight * 0.8,
      -30,
      30
    );

    const xOffsetPercent = clamp(
      (fillers.length === 1 ? (seed % 2 === 0 ? -12 : 12) : t * 14.5) +
        rotRaw * 0.18,
      -17,
      17
    );

    const domeScale = 0.94 - absT * 0.05 * profile.domeHeightCurve;
    const scale = clamp(domeScale * (1 + scaleRaw), 0.82, 1.04);

    placements.push({
      uid: stem.uid,
      role: 'filler',
      leftPercent: BOUQUET_ANCHOR_LEFT_PERCENT,
      bottomPercent: BOUQUET_ANCHOR_BOTTOM_PERCENT,
      xOffsetPercent: Number(xOffsetPercent.toFixed(2)),
      yOffsetPercent: Number((-4.5 + absT * 2.4 + heightRaw * 0.8).toFixed(2)),
      rotateDeg: Number(rotateDeg.toFixed(2)),
      scale: Number(scale.toFixed(3)),
      zIndex: 20 + (idx % 10),
    });
  });

  // 2. Medium / secondary flowers: staggered asymmetric florist dome inside pocket, z-index 30–39
  medium.forEach((stem, idx) => {
    const t = fanNormalizedPosition(idx, medium.length);
    const absT = Math.abs(t);
    const { rotRaw, scaleRaw, heightRaw } = getStemJitter(stem.uid, idx, 211);

    // Break mirror symmetry: varied left/right reach & height stagger
    const sideAsymmetry = idx % 2 === 0 ? -2.8 : 2.2;
    const baseAngle =
      medium.length === 1
        ? (seed % 2 === 0 ? -16 : 15)
        : t * profile.mediumSpread + sideAsymmetry;
    const rotateDeg = clamp(
      baseAngle + profile.leanOffsetDeg * 0.8 + rotRaw * profile.jitterWeight * 0.75,
      -26,
      26
    );

    const xOffsetPercent = clamp(
      (medium.length === 1 ? (seed % 2 === 0 ? -10 : 10) : t * 13.5 + (idx % 2 === 0 ? -1.4 : 1.2)) +
        rotRaw * 0.16,
      -16,
      16
    );

    const staggerHeight = idx % 2 === 0 ? -3.4 : -0.6;
    const domeScale = 0.95 - absT * 0.05 * profile.domeHeightCurve + (idx % 2 === 0 ? 0.02 : -0.02);
    const scale = clamp(domeScale * (1 + scaleRaw), 0.82, 1.04);

    placements.push({
      uid: stem.uid,
      role: 'medium',
      leftPercent: BOUQUET_ANCHOR_LEFT_PERCENT,
      bottomPercent: BOUQUET_ANCHOR_BOTTOM_PERCENT,
      xOffsetPercent: Number(xOffsetPercent.toFixed(2)),
      yOffsetPercent: Number((staggerHeight + absT * 2.6 + heightRaw).toFixed(2)),
      rotateDeg: Number(rotateDeg.toFixed(2)),
      scale: Number(scale.toFixed(3)),
      zIndex: 30 + (idx % 10),
    });
  });

  // 3. Focal flower(s): gently off-center nestled right above the front V-lip, z-index 40–49
  focal.forEach((stem, idx) => {
    const t = fanNormalizedPosition(idx, focal.length);
    const { rotRaw, scaleRaw, heightRaw } = getStemJitter(stem.uid, idx, 307);

    const naturalOffCenter =
      focal.length === 1 ? (seed % 2 === 0 ? -3.5 : 3.2) : t * profile.focalSpread;
    const rotateDeg = clamp(
      naturalOffCenter + profile.leanOffsetDeg * 0.4 + rotRaw * 0.35,
      -12,
      12
    );

    const xOffsetPercent = clamp(
      (focal.length === 1 ? (seed % 2 === 0 ? -2.2 : 2.2) : t * 6.5) + rotRaw * 0.1,
      -8,
      8
    );

    const scale = clamp(0.98 * (1 + scaleRaw * 0.8), 0.88, 1.06);

    placements.push({
      uid: stem.uid,
      role: 'focal',
      leftPercent: BOUQUET_ANCHOR_LEFT_PERCENT,
      bottomPercent: BOUQUET_ANCHOR_BOTTOM_PERCENT,
      xOffsetPercent: Number(xOffsetPercent.toFixed(2)),
      yOffsetPercent: Number((2.2 + idx * 1.6 + heightRaw * 0.6).toFixed(2)),
      rotateDeg: Number(rotateDeg.toFixed(2)),
      scale: Number(scale.toFixed(3)),
      zIndex: 40 + (idx % 10),
    });
  });

  return placements;
}

/**
 * 3 Greenery sprigs tucked neatly behind & around the blooms inside the upper paper collar,
 * in z-index 10–19.
 */
export function computeGreeneryPlacements(
  greeneryId: GreeneryId,
  arrangement: BouquetArrangementId,
  seed: number = 1
): GreeneryPlacement[] {
  if (greeneryId === 'none') return [];

  const profile = ARRANGEMENT_PROFILES[arrangement];
  const arrOffset = arrangementSeedOffset(arrangement);

  const slots: {
    key: string;
    baseDeg: number;
    xOffset: number;
    yOffset: number;
    baseScale: number;
    zIndex: number;
    flipX?: boolean;
  }[] = [
    {
      key: 'g-left',
      baseDeg: -(profile.greenerySpread * 0.84),
      xOffset: -11.5,
      yOffset: -2.0,
      baseScale: 0.94,
      zIndex: 12,
      flipX: true,
    },
    {
      key: 'g-center',
      baseDeg: profile.leanOffsetDeg * 0.45 - 3.5,
      xOffset: 0.5,
      yOffset: -5.5,
      baseScale: 1.0,
      zIndex: 10,
      flipX: false,
    },
    {
      key: 'g-right',
      baseDeg: profile.greenerySpread * 0.78 + 2.5,
      xOffset: 11.5,
      yOffset: -1.5,
      baseScale: 0.92,
      zIndex: 13,
      flipX: false,
    },
  ];

  return slots.map((slot, idx) => {
    const rng = createSeededRng(
      (Math.floor(seed) || 1) * 5381 + arrOffset * 41 + idx * 97 + hashString(greeneryId)
    );
    const rotJitter = (rng() * 2 - 1) * 7 * 0.6;
    const scaleJitter = 1 + (rng() * 2 - 1) * 0.05;

    const rotateDeg = clamp(
      slot.baseDeg + profile.leanOffsetDeg * 0.35 + rotJitter,
      -28,
      28
    );
    const scale = clamp(slot.baseScale * scaleJitter, 0.85, 1.05);

    return {
      key: slot.key,
      leftPercent: BOUQUET_ANCHOR_LEFT_PERCENT,
      bottomPercent: BOUQUET_ANCHOR_BOTTOM_PERCENT,
      xOffsetPercent: Number(slot.xOffset.toFixed(2)),
      yOffsetPercent: Number(slot.yOffset.toFixed(2)),
      rotateDeg: Number(rotateDeg.toFixed(2)),
      scale: Number(scale.toFixed(3)),
      zIndex: slot.zIndex,
      flipX: slot.flipX,
    };
  });
}

/**
 * Tight, soft pastel watercolor halo blobs centered behind the bloom crown
 * (z-index: 1) so they gently glow behind the bouquet without washing out the canvas.
 */
export function getWatercolorBlobs(
  arrangement: BouquetArrangementId
): WatercolorBlobPose[] {
  const poses: Record<BouquetArrangementId, WatercolorBlobPose[]> = {
    classic_cascade: [
      { id: 'pink', color: '#F4B8C5', leftPercent: 40, topPercent: 34, widthPercent: 30, heightPercent: 26, scale: 0.98, rotateDeg: -8 },
      { id: 'peach', color: '#F6CCA8', leftPercent: 58, topPercent: 38, widthPercent: 28, heightPercent: 24, scale: 1.0, rotateDeg: 10 },
      { id: 'lavender', color: '#D7C2EA', leftPercent: 46, topPercent: 46, widthPercent: 28, heightPercent: 24, scale: 0.94, rotateDeg: -12 },
      { id: 'sky', color: '#C2DDF0', leftPercent: 56, topPercent: 28, widthPercent: 24, heightPercent: 22, scale: 0.92, rotateDeg: 8 },
    ],
    wild_cluster: [
      { id: 'pink', color: '#F4B8C5', leftPercent: 56, topPercent: 30, widthPercent: 30, heightPercent: 26, scale: 1.02, rotateDeg: 12 },
      { id: 'peach', color: '#F6CCA8', leftPercent: 38, topPercent: 42, widthPercent: 28, heightPercent: 24, scale: 1.0, rotateDeg: -14 },
      { id: 'lavender', color: '#D7C2EA', leftPercent: 56, topPercent: 46, widthPercent: 28, heightPercent: 24, scale: 0.98, rotateDeg: 14 },
      { id: 'sky', color: '#C2DDF0', leftPercent: 42, topPercent: 30, widthPercent: 24, heightPercent: 22, scale: 0.95, rotateDeg: -6 },
    ],
    crescent_arc: [
      { id: 'pink', color: '#F4B8C5', leftPercent: 38, topPercent: 30, widthPercent: 30, heightPercent: 26, scale: 1.0, rotateDeg: -14 },
      { id: 'peach', color: '#F6CCA8', leftPercent: 52, topPercent: 40, widthPercent: 28, heightPercent: 24, scale: 0.98, rotateDeg: 8 },
      { id: 'lavender', color: '#D7C2EA', leftPercent: 60, topPercent: 44, widthPercent: 26, heightPercent: 24, scale: 0.95, rotateDeg: 18 },
      { id: 'sky', color: '#C2DDF0', leftPercent: 50, topPercent: 30, widthPercent: 24, heightPercent: 22, scale: 0.9, rotateDeg: -10 },
    ],
    tight_dome: [
      { id: 'pink', color: '#F4B8C5', leftPercent: 44, topPercent: 36, widthPercent: 28, heightPercent: 24, scale: 0.94, rotateDeg: -4 },
      { id: 'peach', color: '#F6CCA8', leftPercent: 54, topPercent: 40, widthPercent: 26, heightPercent: 24, scale: 0.94, rotateDeg: 6 },
      { id: 'lavender', color: '#D7C2EA', leftPercent: 46, topPercent: 44, widthPercent: 26, heightPercent: 22, scale: 0.9, rotateDeg: -8 },
      { id: 'sky', color: '#C2DDF0', leftPercent: 54, topPercent: 32, widthPercent: 22, heightPercent: 20, scale: 0.9, rotateDeg: 6 },
    ],
    asymmetric_lean: [
      { id: 'pink', color: '#F4B8C5', leftPercent: 58, topPercent: 32, widthPercent: 30, heightPercent: 26, scale: 1.02, rotateDeg: 14 },
      { id: 'peach', color: '#F6CCA8', leftPercent: 52, topPercent: 44, widthPercent: 28, heightPercent: 24, scale: 0.98, rotateDeg: 10 },
      { id: 'lavender', color: '#D7C2EA', leftPercent: 40, topPercent: 42, widthPercent: 26, heightPercent: 22, scale: 0.94, rotateDeg: -12 },
      { id: 'sky', color: '#C2DDF0', leftPercent: 60, topPercent: 38, widthPercent: 24, heightPercent: 22, scale: 0.96, rotateDeg: 16 },
    ],
  };

  return poses[arrangement];
}
