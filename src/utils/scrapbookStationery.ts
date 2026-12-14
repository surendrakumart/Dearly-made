import type { GiftChapter, GiftProject, PopupMascotKind } from './giftProject';

export interface HighlighterSegment {
  text: string;
  highlighted: boolean;
  colorIndex: number;
}

export const PASTEL_HIGHLIGHT_SWATCHES = [
  { bg: 'rgba(253, 224, 134, 0.58)', darkBg: 'rgba(242, 203, 108, 0.32)', label: 'Butter Cream' },
  { bg: 'rgba(246, 189, 201, 0.56)', darkBg: 'rgba(235, 152, 174, 0.32)', label: 'Soft Rose' },
  { bg: 'rgba(188, 218, 194, 0.62)', darkBg: 'rgba(155, 204, 169, 0.30)', label: 'Sage Mist' },
  { bg: 'rgba(216, 198, 240, 0.58)', darkBg: 'rgba(196, 172, 235, 0.32)', label: 'Wisteria' },
] as const;

/**
 * Parses `==highlighted phrase==` markers into ordered text segments with
 * cycling pastel highlighter marker colors.
 */
export function parseHighlighterSegments(raw: string): HighlighterSegment[] {
  if (!raw) return [];
  const regex = /==([^=\n][^=]*?)==/g;
  const segments: HighlighterSegment[] = [];
  let lastIndex = 0;
  let highlightCount = 0;

  let match: RegExpExecArray | null = regex.exec(raw);
  while (match !== null) {
    if (match.index > lastIndex) {
      segments.push({
        text: raw.slice(lastIndex, match.index),
        highlighted: false,
        colorIndex: -1,
      });
    }
    const inner = match[1];
    if (inner.length > 0) {
      segments.push({
        text: inner,
        highlighted: true,
        colorIndex: highlightCount % PASTEL_HIGHLIGHT_SWATCHES.length,
      });
      highlightCount += 1;
    }
    lastIndex = match.index + match[0].length;
    match = regex.exec(raw);
  }

  if (lastIndex < raw.length) {
    segments.push({
      text: raw.slice(lastIndex),
      highlighted: false,
      colorIndex: -1,
    });
  }

  return segments;
}

export interface OpeningQuoteConfig {
  enabled: boolean;
  text: string;
}

export const DEFAULT_OPENING_QUOTE: OpeningQuoteConfig = {
  enabled: false,
  text: 'You are my favorite ==smile==, my ==peace==, and my ==home==.',
};

export function normalizeOpeningQuoteConfig(
  raw?: Partial<OpeningQuoteConfig> | null
): OpeningQuoteConfig {
  return {
    enabled: Boolean(raw?.enabled),
    text:
      typeof raw?.text === 'string' && raw.text.length > 0
        ? raw.text
        : DEFAULT_OPENING_QUOTE.text,
  };
}

export interface RetroDigicamCoverConfig {
  enabled: boolean;
  photoUrl: string;
  dateStamp: string;
  stickerLabel: string;
  showCutoutTitle: boolean;
}

export const DEFAULT_DIGICAM_COVER: RetroDigicamCoverConfig = {
  enabled: false,
  photoUrl: '',
  dateStamp: '',
  stickerLabel: 'Tap to play our song',
  showCutoutTitle: false,
};

export function normalizeDigicamCoverConfig(
  raw?: Partial<RetroDigicamCoverConfig> | null
): RetroDigicamCoverConfig {
  return {
    enabled: Boolean(raw?.enabled),
    photoUrl: typeof raw?.photoUrl === 'string' ? raw.photoUrl : '',
    dateStamp: typeof raw?.dateStamp === 'string' ? raw.dateStamp : '',
    stickerLabel:
      typeof raw?.stickerLabel === 'string' && raw.stickerLabel.trim().length > 0
        ? raw.stickerLabel
        : DEFAULT_DIGICAM_COVER.stickerLabel,
    showCutoutTitle: Boolean(raw?.showCutoutTitle),
  };
}

export interface GiftEndingConfig {
  enabled: boolean;
  question: string;
  yesLabel: string;
  noLabel: string;
  signOff: string;
  senderName: string;
  recipientName: string;
  coverAvatarUrl: string;
  reflectionEnabled: boolean;
  reflectionText: string;
  reflectionMascot: PopupMascotKind;
}

