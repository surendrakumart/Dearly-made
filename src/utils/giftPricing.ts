import type { ChapterType, GiftProject } from './giftProject';

export const CURRENCY_INR = 'INR' as const;
export const MAX_FEATURES_PER_GIFT = 5;

export const PREMIUM_PASS_PRICE_PAISE = 15000; // ₹150
export const PREMIUM_PASS_PRICE_INR = 150;
export const PREMIUM_PASS_GIFTS = 30;
export const PREMIUM_PASS_DAYS = 30;

export interface PremiumPassSummary {
  id: string;
  giftsTotal: number;
  giftsUsed: number;
  giftsRemaining: number;
  startsAt: string | null;
  expiresAt: string | null;
  active: boolean;
  status: string;
}

export const PRICING_TIER_PAISE = {
  ONE_FEATURE: 1000, // ₹10
  TWO_TO_THREE_FEATURES: 1500, // ₹15
  FOUR_TO_FIVE_FEATURES: 2000, // ₹20
} as const;

export interface ActiveGiftFeatureItem {
  id: string;
  label: string;
}

export interface GiftPricingBreakdown {
  featureCount: number;
  features: ActiveGiftFeatureItem[];
  isFreeTrial: boolean;
  isPremiumPass: boolean;
  isValid: boolean;
  validationError: string | null;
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
 * Mirrors api/_pricing.js for display purposes only — the server computes
 * the authoritative INR amount from the stored draft before checkout.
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
 * Exact INR per-gift feature-tier display pricing in paise:
 * - 1 feature   -> ₹10 (1000 paise)
 * - 2-3 features -> ₹15 (1500 paise)
 * - 4-5 features -> ₹20 (2000 paise)
 * - 0 or >5 features -> 0 (invalid; rejected server-side with HTTP 400)
 */
export function computePaidAmountPaise(featureCount: number): number {
  if (!Number.isFinite(featureCount)) return 0;
  const safeCount = Math.floor(featureCount);
  if (safeCount < 1 || safeCount > MAX_FEATURES_PER_GIFT) return 0;
  if (safeCount === 1) return PRICING_TIER_PAISE.ONE_FEATURE;
  if (safeCount <= 3) return PRICING_TIER_PAISE.TWO_TO_THREE_FEATURES;
  return PRICING_TIER_PAISE.FOUR_TO_FIVE_FEATURES;
}

export function formatInrFromPaise(amountPaise: number): string {
  if (!Number.isFinite(amountPaise) || amountPaise <= 0) {
    return 'Free';
  }
  const inr = amountPaise / 100;
  return Number.isInteger(inr) ? `₹${inr}` : `₹${inr.toFixed(2)}`;
}

/**
 * Calculates UI display pricing breakdown for a keepsake, taking into account
 * free first-gift trial eligibility and feature count limits (1..5).
 */
export function calculateGiftPricing(
  project?: Pick<GiftProject, 'chapters'> | null,
  options?: {
    freeGiftUsed?: boolean;
    hasActivePremiumPass?: boolean;
    premiumGiftsRemaining?: number;
  }
): GiftPricingBreakdown {
  const features = extractActiveGiftFeatures(project);
  const featureCount = features.length;
  const isFreeTrial = options?.freeGiftUsed === false;
  const hasActivePremiumPass = Boolean(options?.hasActivePremiumPass);

  if (featureCount === 0) {
    return {
      featureCount: 0,
      features,
      isFreeTrial,
      isPremiumPass: hasActivePremiumPass && !isFreeTrial,
      isValid: false,
      validationError: 'Select at least 1 keepsake feature before publishing.',
      amountPaise: 0,
      amountInr: 0,
      currency: CURRENCY_INR,
      badgeLabel: '0 features · Add 1',
      priceLabel: '—',
      tierDescription: 'Select at least 1 keepsake feature before publishing.',
    };
  }

  if (featureCount > MAX_FEATURES_PER_GIFT) {
    return {
      featureCount,
      features,
      isFreeTrial,
      isPremiumPass: hasActivePremiumPass && !isFreeTrial,
      isValid: false,
      validationError: `Keepsakes support up to ${MAX_FEATURES_PER_GIFT} features per gift (currently ${featureCount}). Remove extra chapters to publish.`,
      amountPaise: 0,
      amountInr: 0,
      currency: CURRENCY_INR,
      badgeLabel: `${featureCount} features · Max ${MAX_FEATURES_PER_GIFT}`,
      priceLabel: 'Max 5 features',
      tierDescription: `Each keepsake supports up to ${MAX_FEATURES_PER_GIFT} features (currently ${featureCount}).`,
    };
  }

  const featureWord = featureCount === 1 ? 'feature' : 'features';

  if (isFreeTrial) {
    return {
      featureCount,
      features,
      isFreeTrial: true,
      isPremiumPass: false,
      isValid: true,
      validationError: null,
      amountPaise: 0,
      amountInr: 0,
      currency: CURRENCY_INR,
      badgeLabel: '1st Gift Free · ₹0',
      priceLabel: '₹0 (1st Gift Free)',
      tierDescription: `First gift free — all 5 features included (₹0). ${featureCount} of ${MAX_FEATURES_PER_GIFT} selected.`,
    };
  }

  if (hasActivePremiumPass) {
    const remainingText =
      typeof options?.premiumGiftsRemaining === 'number'
        ? `${options.premiumGiftsRemaining} left`
        : 'Covered';
    return {
      featureCount,
      features,
      isFreeTrial: false,
      isPremiumPass: true,
      isValid: true,
      validationError: null,
      amountPaise: 0,
      amountInr: 0,
      currency: CURRENCY_INR,
      badgeLabel: `Premium · ${remainingText}`,
      priceLabel: '₹0 (Adorelet Premium)',
      tierDescription: `Covered by your Adorelet Premium 30-day pass (${remainingText}). ${featureCount} of ${MAX_FEATURES_PER_GIFT} features selected.`,
    };
  }

  const amountPaise = computePaidAmountPaise(featureCount);
  const amountInr = amountPaise / 100;
  const priceText = formatInrFromPaise(amountPaise);

  return {
    featureCount,
    features,
    isFreeTrial: false,
    isPremiumPass: false,
    isValid: true,
    validationError: null,
    amountPaise,
    amountInr,
    currency: CURRENCY_INR,
    badgeLabel: `${featureCount} ${featureWord} · ${priceText}`,
    priceLabel: priceText,
    tierDescription: `${featureCount} ${featureWord} · One-time PayU payment (${priceText}) for a 90-day private keepsake link.`,
  };
}
