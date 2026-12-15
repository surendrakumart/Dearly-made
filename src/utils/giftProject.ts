import { findGiftTemplateById, type Occasion, type TemplateId } from './templates';
import {
  createDefaultBouquetData,
  normalizeBouquetData,
  type BouquetChapterData,
} from './bouquet';
import {
  normalizeAmbientTrackId,
  type AmbientBgmTrackId,
} from './ambientChime';
import {
  createDefaultFinaleData,
  createDefaultMusicData,
  createDefaultPolaroidsData,
  normalizeFinaleData,
  normalizeMusicData,
  normalizePolaroidLayoutStyle,
  normalizePolaroidsData,
  resolveAmbientTrack,
  type FinaleChapterData,
  type MusicChapterData,
  type PolaroidsChapterData,
} from './chaptersMedia';
import {
  createDefaultDrawingData,
  normalizeDrawingData,
  type DrawingChapterData,
} from './drawing';
import {
  DEFAULT_REVEAL_FLOW,
  normalizeRevealFlow,
  reorderListItems,
  type GiftRevealFlow,
  type RevealPacing,
  type RevealTransition,
} from './revealFlow';
import {
  createDefaultBalloonsData,
  createDefaultLoveNotesData,
  normalizeBalloonsData,
  normalizeLoveNotesData,
  type BalloonsChapterData,
  type LoveNotesChapterData,
} from './interactiveSurprises';

import {
  DEFAULT_KEEPSAKE_BOX_CONFIG,
  normalizeKeepsakeBoxConfig,
  type KeepsakeBoxConfig,
} from './keepsakeBox';
import {
  createDefaultScratchCardData,
  normalizeScratchCardData,
  type ScratchCardChapterData,
} from './scratchMath';
import {
  DEFAULT_FLOWER_CURTAIN_THEME,
  DEFAULT_OPENING_EFFECT,
  normalizeFlowerCurtainTheme,
  normalizeOpeningEffect,
  type FlowerCurtainThemeId,
  type OpeningEffectId,
} from './openingEffects';
import {
  DEFAULT_GIFT_BACKGROUND,
  normalizeGiftBackgroundPreset,
  type GiftBackgroundPresetId,
} from './giftBackgrounds';
import {
  createDefaultOpenWhenData,
  normalizeOpenWhenData,
  type OpenWhenChapterData,
} from './openWhen';
import {
  DEFAULT_DIGICAM_COVER,
  DEFAULT_GIFT_ENDING,
  DEFAULT_OPENING_QUOTE,
  normalizeDigicamCoverConfig,
  normalizeGiftEndingConfig,
  normalizeOpeningQuoteConfig,
  type GiftEndingConfig,
  type OpeningQuoteConfig,
  type RetroDigicamCoverConfig,
} from './scrapbookStationery';
import {
  createDefaultMemoryUniverseConfig,
  normalizeMemoryUniverseConfig,
  type MemoryUniverseConfig,
} from './memoryUniverse';

export type {
  GiftRevealFlow,
  RevealPacing,
  RevealTransition,
  KeepsakeBoxConfig,
  ScratchCardChapterData,
  OpeningEffectId,
  FlowerCurtainThemeId,
  GiftBackgroundPresetId,
  OpenWhenChapterData,
  OpeningQuoteConfig,
  RetroDigicamCoverConfig,
  GiftEndingConfig,
  MemoryUniverseConfig,
};

export type OpeningMode = 'classic' | 'interactive' | 'cinematic';
export type OpeningVariant =
  | 'gift_box_3tap'
  | 'keepsake_book'
  | 'vintage_mailer'
  | 'embossed_seal';
export type GiftMood = 'sweet' | 'cozy' | 'playful' | 'dramatic';
export type GiftStatus = 'draft' | 'finalised' | 'published';
export type PasscodeLength = 4 | 6;

export const GIFT_EXPIRY_DAYS = 90;

export function isGiftFinalised(
  project?: Pick<GiftProject, 'status'> | null
): boolean {
  return project?.status === 'finalised' || project?.status === 'published';
}

export function computeGiftExpiryIso(
  fromIso: string = new Date().toISOString(),
  days: number = GIFT_EXPIRY_DAYS
): string {
  const baseMs = Date.parse(fromIso);
  const safeBaseMs = Number.isFinite(baseMs) ? baseMs : Date.now();
  return new Date(safeBaseMs + days * 24 * 60 * 60 * 1000).toISOString();
}

export function isGiftExpired(
  project?: Pick<GiftProject, 'expiresAt'> | null,
  nowMs: number = Date.now()
): boolean {
  if (!project?.expiresAt) return false;
  const expiresMs = Date.parse(project.expiresAt);
  if (!Number.isFinite(expiresMs)) return false;
  return expiresMs <= nowMs;
}

export function getDaysUntilGiftExpiry(
  project?: Pick<GiftProject, 'expiresAt'> | null,
  nowMs: number = Date.now()
): number | null {
  if (!project?.expiresAt) return null;
  const expiresMs = Date.parse(project.expiresAt);
  if (!Number.isFinite(expiresMs)) return null;
  const diffMs = expiresMs - nowMs;
  if (diffMs <= 0) return 0;
  return Math.ceil(diffMs / (24 * 60 * 60 * 1000));
}

export function formatGiftExpiryDate(iso?: string | null): string | null {
  if (!iso) return null;
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) return null;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(parsed));
}

export type ChapterType =
  | 'letter'
  | 'open_when'
  | 'bouquet'
  | 'drawing'
  | 'polaroids'
  | 'spotify_songs'
  | 'balloons'
  | 'love_notes'
  | 'scratch_card'
  | 'finale';

export type PaperStyleId =
  | 'classic-cream'
  | 'torn-vintage'
  | 'burnt-edge'
  | 'rose-gold'
  | 'watercolor-wash'
  | 'midnight'
  | 'kraft-card';

export type LetterFontId = 'caveat' | 'cormorant' | 'jakarta';

export type InkColorId =
  | 'espresso'
  | 'crimson'
  | 'teal'
  | 'gold-deep'
  | 'ivory'
  | 'warm-gold';

export type TextSizeId = 'sm' | 'md' | 'lg';

export type LetterBackgroundId = 'static' | 'petals' | 'sparkles';

export type LetterMode = 'classic' | 'typewriter' | 'open_when';

export interface LetterChapterData {
  recipientName: string;
  message: string;
  signature: string;
  paperStyle: PaperStyleId;
  font: LetterFontId;
  inkColor: InkColorId;
  textSize: TextSizeId;
  background: LetterBackgroundId;
  typewriter: boolean;
  ruledPaperTypewriter?: boolean;
  letterMode?: LetterMode;
  openWhen?: OpenWhenChapterData;
}

export function resolveLetterMode(
  data?: Partial<LetterChapterData> | null
): LetterMode {
  if (data?.letterMode === 'open_when') return 'open_when';
  if (data?.letterMode === 'typewriter' || Boolean(data?.ruledPaperTypewriter)) {
    return 'typewriter';
  }
  return 'classic';
}

export interface LetterGiftChapter {
  id: string;
  type: 'letter';
  data: LetterChapterData;
}

export interface BouquetGiftChapter {
  id: string;
  type: 'bouquet';
  data: BouquetChapterData;
}

export interface PolaroidsGiftChapter {
  id: string;
  type: 'polaroids';
  data: PolaroidsChapterData;
}

export interface MusicGiftChapter {
  id: string;
  type: 'spotify_songs';
  data: MusicChapterData;
}

export interface FinaleGiftChapter {
  id: string;
  type: 'finale';
  data: FinaleChapterData;
}

export interface DrawingGiftChapter {
  id: string;
  type: 'drawing';
  data: DrawingChapterData;
}

export interface BalloonsGiftChapter {
  id: string;
  type: 'balloons';
  data: BalloonsChapterData;
}

export interface LoveNotesGiftChapter {
  id: string;
  type: 'love_notes';
  data: LoveNotesChapterData;
}

