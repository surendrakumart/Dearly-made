export interface TemplatePreview {
  id: string;
  title: string;
  occasion: string;
  format: string;
  note: string;
  handwrittenHint: string;
  accent: 'rose' | 'teal' | 'gold';
}

export interface PetalConfig {
  id: string;
  initialX: number;
  initialY: number;
  driftX: number;
  driftY: number;
  rotateStart: number;
  rotateEnd: number;
  scale: number;
  duration: number;
  delay: number;
  fill: string;
  opacity: number;
}

export const TEMPLATE_PREVIEWS: TemplatePreview[] = [
  {
    id: 'handwritten-letter',
    title: 'Sealed Keepsake Letter',
    occasion: 'Anniversaries & Love Notes',
    format: 'Interactive Envelope',
    note: 'Break the wax seal to unfold multi-page parchment stationery with handwritten marginalia and pressed florals.',
    handwrittenHint: 'For my favorite person',
    accent: 'rose',
  },
  {
    id: 'birthday-bloom',
    title: 'Pressed Petal Postcards',
    occasion: 'Birthdays & Milestones',
    format: 'Flip-Through Stack',
    note: 'A ribbon-tied bundle of illustrated postcards revealing cherished photos, voice captions, and a birthday wish.',
    handwrittenHint: 'Make a wish today',
    accent: 'gold',
  },
  {
    id: 'moment-polaroids',
    title: 'Little Moments Album',
    occasion: 'Just Because & Friendships',
    format: 'Memory Strip',
    note: 'Softly bordered snapshots tucked inside a vellum pocket, each dated by hand with a note written on the back.',
    handwrittenHint: 'Remember this afternoon?',
    accent: 'teal',
  },
];

const RAW_PETALS: PetalConfig[] = [
  {
    id: 'petal-1',
    initialX: -148,
    initialY: -96,
    driftX: 26,
    driftY: 36,
    rotateStart: -22,
    rotateEnd: 18,
    scale: 1.05,
    duration: 7.4,
    delay: 0,
    fill: '#E68FA3',
    opacity: 0.72,
  },
  {
    id: 'petal-2',
    initialX: 152,
    initialY: -108,
    driftX: -22,
    driftY: 42,
    rotateStart: 16,
    rotateEnd: -24,
    scale: 0.9,
    duration: 8.2,
    delay: 0.8,
    fill: '#F1B4C2',
    opacity: 0.8,
  },
  {
    id: 'petal-3',
    initialX: -168,
    initialY: 38,
    driftX: 30,
    driftY: 28,
    rotateStart: 10,
    rotateEnd: 42,
    scale: 0.78,
    duration: 6.8,
    delay: 1.4,
    fill: '#C99B53',
    opacity: 0.48,
  },
  {
    id: 'petal-4',
    initialX: 164,
    initialY: 48,
    driftX: -26,
    driftY: 32,
    rotateStart: -12,
    rotateEnd: -44,
    scale: 0.95,
    duration: 7.9,
    delay: 0.4,
    fill: '#E68FA3',
    opacity: 0.65,
  },
  {
    id: 'petal-5',
    initialX: -32,
    initialY: -138,
    driftX: 18,
    driftY: 24,
    rotateStart: 28,
    rotateEnd: -8,
    scale: 0.72,
    duration: 9.0,
    delay: 1.9,
    fill: '#DFC08B',
    opacity: 0.62,
  },
  {
    id: 'petal-6',
    initialX: 74,
    initialY: 118,
    driftX: -16,
    driftY: 22,
    rotateStart: -30,
    rotateEnd: 8,
    scale: 0.84,
    duration: 8.5,
    delay: 1.1,
    fill: '#F0B6C4',
    opacity: 0.7,
  },
];

/**
 * Formats a URL gift id/slug (e.g. "birthday-bloom" or "gift_104")
 * into a clean, title-cased display label for the gift viewer page.
 */
export function formatGiftTitle(rawId?: string): string {
  if (!rawId) {
    return 'Untitled Keepsake';
  }

  let decoded = rawId;
  try {
    decoded = decodeURIComponent(rawId);
  } catch {
    decoded = rawId;
  }

  const cleaned = decoded
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) {
    return 'Untitled Keepsake';
  }

  return cleaned
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

/**
 * Returns whether a given gift id matches one of the preview template slugs.
 */
export function findTemplateById(id?: string): TemplatePreview | undefined {
  if (!id) return undefined;
  const normalized = id.trim().toLowerCase();
  return TEMPLATE_PREVIEWS.find((tpl) => tpl.id === normalized);
}

/**
 * Returns petal animation configurations; collapses drift motion to zero
 * when the user prefers reduced motion while preserving the resting layout.
 */
export function getPetalConfigs(prefersReducedMotion: boolean): PetalConfig[] {
  if (!prefersReducedMotion) {
    return RAW_PETALS;
  }

  return RAW_PETALS.map((petal) => ({
    ...petal,
    driftX: 0,
    driftY: 0,
    rotateEnd: petal.rotateStart,
    duration: 0,
    delay: 0,
  }));
}
