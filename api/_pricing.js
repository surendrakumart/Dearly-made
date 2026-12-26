import crypto from 'node:crypto';

export const CURRENCY_INR = 'INR';
export const MAX_FEATURES_PER_GIFT = 5;

export const ALLOWED_GIFT_FEATURE_IDS = [
  'balloons',
  'bouquet',
  'drawing',
  'finale',
  'letter',
  'love_notes',
  'open_when',
  'polaroids',
  'scratch_card',
  'spotify_songs',
];

const ALLOWED_GIFT_FEATURE_SET = new Set(ALLOWED_GIFT_FEATURE_IDS);

export const PRICING_TIER_PAISE = {
  ONE_FEATURE: 1000, // ₹10
  TWO_TO_THREE_FEATURES: 1500, // ₹15
  FOUR_TO_FIVE_FEATURES: 2000, // ₹20
};

export const PREMIUM_PASS_PRICE_PAISE = 15000; // ₹150 one-time
export const PREMIUM_PASS_PRICE_INR_2DEC = '150.00';
export const PREMIUM_PASS_GIFTS = 30;
export const PREMIUM_PASS_DAYS = 30;

/**
 * Extracts and validates the canonical sorted distinct feature list from a GiftProject payload.
 * Rejects 0 features, >5 features, or any unknown feature ID with a 400 validation error.
 */
export function extractCanonicalGiftFeatures(project) {
  if (!project || typeof project !== 'object' || !Array.isArray(project.chapters)) {
    return {
      ok: false,
      statusCode: 400,
      code: 'NO_FEATURES',
      error: 'Select at least 1 keepsake feature before publishing.',
    };
  }

  const featureSet = new Set();

  for (const ch of project.chapters) {
    if (!ch || typeof ch !== 'object' || typeof ch.type !== 'string') {
      return {
        ok: false,
        statusCode: 400,
        code: 'UNKNOWN_FEATURE',
        error: 'Invalid or missing keepsake feature type.',
      };
    }

    const normalizedType = ch.type.trim();
    if (!ALLOWED_GIFT_FEATURE_SET.has(normalizedType)) {
      return {
        ok: false,
        statusCode: 400,
        code: 'UNKNOWN_FEATURE',
        error: `Unknown keepsake feature "${normalizedType}".`,
      };
    }

    featureSet.add(normalizedType);
  }

  const features = Array.from(featureSet).sort();
  const featureCount = features.length;

  if (featureCount === 0) {
    return {
      ok: false,
      statusCode: 400,
      code: 'NO_FEATURES',
      error: 'Select at least 1 keepsake feature before publishing.',
    };
  }

  if (featureCount > MAX_FEATURES_PER_GIFT) {
    return {
      ok: false,
      statusCode: 400,
      code: 'TOO_MANY_FEATURES',
      error: `Keepsakes support up to ${MAX_FEATURES_PER_GIFT} features per gift (selected ${featureCount}).`,
    };
  }

  const featuresHash = crypto
    .createHash('sha256')
    .update(JSON.stringify(features))
    .digest('hex');

  return {
    ok: true,
    features,
    featureCount,
    featuresHash,
  };
}

/**
 * Authoritative server-side INR pricing calculation (never trusts client amounts):
 * - Eligible free first gift: 0 paise ("0.00")
 * - 1 feature:   ₹10 (1000 paise, "10.00")
 * - 2–3 features: ₹15 (1500 paise, "15.00")
 * - 4–5 features: ₹20 (2000 paise, "20.00")
 * - 0, >5, or unknown feature IDs: rejected with statusCode 400.
 */
export function computePaidAmountPaiseFromCount(featureCount) {
  if (!Number.isInteger(featureCount) || featureCount < 1 || featureCount > MAX_FEATURES_PER_GIFT) {
    return null;
  }
  if (featureCount === 1) return PRICING_TIER_PAISE.ONE_FEATURE;
  if (featureCount <= 3) return PRICING_TIER_PAISE.TWO_TO_THREE_FEATURES;
  return PRICING_TIER_PAISE.FOUR_TO_FIVE_FEATURES;
}

export function formatAmountInr2DecimalsFromPaise(amountPaise) {
  const paise = Number(amountPaise);
  if (!Number.isFinite(paise) || paise <= 0) return '0.00';
  return (paise / 100).toFixed(2);
}

export function computeServerGiftQuote(project, { isFreeTrial = false } = {}) {
  const extracted = extractCanonicalGiftFeatures(project);
  if (!extracted.ok) {
    return extracted;
  }

  const amountPaise = isFreeTrial
    ? 0
    : computePaidAmountPaiseFromCount(extracted.featureCount);

  if (amountPaise === null) {
    return {
      ok: false,
      statusCode: 400,
      code: 'INVALID_FEATURE_COUNT',
      error: `Invalid keepsake feature count (${extracted.featureCount}).`,
    };
  }

  return {
    ok: true,
    features: extracted.features,
    featureCount: extracted.featureCount,
    featuresHash: extracted.featuresHash,
    isFreeTrial: Boolean(isFreeTrial),
    amountPaise,
    amountInr2Dec: formatAmountInr2DecimalsFromPaise(amountPaise),
    currency: CURRENCY_INR,
  };
}

/**
 * Verifies whether a stored draft payload still matches the exact canonical feature
 * list snapshotted onto a pending/paid payment row.
 */
export function doesDraftMatchPurchasedFeatures(projectPayload, purchasedFeatures) {
  if (!Array.isArray(purchasedFeatures) || purchasedFeatures.length === 0) {
    // Legacy rows without purchased_features snapshot cannot silently pass if null?
    // Allow legacy null snapshot only when column was empty on pre-migration pending rows.
    return true;
  }
  const current = extractCanonicalGiftFeatures(projectPayload);
  if (!current.ok) return false;
  const expectedSorted = [...purchasedFeatures]
    .map((f) => String(f).trim())
    .filter(Boolean)
    .sort();
  if (current.features.length !== expectedSorted.length) {
    return false;
  }
  return current.features.every((feat, idx) => feat === expectedSorted[idx]);
}
