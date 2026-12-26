import crypto from 'node:crypto';

export const CURRENCY_INR = 'INR';

export const ALLOWED_GIFT_FEATURE_IDS = [
  'balloons',
  'bouquet',
  'drawing',
  'letter',
  'love_notes',
  'open_when',
  'polaroids',
  'scratch_card',
  'spotify_songs',
];

const ALLOWED_GIFT_FEATURE_SET = new Set(ALLOWED_GIFT_FEATURE_IDS);

export const PRICING_TIER_PAISE = {
  ONE_TO_TWO_FEATURES: 1000, // ₹10 (1-2 items)
  THREE_TO_FOUR_FEATURES: 2000, // ₹20 (3-4 items)
  FIVE_PLUS_FEATURES: 2500, // ₹25 (5+ items, unlimited)
};

export const PREMIUM_PASS_PRICE_PAISE = 15000; // ₹150 one-time
export const PREMIUM_PASS_PRICE_INR_2DEC = '150.00';
export const PREMIUM_PASS_GIFTS = 30;
export const PREMIUM_PASS_DAYS = 30;

/**
 * Extracts and validates the canonical sorted distinct feature list from a GiftProject payload.
 * Supports unlimited keepsake items (1..N) while rejecting 0 features or unknown feature IDs.
 */
export function extractCanonicalGiftFeatures(project) {
  if (!project || typeof project !== 'object' || !Array.isArray(project.chapters)) {
    return {
      ok: false,
      statusCode: 400,
      code: 'NO_FEATURES',
      error: 'Select at least 1 keepsake item before publishing.',
    };
  }

  const featureSet = new Set();

  for (const ch of project.chapters) {
    if (!ch || typeof ch !== 'object' || typeof ch.type !== 'string') {
      return {
        ok: false,
        statusCode: 400,
        code: 'UNKNOWN_FEATURE',
        error: 'Invalid or missing keepsake item type.',
      };
    }

    const normalizedType = ch.type.trim();
    if (normalizedType === 'finale') {
      continue;
    }
    if (!ALLOWED_GIFT_FEATURE_SET.has(normalizedType)) {
      return {
        ok: false,
        statusCode: 400,
        code: 'UNKNOWN_FEATURE',
        error: `Unknown keepsake item "${normalizedType}".`,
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
      error: 'Select at least 1 keepsake item before publishing.',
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
 * - 1–2 items:  ₹10 (1000 paise, "10.00")
 * - 3–4 items:  ₹20 (2000 paise, "20.00")
 * - 5+ items:   ₹25 (2500 paise, "25.00")
 * - 0 or unknown feature IDs: rejected with statusCode 400.
 */
export function computePaidAmountPaiseFromCount(featureCount) {
  if (!Number.isInteger(featureCount) || featureCount < 1) {
    return null;
  }
  if (featureCount <= 2) return PRICING_TIER_PAISE.ONE_TO_TWO_FEATURES;
  if (featureCount <= 4) return PRICING_TIER_PAISE.THREE_TO_FOUR_FEATURES;
  return PRICING_TIER_PAISE.FIVE_PLUS_FEATURES;
}

export function formatAmountInr2DecimalsFromPaise(amountPaise) {
  const paise = Number(amountPaise);
  if (!Number.isFinite(paise) || paise <= 0) return '0.00';
  return (paise / 100).toFixed(2);
}

export function computeServerGiftQuote(project) {
  const extracted = extractCanonicalGiftFeatures(project);
  if (!extracted.ok) {
    return extracted;
  }

  const amountPaise = computePaidAmountPaiseFromCount(extracted.featureCount);

  if (amountPaise === null) {
    return {
      ok: false,
      statusCode: 400,
      code: 'INVALID_FEATURE_COUNT',
      error: `Invalid keepsake item count (${extracted.featureCount}).`,
    };
  }

  return {
    ok: true,
    features: extracted.features,
    featureCount: extracted.featureCount,
    featuresHash: extracted.featuresHash,
    isFreeTrial: false,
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
