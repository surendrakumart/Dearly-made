/**
 * Full-screen gift background presets (independent of the Dearly Made app theme).
 * Provides curated heirloom palettes and adaptive contrast tokens so every letter,
 * Polaroid, scratch card, bouquet, and Spotify card stays cohesive and legible.
 */

import type { CSSProperties } from 'react';

export type GiftBackgroundPresetId =
  | 'velvet_crimson'
  | 'midnight_obsidian'
  | 'soft_blush_rose'
  | 'candlelit_ivory'
  | 'classic_botanical_sage'
  | 'vintage_gingham';

export const DEFAULT_GIFT_BACKGROUND: GiftBackgroundPresetId =
  'classic_botanical_sage';

export interface GiftBackgroundPreset {
  id: GiftBackgroundPresetId;
  label: string;
  shortLabel: string;
  description: string;
  isDark: boolean;
  /** Preview swatch background for the Studio selector tile */
  swatchStyle: CSSProperties;
  /** Full-viewport recipient background styling */
  canvasStyle: CSSProperties;
  /** Optional decorative texture overlay ('starlight' | 'gingham' | 'grain') */
  overlayKind: 'starlight' | 'gingham' | 'grain';
  /** Adaptive typography & chrome tokens */
  primaryTextClass: string;
  secondaryTextClass: string;
  accentTextClass: string;
  controlSurfaceClass: string;
  dividerBorderClass: string;
  cardBorderHex: string;
  cardShadowCss: string;
}

