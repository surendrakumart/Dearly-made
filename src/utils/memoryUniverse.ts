import type { GiftProject } from './giftProject';

export type NebulaPaletteId =
  | 'rose_gold'
  | 'midnight_sapphire'
  | 'amethyst_stardust';

export interface NebulaPalette {
  id: NebulaPaletteId;
  label: string;
  subtitle: string;
  bgTop: string;
  bgMid: string;
  bgBottom: string;
  nebulaCore: string;
  nebulaArm: string;
  heartPrimary: string;
  heartSecondary: string;
  heartHighlight: string;
  accentHex: string;
  haloHex: string;
  swatchGradient: string;
}

export const NEBULA_PALETTES: NebulaPalette[] = [
  {
    id: 'rose_gold',
    label: 'Rose-Gold Nebula',
    subtitle: 'Blush stardust, warm champagne & obsidian dusk',
    bgTop: '#0A0710',
    bgMid: '#180E1E',
    bgBottom: '#08050C',
    nebulaCore: '#E89EB0',
    nebulaArm: '#D9AE7E',
    heartPrimary: '#F2A2B6',
    heartSecondary: '#F3CFA0',
    heartHighlight: '#FFF6EA',
    accentHex: '#F3C59B',
    haloHex: '#F6D68E',
    swatchGradient: 'linear-gradient(135deg, #211026 0%, #B8677E 55%, #F2CFA2 100%)',
  },
  {
    id: 'midnight_sapphire',
    label: 'Midnight Sapphire & Gold',
    subtitle: 'Deep indigo cosmos with antique gold starlight',
    bgTop: '#050914',
    bgMid: '#0D1833',
    bgBottom: '#04070F',
    nebulaCore: '#5E8CE8',
    nebulaArm: '#E6C278',
    heartPrimary: '#8AB5FF',
    heartSecondary: '#F1CA78',
    heartHighlight: '#FFF9EC',
    accentHex: '#E8C57B',
    haloHex: '#F5D487',
    swatchGradient: 'linear-gradient(135deg, #09132B 0%, #2D539E 58%, #E9C679 100%)',
  },
  {
    id: 'amethyst_stardust',
    label: 'Amethyst Stardust',
    subtitle: 'Velvet plum nebula with pearlescent lilac dust',
    bgTop: '#090612',
    bgMid: '#1C1030',
    bgBottom: '#07040E',
    nebulaCore: '#B889F2',
    nebulaArm: '#E8A8C9',
    heartPrimary: '#C89CF7',
    heartSecondary: '#F3B6D3',
    heartHighlight: '#FFF6FF',
    accentHex: '#DFB6FF',
    haloHex: '#F5D392',
    swatchGradient: 'linear-gradient(135deg, #160B29 0%, #7C4EB8 56%, #F1B9D6 100%)',
  },
];

export const DEFAULT_NEBULA_PALETTE: NebulaPaletteId = 'rose_gold';

export function getNebulaPalette(id?: string): NebulaPalette {
  return (
    NEBULA_PALETTES.find((palette) => palette.id === id) ?? NEBULA_PALETTES[0]
  );
}

export interface MilestonePlanetItem {
  id: string;
  date: string;
  title: string;
  story: string;
}

export interface MemoryUniverseConfig {
  senderName: string;
  recipientName: string;
  cosmicTeaser: string;
  paletteId: NebulaPaletteId;
  milestones: MilestonePlanetItem[];
}