export interface ScratchCardGiftChapter {
  id: string;
  type: 'scratch_card';
  data: ScratchCardChapterData;
}

export interface OpenWhenGiftChapter {
  id: string;
  type: 'open_when';
  data: OpenWhenChapterData;
}

export type GiftChapter =
  | LetterGiftChapter
  | OpenWhenGiftChapter
  | BouquetGiftChapter
  | PolaroidsGiftChapter
  | MusicGiftChapter
  | FinaleGiftChapter
  | DrawingGiftChapter
  | BalloonsGiftChapter
  | LoveNotesGiftChapter
  | ScratchCardGiftChapter;

export type LockVisualStyle = 'classic' | 'heart_keypad';
export type LockPlacement = 'before_open' | 'mid_gift';
export type PopupMascotKind = 'bear' | 'kitten' | 'bunny' | 'shiba';

export function normalizePopupMascotKind(raw: unknown): PopupMascotKind {
  if (raw === 'kitten' || raw === 'bunny' || raw === 'shiba') {
    return raw;
  }
  return 'bear';
}

export interface GiftLock {
  enabled: boolean;
  code: string;
  hint: string;
  length?: PasscodeLength;
  style?: LockVisualStyle;
  placement?: LockPlacement;
  photoUrl?: string;
}

export interface YesNoGateConfig {
  enabled: boolean;
  question: string;
  noReaction: string;
  mascot?: PopupMascotKind;
  customGifUrl?: string;
}

export interface GiftProject {
  id: string;
  title: string;
  occasion: Occasion;
  templateId: TemplateId | null;
  openingMode: OpeningMode;
  openingVariant: OpeningVariant;
  keepsakeBox?: KeepsakeBoxConfig;
  mood: GiftMood;
  ambientTrack?: AmbientBgmTrackId;
  backgroundPreset?: GiftBackgroundPresetId;
  openingEffect?: OpeningEffectId;
  curtainTheme?: FlowerCurtainThemeId;
  lock: GiftLock;
  yesNoGate?: YesNoGateConfig;
  revealFlow?: GiftRevealFlow;
  openingQuote?: OpeningQuoteConfig;
  digicamCover?: RetroDigicamCoverConfig;
  ending?: GiftEndingConfig;
  memoryUniverse?: MemoryUniverseConfig;
  teaserTitle: string;
  status: GiftStatus;
  finalisedAt?: string | null;
  expiresAt?: string | null;
  mediaPublicIds?: string[];
  viewCount?: number;
  firstOpenedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  chapters: GiftChapter[];
}

export interface StudioStepMeta {
  id: number;
  label: string;
  disabled?: boolean;
}

export interface ChapterTypeMeta {
  type: ChapterType;
  label: string;
  description: string;
  enabled: boolean;
}

export interface PaperStyleOption {
  id: PaperStyleId;
  label: string;
  isDark?: boolean;
  recommendedInk: InkColorId;
}

export interface OpeningVariantOption {
  id: OpeningVariant;
  mode: OpeningMode;
  label: string;
  shortLabel: string;
  gestureHint: string;
  description: string;
}

export interface MoodConfig {
  id: GiftMood;
  label: string;
  description: string;
  particleType: 'petals' | 'hearts' | 'sparkles';
  speedMultiplier: number;
  glowGradient: string;
  accentColor: string;
}

export const STUDIO_STEPS: StudioStepMeta[] = [
  { id: 1, label: 'Start' },
  { id: 2, label: 'Chapters' },
  { id: 3, label: 'Customize' },
  { id: 4, label: 'Opening Style' },
  { id: 5, label: 'Preview' },
  { id: 6, label: 'Publish', disabled: true },
];

export const CHAPTER_CATALOG: ChapterTypeMeta[] = [
  {
    type: 'letter',
    label: 'Letter',
    description: 'Handcrafted stationery note with custom paper, ink & typewriter reveal.',
    enabled: true,
  },
  {
    type: 'bouquet',
    label: 'Bouquet',
    description: 'Hand-tied botanical stems with a florist tag.',
    enabled: false,
  },
  {
    type: 'drawing',
    label: 'Drawing',
    description: 'Sketchbook doodles & hand-drawn keepsake cards.',
    enabled: false,
  },
  {
    type: 'polaroids',
    label: 'Polaroids',
    description: 'Flip-over photo snapshots with handwritten dates.',
    enabled: false,
  },
  {
    type: 'spotify_songs',
    label: 'Spotify Songs',
    description: 'Dedicated soundtrack & song notes.',
    enabled: false,
  },
  {
    type: 'balloons',
    label: 'Pop Balloons',
    description: 'Hidden message revealed one pop at a time.',
    enabled: true,
  },
  {
    type: 'love_notes',
    label: 'Little Notes',
    description: '3D flip cards of things you love about them.',
    enabled: true,
  },
  {
    type: 'finale',
    label: 'Finale',
    description: 'Confetti wish card & closing surprise.',
    enabled: false,
  },
];

export const PAPER_STYLES: PaperStyleOption[] = [
  { id: 'classic-cream', label: 'Classic Cream', recommendedInk: 'espresso' },
  { id: 'torn-vintage', label: 'Torn Vintage', recommendedInk: 'espresso' },
  { id: 'burnt-edge', label: 'Burnt Edge', recommendedInk: 'espresso' },
  { id: 'rose-gold', label: 'Rose Gold', recommendedInk: 'crimson' },
  { id: 'watercolor-wash', label: 'Watercolor Wash', recommendedInk: 'teal' },
  { id: 'midnight', label: 'Midnight', isDark: true, recommendedInk: 'ivory' },
  { id: 'kraft-card', label: 'Kraft Card', recommendedInk: 'espresso' },
];

export const LETTER_FONTS: { id: LetterFontId; label: string; sample: string }[] = [
  { id: 'caveat', label: 'Caveat', sample: 'Handwritten' },
  { id: 'cormorant', label: 'Cormorant Garamond', sample: 'Editorial' },
  { id: 'jakarta', label: 'Plus Jakarta Sans', sample: 'Modern Clean' },
];

export const INK_COLORS: { id: InkColorId; label: string; hex: string }[] = [
  { id: 'espresso', label: 'Espresso', hex: '#2C2627' },
  { id: 'crimson', label: 'Wax Crimson', hex: '#A63A50' },
  { id: 'teal', label: 'Deep Teal', hex: '#2B6F71' },
  { id: 'gold-deep', label: 'Antique Gold', hex: '#7A561E' },
  { id: 'ivory', label: 'Cream Ivory', hex: '#FFFDF8' },
  { id: 'warm-gold', label: 'Moonlight Gold', hex: '#E8C987' },
];

export const TEXT_SIZES: { id: TextSizeId; label: string }[] = [
  { id: 'sm', label: 'Small' },
  { id: 'md', label: 'Medium' },
  { id: 'lg', label: 'Large' },
];

export const LETTER_BACKGROUNDS: { id: LetterBackgroundId; label: string; hint: string }[] = [
  { id: 'static', label: 'Static', hint: 'Calm paper backdrop' },
  { id: 'petals', label: 'Floating Petals', hint: 'Drifting rose petals' },
  { id: 'sparkles', label: 'Sparkles', hint: 'Soft gold glints' },
];

export const OPENING_MODES: {
  id: OpeningMode;
  label: string;
  description: string;
  available: boolean;
}[] = [
  {
    id: 'classic',
    label: 'Tactile Keepsakes',
    description: 'Tap a shaking linen gift box 3 times or press and hold a sculpted wax seal.',
    available: true,
  },
  {
    id: 'interactive',
    label: 'Tear-Open Mailer',
    description: 'Rip all the way across a perforated kraft strip until it detaches and falls.',
    available: true,
  },
  {
    id: 'cinematic',
    label: '3D Cloth Book',
    description: 'Drag open a gold-foiled cloth hardcover book and turn 3D parchment pages.',
    available: true,
  },
];

