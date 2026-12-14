import type { ChapterType, GiftChapter } from './giftProject';

export type RevealPacing =
  | 'keepsake_stack'
  | 'gift_box_hub'
  | 'scroll_story'
  | 'story_chapters'
  | 'memory_universe';

export type RevealTransition = 'fade_rise' | 'paper_unfold' | 'petal_drift';

export interface GiftRevealFlow {
  pacing: RevealPacing;
  transition: RevealTransition;
}

export interface RevealPacingOption {
  id: RevealPacing;
  label: string;
  description: string;
}

export interface RevealTransitionOption {
  id: RevealTransition;
  label: string;
  description: string;
}

export interface ChapterFlowMeta {
  type: ChapterType;
  label: string;
  shortLabel: string;
  parcelTag: string;
  emoji: string;
}

export const DEFAULT_REVEAL_FLOW: GiftRevealFlow = {
  pacing: 'keepsake_stack',
  transition: 'fade_rise',
};

export const REVEAL_PACING_OPTIONS: RevealPacingOption[] = [
  {
    id: 'keepsake_stack',
    label: 'Layered Keepsake Stack',
    description:
      'Chapters stack askew on the desk—swipe the top card aside or tap a peeking corner to flip through.',
  },
  {
    id: 'gift_box_hub',
    label: 'Gift-Box Hub ("Made Just For You")',
    description:
      'Illustrated heirloom gift tiles let your recipient unwrap each chapter in any order they choose.',
  },
  {
    id: 'scroll_story',
    label: 'Classic Scroll',
    description:
      'Pieces appear smoothly one below another as your recipient scrolls down the keepsake.',
  },
  {
    id: 'story_chapters',
    label: 'Story Chapters (Next >> / ← Back)',
    description:
      'Steps your recipient through calm, focused screens—Cover, Memories, Letters, Surprises, and Ending.',
  },
  {
    id: 'memory_universe',
    label: 'Memory Universe (3D Star Galaxy)',
    description:
      'Constellation press-and-hold unlock, 3D particle heart, and an interactive orbiting star galaxy of photos & milestones.',
  },
];

export const REVEAL_TRANSITION_OPTIONS: RevealTransitionOption[] = [
  {
    id: 'fade_rise',
    label: 'Soft Rise',
    description: 'Floats gently upward into view',
  },
  {
    id: 'paper_unfold',
    label: 'Paper Unfold',
    description: 'Opens like folded stationery',
  },
  {
    id: 'petal_drift',
    label: 'Petal Drift',
    description: 'Glides softly in with a light tilt',
  },
];

const VALID_PACINGS: RevealPacing[] = [
  'keepsake_stack',
  'gift_box_hub',
  'scroll_story',
  'story_chapters',
  'memory_universe',
];

const LEGACY_PACING_MAP: Record<string, RevealPacing> = {
  tap_to_unfold: 'keepsake_stack',
  stage_by_stage: 'keepsake_stack',
  auto_cascade: 'keepsake_stack',
};

const VALID_TRANSITIONS: RevealTransition[] = [
  'fade_rise',
  'paper_unfold',
  'petal_drift',
];

export const BOOK_PAGE_TURN_COMMIT_THRESHOLD = 0.3;
export const MAILER_TEAR_DETACH_THRESHOLD = 0.96;

export function normalizeRevealFlow(
  raw?: Partial<GiftRevealFlow> | { pacing?: string; transition?: string } | null
): GiftRevealFlow {
  let pacing: RevealPacing = DEFAULT_REVEAL_FLOW.pacing;
  if (raw?.pacing && VALID_PACINGS.includes(raw.pacing as RevealPacing)) {
    pacing = raw.pacing as RevealPacing;
  } else if (raw?.pacing && LEGACY_PACING_MAP[raw.pacing]) {
    pacing = LEGACY_PACING_MAP[raw.pacing];
  }

  const transition: RevealTransition =
    raw?.transition && VALID_TRANSITIONS.includes(raw.transition as RevealTransition)
      ? (raw.transition as RevealTransition)
      : DEFAULT_REVEAL_FLOW.transition;

  return { pacing, transition };
}

export function hasMultipleContentChapters(chapters: GiftChapter[]): boolean {
  return chapters.length >= 2;
}

export function getChapterFlowMeta(chapter: Pick<GiftChapter, 'type'>): ChapterFlowMeta {
  switch (chapter.type) {
    case 'letter':
      return {
        type: 'letter',
        label: 'Handwritten Letter',
        shortLabel: 'Letter',
        parcelTag: 'Read Me',
        emoji: '💌',
      };
    case 'open_when':
      return {
        type: 'open_when',
        label: 'Open When… Envelopes',
        shortLabel: 'Open When',
        parcelTag: 'Open When',
        emoji: '✉',
      };
    case 'bouquet':
      return {
        type: 'bouquet',
        label: 'Botanical Bouquet',
        shortLabel: 'Bouquet',
        parcelTag: 'A Bouquet',
        emoji: '🌷',
      };
    case 'polaroids':
      return {
        type: 'polaroids',
        label: 'Memory Polaroids',
        shortLabel: 'Polaroids',
        parcelTag: 'Memories',
        emoji: '📸',
      };
    case 'spotify_songs':
      return {
        type: 'spotify_songs',
        label: 'Music & Voice',
        shortLabel: 'Music',
        parcelTag: 'Listen Here',
        emoji: '🎵',
      };
    case 'drawing':
      return {
        type: 'drawing',
        label: 'Doodles & Sketches',
        shortLabel: 'Doodles',
        parcelTag: 'Sketchbook',
        emoji: '🎨',
      };
    case 'balloons':
      return {
        type: 'balloons',
        label: 'Pop Balloons',
        shortLabel: 'Balloons',
        parcelTag: 'Pop Me!',
        emoji: '🎈',
      };
    case 'love_notes':
      return {
        type: 'love_notes',
        label: 'Little Notes',
        shortLabel: 'Little Notes',
        parcelTag: 'Open When',
        emoji: '💌',
      };
    case 'scratch_card':
      return {
        type: 'scratch_card',
        label: 'Foil Scratch Card',
        shortLabel: 'Scratch Card',
        parcelTag: 'Scratch Me',
        emoji: '✦',
      };
    case 'finale':
      return {
        type: 'finale',
        label: 'Finale Screen',
        shortLabel: 'Finale',
        parcelTag: 'Final Note',
        emoji: '✨',
      };
  }
}