export const GIFT_BACKGROUND_PRESETS: readonly GiftBackgroundPreset[] = [
  {
    id: 'velvet_crimson',
    label: 'Velvet Crimson',
    shortLabel: 'Velvet Crimson',
    description: 'Deep romantic burgundy vignette with warm ivory type',
    isDark: true,
    swatchStyle: {
      background:
        'radial-gradient(circle at 32% 28%, #701F35 0%, #410E1D 58%, #22060E 100%)',
    },
    canvasStyle: {
      backgroundColor: '#250811',
      backgroundImage:
        'radial-gradient(ellipse 90% 65% at 50% 18%, rgba(132, 34, 60, 0.62) 0%, rgba(74, 15, 32, 0.72) 48%, rgba(28, 5, 12, 0.96) 100%)',
    },
    overlayKind: 'grain',
    primaryTextClass: 'text-[#FAF4EC]',
    secondaryTextClass: 'text-[#E7D4CC]',
    accentTextClass: 'text-[#ECCEA0]',
    controlSurfaceClass:
      'border-[#E8C39E]/35 bg-[#3B101E]/85 text-[#FAF4EC] hover:border-[#ECCEA0]/70 hover:bg-[#4B1627]',
    dividerBorderClass: 'border-[#E8C39E]/22',
    cardBorderHex: 'rgba(232, 195, 158, 0.34)',
    cardShadowCss: '0 24px 56px rgba(14, 2, 6, 0.52)',
  },
  {
    id: 'midnight_obsidian',
    label: 'Midnight Obsidian',
    shortLabel: 'Midnight',
    description: 'Moody starry charcoal-indigo with warm gold accents',
    isDark: true,
    swatchStyle: {
      background:
        'radial-gradient(circle at 35% 24%, #273252 0%, #141A2E 58%, #090C16 100%)',
    },
    canvasStyle: {
      backgroundColor: '#0B0F1D',
      backgroundImage:
        'radial-gradient(ellipse 85% 60% at 50% 16%, rgba(49, 64, 112, 0.52) 0%, rgba(18, 24, 44, 0.85) 52%, rgba(9, 12, 22, 0.98) 100%)',
    },
    overlayKind: 'starlight',
    primaryTextClass: 'text-[#FAF5EB]',
    secondaryTextClass: 'text-[#CBD5E1]',
    accentTextClass: 'text-[#E8C988]',
    controlSurfaceClass:
      'border-[#E8C988]/30 bg-[#18213A]/85 text-[#FAF5EB] hover:border-[#E8C988]/70 hover:bg-[#212D4D]',
    dividerBorderClass: 'border-[#FAF5EB]/16',
    cardBorderHex: 'rgba(232, 201, 136, 0.28)',
    cardShadowCss: '0 24px 56px rgba(4, 6, 14, 0.56)',
  },
  {
    id: 'soft_blush_rose',
    label: 'Soft Blush Rose',
    shortLabel: 'Blush Rose',
    description: 'Dreamy dusty-rose linen gradient with deep espresso ink',
    isDark: false,
    swatchStyle: {
      background:
        'radial-gradient(circle at 32% 24%, #F7E5E8 0%, #EBCFD5 55%, #DFB9C2 100%)',
    },
    canvasStyle: {
      backgroundColor: '#EBD1D7',
      backgroundImage:
        'radial-gradient(ellipse 92% 68% at 50% 18%, rgba(252, 238, 241, 0.88) 0%, rgba(236, 207, 214, 0.82) 55%, rgba(219, 181, 191, 0.95) 100%)',
    },
    overlayKind: 'grain',
    primaryTextClass: 'text-[#2D1E22]',
    secondaryTextClass: 'text-[#5C4148]',
    accentTextClass: 'text-[#8C3649]',
    controlSurfaceClass:
      'border-[#CFA3AE] bg-[#FCF7F8]/92 text-[#2D1E22] hover:border-[#8C3649]/65 hover:bg-[#FAF1F3]',
    dividerBorderClass: 'border-[#B68995]/35',
    cardBorderHex: 'rgba(182, 137, 149, 0.48)',
    cardShadowCss: '0 18px 42px rgba(74, 34, 46, 0.14)',
  },
  {
    id: 'candlelit_ivory',
    label: 'Candlelit Ivory',
    shortLabel: 'Candlelit Ivory',
    description: 'Warm vintage cream stationery paper with Deep Forest ink',
    isDark: false,
    swatchStyle: {
      background:
        'radial-gradient(circle at 35% 24%, #FFFBF0 0%, #F6EEDA 60%, #EADEC4 100%)',
    },
    canvasStyle: {
      backgroundColor: '#F5EEDB',
      backgroundImage:
        'radial-gradient(ellipse 90% 62% at 50% 15%, rgba(255, 250, 235, 0.94) 0%, rgba(245, 235, 213, 0.88) 54%, rgba(232, 217, 188, 0.96) 100%)',
    },
    overlayKind: 'grain',
    primaryTextClass: 'text-[#233329]',
    secondaryTextClass: 'text-[#546057]',
    accentTextClass: 'text-[#8A6732]',
    controlSurfaceClass:
      'border-[#D8C39E] bg-[#FCF9F2]/95 text-[#233329] hover:border-[#B69356] hover:bg-[#F5EFE0]',
    dividerBorderClass: 'border-[#D8C39E]/75',
    cardBorderHex: '#D8C39E',
    cardShadowCss: '0 18px 42px rgba(56, 44, 24, 0.11)',
  },
  {
    id: 'classic_botanical_sage',
    label: 'Classic Botanical Sage',
    shortLabel: 'Botanical Sage',
    description: 'Signature Muted Sage desk canvas with antique gold',
    isDark: false,
    swatchStyle: {
      background:
        'radial-gradient(circle at 35% 25%, #D3DED4 0%, #C5D1C6 58%, #B2C2B4 100%)',
    },
    canvasStyle: {
      backgroundColor: '#C5D1C6',
      backgroundImage:
        'radial-gradient(ellipse 90% 65% at 50% 18%, rgba(214, 224, 215, 0.85) 0%, rgba(197, 209, 198, 0.92) 55%, rgba(178, 193, 180, 0.98) 100%)',
    },
    overlayKind: 'grain',
    primaryTextClass: 'text-[#233329]',
    secondaryTextClass: 'text-[#44564B]',
    accentTextClass: 'text-[#233329]',
    controlSurfaceClass:
      'border-[#D8C39E] bg-[#FAF7F0]/95 text-[#233329] hover:border-[#233329]/55 hover:bg-[#F3EDE0]',
    dividerBorderClass: 'border-[#233329]/15',
    cardBorderHex: '#D8C39E',
    cardShadowCss: '0 18px 42px rgba(35, 51, 41, 0.14)',
  },
  {
    id: 'vintage_gingham',
    label: 'Vintage Gingham',
    shortLabel: 'Vintage Gingham',
    description: 'Pastel woven gingham & striped scrapbook stationery wallpaper',
    isDark: false,
    swatchStyle: {
      backgroundColor: '#FBF6EE',
      backgroundImage:
        'repeating-linear-gradient(90deg, rgba(197,209,198,0.45) 0px, rgba(197,209,198,0.45) 10px, transparent 10px, transparent 20px), repeating-linear-gradient(0deg, rgba(226,186,192,0.38) 0px, rgba(226,186,192,0.38) 10px, transparent 10px, transparent 20px)',
    },
    canvasStyle: {
      backgroundColor: '#FBF6EE',
      backgroundImage:
        'radial-gradient(ellipse 95% 75% at 50% 25%, rgba(255, 252, 246, 0.45) 0%, rgba(244, 236, 224, 0.28) 100%)',
    },
    overlayKind: 'gingham',
    primaryTextClass: 'text-[#233329]',
    secondaryTextClass: 'text-[#525E56]',
    accentTextClass: 'text-[#924C58]',
    controlSurfaceClass:
      'border-[#D8C39E] bg-[#FAF7F0]/95 text-[#233329] hover:border-[#924C58]/60 hover:bg-[#F6EFE2]',
    dividerBorderClass: 'border-[#D2BEA0]/70',
    cardBorderHex: '#D8C39E',
    cardShadowCss: '0 18px 42px rgba(48, 39, 32, 0.12)',
  },
] as const;

const VALID_BACKGROUND_IDS = new Set<string>(
  GIFT_BACKGROUND_PRESETS.map((preset) => preset.id)
);

export function normalizeGiftBackgroundPreset(
  raw?: unknown,
  legacyMood?: string
): GiftBackgroundPresetId {
  if (typeof raw === 'string' && VALID_BACKGROUND_IDS.has(raw)) {
    return raw as GiftBackgroundPresetId;
  }
  if (legacyMood === 'dramatic') {
    return 'midnight_obsidian';
  }
  return DEFAULT_GIFT_BACKGROUND;
}

export function getGiftBackgroundPreset(
  raw?: unknown,
  legacyMood?: string
): GiftBackgroundPreset {
  const id = normalizeGiftBackgroundPreset(raw, legacyMood);
  return (
    GIFT_BACKGROUND_PRESETS.find((preset) => preset.id === id) ??
    GIFT_BACKGROUND_PRESETS[4]
  );
}