export const OPENING_VARIANTS: OpeningVariantOption[] = [
  {
    id: 'gift_box_3tap',
    mode: 'classic',
    label: '3-Tap Surprise Box',
    shortLabel: '3-Tap Box',
    gestureHint: 'Tap 3 times to open',
    description: 'A textured linen gift box with satin cross-ribbon that shakes, glows, and pops open on the 3rd tap.',
  },
  {
    id: 'keepsake_book',
    mode: 'cinematic',
    label: 'Keepsake Book',
    shortLabel: 'Keepsake Book',
    gestureHint: 'Drag corner to turn',
    description: 'A cloth-bound hardcover stamped in gold foil with realistic 3D drag-to-turn pages.',
  },
  {
    id: 'vintage_mailer',
    mode: 'interactive',
    label: 'Tear-Open Mailer',
    shortLabel: 'Vintage Mailer',
    gestureHint: 'Tear 100% across',
    description: 'A kraft sleeve with an uneven jagged tear strip that detaches and falls away when fully ripped.',
  },
  {
    id: 'embossed_seal',
    mode: 'classic',
    label: 'Gold-Edge Wax Seal',
    shortLabel: 'Embossed Seal',
    gestureHint: 'Press & hold seal',
    description: 'Heavy cotton stationery with gold-foiled flaps and a sculpted molten crimson wax crest.',
  },
];

export const LEGACY_OPENING_VARIANT_MAP: Record<string, OpeningVariant> = {
  wax_seal: 'embossed_seal',
  wax_envelope: 'embossed_seal',
  ribbon_parcel: 'gift_box_3tap',
  gift_box: 'gift_box_3tap',
  scratch_card: 'vintage_mailer',
  floral_curtain: 'keepsake_book',
};

export const DEFAULT_YES_NO_GATE: YesNoGateConfig = {
  enabled: true,
  question: 'I made something special for you… will you open it?',
  noReaction: 'Wait—please say yes! I poured so much heart into this.',
  mascot: 'bear',
  customGifUrl: '',
};

export type OpeningGateStage = 'yesno' | 'locked' | 'opening';

/**
 * Strictly enforces the recipient opening order:
 * 1. Cute Reactive Yes/No Popup FIRST (before lock)
 * 2. Passcode Lock SECOND (only if enabled with a code)
 * 3. Curtain-Part Intro & Keepsake Opening THIRD
 */
export function resolveInitialOpeningStage(options: {
  hasPopup: boolean;
  hasPasscode: boolean;
}): OpeningGateStage {
  if (options.hasPopup) return 'yesno';
  if (options.hasPasscode) return 'locked';
  return 'opening';
}

export function resolveStageAfterPopup(hasPasscode: boolean): 'locked' | 'opening' {
  return hasPasscode ? 'locked' : 'opening';
}

export const GIFT_MOODS: MoodConfig[] = [
  {
    id: 'sweet',
    label: 'Romantic',
    description: 'Soft blush glow, gentle pace & drifting rose petals',
    particleType: 'petals',
    speedMultiplier: 1.12,
    glowGradient:
      'radial-gradient(ellipse at 50% 24%, rgba(230, 143, 163, 0.24) 0%, rgba(250, 244, 232, 0) 68%)',
    accentColor: '#E68FA3',
  },
  {
    id: 'cozy',
    label: 'Cozy',
    description: 'Warm amber glow, relaxed pace & sunlit petals',
    particleType: 'petals',
    speedMultiplier: 1.04,
    glowGradient:
      'radial-gradient(ellipse at 50% 24%, rgba(217, 166, 98, 0.24) 0%, rgba(230, 143, 163, 0.08) 44%, rgba(250, 244, 232, 0) 72%)',
    accentColor: '#C99B53',
  },
  {
    id: 'playful',
    label: 'Celebration',
    description: 'Lively pace, cheerful coral glow & drifting hearts',
    particleType: 'hearts',
    speedMultiplier: 0.82,
    glowGradient:
      'radial-gradient(ellipse at 50% 24%, rgba(244, 184, 197, 0.28) 0%, rgba(43, 111, 113, 0.08) 42%, rgba(250, 244, 232, 0) 70%)',
    accentColor: '#E68FA3',
  },
  {
    id: 'dramatic',
    label: 'Midnight',
    description: 'Deep midnight navy sky, warm gold glow & twinkling starlight',
    particleType: 'sparkles',
    speedMultiplier: 1.32,
    glowGradient:
      'radial-gradient(ellipse at 50% 18%, rgba(212, 185, 130, 0.22) 0%, rgba(56, 78, 128, 0.24) 44%, rgba(18, 26, 47, 0) 74%)',
    accentColor: '#D4B982',
  },
];

export function isDarkMood(mood: GiftMood): boolean {
  return mood === 'dramatic';
}

export function getDefaultTeaserForOpening(variant: OpeningVariant): string {
  switch (variant) {
    case 'gift_box_3tap':
      return 'A keepsake box made just for you';
    case 'keepsake_book':
      return 'A keepsake volume made just for you';
    case 'vintage_mailer':
      return 'A sealed parcel made just for you';
    case 'embossed_seal':
      return 'A wax-sealed note made just for you';
  }
}

export function resolveDisplayTeaser(
  project: Pick<GiftProject, 'teaserTitle' | 'title' | 'openingVariant'>
): string {
  const trimmed = project.teaserTitle.trim();
  const isLegacyEnvelopeCopy =
    trimmed.toLowerCase() === 'a little envelope made just for you';
  if (trimmed && !(project.openingVariant === 'gift_box_3tap' && isLegacyEnvelopeCopy)) {
    return trimmed;
  }
  if (project.openingVariant === 'gift_box_3tap') {
    return 'A keepsake box made just for you';
  }
  return project.title.trim() || getDefaultTeaserForOpening(project.openingVariant);
}

export const DRAFT_STORAGE_KEY = 'dearly_made_active_draft_v1';
export const GIFTS_STORAGE_KEY = 'dearly_made_gifts_v1';

let idCounter = 0;

function generateId(prefix: string): string {
  idCounter += 1;
  const stamp = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 6);
  return `${prefix}-${stamp}-${rand}-${idCounter}`;
}

export function getDefaultVariantForMode(mode: OpeningMode): OpeningVariant {
  switch (mode) {
    case 'classic':
      return 'gift_box_3tap';
    case 'interactive':
      return 'vintage_mailer';
    case 'cinematic':
      return 'keepsake_book';
  }
}

export function getModeForVariant(variant: OpeningVariant): OpeningMode {
  return (
    OPENING_VARIANTS.find((entry) => entry.id === variant)?.mode ?? 'classic'
  );
}

export function getOpeningVariantMeta(variant: OpeningVariant): OpeningVariantOption {
  return (
    OPENING_VARIANTS.find((entry) => entry.id === variant) ?? OPENING_VARIANTS[0]
  );
}

export function migrateOpeningVariant(
  rawVariant: unknown,
  fallbackMode: OpeningMode = 'classic'
): OpeningVariant {
  if (typeof rawVariant === 'string') {
    const valid = OPENING_VARIANTS.find((v) => v.id === rawVariant);
    if (valid) return valid.id;
    const mapped = LEGACY_OPENING_VARIANT_MAP[rawVariant];
    if (mapped) return mapped;
  }
  return getDefaultVariantForMode(fallbackMode);
}

export function getVariantsForMode(mode: OpeningMode): OpeningVariantOption[] {
  return OPENING_VARIANTS.filter((variant) => variant.mode === mode);
}

export function getMoodConfig(mood: GiftMood): MoodConfig {
  return GIFT_MOODS.find((item) => item.id === mood) ?? GIFT_MOODS[0];
}

export function sanitizePasscodeInput(raw: string, length: PasscodeLength = 4): string {
  return raw.replace(/\D/g, '').slice(0, length);
}

export function isPasscodeComplete(code: string, length: PasscodeLength = 4): boolean {
  const digits = sanitizePasscodeInput(code, length);
  return digits.length === length;
}

export function resolvePasscodeLength(lock?: GiftLock): PasscodeLength {
  if (lock?.length === 6) return 6;
  if (lock?.length === 4) return 4;
  if (lock?.code && lock.code.replace(/\D/g, '').length > 4) return 6;
  return 4;
}