export const DEFAULT_GIFT_ENDING: GiftEndingConfig = {
  enabled: false,
  question: 'Forever?',
  yesLabel: 'Yes ♥',
  noLabel: 'No',
  signOff: 'Written in the stars',
  senderName: '',
  recipientName: '',
  coverAvatarUrl: '',
  reflectionEnabled: false,
  reflectionText:
    "If you've made it through these notes, know that every single word was written thinking of you.",
  reflectionMascot: 'bear',
};

export function normalizeGiftEndingConfig(
  raw?: Partial<GiftEndingConfig> | null
): GiftEndingConfig {
  const mascot: PopupMascotKind =
    raw?.reflectionMascot === 'kitten' ? 'kitten' : 'bear';
  return {
    enabled: Boolean(raw?.enabled),
    question:
      typeof raw?.question === 'string' && raw.question.trim().length > 0
        ? raw.question
        : DEFAULT_GIFT_ENDING.question,
    yesLabel:
      typeof raw?.yesLabel === 'string' && raw.yesLabel.trim().length > 0
        ? raw.yesLabel
        : DEFAULT_GIFT_ENDING.yesLabel,
    noLabel:
      typeof raw?.noLabel === 'string' && raw.noLabel.trim().length > 0
        ? raw.noLabel
        : DEFAULT_GIFT_ENDING.noLabel,
    signOff:
      typeof raw?.signOff === 'string' && raw.signOff.trim().length > 0
        ? raw.signOff
        : DEFAULT_GIFT_ENDING.signOff,
    senderName: typeof raw?.senderName === 'string' ? raw.senderName : '',
    recipientName: typeof raw?.recipientName === 'string' ? raw.recipientName : '',
    coverAvatarUrl: typeof raw?.coverAvatarUrl === 'string' ? raw.coverAvatarUrl : '',
    reflectionEnabled: Boolean(raw?.reflectionEnabled),
    reflectionText:
      typeof raw?.reflectionText === 'string' && raw.reflectionText.length > 0
        ? raw.reflectionText
        : DEFAULT_GIFT_ENDING.reflectionText,
    reflectionMascot: mascot,
  };
}

export const RUNAWAY_MICRO_TEXTS = [
  'Nice try!',
  'Almost got it!',
  'Nope, too slow!',
  'Not an option today',
  'Try the other button!',
  'That button is shy!',
] as const;

export function pickRunawayMicroText(attempt: number): string {
  const safe = Math.max(0, Math.floor(attempt));
  return RUNAWAY_MICRO_TEXTS[safe % RUNAWAY_MICRO_TEXTS.length];
}

export interface RunawayPosition {
  x: number;
  y: number;
}

/**
 * Computes a guaranteed in-bounds dodge coordinate for the runaway "No" button
 * inside a bounding box of `(cardWidth, cardHeight)`, moving cleanly away from
 * its previous position without clipping or leaving the container.
 */
export function computeRunawayPosition(params: {
  cardWidth: number;
  cardHeight: number;
  buttonWidth: number;
  buttonHeight: number;
  prevX?: number;
  prevY?: number;
  seed?: number;
  padding?: number;
}): RunawayPosition {
  const pad = params.padding ?? 12;
  const maxX = Math.max(pad, params.cardWidth - params.buttonWidth - pad);
  const maxY = Math.max(pad, params.cardHeight - params.buttonHeight - pad);
  const spanX = Math.max(0, maxX - pad);
  const spanY = Math.max(0, maxY - pad);

  if (spanX === 0 && spanY === 0) {
    return { x: pad, y: pad };
  }

  const prevX = params.prevX ?? pad;
  const prevY = params.prevY ?? pad;

  // Deterministic pseudo-random candidate generator when seed is supplied
  const baseSeed = params.seed ?? Math.random() * 99991;
  let best: RunawayPosition = { x: pad, y: pad };
  let bestDist = -1;

  for (let i = 0; i < 6; i += 1) {
    const r1 = Math.abs(Math.sin(baseSeed * 1.37 + i * 2.13));
    const r2 = Math.abs(Math.cos(baseSeed * 2.91 + i * 1.79));
    const candX = Math.round(pad + r1 * spanX);
    const candY = Math.round(pad + r2 * spanY);
    const dist = Math.hypot(candX - prevX, candY - prevY);
    if (dist > bestDist) {
      bestDist = dist;
      best = {
        x: Math.min(maxX, Math.max(pad, candX)),
        y: Math.min(maxY, Math.max(pad, candY)),
      };
    }
  }

  return best;
}

