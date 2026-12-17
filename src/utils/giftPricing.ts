import type { ChapterType, GiftProject } from './giftProject';

export const CURRENCY_INR = 'INR' as const;

export const PRICING_TIER_PAISE = {
  ONE_FEATURE: 1000, // ₹10
  TWO_TO_THREE_FEATURES: 1500, // ₹15
  FOUR_FEATURES: 2000, // ₹20
  FIVE_PLUS_FEATURES: 2500, // ₹25
} as const;

export interface ActiveGiftFeatureItem {
  id: string;
  label: string;
}

export interface GiftPricingBreakdown {
  featureCount: number;
  features: ActiveGiftFeatureItem[];
  isFreeTrial: boolean;
  amountPaise: number;
  amountInr: number;
  currency: typeof CURRENCY_INR;
  badgeLabel: string;
  priceLabel: string;
  tierDescription: string;
}

const CHAPTER_FEATURE_LABELS: Record<ChapterType, string> = {
  letter: 'Handcrafted Letter',
  open_when: 'Open When Envelopes',
  bouquet: 'Watercolor Bouquet',
  polaroids: 'Polaroid Memories',
  spotify_songs: 'Music & Voice Note',
  drawing: 'Hand-Drawn Doodle',
  balloons: 'Pop Balloons',
  love_notes: 'Little Love Notes',
  scratch_card: 'Foil Scratch Card',
  finale: 'Closing Finale',
};

/**
 * Extracts the distinct active keepsake features from a GiftProject payload.
 * Used identically on the client (for live Studio badges) and on the server
 * (to compute authoritative PayU checkout pricing from the saved gift record).
 */
export function extractActiveGiftFeatures(
  project?: Pick<GiftProject, 'chapters'> | null
): ActiveGiftFeatureItem[] {
  if (!project || !Array.isArray(project.chapters) || project.chapters.length === 0) {
    return [];
  }

  const seen = new Set<string>();
  const items: ActiveGiftFeatureItem[] = [];

  for (const ch of project.chapters) {
    if (!ch || typeof ch.type !== 'string') continue;
    if (seen.has(ch.type)) continue;
    seen.add(ch.type);

    let label = CHAPTER_FEATURE_LABELS[ch.type as ChapterType] ?? ch.type;
    if (ch.type === 'letter' && ch.data?.letterMode === 'open_when') {
      label = 'Open When Envelopes';
    } else if (
      ch.type === 'polaroids' &&
      ch.data?.layoutStyle === 'memory_universe'
    ) {
      label = '3D Memory Universe';
    }

    items.push({ id: ch.type, label });
  }

  return items;
}

/**
 * Exact INR per-gift feature-tier pricing in paise:
 * - 1 feature  -> ₹10 (1000 paise)
 * - 2-3 features -> ₹15 (1500 paise)
 * - 4 features -> ₹20 (2000 paise)
 * - 5+ features -> ₹25 (2500 paise)
 */
export function computePaidAmountPaise(featureCount: number): number {
  const safeCount = Number.isFinite(featureCount)
    ? Math.max(1, Math.floor(featureCount))
    : 1;

  if (safeCount <= 1) return PRICING_TIER_PAISE.ONE_FEATURE;
  if (safeCount <= 3) return PRICING_TIER_PAISE.TWO_TO_THREE_FEATURES;
  if (safeCount === 4) return PRICING_TIER_PAISE.FOUR_FEATURES;
  return PRICING_TIER_PAISE.FIVE_PLUS_FEATURES;
}

export function formatInrFromPaise(amountPaise: number): string {
  if (!Number.isFinite(amountPaise) || amountPaise <= 0) {
    return 'Free';
  }
  const inr = amountPaise / 100;
  return Number.isInteger(inr) ? `₹${inr}` : `₹${inr.toFixed(2)}`;
}

/**
 * Calculates full pricing breakdown for a keepsake, taking into account whether
 * the user's 1-time free trial gift has already been used.
 */
export function calculateGiftPricing(
  project?: Pick<GiftProject, 'chapters'> | null,
  options?: { freeGiftUsed?: boolean }
): GiftPricingBreakdown {
  const features = extractActiveGiftFeatures(project);
  const featureCount = Math.max(1, features.length);
  const isFreeTrial = options?.freeGiftUsed === false;
  const amountPaise = isFreeTrial ? 0 : computePaidAmountPaise(featureCount);
  const amountInr = amountPaise / 100;
  const featureWord = featureCount === 1 ? 'feature' : 'features';

  if (isFreeTrial) {
    return {
      featureCount,
      features,
      isFreeTrial: true,
      amountPaise: 0,
      amountInr: 0,
      currency: CURRENCY_INR,
      badgeLabel: '1st Gift · Free',
      priceLabel: 'Free (1st Gift Trial)',
      tierDescription: `Your first published keepsake is free with any number of features (${featureCount} ${featureWord} included).`,
    };
  }

  const priceText = formatInrFromPaise(amountPaise);
  return {
    featureCount,
    features,
    isFreeTrial: false,
    amountPaise,
    amountInr,
    currency: CURRENCY_INR,
    badgeLabel: `${featureCount} ${featureWord} · ${priceText}`,
    priceLabel: priceText,
    tierDescription: `${featureCount} ${featureWord} · One-time PayU payment (${priceText}) for a 90-day private keepsake link.`,
  };
}
