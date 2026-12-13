export type KeepsakeBoxStyle = 'heirloom_clasp' | 'classic_linen';
export type KeepsakeBoxTieStyle =
  | 'silk_bow'
  | 'velvet_bow'
  | 'florist_twine'
  | 'none';
export type KeepsakeBoxTiePlacement =
  | 'left'
  | 'right'
  | 'center_cross'
  | 'corner_drape';
export type KeepsakeBoxBotanicalTuck = 'babys_breath' | 'eucalyptus' | 'none';

export interface KeepsakeBoxConfig {
  boxStyle: KeepsakeBoxStyle;
  boxColor: string;
  tieStyle: KeepsakeBoxTieStyle;
  ribbonColor: string;
  tiePlacement: KeepsakeBoxTiePlacement;
  botanicalTuck: KeepsakeBoxBotanicalTuck;
}

export interface KeepsakeColorSwatch {
  id: string;
  label: string;
  hex: string;
}

export const BOX_STYLE_OPTIONS: Array<{
  id: KeepsakeBoxStyle;
  label: string;
  description: string;
}> = [
  {
    id: 'heirloom_clasp',
    label: 'Heirloom Clasp Chest',
    description: 'Bookcloth chest with brushed gold trim & brass clasp',
  },
  {
    id: 'classic_linen',
    label: 'Classic Linen Box',
    description: 'Square textured linen gift box with fitted lid',
  },
];

export const BOX_COLOR_SWATCHES: KeepsakeColorSwatch[] = [
  { id: 'antique-teal', label: 'Antique Teal', hex: '#1F4E54' },
  { id: 'warm-cream', label: 'Warm Cream Linen', hex: '#EAE3D5' },
  { id: 'dusty-rose', label: 'Dusty Rose', hex: '#CFA0A0' },
  { id: 'sage-green', label: 'Sage Green', hex: '#869984' },
  { id: 'midnight-navy', label: 'Midnight Navy', hex: '#1E2A44' },
  { id: 'terracotta', label: 'Terracotta', hex: '#B56A51' },
  { id: 'espresso-walnut', label: 'Espresso Walnut', hex: '#4C3A30' },
];

export const TIE_STYLE_OPTIONS: Array<{
  id: KeepsakeBoxTieStyle;
  label: string;
}> = [
  { id: 'silk_bow', label: 'Silk Bow' },
  { id: 'velvet_bow', label: 'Velvet Bow' },
  { id: 'florist_twine', label: 'Florist Twine' },
  { id: 'none', label: 'None' },
];

export const RIBBON_COLOR_SWATCHES: KeepsakeColorSwatch[] = [
  { id: 'dusty-rose', label: 'Dusty Rose', hex: '#D8A3A8' },
  { id: 'champagne-gold', label: 'Champagne Gold', hex: '#D4B982' },
  { id: 'ivory-silk', label: 'Ivory Silk', hex: '#F5EFE4' },
  { id: 'crimson-wine', label: 'Crimson Wine', hex: '#7C2D36' },
  { id: 'forest-sage', label: 'Forest Sage', hex: '#5C7462' },
  { id: 'dusty-blue', label: 'Dusty Blue', hex: '#7C93A6' },
  { id: 'charcoal', label: 'Charcoal', hex: '#363638' },
  { id: 'natural-jute', label: 'Natural Jute', hex: '#B69B78' },
];

export const TIE_PLACEMENT_OPTIONS: Array<{
  id: KeepsakeBoxTiePlacement;
  label: string;
}> = [
  { id: 'left', label: 'Left Side' },
  { id: 'right', label: 'Right Side' },
  { id: 'center_cross', label: 'Center Cross' },
  { id: 'corner_drape', label: 'Corner Drape' },
];

export const BOTANICAL_TUCK_OPTIONS: Array<{
  id: KeepsakeBoxBotanicalTuck;
  label: string;
}> = [
  { id: 'babys_breath', label: "Baby's Breath" },
  { id: 'eucalyptus', label: 'Eucalyptus' },
  { id: 'none', label: 'None' },
];

export const DEFAULT_KEEPSAKE_BOX_CONFIG: KeepsakeBoxConfig = {
  boxStyle: 'heirloom_clasp',
  boxColor: '#1F4E54',
  tieStyle: 'silk_bow',
  ribbonColor: '#D8A3A8',
  tiePlacement: 'left',
  botanicalTuck: 'babys_breath',
};

const VALID_BOX_STYLES = new Set<KeepsakeBoxStyle>([
  'heirloom_clasp',
  'classic_linen',
]);
const VALID_TIE_STYLES = new Set<KeepsakeBoxTieStyle>([
  'silk_bow',
  'velvet_bow',
  'florist_twine',
  'none',
]);
const VALID_TIE_PLACEMENTS = new Set<KeepsakeBoxTiePlacement>([
  'left',
  'right',
  'center_cross',
  'corner_drape',
]);
const VALID_TUCKS = new Set<KeepsakeBoxBotanicalTuck>([
  'babys_breath',
  'eucalyptus',
  'none',
]);

export function sanitizeHexColor(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) {
    return trimmed.toUpperCase();
  }
  return fallback;
}

export function normalizeKeepsakeBoxConfig(
  raw?: Partial<KeepsakeBoxConfig> | null
): KeepsakeBoxConfig {
  const boxStyle: KeepsakeBoxStyle =
    raw?.boxStyle && VALID_BOX_STYLES.has(raw.boxStyle)
      ? raw.boxStyle
      : DEFAULT_KEEPSAKE_BOX_CONFIG.boxStyle;
  const tieStyle: KeepsakeBoxTieStyle =
    raw?.tieStyle && VALID_TIE_STYLES.has(raw.tieStyle)
      ? raw.tieStyle
      : DEFAULT_KEEPSAKE_BOX_CONFIG.tieStyle;
  const tiePlacement: KeepsakeBoxTiePlacement =
    raw?.tiePlacement && VALID_TIE_PLACEMENTS.has(raw.tiePlacement)
      ? raw.tiePlacement
      : DEFAULT_KEEPSAKE_BOX_CONFIG.tiePlacement;
  const botanicalTuck: KeepsakeBoxBotanicalTuck =
    raw?.botanicalTuck && VALID_TUCKS.has(raw.botanicalTuck)
      ? raw.botanicalTuck
      : DEFAULT_KEEPSAKE_BOX_CONFIG.botanicalTuck;

  return {
    boxStyle,
    boxColor: sanitizeHexColor(raw?.boxColor, DEFAULT_KEEPSAKE_BOX_CONFIG.boxColor),
    tieStyle,
    ribbonColor: sanitizeHexColor(
      raw?.ribbonColor,
      DEFAULT_KEEPSAKE_BOX_CONFIG.ribbonColor
    ),
    tiePlacement,
    botanicalTuck,
  };
}

export type BoxOpeningStep = 'untie' | 'unlatch' | 'lift';

export function getBoxOpeningSteps(config: KeepsakeBoxConfig): BoxOpeningStep[] {
  const steps: BoxOpeningStep[] = [];
  if (config.tieStyle !== 'none') {
    steps.push('untie');
  }
  if (config.boxStyle === 'heirloom_clasp') {
    steps.push('unlatch');
  } else {
    steps.push('lift');
  }
  return steps;
}

export function isHexColorDark(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.55;
}

export function adjustHexLuminance(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  const r = clamp(parseInt(clean.slice(0, 2), 16) * factor);
  const g = clamp(parseInt(clean.slice(2, 4), 16) * factor);
  const b = clamp(parseInt(clean.slice(4, 6), 16) * factor);
  return `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}
