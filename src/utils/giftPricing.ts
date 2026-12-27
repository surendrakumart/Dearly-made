import type { ChapterType, GiftProject } from './giftProject';

export const CURRENCY_INR = 'INR' as const;

export const PREMIUM_PASS_PRICE_PAISE = 15000; // ₹150
export const PREMIUM_PASS_PRICE_INR = 150;
export const PREMIUM_PASS_GIFTS = 30;
export const PREMIUM_PASS_DAYS = 30;
export const PREMIUM_PASS_TAGLINE = '₹150 for 30 gifts in 30 days';

export type PricingTierId = 'tier_10' | 'tier_20' | 'tier_25';

export interface PricingTierOption {
  id: PricingTierId;
  priceInr: number;
  amountPaise: number;
  priceLabel: string;
  itemRangeLabel: string;
  description: string;
  minItems: number;
  maxItems: number | null;
}

export const PRICING_TIERS: PricingTierOption[] = [
  {
    id: 'tier_10',
    priceInr: 10,
    amountPaise: 1000,
    priceLabel: '₹10',
    itemRangeLabel: '1–2 gifts',
    description: 'Sweet & simple — pick any 1 or 2 keepsake pieces',
    minItems: 1,
    maxItems: 2,
  },
  {
    id: 'tier_20',
    priceInr: 20,
    amountPaise: 2000,
    priceLabel: '₹20',
    itemRangeLabel: '3–4 gifts',
    description: 'Layered story — bundle 3 or 4 interactive pieces',
    minItems: 3,
    maxItems: 4,
  },
  {
    id: 'tier_25',
    priceInr: 25,
    amountPaise: 2500,
    priceLabel: '₹25',
    itemRangeLabel: '5+ gifts (unlimited)',
    description: 'All-in keepsake — combine 5 or more pieces with no cap',
    minItems: 5,
    maxItems: null,
  },
];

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
  ONE_TO_TWO_FEATURES: 1000, // ₹10
  THREE_TO_FOUR_FEATURES: 2000, // ₹20
  FIVE_PLUS_FEATURES: 2500, // ₹25
} as const;

export interface ActiveGiftFeatureItem {
  id: string;
  label: string;
}

export interface GiftPricingBreakdown {
  featureCount: number;
  features: ActiveGiftFeatureItem[];
  tier: PricingTierOption;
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
  letter: 'Letter',
  open_when: 'Open When Envelopes',
  bouquet: 'Bouquet',
  polaroids: 'Photos',
  spotify_songs: 'Music & Voice Note',
  drawing: 'Drawing',
  balloons: 'Pop Balloons',
  love_notes: 'Little Notes',
  scratch_card: 'Scratch Card',
  finale: 'Closing Card',
};

export function getTierById(tierId?: PricingTierId | null): PricingTierOption {
  return PRICING_TIERS.find((t) => t.id === tierId) ?? PRICING_TIERS[0];
}

export function getTierForFeatureCount(featureCount: number): PricingTierOption {
  const safeCount = Math.max(0, Math.floor(Number.isFinite(featureCount) ? featureCount : 0));
  if (safeCount <= 2) return PRICING_TIERS[0];
  if (safeCount <= 4) return PRICING_TIERS[1];
  return PRICING_TIERS[2];
}

export function isTierLimitReached(
  chosenTierId: PricingTierId | null | undefined,
  selectedCount: number
): boolean {
  if (!chosenTierId) return false;
  const chosenTier = getTierById(chosenTierId);
  if (chosenTier.maxItems === null) return false;
  return Math.max(0, Math.floor(selectedCount)) >= chosenTier.maxItems;
}

export function getRemainingTierSlots(
  chosenTierId: PricingTierId | null | undefined,
  selectedCount: number
): number | null {
  if (!chosenTierId) return null;
  const chosenTier = getTierById(chosenTierId);
  if (chosenTier.maxItems === null) return null;
  return Math.max(0, chosenTier.maxItems - Math.max(0, Math.floor(selectedCount)));
}

export function getTierOverflowCount(
  targetTierId: PricingTierId | null | undefined,
  selectedCount: number
): number {
  if (!targetTierId) return 0;
  const targetTier = getTierById(targetTierId);
  if (targetTier.maxItems === null) return 0;
  return Math.max(0, Math.floor(selectedCount) - targetTier.maxItems);
}

export function needsDowngradeSelection(
  targetTierId: PricingTierId | null | undefined,
  selectedCount: number
): boolean {
  return getTierOverflowCount(targetTierId, selectedCount) > 0;
}

/**
 * Computes the effective checkout tier without ever raising the price above
 * the user's chosen plan. If the user selects fewer items than their plan's
 * minimum (e.g., 2 items under the ₹25 plan), they are charged the lower
 * applicable tier price (₹10) at checkout.
 */
export function getEffectiveCheckoutTier(
  chosenTierId: PricingTierId | null | undefined,
  selectedCount: number
): PricingTierOption {
  const safeCount = Math.max(0, Math.floor(Number.isFinite(selectedCount) ? selectedCount : 0));
  if (safeCount === 0) {
    return chosenTierId ? getTierById(chosenTierId) : PRICING_TIERS[0];
  }
  const byCount = getTierForFeatureCount(safeCount);
  if (!chosenTierId) return byCount;
  const chosenTier = getTierById(chosenTierId);
  return byCount.amountPaise <= chosenTier.amountPaise ? byCount : chosenTier;
}