export function createDefaultLetterData(
  overrides: Partial<LetterChapterData> = {}
): LetterChapterData {
  return {
    recipientName: 'My Dearest',
    message:
      'I wanted to send you a small keepsake you can open whenever you need a reminder of how much you mean to me.\n\nThank you for every quiet laugh, warm memory, and ordinary day you make brighter.',
    signature: 'With all my love',
    paperStyle: 'classic-cream',
    font: 'cormorant',
    inkColor: 'espresso',
    textSize: 'md',
    background: 'petals',
    typewriter: false,
    ...overrides,
  };
}

export function createLetterChapter(
  overrides: Partial<LetterChapterData> = {}
): LetterGiftChapter {
  return {
    id: generateId('ch'),
    type: 'letter',
    data: createDefaultLetterData(overrides),
  };
}

export function createBouquetChapter(
  overrides: Partial<BouquetChapterData> = {}
): BouquetGiftChapter {
  return {
    id: generateId('ch-bouquet'),
    type: 'bouquet',
    data: createDefaultBouquetData(overrides),
  };
}

export function createPolaroidsChapter(
  overrides: Partial<PolaroidsChapterData> = {}
): PolaroidsGiftChapter {
  return {
    id: generateId('ch-polaroids'),
    type: 'polaroids',
    data: createDefaultPolaroidsData(overrides),
  };
}

export function createMusicChapter(
  overrides: Partial<MusicChapterData> = {}
): MusicGiftChapter {
  return {
    id: generateId('ch-music'),
    type: 'spotify_songs',
    data: createDefaultMusicData(overrides),
  };
}

export function createFinaleChapter(
  overrides: Partial<FinaleChapterData> = {}
): FinaleGiftChapter {
  return {
    id: generateId('ch-finale'),
    type: 'finale',
    data: createDefaultFinaleData(overrides),
  };
}

export function createDrawingChapter(
  overrides: Partial<DrawingChapterData> = {}
): DrawingGiftChapter {
  return {
    id: generateId('ch-drawing'),
    type: 'drawing',
    data: createDefaultDrawingData(overrides),
  };
}

export function createBalloonsChapter(
  overrides: Partial<BalloonsChapterData> = {}
): BalloonsGiftChapter {
  return {
    id: generateId('ch-balloons'),
    type: 'balloons',
    data: createDefaultBalloonsData(overrides),
  };
}

export function createLoveNotesChapter(
  overrides: Partial<LoveNotesChapterData> = {}
): LoveNotesGiftChapter {
  return {
    id: generateId('ch-notes'),
    type: 'love_notes',
    data: createDefaultLoveNotesData(overrides),
  };
}

export function createScratchCardChapter(
  overrides: Partial<ScratchCardChapterData> = {}
): ScratchCardGiftChapter {
  return {
    id: generateId('ch-scratch'),
    type: 'scratch_card',
    data: createDefaultScratchCardData(overrides),
  };
}

export function createOpenWhenChapter(
  overrides: Partial<OpenWhenChapterData> = {}
): OpenWhenGiftChapter {
  return {
    id: generateId('ch-open-when'),
    type: 'open_when',
    data: createDefaultOpenWhenData(overrides),
  };
}

export function createProjectFromScratch(): GiftProject {
  const now = new Date().toISOString();
  return {
    id: generateId('gift'),
    title: 'My Handmade Gift',
    occasion: 'Love',
    templateId: null,
    openingMode: 'classic',
    openingVariant: 'gift_box_3tap',
    keepsakeBox: { ...DEFAULT_KEEPSAKE_BOX_CONFIG },
    mood: 'sweet',
    backgroundPreset: DEFAULT_GIFT_BACKGROUND,
    openingEffect: DEFAULT_OPENING_EFFECT,
    curtainTheme: DEFAULT_FLOWER_CURTAIN_THEME,
    lock: {
      enabled: false,
      code: '',
      hint: '',
      length: 4,
      style: 'classic',
      placement: 'before_open',
      photoUrl: '',
    },
    yesNoGate: { ...DEFAULT_YES_NO_GATE },
    revealFlow: { ...DEFAULT_REVEAL_FLOW },
    openingQuote: { ...DEFAULT_OPENING_QUOTE },
    digicamCover: { ...DEFAULT_DIGICAM_COVER },
    ending: { ...DEFAULT_GIFT_ENDING },
    memoryUniverse: createDefaultMemoryUniverseConfig(),
    teaserTitle: 'A keepsake box made just for you',
    status: 'draft',
    createdAt: now,
    updatedAt: now,
    chapters: [createLetterChapter()],
  };
}

const TEMPLATE_PRESETS: Record<
  TemplateId,
  {
    title: string;
    teaserTitle: string;
    occasion: Occasion;
    mood: GiftMood;
    openingMode?: OpeningMode;
    openingVariant?: OpeningVariant;
    letter: Partial<LetterChapterData>;
  }
> = {
  'letter-classic': {
    title: 'Classic Wax-Sealed Letter',
    teaserTitle: 'A sealed letter waiting for you',
    occasion: 'Love',
    mood: 'sweet',
    openingMode: 'classic',
    openingVariant: 'embossed_seal',
    letter: {
      recipientName: 'My Favorite Person',
      message:
        'Some feelings deserve cotton paper and a proper wax seal.\n\nHere is a quiet note to say how deeply grateful I am to share this season of life with you.',
      signature: 'Always yours',
      paperStyle: 'classic-cream',
      font: 'cormorant',
      inkColor: 'espresso',
      textSize: 'md',
      background: 'petals',
      typewriter: false,
    },
  },
  'letter-vintage': {
    title: 'Heirloom Vintage Epistle',
    teaserTitle: 'An heirloom note from my desk',
    occasion: 'Anniversary',
    mood: 'dramatic',
    openingMode: 'interactive',
    openingVariant: 'vintage_mailer',
    letter: {
      recipientName: 'Dearest Friend',
      message:
        'If I could bottle every golden afternoon we have spent together, I would tie it with twine and keep it on my desk forever.\n\nUntil we meet again, keep this note close.',
      signature: 'Fondly, forever',
      paperStyle: 'torn-vintage',
      font: 'caveat',
      inkColor: 'espresso',
      textSize: 'lg',
      background: 'static',
      typewriter: false,
    },
  },
  'letter-midnight': {
    title: 'Midnight Ink & Gold Note',
    teaserTitle: 'Open under quiet starlight',
    occasion: 'Love',
    mood: 'dramatic',
    openingMode: 'classic',
    openingVariant: 'embossed_seal',
    letter: {
      recipientName: 'Under the Same Stars',
      message:
        'Even when the day grows late and quiet, you are the warmest thought on my mind.\n\nNo matter the distance, we are always looking up at the same night sky.',
      signature: 'Written at midnight',
      paperStyle: 'midnight',
      font: 'cormorant',
      inkColor: 'warm-gold',
      textSize: 'md',
      background: 'sparkles',
      typewriter: true,
    },
  },
  'flowers-quick-florist': {
    title: 'Quick Florist Bouquet Note',
    teaserTitle: 'Fresh petals & a note for you',
    occasion: 'Thank You',
    mood: 'sweet',
    openingMode: 'classic',
    openingVariant: 'gift_box_3tap',
    letter: {
      recipientName: 'For You Today',
      message:
        'I picked these blooms just to brighten your corner of the world.\n\nThank you for your kindness, your warmth, and the gentle way you show up every single time.',
      signature: 'Warmest blooms',
      paperStyle: 'watercolor-wash',
      font: 'caveat',
      inkColor: 'teal',
      textSize: 'lg',
      background: 'petals',
      typewriter: false,
    },
  },
  'allinone-love-story': {
    title: 'Our Love Story Keepsake',
    teaserTitle: 'Chapter One: Our Love Story',
    occasion: 'Anniversary',
    mood: 'sweet',
    openingMode: 'cinematic',
    openingVariant: 'keepsake_book',
    letter: {
      recipientName: 'My Whole Heart',
      message:
        'Every chapter with you has been my favorite one yet.\n\nFrom the tiny inside jokes to the big leaps of faith, thank you for building a story I never want to put down.',
      signature: 'Here is to every next chapter',
      paperStyle: 'rose-gold',
      font: 'cormorant',
      inkColor: 'crimson',
      textSize: 'md',
      background: 'petals',
      typewriter: false,
    },
  },
  'allinone-birthday-story': {
    title: 'Birthday Story Unwrap',
    teaserTitle: 'Happy Birthday — tap the gift box!',
    occasion: 'Birthday',
    mood: 'playful',
    openingMode: 'classic',
    openingVariant: 'gift_box_3tap',
    letter: {
      recipientName: 'Birthday Star',
      message:
        'Wishing you a year overflowing with soft mornings, spontaneous adventures, and reasons to smile out loud.\n\nClose your eyes, make your biggest wish, and know how loved you are.',
      signature: 'Cheering you on always',
      paperStyle: 'kraft-card',
      font: 'jakarta',
      inkColor: 'espresso',
      textSize: 'md',
      background: 'sparkles',
      typewriter: true,
    },
  },
};