export function reorderListItems<T>(
  list: T[],
  fromIndex: number,
  toIndex: number
): T[] {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= list.length ||
    toIndex >= list.length
  ) {
    return list;
  }
  const next = [...list];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function computeBookPageTurnCommit(
  progress: number,
  threshold: number = BOOK_PAGE_TURN_COMMIT_THRESHOLD
): boolean {
  return progress >= threshold;
}

export function computeMailerTearResult(
  progress: number,
  threshold: number = MAILER_TEAR_DETACH_THRESHOLD
): 'partial' | 'detached' {
  return progress >= threshold ? 'detached' : 'partial';
}

export function nextThreeTapState(tapCount: number): {
  nextTap: number;
  hint: string;
  shouldOpen: boolean;
} {
  const clamped = Math.min(3, Math.max(0, tapCount + 1));
  if (clamped === 1) {
    return { nextTap: 1, hint: 'Tap 2 more times', shouldOpen: false };
  }
  if (clamped === 2) {
    return { nextTap: 2, hint: 'One last tap!', shouldOpen: false };
  }
  return { nextTap: 3, hint: 'Opening gift box...', shouldOpen: true };
}

/**
 * Generates an organic uneven jagged SVG path along a horizontal tear seam
 * so ripped kraft paper never looks like a clean straight vector cut.
 */
export function generateJaggedTearPoints(
  width: number,
  baseY: number,
  segments: number = 28
): Array<{ x: number; y: number }> {
  const pts: Array<{ x: number; y: number }> = [];
  const step = width / segments;
  for (let i = 0; i <= segments; i += 1) {
    const x = Number((i * step).toFixed(2));
    if (i === 0 || i === segments) {
      pts.push({ x, y: baseY });
      continue;
    }
    // Deterministic multi-frequency jagged kraft fiber tooth
    const wave =
      Math.sin(i * 2.35) * 3.1 +
      Math.cos(i * 4.7) * 2.1 +
      ((i % 2 === 0 ? 1 : -1) * 1.4);
    pts.push({ x, y: Number((baseY + wave).toFixed(2)) });
  }
  return pts;
}

export function generateJaggedTearPath(
  width: number,
  baseY: number,
  segments: number = 28
): string {
  const pts = generateJaggedTearPoints(width, baseY, segments);
  return pts
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'}${pt.x} ${pt.y}`)
    .join(' ');
}

export interface ChapterMotionSpec {
  initial: Record<string, number>;
  animate: Record<string, number>;
  transition: {
    duration: number;
    delay: number;
    ease: [number, number, number, number];
  };
}

export function getChapterEntranceMotion(
  transition: RevealTransition,
  options: {
    reducedMotion: boolean;
    index: number;
    pacing: RevealPacing;
    speedMultiplier: number;
  }
): ChapterMotionSpec {
  const { reducedMotion, index, speedMultiplier } = options;

  if (reducedMotion) {
    return {
      initial: { opacity: 1 },
      animate: { opacity: 1 },
      transition: { duration: 0, delay: 0, ease: [0.16, 1, 0.3, 1] },
    };
  }

  const delay = 0;

  switch (transition) {
    case 'paper_unfold':
      return {
        initial: { opacity: 0, y: 16, scale: 0.94, rotateX: -12 },
        animate: { opacity: 1, y: 0, scale: 1, rotateX: 0 },
        transition: {
          duration: Number((0.48 * speedMultiplier).toFixed(3)),
          delay,
          ease: [0.16, 1, 0.3, 1],
        },
      };
    case 'petal_drift': {
      const driftX = index % 2 === 0 ? -18 : 18;
      const tilt = index % 2 === 0 ? -1.8 : 1.8;
      return {
        initial: { opacity: 0, x: driftX, y: 20, rotate: tilt },
        animate: { opacity: 1, x: 0, y: 0, rotate: 0 },
        transition: {
          duration: Number((0.52 * speedMultiplier).toFixed(3)),
          delay,
          ease: [0.16, 1, 0.3, 1],
        },
      };
    }
    case 'fade_rise':
    default:
      return {
        initial: { opacity: 0, y: 22 },
        animate: { opacity: 1, y: 0 },
        transition: {
          duration: Number((0.42 * speedMultiplier).toFixed(3)),
          delay,
          ease: [0.16, 1, 0.3, 1],
        },
      };
  }
}