export function getLowerTierSavingsNotice(
  chosenTierId: PricingTierId | null | undefined,
  selectedCount: number
): string | null {
  if (!chosenTierId || selectedCount <= 0) return null;
  const chosenTier = getTierById(chosenTierId);
  const effectiveTier = getEffectiveCheckoutTier(chosenTierId, selectedCount);
  if (effectiveTier.amountPaise >= chosenTier.amountPaise) return null;
  const itemWord = selectedCount === 1 ? 'gift' : 'gifts';
  return `You've picked ${selectedCount} ${itemWord}, so you'll automatically be charged ${effectiveTier.priceLabel} at checkout (lower than your ${chosenTier.priceLabel} plan).`;
}

export function getTierUpgradeNotice(
  chosenTierId: PricingTierId | null | undefined,
  selectedCount: number
): string | null {
  if (!chosenTierId || selectedCount <= 0) return null;
  const chosenTier = getTierById(chosenTierId);
  if (chosenTier.maxItems === null || selectedCount < chosenTier.maxItems) {
    return null;
  }
  const itemWord = selectedCount === 1 ? 'gift' : 'gifts';
  return `${chosenTier.priceLabel} plan limit reached (${selectedCount}/${chosenTier.maxItems} ${itemWord}). Remaining options are disabled—click Change plan to switch plans without losing your picks.`;
}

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
    if (!ch || typeof ch.type !== 'string' || ch.type === 'finale') continue;
    if (seen.has(ch.type)) continue;
    seen.add(ch.type);

    let label = CHAPTER_FEATURE_LABELS[ch.type as ChapterType] ?? ch.type;
    if (ch.type === 'letter' && ch.data?.letterMode === 'open_when') {
      label = 'Open When Envelopes';
    }

    items.push({ id: ch.type, label });
  }

  return items;
}

/**
 * Exact INR per-gift feature-tier display pricing in paise:
 * - 1–2 items -> ₹10 (1000 paise)
 * - 3–4 items -> ₹20 (2000 paise)
 * - 5+ items  -> ₹25 (2500 paise)
 * - 0 items   -> 0 (invalid; rejected server-side with HTTP 400)
 */
export function computePaidAmountPaise(featureCount: number): number {
  if (!Number.isFinite(featureCount)) return 0;
  const safeCount = Math.floor(featureCount);
  if (safeCount < 1) return 0;
  if (safeCount <= 2) return PRICING_TIER_PAISE.ONE_TO_TWO_FEATURES;
  if (safeCount <= 4) return PRICING_TIER_PAISE.THREE_TO_FOUR_FEATURES;
  return PRICING_TIER_PAISE.FIVE_PLUS_FEATURES;
}

export function formatInrFromPaise(amountPaise: number): string {
  if (!Number.isFinite(amountPaise) || amountPaise <= 0) {
    return '₹0';
  }
  const inr = amountPaise / 100;
  return Number.isInteger(inr) ? `₹${inr}` : `₹${inr.toFixed(2)}`;
}

/**
 * Calculates UI display pricing breakdown for a keepsake across unlimited items.
 */
export function calculateGiftPricing(
  project?: Pick<GiftProject, 'chapters'> | null,
  options?: {
    hasActivePremiumPass?: boolean;
    premiumGiftsRemaining?: number;
  }
): GiftPricingBreakdown {
  const features = extractActiveGiftFeatures(project);
  const featureCount = features.length;
  const hasActivePremiumPass = Boolean(options?.hasActivePremiumPass);
  const tier = getTierForFeatureCount(featureCount);

  if (featureCount === 0) {
    return {
      featureCount: 0,
      features,
      tier: PRICING_TIERS[0],
      isPremiumPass: hasActivePremiumPass,
      isValid: false,
      validationError: 'Select at least 1 keepsake item before publishing.',
      amountPaise: 0,
      amountInr: 0,
      currency: CURRENCY_INR,
      badgeLabel: '0 items · Add 1',
      priceLabel: '—',
      tierDescription: 'Select at least 1 keepsake item before publishing.',
    };
  }

  const itemWord = featureCount === 1 ? 'item' : 'items';

  if (hasActivePremiumPass) {
    const remainingText =
      typeof options?.premiumGiftsRemaining === 'number'
        ? `${options.premiumGiftsRemaining} left`
        : 'Covered';
    return {
      featureCount,
      features,
      tier,
      isPremiumPass: true,
      isValid: true,
      validationError: null,
      amountPaise: 0,
      amountInr: 0,
      currency: CURRENCY_INR,
      badgeLabel: `Premium · ${remainingText}`,
      priceLabel: '₹0 (Adorelet Premium)',
      tierDescription: `Covered by your Adorelet Premium 30-day pass (${remainingText}). ${featureCount} ${itemWord} selected.`,
    };
  }

  const amountPaise = computePaidAmountPaise(featureCount);
  const amountInr = amountPaise / 100;
  const priceText = formatInrFromPaise(amountPaise);

  return {
    featureCount,
    features,
    tier,
    isPremiumPass: false,
    isValid: true,
    validationError: null,
    amountPaise,
    amountInr,
    currency: CURRENCY_INR,
    badgeLabel: `${featureCount} ${itemWord} · ${priceText}`,
    priceLabel: priceText,
    tierDescription: `${featureCount} ${itemWord} (${tier.itemRangeLabel}) · One-time PayU payment (${priceText}) for a 90-day private gift link.`,
  };
}