let universeIdCounter = 0;
function nextUniverseId(prefix: string): string {
  universeIdCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${universeIdCounter}`;
}

export const DEFAULT_MILESTONES: MilestonePlanetItem[] = [
  {
    id: 'ms-default-1',
    date: 'First Hello',
    title: 'When Our Orbits Crossed',
    story:
      'Out of all the days and places in the world, I am endlessly grateful our paths lined up right here.',
  },
  {
    id: 'ms-default-2',
    date: 'Favorite Memory',
    title: 'The Laugh I Still Replay',
    story:
      'Every time I think back to this moment, the whole room feels lighter and warmer.',
  },
  {
    id: 'ms-default-3',
    date: 'Always Ahead',
    title: 'All Our Next Chapters',
    story:
      'No matter how far we travel, you are the brightest star in my sky.',
  },
];

export function createDefaultMemoryUniverseConfig(
  overrides: Partial<MemoryUniverseConfig> = {}
): MemoryUniverseConfig {
  return {
    senderName: 'Me',
    recipientName: 'You',
    cosmicTeaser: 'someone rearranged the stars for you',
    paletteId: DEFAULT_NEBULA_PALETTE,
    milestones: DEFAULT_MILESTONES.map((item) => ({ ...item })),
    ...overrides,
  };
}

export function normalizeMemoryUniverseConfig(
  raw?: Partial<MemoryUniverseConfig> | null
): MemoryUniverseConfig {
  const validPalette = NEBULA_PALETTES.some((p) => p.id === raw?.paletteId)
    ? (raw!.paletteId as NebulaPaletteId)
    : DEFAULT_NEBULA_PALETTE;

  const milestones: MilestonePlanetItem[] = Array.isArray(raw?.milestones)
    ? raw.milestones
        .filter((item): item is MilestonePlanetItem => Boolean(item && typeof item === 'object'))
        .map((item, idx) => ({
          id:
            typeof item.id === 'string' && item.id.trim().length > 0
              ? item.id
              : `ms-${idx + 1}`,
          date: typeof item.date === 'string' ? item.date : '',
          title: typeof item.title === 'string' ? item.title : '',
          story: typeof item.story === 'string' ? item.story : '',
        }))
        .slice(0, 12)
    : DEFAULT_MILESTONES.map((item) => ({ ...item }));

  return {
    senderName:
      typeof raw?.senderName === 'string' && raw.senderName.trim().length > 0
        ? raw.senderName
        : 'Me',
    recipientName:
      typeof raw?.recipientName === 'string' && raw.recipientName.trim().length > 0
        ? raw.recipientName
        : 'You',
    cosmicTeaser:
      typeof raw?.cosmicTeaser === 'string' && raw.cosmicTeaser.trim().length > 0
        ? raw.cosmicTeaser
        : 'someone rearranged the stars for you',
    paletteId: validPalette,
    milestones,
  };
}

export function addMilestonePlanet(
  config: MemoryUniverseConfig,
  partial: Partial<Omit<MilestonePlanetItem, 'id'>> = {}
): MemoryUniverseConfig {
  if (config.milestones.length >= 12) return config;
  const next: MilestonePlanetItem = {
    id: nextUniverseId('ms'),
    date: partial.date ?? 'New Date',
    title: partial.title ?? 'A Star Worth Keeping',
    story: partial.story ?? '',
  };
  return {
    ...config,
    milestones: [...config.milestones, next],
  };
}

export function updateMilestonePlanet(
  config: MemoryUniverseConfig,
  milestoneId: string,
  patch: Partial<Omit<MilestonePlanetItem, 'id'>>
): MemoryUniverseConfig {
  return {
    ...config,
    milestones: config.milestones.map((item) =>
      item.id === milestoneId ? { ...item, ...patch } : item
    ),
  };
}

export function removeMilestonePlanet(
  config: MemoryUniverseConfig,
  milestoneId: string
): MemoryUniverseConfig {
  return {
    ...config,
    milestones: config.milestones.filter((item) => item.id !== milestoneId),
  };
}

export type GalaxyNodeKind = 'photo' | 'milestone';

export interface GalaxyStarNode {
  id: string;
  kind: GalaxyNodeKind;
  indexInKind: number;
  totalInKind: number;
  /** 3D position in galaxy local space (radius ~ 95..310) */
  x: number;
  y: number;
  z: number;
  armIndex: number;
  orbitRadius: number;
  orbitAngle: number;
  /** Photo fields */
  imageUrl?: string;
  caption?: string;
  /** Milestone fields */
  dateLabel?: string;
  title?: string;
  story?: string;
}

/**
 * Combines uploaded gift photos (Polaroids, Open When photos, Photo-Petals,
 * Digicam cover) and dated Milestone Stories into deterministic 3D spiral-arm
 * star nodes inside the Memory Universe galaxy.
 */
export function buildGalaxyStarNodes(
  project: Pick<GiftProject, 'chapters' | 'digicamCover' | 'memoryUniverse'>,
  configOverride?: MemoryUniverseConfig
): GalaxyStarNode[] {
  const config = normalizeMemoryUniverseConfig(
    configOverride ?? project.memoryUniverse
  );

  const photoItems: Array<{ id: string; imageUrl: string; caption: string; date?: string }> = [];
  const seenUrls = new Set<string>();

  const pushPhoto = (id: string, imageUrl: string, caption: string, date?: string) => {
    const clean = imageUrl.trim();
    if (!clean || seenUrls.has(clean)) return;
    seenUrls.add(clean);
    photoItems.push({ id, imageUrl: clean, caption, date });
  };

  for (const ch of project.chapters) {
    if (ch.type === 'polaroids') {
      for (const photo of ch.data.photos) {
        pushPhoto(
          `star-photo-${photo.id}`,
          photo.imageUrl,
          photo.caption || 'A memory glowing in our galaxy',
          photo.date
        );
      }
    } else if (ch.type === 'open_when') {
      for (const env of ch.data.envelopes) {
        if (env.photoUrl) {
          pushPhoto(`star-ow-${env.id}`, env.photoUrl, env.label || 'Open When memory');
        }
      }
    } else if (ch.type === 'bouquet' && Array.isArray(ch.data.photoPetals)) {
      ch.data.photoPetals.forEach((url, idx) => {
        if (url) {
          pushPhoto(`star-petal-${ch.id}-${idx}`, url, `Blooming memory #${idx + 1}`);
        }
      });
    }
  }

  if (project.digicamCover?.photoUrl) {
    pushPhoto(
      'star-digicam-cover',
      project.digicamCover.photoUrl,
      project.digicamCover.dateStamp
        ? `Captured ${project.digicamCover.dateStamp}`
        : 'Our cover memory'
    );
  }

  const validMilestones = config.milestones.filter(
    (m) => m.title.trim().length > 0 || m.story.trim().length > 0 || m.date.trim().length > 0
  );

  // Interleave milestones & photos so the spiral arms feel rich and balanced
  type CombinedRaw =
    | { kind: 'photo'; item: (typeof photoItems)[number]; idxInKind: number }
    | { kind: 'milestone'; item: MilestonePlanetItem; idxInKind: number };

  const combined: CombinedRaw[] = [];
  const maxLen = Math.max(photoItems.length, validMilestones.length);
  for (let i = 0; i < maxLen; i += 1) {
    if (i < validMilestones.length) {
      combined.push({ kind: 'milestone', item: validMilestones[i], idxInKind: i });
    }
    if (i < photoItems.length) {
      combined.push({ kind: 'photo', item: photoItems[i], idxInKind: i });
    }
  }

  const armCount = 3;
  const total = Math.max(1, combined.length);

  return combined.map((entry, idx) => {
    const armIndex = idx % armCount;
    const t = total === 1 ? 0.45 : idx / (total - 1);
    const orbitRadius = Number((105 + t * 185).toFixed(2));
    const spiralTwist = t * Math.PI * 1.65;
    const armBaseAngle = (armIndex * Math.PI * 2) / armCount;
    const orbitAngle = Number((armBaseAngle + spiralTwist + 0.35).toFixed(4));
    const x = Number((Math.cos(orbitAngle) * orbitRadius).toFixed(2));
    const z = Number((Math.sin(orbitAngle) * orbitRadius).toFixed(2));
    const y = Number((Math.sin(idx * 1.9 + armIndex) * 28).toFixed(2));

    if (entry.kind === 'photo') {
      return {
        id: entry.item.id,
        kind: 'photo',
        indexInKind: entry.idxInKind,
        totalInKind: photoItems.length,
        x,
        y,
        z,
        armIndex,
        orbitRadius,
        orbitAngle,
        imageUrl: entry.item.imageUrl,
        caption: entry.item.caption,
        dateLabel: entry.item.date || undefined,
      };
    }

    return {
      id: `star-ms-${entry.item.id}`,
      kind: 'milestone',
      indexInKind: entry.idxInKind,
      totalInKind: validMilestones.length,
      x,
      y,
      z,
      armIndex,
      orbitRadius,
      orbitAngle,
      dateLabel: entry.item.date || `Chapter ${entry.idxInKind + 1}`,
      title: entry.item.title || 'Starlight Moment',
      story: entry.item.story || '',
    };
  });
}