export function createProjectFromTemplate(templateId: TemplateId): GiftProject {
  const preset = TEMPLATE_PRESETS[templateId];
  const meta = findGiftTemplateById(templateId);
  const now = new Date().toISOString();
  const variant = preset?.openingVariant ?? 'gift_box_3tap';
  const mode = preset?.openingMode ?? getModeForVariant(variant);

  return {
    id: generateId('gift'),
    title: preset?.title ?? meta?.title ?? 'My Handmade Gift',
    occasion: preset?.occasion ?? meta?.occasions[0] ?? 'Love',
    templateId,
    openingMode: mode,
    openingVariant: variant,
    mood: preset?.mood ?? 'sweet',
    backgroundPreset: normalizeGiftBackgroundPreset(undefined, preset?.mood),
    openingEffect: DEFAULT_OPENING_EFFECT,
    curtainTheme: DEFAULT_FLOWER_CURTAIN_THEME,
    lock: {
      enabled: false,
      code: '',
      hint: '',
      length: 4,
      style: 'classic',
      photoUrl: '',
    },
    yesNoGate: { ...DEFAULT_YES_NO_GATE },
    revealFlow: { ...DEFAULT_REVEAL_FLOW },
    teaserTitle: preset?.teaserTitle ?? 'Made with love, just for you',
    status: 'draft',
    createdAt: now,
    updatedAt: now,
    chapters: [createLetterChapter(preset?.letter)],
  };
}

export function addChapterToProject(
  project: GiftProject,
  type: ChapterType
): GiftProject {
  if (type !== 'letter') {
    return project;
  }

  const nextChapter = createLetterChapter({
    recipientName: `Chapter ${project.chapters.length + 1}`,
    message: 'Write the next part of your keepsake here...',
  });

  return {
    ...project,
    updatedAt: new Date().toISOString(),
    chapters: [...project.chapters, nextChapter],
  };
}

export function removeChapterFromProject(
  project: GiftProject,
  chapterId: string
): GiftProject {
  return {
    ...project,
    updatedAt: new Date().toISOString(),
    chapters: project.chapters.filter((ch) => ch.id !== chapterId),
  };
}

export function isMemoryUniversePolaroidsChapter(
  chapter: Pick<GiftChapter, 'type'> & { data?: unknown }
): chapter is PolaroidsGiftChapter {
  if (chapter.type !== 'polaroids' || !chapter.data || typeof chapter.data !== 'object') {
    return false;
  }
  const raw = chapter.data as Partial<PolaroidsChapterData>;
  return normalizePolaroidLayoutStyle(raw.layoutStyle) === 'memory_universe';
}

export function hasActiveMemoryUniverse(
  project: Pick<GiftProject, 'chapters'>
): boolean {
  return project.chapters.some(
    (ch) => isMemoryUniversePolaroidsChapter(ch) && ch.data.photos.length > 0
  );
}

export function enforceLockedLastUniverseChapters(
  chapters: GiftChapter[]
): GiftChapter[] {
  const universeChapters = chapters.filter((ch) =>
    isMemoryUniversePolaroidsChapter(ch)
  );
  if (universeChapters.length === 0) return chapters;

  const otherNonFinale = chapters.filter(
    (ch) => ch.type !== 'finale' && !isMemoryUniversePolaroidsChapter(ch)
  );
  const finaleChapters = chapters.filter((ch) => ch.type === 'finale');
  const next = [...otherNonFinale, ...universeChapters, ...finaleChapters];
  const unchanged =
    next.length === chapters.length &&
    next.every((ch, idx) => ch.id === chapters[idx]?.id);
  return unchanged ? chapters : next;
}

export function partitionChaptersWithUniverse(chapters: GiftChapter[]): {
  regularChapters: GiftChapter[];
  finaleChapters: GiftChapter[];
  universeChapter: PolaroidsGiftChapter | null;
} {
  let universeChapter: PolaroidsGiftChapter | null = null;
  const regularChapters: GiftChapter[] = [];
  const finaleChapters: GiftChapter[] = [];

  for (const ch of chapters) {
    if (ch.type === 'finale') {
      finaleChapters.push(ch);
    } else if (
      isMemoryUniversePolaroidsChapter(ch) &&
      ch.data.photos.length > 0
    ) {
      universeChapter = ch;
    } else {
      regularChapters.push(ch);
    }
  }

  return { regularChapters, finaleChapters, universeChapter };
}

export function moveChapterInProject(
  project: GiftProject,
  chapterId: string,
  direction: 'up' | 'down'
): GiftProject {
  const index = project.chapters.findIndex((ch) => ch.id === chapterId);
  if (index === -1) return project;
  if (isMemoryUniversePolaroidsChapter(project.chapters[index])) {
    return project;
  }

  const targetIndex = direction === 'up' ? index - 1 : index + 1;
  if (targetIndex < 0 || targetIndex >= project.chapters.length) {
    return project;
  }

  const nextChapters = [...project.chapters];
  const [moved] = nextChapters.splice(index, 1);
  nextChapters.splice(targetIndex, 0, moved);
  const enforced = enforceLockedLastUniverseChapters(nextChapters);
  if (enforced.every((ch, idx) => ch.id === project.chapters[idx]?.id)) {
    return project;
  }

  return {
    ...project,
    updatedAt: new Date().toISOString(),
    chapters: enforced,
  };
}

export function updateLetterChapterInProject(
  project: GiftProject,
  chapterId: string,
  patch: Partial<LetterChapterData>
): GiftProject {
  return {
    ...project,
    updatedAt: new Date().toISOString(),
    chapters: project.chapters.map((ch) =>
      ch.id === chapterId && ch.type === 'letter'
        ? { ...ch, data: { ...ch.data, ...patch } }
        : ch
    ),
  };
}

export function updateBouquetChapterInProject(
  project: GiftProject,
  chapterId: string,
  updater: (prev: BouquetChapterData) => BouquetChapterData
): GiftProject {
  return {
    ...project,
    updatedAt: new Date().toISOString(),
    chapters: project.chapters.map((ch) =>
      ch.id === chapterId && ch.type === 'bouquet'
        ? { ...ch, data: updater(normalizeBouquetData(ch.data)) }
        : ch
    ),
  };
}

export function updatePolaroidsChapterInProject(
  project: GiftProject,
  chapterId: string,
  updater: (prev: PolaroidsChapterData) => PolaroidsChapterData
): GiftProject {
  const updatedChapters: GiftChapter[] = project.chapters.map((ch): GiftChapter => {
    if (ch.id !== chapterId || ch.type !== 'polaroids') return ch;
    const nextData = normalizePolaroidsData(updater(normalizePolaroidsData(ch.data)));
    if (nextData.layoutStyle === 'memory_universe' && nextData.photos.length === 0) {
      return {
        ...ch,
        data: { ...nextData, layoutStyle: 'scrapbook' as const },
      };
    }
    return { ...ch, data: nextData };
  });

  return {
    ...project,
    updatedAt: new Date().toISOString(),
    chapters: enforceLockedLastUniverseChapters(updatedChapters),
  };
}