export type StoryScreenKind =
  | 'cover'
  | 'photos'
  | 'letters'
  | 'surprises'
  | 'ending';

export interface StoryChapterScreen {
  id: string;
  kind: StoryScreenKind;
  label: string;
  chapters: GiftChapter[];
}

/**
 * Organizes a gift into focused Story Chapter screens for `Next >>` / `← Back`
 * paging: Cover & Quote -> Photos -> Letters & Envelopes -> Surprises -> Ending.
 */
export function buildStoryChapterScreens(
  project: Pick<GiftProject, 'chapters' | 'digicamCover' | 'openingQuote' | 'ending'>
): StoryChapterScreen[] {
  const screens: StoryChapterScreen[] = [];

  const hasCoverExtras =
    Boolean(project.digicamCover?.enabled) || Boolean(project.openingQuote?.enabled);

  if (hasCoverExtras) {
    screens.push({
      id: 'screen-cover',
      kind: 'cover',
      label: 'Cover & Note',
      chapters: [],
    });
  }

  const photoChapters = project.chapters.filter((ch) => ch.type === 'polaroids');
  const letterChapters = project.chapters.filter(
    (ch) => ch.type === 'letter' || ch.type === 'open_when'
  );
  const surpriseChapters = project.chapters.filter(
    (ch) =>
      ch.type !== 'polaroids' &&
      ch.type !== 'letter' &&
      ch.type !== 'open_when' &&
      ch.type !== 'finale'
  );
  const finaleChapters = project.chapters.filter((ch) => ch.type === 'finale');

  if (photoChapters.length > 0) {
    screens.push({
      id: 'screen-photos',
      kind: 'photos',
      label: 'Memories',
      chapters: photoChapters,
    });
  }

  if (letterChapters.length > 0) {
    screens.push({
      id: 'screen-letters',
      kind: 'letters',
      label: 'Letters',
      chapters: letterChapters,
    });
  }

  if (surpriseChapters.length > 0) {
    screens.push({
      id: 'screen-surprises',
      kind: 'surprises',
      label: 'Surprises',
      chapters: surpriseChapters,
    });
  }

  if (finaleChapters.length > 0 || project.ending?.enabled) {
    screens.push({
      id: 'screen-ending',
      kind: 'ending',
      label: 'Finale',
      chapters: finaleChapters,
    });
  }

  // Fallback so Story Chapters always has at least one screen
  if (screens.length === 0) {
    screens.push({
      id: 'screen-cover',
      kind: 'cover',
      label: 'Keepsake',
      chapters: project.chapters,
    });
  }

  return screens;
}

export interface CutoutTileStyle {
  char: string;
  rotateDeg: number;
  bg: string;
  fg: string;
  fontClass: 'serif' | 'hand' | 'sans';
  offsetY: number;
}

const CUTOUT_PALETTES = [
  { bg: '#FAF7F0', fg: '#2C2627' },
  { bg: '#F4DCD6', fg: '#5D2A33' },
  { bg: '#DDE6DC', fg: '#243B2E' },
  { bg: '#F7E9C4', fg: '#4F3716' },
  { bg: '#2C3B31', fg: '#FAF7F0' },
  { bg: '#E7DCF0', fg: '#39284C' },
] as const;

const CUTOUT_FONTS: Array<'serif' | 'hand' | 'sans'> = ['serif', 'sans', 'hand', 'serif', 'sans'];

/**
 * Generates deterministic paper-cut magazine letter tile styles for any title string.
 */
export function buildCutoutTitleTiles(title: string): CutoutTileStyle[] {
  const clean = title.trim();
  if (!clean) return [];
  return Array.from(clean).map((char, idx) => {
    const palette = CUTOUT_PALETTES[(idx * 5 + char.charCodeAt(0)) % CUTOUT_PALETTES.length];
    const rotateDeg = Number((((idx % 5) - 2) * 2.4).toFixed(1));
    const offsetY = (idx % 3) - 1;
    const fontClass = CUTOUT_FONTS[idx % CUTOUT_FONTS.length];
    return {
      char,
      rotateDeg,
      bg: palette.bg,
      fg: palette.fg,
      fontClass,
      offsetY,
    };
  });
}