export interface HeartParticleTarget {
  x: number;
  y: number;
  z: number;
  layer: 'heart' | 'ring';
  size: number;
  phase: number;
}

/**
 * Generates deterministic 3D volumetric heart + tilted Saturn ring coordinates
 * for Stage 2's silky 60fps 3D-projected particle heart.
 */
export function generateHeartParticleTargets(count: number = 900): HeartParticleTarget[] {
  const safeCount = Math.max(60, Math.min(2000, Math.floor(count)));
  const heartCount = Math.floor(safeCount * 0.74);
  const ringCount = safeCount - heartCount;
  const targets: HeartParticleTarget[] = [];

  for (let i = 0; i < heartCount; i += 1) {
    // Golden-ratio quasirandom distribution across parametric heart shell
    const u = ((i * 0.61803398875) % 1) * Math.PI * 2;
    const v = ((i * 0.38196601125 + 0.13) % 1);
    const shell = 0.68 + 0.32 * Math.cbrt(v);

    // Classic heart curve scaled to 3D volume
    const sinU = Math.sin(u);
    const hx = 16 * sinU * sinU * sinU;
    const hy =
      -(
        13 * Math.cos(u) -
        5 * Math.cos(2 * u) -
        2 * Math.cos(3 * u) -
        Math.cos(4 * u)
      );

    // Thickness tapers near tip and cleft
    const depthAngle = ((i * 2.399963) % (Math.PI * 2));
    const thickness = (6.2 + 2.4 * Math.abs(Math.sin(u))) * (1 - 0.35 * Math.abs(hy) / 18);
    const hz = Math.sin(depthAngle) * thickness * (0.45 + 0.55 * v);

    const scale = 6.6 * shell;
    targets.push({
      x: Number((hx * scale).toFixed(2)),
      y: Number((hy * scale - 6).toFixed(2)),
      z: Number((hz * 5.2).toFixed(2)),
      layer: 'heart',
      size: Number((1.15 + (i % 5) * 0.34).toFixed(2)),
      phase: Number(((i * 0.73) % (Math.PI * 2)).toFixed(3)),
    });
  }

  // Tilted Saturn-like starry orbital ring around the heart
  const tiltX = 0.42;
  const tiltZ = -0.26;
  const cosX = Math.cos(tiltX);
  const sinX = Math.sin(tiltX);
  const cosZ = Math.cos(tiltZ);
  const sinZ = Math.sin(tiltZ);

  for (let i = 0; i < ringCount; i += 1) {
    const angle = (i / Math.max(1, ringCount)) * Math.PI * 2 + (i % 7) * 0.04;
    const band = (i % 11) / 10;
    const r = 138 + band * 54;
    const rx = Math.cos(angle) * r;
    const ry = ((i % 5) - 2) * 2.2;
    const rz = Math.sin(angle) * r;

    // Rotate around X then Z
    const y1 = ry * cosX - rz * sinX;
    const z1 = ry * sinX + rz * cosX;
    const x2 = rx * cosZ - y1 * sinZ;
    const y2 = rx * sinZ + y1 * cosZ;

    targets.push({
      x: Number(x2.toFixed(2)),
      y: Number(y2.toFixed(2)),
      z: Number(z1.toFixed(2)),
      layer: 'ring',
      size: Number((0.95 + (i % 4) * 0.3).toFixed(2)),
      phase: Number(((i * 1.19) % (Math.PI * 2)).toFixed(3)),
    });
  }

  return targets;
}

export interface ConstellationHeartPoint {
  /** Normalized coordinates in [-1, 1] */
  nx: number;
  ny: number;
  starSize: number;
}

/**
 * Generates ordered constellation star vertices forming a luminous heart
 * silhouette for Stage 1's press-and-hold constellation unlock.
 */
export function generateConstellationHeartPoints(
  count: number = 18
): ConstellationHeartPoint[] {
  const safe = Math.max(10, Math.min(32, Math.floor(count)));
  const pts: ConstellationHeartPoint[] = [];

  for (let i = 0; i < safe; i += 1) {
    const t = (i / safe) * Math.PI * 2;
    const sinT = Math.sin(t);
    const x = (16 * sinT * sinT * sinT) / 17.5;
    const y =
      -(
        13 * Math.cos(t) -
        5 * Math.cos(2 * t) -
        2 * Math.cos(3 * t) -
        Math.cos(4 * t)
      ) / 17.5;

    pts.push({
      nx: Number(x.toFixed(4)),
      ny: Number((y - 0.04).toFixed(4)),
      starSize: i % 3 === 0 ? 3.4 : 2.3,
    });
  }

  return pts;
}
