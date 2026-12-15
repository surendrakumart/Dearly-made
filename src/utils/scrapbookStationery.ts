import {
  normalizePopupMascotKind,
  type GiftChapter,
  type GiftProject,
  type PopupMascotKind,
} from './giftProject';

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

export type FinaleBannerThemeId =
  | 'cherry_blossom'
  | 'autumn_maple'
  | 'velvet_rose'
  | 'starry_midnight'
  | 'candlelit_ivory';

export interface FinaleBannerThemeOption {
  id: FinaleBannerThemeId;
  label: string;
  description: string;
  isDark: boolean;
  swatchGradient: string;
  cardBackground: string;
  borderColor: string;
  innerFrameBorderColor: string;
  shadowCss: string;
  primaryTextColor: string;
  secondaryTextColor: string;
  accentColor: string;
  primaryBtnBg: string;
  primaryBtnText: string;
  secondaryBtnBg: string;
  secondaryBtnBorder: string;
  secondaryBtnText: string;
}

export const DEFAULT_FINALE_BANNER_THEME: FinaleBannerThemeId = 'cherry_blossom';

export const FINALE_BANNER_THEMES: readonly FinaleBannerThemeOption[] = [
  {
    id: 'cherry_blossom',
    label: 'Cherry Blossom',
    description: 'Soft sakura blush gradient with twirling 5-petal blossoms',
    isDark: false,
    swatchGradient:
      'linear-gradient(135deg, #FFF5F7 0%, #FCE0E7 52%, #F4C4D1 100%)',
    cardBackground:
      'linear-gradient(155deg, rgba(255, 247, 249, 0.94) 0%, rgba(252, 229, 236, 0.93) 54%, rgba(246, 207, 219, 0.94) 100%)',
    borderColor: 'rgba(214, 146, 166, 0.72)',
    innerFrameBorderColor: 'rgba(176, 94, 118, 0.44)',
    shadowCss: '0 22px 50px -18px rgba(132, 54, 78, 0.25)',
    primaryTextColor: '#351D24',
    secondaryTextColor: '#6D4853',
    accentColor: '#A13352',
    primaryBtnBg: '#8F2947',
    primaryBtnText: '#FFF8FA',
    secondaryBtnBg: 'rgba(255, 255, 255, 0.85)',
    secondaryBtnBorder: 'rgba(206, 138, 158, 0.75)',
    secondaryBtnText: '#58323D',
  },
  {
    id: 'autumn_maple',
    label: 'Autumn Maple',
    description: 'Warm amber & rust sunset with swaying crimson maple leaves',
    isDark: true,
    swatchGradient:
      'linear-gradient(135deg, #561E11 0%, #943A19 52%, #C96A24 100%)',
    cardBackground:
      'linear-gradient(155deg, rgba(84, 30, 17, 0.94) 0%, rgba(128, 49, 21, 0.93) 54%, rgba(164, 78, 28, 0.94) 100%)',
    borderColor: 'rgba(241, 184, 116, 0.45)',
    innerFrameBorderColor: 'rgba(248, 206, 144, 0.42)',
    shadowCss: '0 24px 56px -18px rgba(48, 14, 6, 0.58)',
    primaryTextColor: '#FFF7EC',
    secondaryTextColor: '#F2D5B8',
    accentColor: '#FFD599',
    primaryBtnBg: '#F6C67E',
    primaryBtnText: '#3E160C',
    secondaryBtnBg: 'rgba(255, 245, 232, 0.12)',
    secondaryBtnBorder: 'rgba(255, 216, 162, 0.35)',
    secondaryBtnText: '#FFF4E6',
  },
  {
    id: 'velvet_rose',
    label: 'Velvet Rose',
    description: 'Deep crimson-burgundy velvet with drifting rose petals',
    isDark: true,
    swatchGradient:
      'linear-gradient(135deg, #3B0917 0%, #6A142C 52%, #26050F 100%)',
    cardBackground:
      'linear-gradient(155deg, rgba(64, 11, 26, 0.95) 0%, rgba(98, 18, 41, 0.93) 54%, rgba(44, 7, 17, 0.95) 100%)',
    borderColor: 'rgba(235, 168, 184, 0.36)',
    innerFrameBorderColor: 'rgba(243, 183, 198, 0.38)',
    shadowCss: '0 24px 56px -18px rgba(18, 2, 7, 0.68)',
    primaryTextColor: '#FAF3EE',
    secondaryTextColor: '#E7C8D0',
    accentColor: '#F4B4C3',
    primaryBtnBg: '#E68FA3',
    primaryBtnText: '#280711',
    secondaryBtnBg: 'rgba(255, 240, 244, 0.1)',
    secondaryBtnBorder: 'rgba(244, 180, 195, 0.32)',
    secondaryBtnText: '#FAF3EE',
  },
  {
    id: 'starry_midnight',
    label: 'Starry Midnight',
    description: 'Deep indigo cosmos with golden stardust & shooting stars',
    isDark: true,
    swatchGradient:
      'linear-gradient(135deg, #0C1229 0%, #1C2854 55%, #080C1B 100%)',
    cardBackground:
      'linear-gradient(155deg, rgba(14, 19, 44, 0.94) 0%, rgba(25, 34, 74, 0.92) 52%, rgba(10, 14, 32, 0.95) 100%)',
    borderColor: 'rgba(232, 201, 136, 0.34)',
    innerFrameBorderColor: 'rgba(243, 207, 160, 0.38)',
    shadowCss: '0 24px 60px -18px rgba(4, 6, 18, 0.75)',
    primaryTextColor: '#FAF7F0',
    secondaryTextColor: '#CBD5E6',
    accentColor: '#F3CFA0',
    primaryBtnBg: '#F3CFA0',
    primaryBtnText: '#141A33',
    secondaryBtnBg: 'rgba(255, 255, 255, 0.1)',
    secondaryBtnBorder: 'rgba(243, 207, 160, 0.32)',
    secondaryBtnText: '#FAF7F0',
  },
  {
    id: 'candlelit_ivory',
    label: 'Candlelit Ivory',
    description: 'Warm cream linen with glowing golden bokeh light flakes',
    isDark: false,
    swatchGradient:
      'linear-gradient(135deg, #FFFDF8 0%, #F7EEDB 55%, #EBDCBC 100%)',
    cardBackground:
      'linear-gradient(155deg, rgba(255, 253, 248, 0.96) 0%, rgba(248, 239, 220, 0.94) 55%, rgba(238, 224, 196, 0.95) 100%)',
    borderColor: 'rgba(216, 195, 158, 0.85)',
    innerFrameBorderColor: 'rgba(201, 155, 83, 0.56)',
    shadowCss: '0 20px 44px -18px rgba(56, 44, 24, 0.18)',
    primaryTextColor: '#2C2627',
    secondaryTextColor: '#6E625B',
    accentColor: '#996D2A',
    primaryBtnBg: '#2C3B31',
    primaryBtnText: '#FAF7F0',
    secondaryBtnBg: '#FFFFFF',
    secondaryBtnBorder: '#D8C39E',
    secondaryBtnText: '#5C534E',
  },
] as const;

const VALID_FINALE_THEMES = new Set<string>(
  FINALE_BANNER_THEMES.map((t) => t.id)
);

export function normalizeFinaleBannerTheme(raw?: unknown): FinaleBannerThemeId {
  if (typeof raw === 'string' && VALID_FINALE_THEMES.has(raw)) {
    return raw as FinaleBannerThemeId;
  }
  return DEFAULT_FINALE_BANNER_THEME;
}

export function getFinaleBannerTheme(raw?: unknown): FinaleBannerThemeOption {
  const id = normalizeFinaleBannerTheme(raw);
  return (
    FINALE_BANNER_THEMES.find((t) => t.id === id) ?? FINALE_BANNER_THEMES[0]
  );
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
  backgroundTheme: FinaleBannerThemeId;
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
  backgroundTheme: DEFAULT_FINALE_BANNER_THEME,
};

export function normalizeGiftEndingConfig(
  raw?: Partial<GiftEndingConfig> | null
): GiftEndingConfig {
  const mascot = normalizePopupMascotKind(raw?.reflectionMascot);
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
    backgroundTheme: normalizeFinaleBannerTheme(raw?.backgroundTheme),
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