export function updateMusicChapterInProject(
  project: GiftProject,
  chapterId: string,
  updater: (prev: MusicChapterData) => MusicChapterData
): GiftProject {
  return {
    ...project,
    updatedAt: new Date().toISOString(),
    chapters: project.chapters.map((ch) =>
      ch.id === chapterId && ch.type === 'spotify_songs'
        ? { ...ch, data: updater(normalizeMusicData(ch.data)) }
        : ch
    ),
  };
}

export function updateFinaleChapterInProject(
  project: GiftProject,
  chapterId: string,
  updater: (prev: FinaleChapterData) => FinaleChapterData
): GiftProject {
  return {
    ...project,
    updatedAt: new Date().toISOString(),
    chapters: project.chapters.map((ch) =>
      ch.id === chapterId && ch.type === 'finale'
        ? { ...ch, data: updater(normalizeFinaleData(ch.data)) }
        : ch
    ),
  };
}

export function updateDrawingChapterInProject(
  project: GiftProject,
  chapterId: string,
  updater: (prev: DrawingChapterData) => DrawingChapterData
): GiftProject {
  return {
    ...project,
    updatedAt: new Date().toISOString(),
    chapters: project.chapters.map((ch) =>
      ch.id === chapterId && ch.type === 'drawing'
        ? { ...ch, data: updater(normalizeDrawingData(ch.data)) }
        : ch
    ),
  };
}

export function updateBalloonsChapterInProject(
  project: GiftProject,
  chapterId: string,
  updater: (prev: BalloonsChapterData) => BalloonsChapterData
): GiftProject {
  return {
    ...project,
    updatedAt: new Date().toISOString(),
    chapters: project.chapters.map((ch) =>
      ch.id === chapterId && ch.type === 'balloons'
        ? { ...ch, data: updater(normalizeBalloonsData(ch.data)) }
        : ch
    ),
  };
}

export function updateLoveNotesChapterInProject(
  project: GiftProject,
  chapterId: string,
  updater: (prev: LoveNotesChapterData) => LoveNotesChapterData
): GiftProject {
  return {
    ...project,
    updatedAt: new Date().toISOString(),
    chapters: project.chapters.map((ch) =>
      ch.id === chapterId && ch.type === 'love_notes'
        ? { ...ch, data: updater(normalizeLoveNotesData(ch.data)) }
        : ch
    ),
  };
}

export function updateScratchCardChapterInProject(
  project: GiftProject,
  chapterId: string,
  updater: (prev: ScratchCardChapterData) => ScratchCardChapterData
): GiftProject {
  return {
    ...project,
    updatedAt: new Date().toISOString(),
    chapters: project.chapters.map((ch) =>
      ch.id === chapterId && ch.type === 'scratch_card'
        ? { ...ch, data: normalizeScratchCardData(updater(normalizeScratchCardData(ch.data))) }
        : ch
    ),
  };
}

export function updateOpenWhenChapterInProject(
  project: GiftProject,
  chapterId: string,
  updater: (prev: OpenWhenChapterData) => OpenWhenChapterData
): GiftProject {
  return {
    ...project,
    updatedAt: new Date().toISOString(),
    chapters: project.chapters.map((ch) =>
      ch.id === chapterId && ch.type === 'open_when'
        ? { ...ch, data: normalizeOpenWhenData(updater(normalizeOpenWhenData(ch.data))) }
        : ch
    ),
  };
}

export function updateOpeningEffectInProject(
  project: GiftProject,
  openingEffect: OpeningEffectId
): GiftProject {
  return {
    ...project,
    updatedAt: new Date().toISOString(),
    openingEffect: normalizeOpeningEffect(openingEffect),
  };
}

export function updateFlowerCurtainThemeInProject(
  project: GiftProject,
  curtainTheme: FlowerCurtainThemeId
): GiftProject {
  return {
    ...project,
    updatedAt: new Date().toISOString(),
    curtainTheme: normalizeFlowerCurtainTheme(curtainTheme),
  };
}

export function updateBackgroundPresetInProject(
  project: GiftProject,
  backgroundPreset: GiftBackgroundPresetId
): GiftProject {
  return {
    ...project,
    updatedAt: new Date().toISOString(),
    backgroundPreset: normalizeGiftBackgroundPreset(backgroundPreset),
  };
}

export function resolveProjectAmbientTrack(
  project: Pick<GiftProject, 'ambientTrack' | 'chapters'>
): AmbientBgmTrackId {
  if (project.ambientTrack !== undefined) {
    return normalizeAmbientTrackId(project.ambientTrack, false);
  }
  const musicChapter = project.chapters.find(
    (ch): ch is MusicGiftChapter => ch.type === 'spotify_songs'
  );
  return resolveAmbientTrack(musicChapter?.data);
}

export function updateAmbientTrackInProject(
  project: GiftProject,
  trackId: AmbientBgmTrackId
): GiftProject {
  const normalized = normalizeAmbientTrackId(trackId, false);
  return {
    ...project,
    updatedAt: new Date().toISOString(),
    ambientTrack: normalized,
    chapters: project.chapters.map((ch) =>
      ch.type === 'spotify_songs'
        ? {
            ...ch,
            data: {
              ...normalizeMusicData(ch.data),
              ambientTrack: normalized,
              ambientEnabled: normalized !== 'none',
            },
          }
        : ch
    ),
  };
}

export function reorderChaptersInProject(
  project: GiftProject,
  fromIndex: number,
  toIndex: number
): GiftProject {
  if (
    project.chapters[fromIndex] &&
    isMemoryUniversePolaroidsChapter(project.chapters[fromIndex])
  ) {
    return project;
  }
  const reordered = reorderListItems(project.chapters, fromIndex, toIndex);
  if (reordered === project.chapters) return project;
  const enforced = enforceLockedLastUniverseChapters(reordered);
  if (enforced.every((ch, idx) => ch.id === project.chapters[idx]?.id)) {
    return project;
  }
  return {
    ...project,
    updatedAt: new Date().toISOString(),
    chapters: enforced,
  };
}

export function updateRevealFlowInProject(
  project: GiftProject,
  patch: Partial<GiftRevealFlow>
): GiftProject {
  return {
    ...project,
    updatedAt: new Date().toISOString(),
    revealFlow: normalizeRevealFlow({
      ...normalizeRevealFlow(project.revealFlow),
      ...patch,
    }),
  };
}

export function updateYesNoGateInProject(
  project: GiftProject,
  patch: Partial<YesNoGateConfig>
): GiftProject {
  const prevGate: YesNoGateConfig = {
    ...DEFAULT_YES_NO_GATE,
    ...project.yesNoGate,
  };
  return {
    ...project,
    updatedAt: new Date().toISOString(),
    yesNoGate: {
      ...prevGate,
      ...patch,
    },
  };
}

export function updateKeepsakeBoxInProject(
  project: GiftProject,
  patch: Partial<KeepsakeBoxConfig>
): GiftProject {
  return {
    ...project,
    updatedAt: new Date().toISOString(),
    keepsakeBox: normalizeKeepsakeBoxConfig({
      ...normalizeKeepsakeBoxConfig(project.keepsakeBox),
      ...patch,
    }),
  };
}

export function updateOpeningQuoteInProject(
  project: GiftProject,
  patch: Partial<OpeningQuoteConfig>
): GiftProject {
  return {
    ...project,
    updatedAt: new Date().toISOString(),
    openingQuote: normalizeOpeningQuoteConfig({
      ...normalizeOpeningQuoteConfig(project.openingQuote),
      ...patch,
    }),
  };
}

export function updateDigicamCoverInProject(
  project: GiftProject,
  patch: Partial<RetroDigicamCoverConfig>
): GiftProject {
  return {
    ...project,
    updatedAt: new Date().toISOString(),
    digicamCover: normalizeDigicamCoverConfig({
      ...normalizeDigicamCoverConfig(project.digicamCover),
      ...patch,
    }),
  };
}

export function updateGiftEndingInProject(
  project: GiftProject,
  patch: Partial<GiftEndingConfig>
): GiftProject {
  return {
    ...project,
    updatedAt: new Date().toISOString(),
    ending: normalizeGiftEndingConfig({
      ...normalizeGiftEndingConfig(project.ending),
      ...patch,
    }),
  };
}

export function updateMemoryUniverseInProject(
  project: GiftProject,
  updater:
    | Partial<MemoryUniverseConfig>
    | ((prev: MemoryUniverseConfig) => MemoryUniverseConfig)
): GiftProject {
  const current = normalizeMemoryUniverseConfig(project.memoryUniverse);
  const next =
    typeof updater === 'function'
      ? updater(current)
      : { ...current, ...updater };
  return {
    ...project,
    updatedAt: new Date().toISOString(),
    memoryUniverse: normalizeMemoryUniverseConfig(next),
  };
}

export function normalizeGiftProject(raw: GiftProject): GiftProject {
  const validModes: OpeningMode[] = ['classic', 'interactive', 'cinematic'];
  const fallbackMode: OpeningMode = validModes.includes(raw.openingMode)
    ? raw.openingMode
    : 'classic';

  const openingVariant = migrateOpeningVariant(raw.openingVariant, fallbackMode);
  const openingMode = getModeForVariant(openingVariant);

  const lockLength = resolvePasscodeLength(raw.lock);
  const lockStyle: LockVisualStyle =
    raw.lock?.style === 'heart_keypad' ? 'heart_keypad' : 'classic';
  const lockPlacement: LockPlacement =
    raw.lock?.placement === 'mid_gift' ? 'mid_gift' : 'before_open';
  const lock: GiftLock = {
    enabled: Boolean(raw.lock?.enabled),
    code: raw.lock?.code ?? '',
    hint: raw.lock?.hint ?? '',
    length: lockLength,
    style: lockStyle,
    placement: lockPlacement,
    photoUrl: typeof raw.lock?.photoUrl === 'string' ? raw.lock.photoUrl : '',
  };

  const mascot = normalizePopupMascotKind(raw.yesNoGate?.mascot);
  const yesNoGate: YesNoGateConfig = {
    enabled:
      typeof raw.yesNoGate?.enabled === 'boolean'
        ? raw.yesNoGate.enabled
        : DEFAULT_YES_NO_GATE.enabled,
    question:
      typeof raw.yesNoGate?.question === 'string'
        ? raw.yesNoGate.question
        : DEFAULT_YES_NO_GATE.question,
    noReaction:
      typeof raw.yesNoGate?.noReaction === 'string'
        ? raw.yesNoGate.noReaction
        : DEFAULT_YES_NO_GATE.noReaction,
    mascot,
    customGifUrl:
      typeof raw.yesNoGate?.customGifUrl === 'string'
        ? raw.yesNoGate.customGifUrl
        : '',
  };

  const wasLegacyMemoryUniverse =
    (raw.revealFlow as { pacing?: string } | undefined)?.pacing === 'memory_universe';
  const revealFlow = normalizeRevealFlow(raw.revealFlow);

  const normalizedChapters: GiftChapter[] = Array.isArray(raw.chapters)
    ? raw.chapters.map((ch) => {
        if (ch.type === 'letter') {
          const mode = resolveLetterMode(ch.data);
          return {
            id: ch.id,
            type: 'letter',
            data: {
              ...ch.data,
              message:
                typeof ch.data?.message === 'string' ? ch.data.message : '',
              letterMode: mode,
              ruledPaperTypewriter:
                mode === 'typewriter' || Boolean(ch.data?.ruledPaperTypewriter),
              ...(ch.data?.openWhen
                ? { openWhen: normalizeOpenWhenData(ch.data.openWhen) }
                : {}),
            },
          };
        }
        if (ch.type === 'bouquet') {
          return {
            id: ch.id,
            type: 'bouquet',
            data: normalizeBouquetData(ch.data),
          };
        }
        if (ch.type === 'polaroids') {
          const pol = normalizePolaroidsData(ch.data);
          if (wasLegacyMemoryUniverse && pol.photos.length > 0) {
            return {
              id: ch.id,
              type: 'polaroids',
              data: { ...pol, layoutStyle: 'memory_universe' },
            };
          }
          return {
            id: ch.id,
            type: 'polaroids',
            data: pol,
          };
        }
        if (ch.type === 'spotify_songs') {
          return {
            id: ch.id,
            type: 'spotify_songs',
            data: normalizeMusicData(ch.data),
          };
        }
        if (ch.type === 'finale') {
          return {
            id: ch.id,
            type: 'finale',
            data: normalizeFinaleData(ch.data),
          };
        }
        if (ch.type === 'drawing') {
          return {
            id: ch.id,
            type: 'drawing',
            data: normalizeDrawingData(ch.data),
          };
        }
        if (ch.type === 'balloons') {
          return {
            id: ch.id,
            type: 'balloons',
            data: normalizeBalloonsData(ch.data),
          };
        }
        if (ch.type === 'love_notes') {
          return {
            id: ch.id,
            type: 'love_notes',
            data: normalizeLoveNotesData(ch.data),
          };
        }
        if (ch.type === 'scratch_card') {
          return {
            id: ch.id,
            type: 'scratch_card',
            data: normalizeScratchCardData(ch.data),
          };
        }
        if (ch.type === 'open_when') {
          return {
            id: ch.id,
            type: 'open_when',
            data: normalizeOpenWhenData(ch.data),
          };
        }
        return ch;
      })
    : [];

  const finalChapters = enforceLockedLastUniverseChapters(normalizedChapters);

  const normalizedAmbientTrack =
    raw.ambientTrack !== undefined
      ? normalizeAmbientTrackId(raw.ambientTrack, false)
      : undefined;

  const normalizedStatus: GiftStatus =
    raw.status === 'finalised' || raw.status === 'published'
      ? raw.status
      : 'draft';

  const normalizedFinalisedAt =
    typeof raw.finalisedAt === 'string' && raw.finalisedAt.trim().length > 0
      ? raw.finalisedAt.trim()
      : null;

  const normalizedExpiresAt =
    typeof raw.expiresAt === 'string' && raw.expiresAt.trim().length > 0
      ? raw.expiresAt.trim()
      : null;

  const normalizedMediaPublicIds = Array.isArray(raw.mediaPublicIds)
    ? Array.from(
        new Set(
          raw.mediaPublicIds
            .filter((id): id is string => typeof id === 'string')
            .map((id) => id.trim())
            .filter((id) => id.length > 0)
        )
      )
    : undefined;

  const normalizedViewCount =
    typeof raw.viewCount === 'number' &&
    Number.isFinite(raw.viewCount) &&
    raw.viewCount >= 0
      ? Math.floor(raw.viewCount)
      : undefined;

  const normalizedFirstOpenedAt =
    typeof raw.firstOpenedAt === 'string' && raw.firstOpenedAt.trim().length > 0
      ? raw.firstOpenedAt.trim()
      : null;

  return {
    ...raw,
    status: normalizedStatus,
    ...(normalizedFinalisedAt !== null ? { finalisedAt: normalizedFinalisedAt } : {}),
    ...(normalizedExpiresAt !== null ? { expiresAt: normalizedExpiresAt } : {}),
    ...(normalizedMediaPublicIds !== undefined
      ? { mediaPublicIds: normalizedMediaPublicIds }
      : {}),
    ...(normalizedViewCount !== undefined
      ? { viewCount: normalizedViewCount }
      : {}),
    ...(normalizedFirstOpenedAt !== null
      ? { firstOpenedAt: normalizedFirstOpenedAt }
      : {}),
    openingMode,
    openingVariant,
    keepsakeBox: normalizeKeepsakeBoxConfig(raw.keepsakeBox),
    ...(normalizedAmbientTrack !== undefined
      ? { ambientTrack: normalizedAmbientTrack }
      : {}),
    backgroundPreset: normalizeGiftBackgroundPreset(
      raw.backgroundPreset,
      raw.mood
    ),
    openingEffect: normalizeOpeningEffect(raw.openingEffect),
    curtainTheme: normalizeFlowerCurtainTheme(raw.curtainTheme),
    lock,
    yesNoGate,
    revealFlow,
    openingQuote: normalizeOpeningQuoteConfig(raw.openingQuote),
    digicamCover: normalizeDigicamCoverConfig(raw.digicamCover),
    ending: normalizeGiftEndingConfig(raw.ending),
    memoryUniverse: normalizeMemoryUniverseConfig(raw.memoryUniverse),
    chapters: finalChapters,
  };
}

export function isValidGiftProject(value: unknown): value is GiftProject {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<GiftProject>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.title === 'string' &&
    Array.isArray(candidate.chapters) &&
    typeof candidate.openingMode === 'string'
  );
}

export const GIFTS_UPDATED_EVENT = 'dearlymade:gifts-updated';

function emitGiftsUpdatedEvent(): void {
  if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function') {
    return;
  }
  try {
    window.dispatchEvent(new CustomEvent(GIFTS_UPDATED_EVENT));
  } catch {
    // Ignore environments without CustomEvent support
  }
}

export function saveDraftToStorage(
  project: GiftProject,
  storage: Storage | null = typeof window !== 'undefined' ? window.localStorage : null,
  options?: { throwOnError?: boolean }
): void {
  if (!storage) return;
  try {
    const normalized = normalizeGiftProject(project);
    storage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(normalized));
    const existingRaw = storage.getItem(GIFTS_STORAGE_KEY);
    const existingMap: Record<string, GiftProject> = existingRaw
      ? (JSON.parse(existingRaw) as Record<string, GiftProject>)
      : {};
    existingMap[normalized.id] = normalized;
    storage.setItem(GIFTS_STORAGE_KEY, JSON.stringify(existingMap));
    emitGiftsUpdatedEvent();
  } catch (err) {
    if (options?.throwOnError) {
      throw err;
    }
    // Gracefully ignore storage quota or privacy-mode errors by default
  }
}

export function loadDraftFromStorage(
  storage: Storage | null = typeof window !== 'undefined' ? window.localStorage : null
): GiftProject | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isValidGiftProject(parsed) ? normalizeGiftProject(parsed) : null;
  } catch {
    return null;
  }
}

export function loadGiftByIdFromStorage(
  id: string,
  storage: Storage | null = typeof window !== 'undefined' ? window.localStorage : null
): GiftProject | null {
  if (!storage || !id) return null;
  try {
    const mapRaw = storage.getItem(GIFTS_STORAGE_KEY);
    if (mapRaw) {
      const map = JSON.parse(mapRaw) as Record<string, unknown>;
      if (map[id] && isValidGiftProject(map[id])) {
        return normalizeGiftProject(map[id]);
      }
    }
    const draft = loadDraftFromStorage(storage);
    if (draft && draft.id === id) {
      return draft;
    }
    return null;
  } catch {
    return null;
  }
}

export function listSavedGiftsFromStorage(
  storage: Storage | null = typeof window !== 'undefined' ? window.localStorage : null
): GiftProject[] {
  if (!storage) return [];
  try {
    const mapRaw = storage.getItem(GIFTS_STORAGE_KEY);
    if (!mapRaw) {
      const draft = loadDraftFromStorage(storage);
      return draft ? [draft] : [];
    }
    const map = JSON.parse(mapRaw) as Record<string, unknown>;
    return Object.values(map)
      .filter(isValidGiftProject)
      .map(normalizeGiftProject)
      .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  } catch {
    return [];
  }
}

export function setActiveDraftFromStorage(
  id: string,
  storage: Storage | null = typeof window !== 'undefined' ? window.localStorage : null
): GiftProject | null {
  if (!storage || !id) return null;
  const target = loadGiftByIdFromStorage(id, storage);
  if (!target) return null;
  try {
    storage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(target));
  } catch {
    // Gracefully ignore storage errors
  }
  return target;
}

export function cloneGiftAsNewDraft(
  source: GiftProject,
  nowIso: string = new Date().toISOString()
): GiftProject {
  const baseTitle = source.title.trim() || 'Untitled Gift';
  const copyTitle = baseTitle.endsWith('(Copy)')
    ? baseTitle
    : `${baseTitle} (Copy)`;

  const clonedChapters: GiftChapter[] = source.chapters.map((ch) => ({
    ...(JSON.parse(JSON.stringify(ch)) as GiftChapter),
    id: generateId(`ch-${ch.type}`),
  }));

  const cloned: GiftProject = {
    ...source,
    id: generateId('gift'),
    title: copyTitle,
    status: 'draft',
    finalisedAt: null,
    expiresAt: null,
    createdAt: nowIso,
    updatedAt: nowIso,
    chapters: clonedChapters,
  };
  delete cloned.finalisedAt;
  delete cloned.expiresAt;
  delete cloned.viewCount;
  delete cloned.firstOpenedAt;

  return normalizeGiftProject(cloned);
}

export function duplicateGiftInStorage(
  id: string,
  storage: Storage | null = typeof window !== 'undefined' ? window.localStorage : null
): GiftProject | null {
  if (!storage || !id) return null;
  const source = loadGiftByIdFromStorage(id, storage);
  if (!source) return null;

  const duplicate = cloneGiftAsNewDraft(source);

  try {
    const existingRaw = storage.getItem(GIFTS_STORAGE_KEY);
    const existingMap: Record<string, GiftProject> = existingRaw
      ? (JSON.parse(existingRaw) as Record<string, GiftProject>)
      : {};
    existingMap[duplicate.id] = duplicate;
    storage.setItem(GIFTS_STORAGE_KEY, JSON.stringify(existingMap));
    emitGiftsUpdatedEvent();
  } catch {
    // Ignore storage quota errors
  }

  return duplicate;
}

export function deleteGiftFromStorage(
  id: string,
  storage: Storage | null = typeof window !== 'undefined' ? window.localStorage : null
): GiftProject[] {
  if (!storage || !id) return listSavedGiftsFromStorage(storage);
  try {
    const existingRaw = storage.getItem(GIFTS_STORAGE_KEY);
    if (existingRaw) {
      const existingMap = JSON.parse(existingRaw) as Record<string, unknown>;
      delete existingMap[id];
      storage.setItem(GIFTS_STORAGE_KEY, JSON.stringify(existingMap));
    }
    const activeDraft = loadDraftFromStorage(storage);
    if (activeDraft && activeDraft.id === id) {
      storage.removeItem(DRAFT_STORAGE_KEY);
    }
    emitGiftsUpdatedEvent();
  } catch {
    // Ignore storage errors
  }
  return listSavedGiftsFromStorage(storage);
}

export function getRecipientSummary(project: GiftProject): string {
  for (const chapter of project.chapters) {
    if (chapter.type === 'letter' && chapter.data.recipientName.trim()) {
      return chapter.data.recipientName.trim();
    }
    if (chapter.type === 'bouquet' && chapter.data.cardNote?.to?.trim()) {
      return chapter.data.cardNote.to.trim();
    }
  }
  return 'Someone Special';
}

export function formatRelativeEditedTime(
  isoString?: string,
  nowMs: number = Date.now()
): string {
  if (!isoString) return 'Edited recently';
  const parsedMs = Date.parse(isoString);
  if (!Number.isFinite(parsedMs)) return 'Edited recently';

  const diffSec = Math.max(0, Math.floor((nowMs - parsedMs) / 1000));
  if (diffSec < 60) return 'Edited just now';

  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `Edited ${diffMin}m ago`;

  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `Edited ${diffHr}h ago`;

  const diffDays = Math.floor(diffHr / 24);
  if (diffDays <= 7) return `Edited ${diffDays}d ago`;

  const formattedDate = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(new Date(parsedMs));
  return `Edited ${formattedDate}`;
}
