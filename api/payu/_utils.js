import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import {
  CURRENCY_INR,
  PREMIUM_PASS_DAYS,
  PREMIUM_PASS_GIFTS,
  PREMIUM_PASS_PRICE_INR_2DEC,
  PREMIUM_PASS_PRICE_PAISE,
  PRICING_TIER_PAISE,
  computePaidAmountPaiseFromCount,
  computeServerGiftQuote,
  doesDraftMatchPurchasedFeatures,
  extractCanonicalGiftFeatures,
  formatAmountInr2DecimalsFromPaise,
} from '../_pricing.js';

export {
  CURRENCY_INR,
  PREMIUM_PASS_DAYS,
  PREMIUM_PASS_GIFTS,
  PREMIUM_PASS_PRICE_INR_2DEC,
  PREMIUM_PASS_PRICE_PAISE,
  PRICING_TIER_PAISE,
  computeServerGiftQuote,
  doesDraftMatchPurchasedFeatures,
  extractCanonicalGiftFeatures,
};
export const GIFT_EXPIRY_DAYS = 90;

export const PAYU_ENDPOINTS = {
  test: {
    paymentUrl: 'https://test.payu.in/_payment',
    verifyUrl: 'https://test.payu.in/merchant/postservice.php?form=2',
  },
  live: {
    paymentUrl: 'https://secure.payu.in/_payment',
    verifyUrl: 'https://info.payu.in/merchant/postservice.php?form=2',
  },
};

/**
 * Resolves PAYU_MODE strictly ("test" or "live"), defaulting safely to "test"
 * when unset and failing loudly if configured with any invalid value.
 */
export function resolvePayuMode(rawMode = process.env.PAYU_MODE) {
  if (rawMode === undefined || rawMode === null || String(rawMode).trim() === '') {
    return 'test';
  }
  const normalized = String(rawMode).trim();
  if (normalized !== 'test' && normalized !== 'live') {
    throw new Error(
      `Invalid PAYU_MODE "${normalized}". Expected strictly "test" or "live".`
    );
  }
  return normalized;
}

export function getPayuEndpoints(mode) {
  const validMode = resolvePayuMode(mode);
  return PAYU_ENDPOINTS[validMode];
}

export function resolveAppBaseUrl(rawUrl = process.env.APP_BASE_URL) {
  const trimmed = typeof rawUrl === 'string' ? rawUrl.trim().replace(/\/+$/, '') : '';
  if (!trimmed) {
    throw new Error(
      'Server configuration missing APP_BASE_URL (canonical HTTPS origin without trailing slash).'
    );
  }
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('APP_BASE_URL must be a valid URL.');
  }
  if (parsed.protocol !== 'https:' && parsed.hostname !== 'localhost' && parsed.hostname !== '127.0.0.1') {
    throw new Error('APP_BASE_URL must use https:// in production.');
  }
  return parsed.origin;
}

export function extractBearerToken(authHeader) {
  const raw = Array.isArray(authHeader) ? authHeader[0] : authHeader;
  if (!raw || typeof raw !== 'string') return null;
  const match = raw.match(/^Bearer\s+(.+)$/i);
  const token = match?.[1]?.trim();
  return token || null;
}

export function computeExpiryIso(fromDate = new Date()) {
  const finalisedAt = fromDate.toISOString();
  const expiresAt = new Date(
    fromDate.getTime() + GIFT_EXPIRY_DAYS * 24 * 60 * 60 * 1000
  ).toISOString();
  return { finalisedAt, expiresAt };
}

/**
 * Extracts authoritative distinct active feature count from a saved GiftProject payload.
 * Returns 0 if no valid features exist (rejected server-side with HTTP 400).
 */
export function extractActiveGiftFeatureCount(project) {
  const extracted = extractCanonicalGiftFeatures(project);
  if (extracted.ok) return extracted.featureCount;
  if (project && Array.isArray(project.chapters)) {
    const seen = new Set();
    for (const ch of project.chapters) {
      if (ch && typeof ch.type === 'string' && ch.type.trim()) {
        seen.add(ch.type.trim());
      }
    }
    return seen.size;
  }
  return 0;
}

export function computePaidAmountPaise(featureCount) {
  return computePaidAmountPaiseFromCount(featureCount) ?? 0;
}

export function formatAmountInr2Decimals(amountPaise) {
  return formatAmountInr2DecimalsFromPaise(amountPaise);
}

export function normalizeAmountString(value) {
  if (value === undefined || value === null || value === '') return null;
  const num = typeof value === 'number' ? value : Number(String(value).trim());
  if (!Number.isFinite(num) || num <= 0) return null;
  return num.toFixed(2);
}

export function sanitizeHashField(value, maxLen = 100) {
  if (value === undefined || value === null) return '';
  return String(value)
    .replace(/[|\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function sanitizeAsciiProductInfo(value, maxLen = 96) {
  const clean = sanitizeHashField(value, maxLen)
    .replace(/[^\x20-\x7E]/g, '')
    .trim();
  return clean || 'Adorelet Keepsake';
}

export function sanitizePhone(value) {
  if (typeof value !== 'string') return '';
  const digits = value.replace(/[^\d]/g, '');
  if (digits.length > 10 && digits.startsWith('91')) {
    return digits.slice(-10);
  }
  return digits.slice(0, 15);
}

/**
 * Generates a unique PayU txnid (max 25 alphanumeric/underscore chars).
 */
export function generatePayuTxnId() {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `DM_${ts}_${rand}`.slice(0, 25);
}

export function sha512Hex(input) {
  return crypto.createHash('sha512').update(String(input), 'utf8').digest('hex');
}

export function timingSafeHexEqual(expectedHex, providedHex) {
  if (
    typeof expectedHex !== 'string' ||
    typeof providedHex !== 'string' ||
    !expectedHex.trim() ||
    !providedHex.trim()
  ) {
    return false;
  }
  const a = Buffer.from(expectedHex.trim().toLowerCase(), 'utf8');
  const b = Buffer.from(providedHex.trim().toLowerCase(), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * PayU Request Hash:
 * sha512(key|txnid|amount|productinfo|firstname|email|udf1|udf2|udf3|udf4|udf5||||||SALT)
 */
export function generatePayuRequestHash({
  key,
  txnid,
  amount,
  productinfo,
  firstname,
  email,
  udf1 = '',
  udf2 = '',
  udf3 = '',
  udf4 = '',
  udf5 = '',
  salt,
}) {
  const hashString = [
    key,
    txnid,
    amount,
    productinfo,
    firstname,
    email,
    udf1,
    udf2,
    udf3,
    udf4,
    udf5,
    '',
    '',
    '',
    '',
    '',
    salt,
  ].join('|');

  return sha512Hex(hashString);
}

/**
 * PayU Reverse Hash:
 * sha512(SALT|status|udf10|udf9|udf8|udf7|udf6|udf5|udf4|udf3|udf2|udf1|email|firstname|productinfo|amount|txnid|key)
 * If additionalCharges or additional_charges is present and non-empty, prepend `${val}|` before SALT.
 */
export function generatePayuReverseHash({
  salt,
  status = '',
  udf10 = '',
  udf9 = '',
  udf8 = '',
  udf7 = '',
  udf6 = '',
  udf5 = '',
  udf4 = '',
  udf3 = '',
  udf2 = '',
  udf1 = '',
  email = '',
  firstname = '',
  productinfo = '',
  amount = '',
  txnid = '',
  key = '',
  additionalCharges = '',
}) {
  const fields = [
    salt,
    status ?? '',
    udf10 ?? '',
    udf9 ?? '',
    udf8 ?? '',
    udf7 ?? '',
    udf6 ?? '',
    udf5 ?? '',
    udf4 ?? '',
    udf3 ?? '',
    udf2 ?? '',
    udf1 ?? '',
    email ?? '',
    firstname ?? '',
    productinfo ?? '',
    amount ?? '',
    txnid ?? '',
    key ?? '',
  ];

  const extra =
    additionalCharges !== undefined && additionalCharges !== null
      ? String(additionalCharges).trim()
      : '';
  const hashString = extra ? [extra, ...fields].join('|') : fields.join('|');
  return sha512Hex(hashString);
}

export function verifyPayuReverseHash(payload, { key, salt }) {
  if (!payload || typeof payload !== 'object' || !key || !salt) return false;
  const providedHash = typeof payload.hash === 'string' ? payload.hash : '';
  if (!providedHash) return false;

  const additionalCharges =
    payload.additionalCharges ?? payload.additional_charges ?? '';

  const expectedHash = generatePayuReverseHash({
    salt,
    status: payload.status ?? '',
    udf10: payload.udf10 ?? '',
    udf9: payload.udf9 ?? '',
    udf8: payload.udf8 ?? '',
    udf7: payload.udf7 ?? '',
    udf6: payload.udf6 ?? '',
    udf5: payload.udf5 ?? '',
    udf4: payload.udf4 ?? '',
    udf3: payload.udf3 ?? '',
    udf2: payload.udf2 ?? '',
    udf1: payload.udf1 ?? '',
    email: payload.email ?? '',
    firstname: payload.firstname ?? '',
    productinfo: payload.productinfo ?? '',
    amount: payload.amount ?? '',
    txnid: payload.txnid ?? '',
    key: payload.key ?? key,
    additionalCharges,
  });

  return timingSafeHexEqual(expectedHash, providedHash);
}

/**
 * PayU Verify Payment API Hash:
 * sha512(key|command|var1|SALT)
 */
export function generatePayuVerifyHash({
  key,
  command = 'verify_payment',
  var1,
  salt,
}) {
  return sha512Hex([key, command, var1, salt].join('|'));
}

/**
 * Parses JSON and application/x-www-form-urlencoded POST bodies safely.
 */
export async function parseRequestBody(req) {
  const contentType = String(
    req?.headers?.['content-type'] || req?.headers?.['Content-Type'] || ''
  ).toLowerCase();

  if (req?.body !== undefined && req?.body !== null) {
    if (Buffer.isBuffer(req.body)) {
      return decodeBodyString(req.body.toString('utf8'), contentType);
    }
    if (typeof req.body === 'string') {
      return decodeBodyString(req.body, contentType);
    }
    if (typeof req.body === 'object') {
      return { ...req.body };
    }
  }

  if (req && typeof req[Symbol.asyncIterator] === 'function') {
    const chunks = [];
    let totalBytes = 0;
    const MAX_BYTES = 256 * 1024;
    for await (const chunk of req) {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk));
      totalBytes += buf.length;
      if (totalBytes > MAX_BYTES) {
        throw new Error('Request payload exceeds maximum allowed size.');
      }
      chunks.push(buf);
    }
    const rawText = Buffer.concat(chunks).toString('utf8');
    return decodeBodyString(rawText, contentType);
  }

  return {};
}

export function decodeBodyString(rawText, contentType = '') {
  const trimmed = typeof rawText === 'string' ? rawText.trim() : '';
  if (!trimmed) return {};

  const ct = String(contentType).toLowerCase();
  if (ct.includes('application/x-www-form-urlencoded')) {
    return Object.fromEntries(new URLSearchParams(trimmed).entries());
  }

  if (ct.includes('application/json') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  if (trimmed.includes('=')) {
    return Object.fromEntries(new URLSearchParams(trimmed).entries());
  }

  return {};
}

export function buildSafePaymentMetadata(payload = {}, source = 'callback') {
  const safe = { source };
  const allowKeys = [
    'status',
    'unmappedstatus',
    'mode',
    'bankcode',
    'pg_type',
    'bank_ref_num',
    'addedon',
    'field9',
    'error',
    'error_Message',
    'amt',
  ];
  for (const key of allowKeys) {
    const val = payload[key];
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      safe[key] = String(val).trim().slice(0, 240);
    }
  }
  return safe;
}

export function mergePaymentMetadata(existingMeta, nextMeta) {
  const base =
    existingMeta && typeof existingMeta === 'object' ? existingMeta : {};
  const next = nextMeta && typeof nextMeta === 'object' ? nextMeta : {};
  const merged = { ...next };
  const preserveKeys = [
    'buyer_email',
    'buyer_name',
    'buyer_phone',
    'purchased_features',
    'payment_type',
    'gifts_total',
    'duration_days',
  ];
  for (const key of preserveKeys) {
    if (merged[key] === undefined && base[key] !== undefined && base[key] !== null) {
      merged[key] = base[key];
    }
  }
  return merged;
}

export function classifyVerifiedPayuStatus(statusRaw, unmappedRaw, field9Raw) {
  const status = String(statusRaw || '').trim().toLowerCase();
  const unmapped = String(unmappedRaw || '').trim().toLowerCase();
  const field9 = String(field9Raw || '').trim().toLowerCase();

  if (status === 'success') {
    if (!unmapped || unmapped === 'captured') {
      return 'paid';
    }
    if (unmapped === 'pending' || unmapped === 'in progress' || unmapped === 'initiated') {
      return 'pending';
    }
    if (unmapped === 'usercancelled' || unmapped === 'dropped' || unmapped === 'bounced') {
      return 'cancelled';
    }
    return 'failed';
  }

  if (status === 'pending' || status === 'in progress' || status === 'initiated') {
    return 'pending';
  }

  if (
    status === 'cancelled' ||
    status === 'canceled' ||
    status === 'usercancelled' ||
    status === 'dropped' ||
    status === 'bounced' ||
    unmapped === 'usercancelled' ||
    unmapped === 'dropped' ||
    unmapped === 'bounced' ||
    field9.includes('cancel')
  ) {
    return 'cancelled';
  }

  return 'failed';
}

export async function callPayuVerifyPaymentApi({
  txnid,
  key,
  salt,
  verifyUrl,
  fetchImpl = fetch,
}) {
  const hash = generatePayuVerifyHash({
    key,
    command: 'verify_payment',
    var1: txnid,
    salt,
  });

  const body = new URLSearchParams({
    key,
    command: 'verify_payment',
    var1: txnid,
    hash,
  });

  const response = await fetchImpl(verifyUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
    },
    body: body.toString(),
  });

  const rawJson = await response.json().catch(() => null);
  const detailsMap =
    rawJson && typeof rawJson === 'object' ? rawJson.transaction_details : null;
  const txnDetail =
    detailsMap && typeof detailsMap === 'object'
      ? detailsMap[txnid] || Object.values(detailsMap)[0]
      : null;

  if (!response.ok || !rawJson || Number(rawJson.status) !== 1 || !txnDetail) {
    return {
      ok: false,
      txnid,
      status: 'pending',
      unmappedstatus: '',
      mihpayid: '',
      amt: null,
      mode: '',
      error_Message:
        (rawJson && typeof rawJson.msg === 'string' && rawJson.msg) ||
        'PayU verification did not return transaction details.',
    };
  }

  return {
    ok: true,
    txnid: String(txnDetail.txnid || txnid),
    status: String(txnDetail.status || ''),
    unmappedstatus: String(txnDetail.unmappedstatus || ''),
    mihpayid: String(txnDetail.mihpayid || ''),
    amt: normalizeAmountString(txnDetail.amt ?? txnDetail.transaction_amount),
    mode: String(txnDetail.mode || ''),
    error_Message: String(txnDetail.error_Message || txnDetail.field9 || ''),
    bank_ref_num: String(txnDetail.bank_ref_num || ''),
    bankcode: String(txnDetail.bankcode || ''),
    addedon: String(txnDetail.addedon || ''),
  };
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Reports sanitized server-side payment events to Sentry when SENTRY_DSN is set.
 * Never includes PAYU_KEY, PAYU_SALT, raw hashes, or phone numbers.
 */
export async function reportServerSentryEvent({
  message,
  level = 'error',
  tags = {},
  extra = {},
  fetchImpl = fetch,
}) {
  const dsn = process.env.SENTRY_DSN?.trim() || '';
  const safeTags = {
    source: 'payu_api',
    ...(tags.txnid ? { txnid: String(tags.txnid).slice(0, 40) } : {}),
    ...(tags.eventType ? { eventType: String(tags.eventType).slice(0, 60) } : {}),
    ...(tags.mode ? { mode: String(tags.mode).slice(0, 16) } : {}),
  };

  if (!dsn) {
    console.warn(`[Adorelet][${level}] ${message}`, safeTags);
    return false;
  }

  try {
    const parsed = new URL(dsn);
    const projectId = parsed.pathname.replace(/^\/+/, '');
    const publicKey = parsed.username;
    if (!projectId || !publicKey) return false;

    const storeUrl = `${parsed.protocol}//${parsed.host}/api/${projectId}/store/`;
    await fetchImpl(storeUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Sentry-Auth': `Sentry sentry_version=7, sentry_key=${publicKey}, sentry_client=adorelet-vercel/1.0`,
      },
      body: JSON.stringify({
        event_id: crypto.randomBytes(16).toString('hex'),
        timestamp: new Date().toISOString(),
        platform: 'node',
        level,
        message: String(message).slice(0, 300),
        tags: safeTags,
        extra: {
          ...(extra.orderId ? { orderId: String(extra.orderId).slice(0, 80) } : {}),
          ...(extra.status ? { status: String(extra.status).slice(0, 40) } : {}),
        },
      }),
    });
    return true;
  } catch {
    return false;
  }
}

export async function sendBrevoReceiptEmail({
  toEmail,
  toName,
  giftTitle,
  giftUrl,
  amountFormatted,
  txnid,
  mihpayid,
  paymentType = 'gift',
  premiumGiftsTotal = PREMIUM_PASS_GIFTS,
  premiumDays = PREMIUM_PASS_DAYS,
  fetchImpl = fetch,
}) {
  const apiKey = process.env.BREVO_API_KEY?.trim() || '';
  if (!apiKey || !toEmail) {
    return { sent: false, reason: !apiKey ? 'missing_brevo_key' : 'missing_email' };
  }

  const senderEmail =
    process.env.BREVO_SENDER_EMAIL?.trim() || 'no-reply@adorelet.app';
  const senderName = process.env.BREVO_SENDER_NAME?.trim() || 'Adorelet';

  const safeName = escapeHtml(toName || 'Creator');
  const isPremiumPass = paymentType === 'premium_pass';
  const safeTitle = escapeHtml(
    giftTitle || (isPremiumPass ? 'Adorelet Premium (30-Day Pass)' : 'Your Handmade Keepsake')
  );
  const safeUrl = escapeHtml(giftUrl);
  const safeAmount = escapeHtml(amountFormatted);
  const safeTxn = escapeHtml(txnid || 'Free 1st Gift');
  const safeMih = escapeHtml(mihpayid || '—');

  const htmlContent = isPremiumPass
    ? `
    <div style="font-family: Georgia, serif; background-color: #FAF7F0; color: #233329; padding: 28px; border-radius: 16px; border: 1px solid #D8C39E; max-width: 560px; margin: 0 auto;">
      <p style="font-size: 12px; letter-spacing: 0.12em; text-transform: uppercase; color: #4F6354; margin: 0 0 8px;">Adorelet Premium</p>
      <h1 style="font-size: 24px; margin: 0 0 12px; color: #233329;">Your 30-day Adorelet Premium pass is active</h1>
      <p style="font-size: 14px; line-height: 1.6; margin: 0 0 16px;">Hi ${safeName}, thank you for upgrading to <strong>${safeTitle}</strong>. You now have <strong>${premiumGiftsTotal} keepsake gifts</strong> to publish over the next <strong>${premiumDays} days</strong>.</p>
      <p style="margin: 0 0 20px;"><a href="${safeUrl}" style="display: inline-block; background-color: #233529; color: #FAF7F0; text-decoration: none; padding: 12px 22px; border-radius: 999px; font-family: sans-serif; font-size: 13px; font-weight: 600;">Open Craft Studio</a></p>
      <div style="background-color: #FFFFFF; border: 1px solid #D8C39E; border-radius: 12px; padding: 14px 16px; font-family: sans-serif; font-size: 12px; color: #4A554E;">
        <div><strong>Amount:</strong> ${safeAmount}</div>
        <div style="margin-top: 4px;"><strong>Allowance:</strong> ${premiumGiftsTotal} gifts &middot; ${premiumDays} days</div>
        <div style="margin-top: 4px;"><strong>Transaction ID:</strong> ${safeTxn}</div>
        <div style="margin-top: 4px;"><strong>PayU Reference:</strong> ${safeMih}</div>
      </div>
    </div>
  `.trim()
    : `
    <div style="font-family: Georgia, serif; background-color: #FAF7F0; color: #233329; padding: 28px; border-radius: 16px; border: 1px solid #D8C39E; max-width: 560px; margin: 0 auto;">
      <p style="font-size: 12px; letter-spacing: 0.12em; text-transform: uppercase; color: #4F6354; margin: 0 0 8px;">Adorelet Keepsake</p>
      <h1 style="font-size: 24px; margin: 0 0 12px; color: #233329;">Your gift is sealed &amp; ready to share</h1>
      <p style="font-size: 14px; line-height: 1.6; margin: 0 0 16px;">Hi ${safeName}, thank you for crafting <strong>${safeTitle}</strong>. Your keepsake link stays active for 90 days:</p>
      <p style="margin: 0 0 20px;"><a href="${safeUrl}" style="display: inline-block; background-color: #233529; color: #FAF7F0; text-decoration: none; padding: 12px 22px; border-radius: 999px; font-family: sans-serif; font-size: 13px; font-weight: 600;">Open Shareable Gift Link</a></p>
      <div style="background-color: #FFFFFF; border: 1px solid #D8C39E; border-radius: 12px; padding: 14px 16px; font-family: sans-serif; font-size: 12px; color: #4A554E;">
        <div><strong>Amount:</strong> ${safeAmount}</div>
        <div style="margin-top: 4px;"><strong>Transaction ID:</strong> ${safeTxn}</div>
        <div style="margin-top: 4px;"><strong>PayU Reference:</strong> ${safeMih}</div>
      </div>
    </div>
  `.trim();

  const subject = isPremiumPass
    ? 'Adorelet Premium Activated · Receipt & Pass Details'
    : `Receipt & Share Link: ${String(giftTitle || 'Adorelet Keepsake').slice(0, 70)}`;

  try {
    const res = await fetchImpl('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': apiKey,
        Accept: 'application/json',
      },
      body: JSON.stringify({
        sender: { email: senderEmail, name: senderName },
        to: [{ email: toEmail, name: toName || undefined }],
        subject,
        htmlContent,
      }),
    });
    return { sent: res.ok, status: res.status };
  } catch {
    return { sent: false, reason: 'brevo_request_failed' };
  }
}

export async function sendBrevoRecoverySummaryEmail({
  toEmail,
  orders = [],
  fetchImpl = fetch,
}) {
  const apiKey = process.env.BREVO_API_KEY?.trim() || '';
  if (!apiKey || !toEmail || !Array.isArray(orders) || orders.length === 0) {
    return { sent: false, reason: !apiKey ? 'missing_brevo_key' : 'missing_orders' };
  }

  const senderEmail =
    process.env.BREVO_SENDER_EMAIL?.trim() || 'no-reply@adorelet.app';
  const senderName = process.env.BREVO_SENDER_NAME?.trim() || 'Adorelet';

  const itemsHtml = orders
    .map((order) => {
      const safeTitle = escapeHtml(order.giftTitle || 'Adorelet Keepsake');
      const safeTxn = escapeHtml(order.txnid || '—');
      const isPaid = order.status === 'paid';
      const statusLabel = isPaid ? 'Paid & Live' : 'Pending confirmation';
      const safeUrl = order.giftUrl ? escapeHtml(order.giftUrl) : '';
      return `
        <div style="background-color: #FFFFFF; border: 1px solid #D8C39E; border-radius: 12px; padding: 14px 16px; margin-bottom: 12px; font-family: sans-serif; font-size: 13px; color: #233329;">
          <div style="font-weight: 700; margin-bottom: 4px;">${safeTitle}</div>
          <div style="font-size: 12px; color: #4A554E; margin-bottom: 6px;">Status: <strong>${statusLabel}</strong> &middot; Ref: ${safeTxn}</div>
          ${
            isPaid && safeUrl
              ? `<a href="${safeUrl}" style="display: inline-block; background-color: #233529; color: #FAF7F0; text-decoration: none; padding: 8px 16px; border-radius: 999px; font-size: 12px; font-weight: 600;">Open Gift Link</a>`
              : safeUrl
                ? `<a href="${safeUrl}" style="color: #2B6F71; font-size: 12px; font-weight: 600;">Check Payment Status</a>`
                : ''
          }
        </div>
      `.trim();
    })
    .join('\n');

  const htmlContent = `
    <div style="font-family: Georgia, serif; background-color: #FAF7F0; color: #233329; padding: 28px; border-radius: 16px; border: 1px solid #D8C39E; max-width: 560px; margin: 0 auto;">
      <p style="font-size: 12px; letter-spacing: 0.12em; text-transform: uppercase; color: #4F6354; margin: 0 0 8px;">Adorelet Gift Recovery</p>
      <h1 style="font-size: 24px; margin: 0 0 12px; color: #233329;">Your Adorelet keepsake links</h1>
      <p style="font-size: 14px; line-height: 1.6; margin: 0 0 16px;">Here are the keepsakes and payment statuses linked to this email address:</p>
      ${itemsHtml}
      <p style="font-size: 12px; color: #4A554E; margin: 16px 0 0;">If a payment is still pending confirmation, please wait a few minutes and check status using the link above—do not pay again.</p>
    </div>
  `.trim();

  try {
    const res = await fetchImpl('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': apiKey,
        Accept: 'application/json',
      },
      body: JSON.stringify({
        sender: { email: senderEmail, name: senderName },
        to: [{ email: toEmail }],
        subject: 'Your Adorelet gift links & order status',
        htmlContent,
      }),
    });
    return { sent: res.ok, status: res.status };
  } catch {
    return { sent: false, reason: 'brevo_request_failed' };
  }
}

export function resolveGiftDisplayTitle(gift) {
  const letterRecipient = gift?.payload?.chapters?.find(
    (ch) => ch.type === 'letter'
  )?.data?.recipientName;
  const title =
    gift?.gift_title?.trim() ||
    gift?.title?.trim() ||
    gift?.payload?.title?.trim() ||
    (gift?.recipient_name ? `Gift for ${gift.recipient_name}` : '') ||
    (letterRecipient ? `Gift for ${letterRecipient}` : '');
  return title || 'Adorelet Keepsake';
}

export function createPayuServerDeps() {
  const mode = resolvePayuMode();
  const endpoints = getPayuEndpoints(mode);
  const payuKey = process.env.PAYU_KEY?.trim() || '';
  const payuSalt = process.env.PAYU_SALT?.trim() || '';
  const appBaseUrl = resolveAppBaseUrl();
  const supabaseUrl =
    process.env.SUPABASE_URL?.trim() || process.env.VITE_SUPABASE_URL?.trim() || '';
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || '';

  if (!payuKey || !payuSalt) {
    throw new Error('Server configuration missing PAYU_KEY or PAYU_SALT.');
  }
  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      'Server configuration missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.'
    );
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return {
    payuMode: mode,
    payuKey,
    payuSalt,
    payuPaymentUrl: endpoints.paymentUrl,
    payuVerifyUrl: endpoints.verifyUrl,
    appBaseUrl,

    async getUserFromToken(token) {
      const { data, error } = await supabaseAdmin.auth.getUser(token);
      if (error || !data?.user?.id) return null;
      return {
        id: data.user.id,
        email: data.user.email || null,
        email_confirmed_at: data.user.email_confirmed_at ?? null,
        is_anonymous: Boolean(data.user.is_anonymous),
      };
    },

    async getUserEmailById(userId) {
      try {
        const { data } = await supabaseAdmin.auth.admin.getUserById(userId);
        return data?.user?.email || null;
      } catch {
        return null;
      }
    },

    async findGiftByIdOrSlug(giftId) {
      const fullCols =
        'id, slug, user_id, title, status, finalised_at, published_at, expires_at, purchased_features, active_payment_status, locked_at, recipient_name, payload';
      const baseCols =
        'id, slug, user_id, title, status, finalised_at, expires_at, recipient_name, payload';

      let { data: bySlug, error: slugErr } = await supabaseAdmin
        .from('gifts')
        .select(fullCols)
        .eq('slug', giftId)
        .maybeSingle();

      if (slugErr && /column/i.test(slugErr.message || '')) {
        ({ data: bySlug, error: slugErr } = await supabaseAdmin
          .from('gifts')
          .select(baseCols)
          .eq('slug', giftId)
          .maybeSingle());
      }

      if (!slugErr && bySlug) return bySlug;

      const uuidPattern =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (uuidPattern.test(giftId)) {
        let { data: byId, error: idErr } = await supabaseAdmin
          .from('gifts')
          .select(fullCols)
          .eq('id', giftId)
          .maybeSingle();
        if (idErr && /column/i.test(idErr.message || '')) {
          ({ data: byId } = await supabaseAdmin
            .from('gifts')
            .select(baseCols)
            .eq('id', giftId)
            .maybeSingle());
        }
        if (byId) return byId;
      }
      return null;
    },

    async getFreeGiftUsed(userId) {
      const { data: redemption } = await supabaseAdmin
        .from('free_gift_redemptions')
        .select('id')
        .eq('user_id', userId)
        .maybeSingle();
      if (redemption?.id) return true;

      const { data } = await supabaseAdmin
        .from('profiles')
        .select('free_gift_used')
        .eq('id', userId)
        .maybeSingle();

      if (!data) {
        await supabaseAdmin
          .from('profiles')
          .upsert({ id: userId, free_gift_used: false }, { onConflict: 'id' });
        return false;
      }
      return Boolean(data.free_gift_used);
    },

    async claimFreeFirstGiftAtomic({
      userId,
      giftId,
      giftSlug,
      giftTitle,
      features,
      featureCount,
      finalisedAt,
      expiresAt,
      buyerEmail,
      buyerName,
    }) {
      const { data, error } = await supabaseAdmin.rpc('claim_free_first_gift', {
        p_user_id: userId,
        p_gift_id: giftId,
        p_features: features,
        p_feature_count: featureCount,
        p_finalised_at: finalisedAt,
        p_expires_at: expiresAt,
        p_gift_title: giftTitle || null,
        p_buyer_email: buyerEmail || null,
        p_buyer_name: buyerName || null,
      });

      if (error) {
        const msg = String(error.message || '');
        if (/already_claimed|unique|duplicate/i.test(msg)) {
          return { ok: false, outcome: 'already_claimed', reason: 'Your free 1st gift has already been redeemed.' };
        }
        throw new Error(msg || 'Unable to claim free first gift.');
      }

      const payload = Array.isArray(data) ? data[0] : data;
      if (!payload || payload.ok === false) {
        const code = String(payload?.code || '');
        if (code === 'FREE_GIFT_ALREADY_CLAIMED' || payload?.already_claimed) {
          return {
            ok: false,
            outcome: 'already_claimed',
            reason: payload?.reason || 'Your free 1st gift has already been used.',
          };
        }
        if (code === 'ALREADY_FINALISED') {
          return {
            ok: false,
            outcome: 'already_finalised',
            reason: payload?.reason || 'This keepsake has already been finalised.',
          };
        }
        return {
          ok: false,
          outcome: 'error',
          reason: payload?.reason || 'Unable to claim free first gift.',
        };
      }

      return {
        ok: true,
        outcome: 'claimed',
        gift: payload.gift || {
          id: giftId,
          slug: giftSlug,
          status: 'finalised',
          finalised_at: finalisedAt,
          published_at: finalisedAt,
          expires_at: expiresAt,
          purchased_features: features,
        },
      };
    },

    async finaliseGift({
      giftSlug,
      userId,
      finalisedAt,
      expiresAt,
      purchasedFeatures,
    }) {
      const existing = await this.findGiftByIdOrSlug(giftSlug);
      if (
        existing &&
        existing.user_id === userId &&
        (existing.status === 'finalised' ||
          existing.status === 'paid' ||
          existing.active_payment_status === 'paid')
      ) {
        return existing;
      }

      const resolvedFinalisedAt = existing?.finalised_at || finalisedAt;
      const resolvedExpiresAt = existing?.expires_at || expiresAt;

      const updateFields = {
        status: 'finalised',
        finalised_at: resolvedFinalisedAt,
        published_at: existing?.published_at || resolvedFinalisedAt,
        expires_at: resolvedExpiresAt,
        active_payment_status: 'paid',
        locked_at: existing?.locked_at || resolvedFinalisedAt,
        ...(Array.isArray(purchasedFeatures) && purchasedFeatures.length > 0
          ? { purchased_features: purchasedFeatures }
          : {}),
      };

      let { data, error } = await supabaseAdmin
        .from('gifts')
        .update(updateFields)
        .eq('slug', giftSlug)
        .eq('user_id', userId)
        .eq('status', 'draft')
        .select('slug, user_id, title, status, finalised_at, published_at, expires_at, purchased_features, active_payment_status, recipient_name, payload')
        .single();

      if (error && /column/i.test(error.message || '')) {
        ({ data, error } = await supabaseAdmin
          .from('gifts')
          .update({
            status: 'finalised',
            finalised_at: resolvedFinalisedAt,
            expires_at: resolvedExpiresAt,
          })
          .eq('slug', giftSlug)
          .eq('user_id', userId)
          .eq('status', 'draft')
          .select('slug, user_id, title, status, finalised_at, expires_at, recipient_name, payload')
          .single());
      }

      if (error || !data) {
        throw new Error(error?.message || 'Failed to finalise gift in database.');
      }
      return data;
    },

    async upsertPendingPayuPayment({
      userId,
      giftId,
      giftTitle,
      featureCount,
      purchasedFeatures,
      featuresHash,
      amountPaise,
      amountInr2Dec,
      txnid,
      buyerEmail,
      buyerName,
      buyerPhone,
    }) {
      const nowIso = new Date().toISOString();
      const canonicalFeatures = Array.isArray(purchasedFeatures)
        ? [...purchasedFeatures].sort()
        : [];

      const { error: lockError } = await supabaseAdmin
        .from('gifts')
        .update({
          active_payment_status: 'pending',
          purchased_features: canonicalFeatures,
          locked_at: nowIso,
        })
        .eq('slug', giftId)
        .eq('user_id', userId)
        .eq('status', 'draft');

      if (lockError && !/column/i.test(lockError.message || '')) {
        throw new Error(lockError.message || 'Failed to lock gift features for checkout.');
      }

      const normalizedEmail = buyerEmail ? String(buyerEmail).trim().toLowerCase() : null;

      const insertPayload = {
        user_id: userId,
        gift_id: giftId,
        gift_title: giftTitle,
        feature_count: featureCount,
        purchased_features: canonicalFeatures,
        purchased_features_hash: featuresHash || null,
        amount_paise: amountPaise,
        payment_amount: Number(amountInr2Dec),
        currency: CURRENCY_INR,
        txnid,
        payment_provider: 'payu',
        payment_status: 'pending',
        status: 'pending',
        receipt_email_sent: false,
        payment_metadata: {
          source: 'initiate',
          buyer_email: normalizedEmail,
          buyer_name: buyerName || null,
          buyer_phone: buyerPhone || null,
          purchased_features: canonicalFeatures,
        },
      };

      let { data, error } = await supabaseAdmin
        .from('payments')
        .insert(insertPayload)
        .select('*')
        .single();

      if (error && /column/i.test(error.message || '')) {
        const {
          purchased_features: _pf,
          purchased_features_hash: _pfh,
          ...legacyInsert
        } = insertPayload;
        void _pf;
        void _pfh;
        ({ data, error } = await supabaseAdmin
          .from('payments')
          .insert(legacyInsert)
          .select('*')
          .single());
      }

      if (error || !data) {
        throw new Error(error?.message || 'Failed to store pending PayU transaction.');
      }
      return data;
    },

    async upsertPendingPremiumPayuPayment({
      userId,
      orderId,
      giftTitle,
      amountPaise = PREMIUM_PASS_PRICE_PAISE,
      amountInr2Dec = PREMIUM_PASS_PRICE_INR_2DEC,
      txnid,
      buyerEmail,
      buyerName,
      buyerPhone,
    }) {
      const normalizedEmail = buyerEmail ? String(buyerEmail).trim().toLowerCase() : null;
      const insertPayload = {
        user_id: userId,
        gift_id: orderId,
        gift_title: giftTitle || 'Adorelet Premium (30-Day Pass · 30 Gifts)',
        feature_count: PREMIUM_PASS_GIFTS,
        purchased_features: [],
        purchased_features_hash: null,
        amount_paise: amountPaise,
        payment_amount: Number(amountInr2Dec),
        currency: CURRENCY_INR,
        txnid,
        payment_provider: 'payu',
        payment_type: 'premium_pass',
        payment_status: 'pending',
        status: 'pending',
        receipt_email_sent: false,
        payment_metadata: {
          source: 'initiate',
          payment_type: 'premium_pass',
          buyer_email: normalizedEmail,
          buyer_name: buyerName || null,
          buyer_phone: buyerPhone || null,
          gifts_total: PREMIUM_PASS_GIFTS,
          duration_days: PREMIUM_PASS_DAYS,
        },
      };

      const { data, error } = await supabaseAdmin
        .from('payments')
        .insert(insertPayload)
        .select('*')
        .single();

      if (error || !data) {
        throw new Error(
          error?.message || 'Failed to store pending Adorelet Premium transaction.'
        );
      }
      return data;
    },

    async grantPremiumPassAtomic({
      userId,
      paymentId,
      txnid,
      giftsTotal = PREMIUM_PASS_GIFTS,
      durationDays = PREMIUM_PASS_DAYS,
    }) {
      const { data, error } = await supabaseAdmin.rpc('grant_adorelet_premium_pass', {
        p_user_id: userId,
        p_payment_id: paymentId || null,
        p_txnid: txnid,
        p_gifts_total: giftsTotal,
        p_duration_days: durationDays,
      });

      if (error) {
        throw new Error(error.message || 'Unable to grant Adorelet Premium pass.');
      }

      const payload = Array.isArray(data) ? data[0] : data;
      if (!payload || payload.ok === false || !payload.pass) {
        throw new Error(payload?.reason || 'Unable to grant Adorelet Premium pass.');
      }
      return payload.pass;
    },

    async findPremiumPassByTxnId(txnid) {
      if (!txnid) return null;
      const { data } = await supabaseAdmin
        .from('premium_passes')
        .select('*')
        .eq('txnid', txnid)
        .maybeSingle();
      return data || null;
    },

    async findPaymentByTxnId(txnid) {
      const { data } = await supabaseAdmin
        .from('payments')
        .select('*')
        .eq('txnid', txnid)
        .maybeSingle();
      return data || null;
    },

    async findLatestPaymentByOrderId(orderId, userId) {
      let query = supabaseAdmin
        .from('payments')
        .select('*')
        .eq('gift_id', orderId)
        .order('created_at', { ascending: false })
        .limit(1);

      if (userId) {
        query = query.eq('user_id', userId);
      }

      const { data } = await query;
      return Array.isArray(data) && data.length > 0 ? data[0] : null;
    },

    async findRecentPendingPaymentForGift(giftId, userId, maxAgeMinutes = 20) {
      const sinceIso = new Date(Date.now() - maxAgeMinutes * 60 * 1000).toISOString();
      const { data } = await supabaseAdmin
        .from('payments')
        .select('id, txnid, gift_id, payment_status, status, created_at')
        .eq('gift_id', giftId)
        .eq('user_id', userId)
        .eq('payment_status', 'pending')
        .gte('created_at', sinceIso)
        .order('created_at', { ascending: false })
        .limit(1);
      return Array.isArray(data) && data.length > 0 ? data[0] : null;
    },

    async findRecoverablePaymentsByEmail(email) {
      const normalized = String(email || '').trim().toLowerCase();
      if (!normalized) return [];
      const { data, error } = await supabaseAdmin
        .from('payments')
        .select(
          'id, user_id, gift_id, gift_title, txnid, payu_mihpayid, amount_paise, payment_amount, payment_type, payment_status, status, paid_at, created_at, receipt_email_sent, payment_metadata'
        )
        .in('payment_status', ['paid', 'pending'])
        .eq('payment_metadata->>buyer_email', normalized)
        .order('created_at', { ascending: false })
        .limit(20);
      if (error || !Array.isArray(data)) return [];
      return data;
    },

    async transitionPaymentToPaid({
      paymentRowId,
      txnid,
      mihpayid,
      mode: payMode,
      paidAt,
      metadata,
      existingMetadata,
    }) {
      const mergedMetadata = mergePaymentMetadata(existingMetadata, metadata);
      const { data, error } = await supabaseAdmin
        .from('payments')
        .update({
          status: 'paid',
          payment_status: 'paid',
          payu_mihpayid: mihpayid || null,
          payment_mode: payMode || null,
          paid_at: paidAt,
          payment_metadata: mergedMetadata,
        })
        .eq('id', paymentRowId)
        .eq('txnid', txnid)
        .neq('payment_status', 'paid')
        .select('*')
        .maybeSingle();

      if (error) {
        throw new Error(error.message || 'Failed to transition payment to paid.');
      }

      if (!data) {
        const current = await this.findPaymentByTxnId(txnid);
        return { transitioned: false, payment: current };
      }

      return { transitioned: true, payment: data };
    },

    async markPaymentStatusNonPaid({
      paymentRowId,
      txnid,
      paymentStatus,
      mode: payMode,
      metadata,
      existingMetadata,
    }) {
      const mergedMetadata = mergePaymentMetadata(existingMetadata, metadata);
      const { data } = await supabaseAdmin
        .from('payments')
        .update({
          status: paymentStatus,
          payment_status: paymentStatus,
          payment_mode: payMode || null,
          payment_metadata: mergedMetadata,
        })
        .eq('id', paymentRowId)
        .eq('txnid', txnid)
        .neq('payment_status', 'paid')
        .select('*')
        .maybeSingle();

      if (
        data &&
        (paymentStatus === 'failed' || paymentStatus === 'cancelled') &&
        data.gift_id
      ) {
        await supabaseAdmin
          .from('gifts')
          .update({ active_payment_status: paymentStatus })
          .eq('slug', data.gift_id)
          .eq('user_id', data.user_id)
          .eq('status', 'draft')
          .neq('active_payment_status', 'paid');
      }

      return data || null;
    },

    async claimReceiptEmailSend(paymentRowId) {
      const { data } = await supabaseAdmin
        .from('payments')
        .update({ receipt_email_sent: true })
        .eq('id', paymentRowId)
        .eq('receipt_email_sent', false)
        .select('id')
        .maybeSingle();
      return Boolean(data?.id);
    },

    async releaseReceiptEmailClaim(paymentRowId) {
      await supabaseAdmin
        .from('payments')
        .update({ receipt_email_sent: false })
        .eq('id', paymentRowId);
    },

    async verifyPaymentWithPayu(txnid) {
      return callPayuVerifyPaymentApi({
        txnid,
        key: payuKey,
        salt: payuSalt,
        verifyUrl: endpoints.verifyUrl,
      });
    },

    async sendReceiptEmail(emailParams) {
      return sendBrevoReceiptEmail(emailParams);
    },

    async reportSentry(eventParams) {
      return reportServerSentryEvent({
        ...eventParams,
        tags: {
          mode,
          ...(eventParams.tags || {}),
        },
      });
    },
  };
}

/**
 * Shared idempotent reconciliation helper used by callback, webhook, and verify endpoints.
 * Ensures atomic unpaid/pending -> paid transition and single-send Brevo email delivery.
 */
export async function reconcilePayuTransaction({
  payload,
  source = 'callback',
  allowVerifyFallback = true,
  requireHashMatch = false,
  deps,
}) {
  const txnid = typeof payload?.txnid === 'string' ? payload.txnid.trim() : '';
  if (!txnid) {
    return { statusCode: 400, outcome: 'invalid', reason: 'Missing txnid.' };
  }

  const payloadKey = typeof payload?.key === 'string' ? payload.key.trim() : '';
  const keyMatches = payloadKey === deps.payuKey;
  const hashValid =
    keyMatches &&
    verifyPayuReverseHash(payload, {
      key: deps.payuKey,
      salt: deps.payuSalt,
    });

  const paymentRow = await deps.findPaymentByTxnId(txnid);
  if (!paymentRow) {
    if (requireHashMatch && !hashValid) {
      if (deps.reportSentry) {
        await deps.reportSentry({
          message: 'PayU webhook signature or key verification failed',
          level: 'warning',
          tags: { txnid, eventType: `payu_${source}_invalid_signature` },
        });
      }
      return {
        statusCode: 400,
        outcome: 'invalid_signature',
        paymentStatus: 'failed',
        txnid,
        reason: 'Invalid signature.',
      };
    }
    return { statusCode: 404, outcome: 'not_found', reason: 'Transaction not found.' };
  }

  const expectedAmount =
    normalizeAmountString(paymentRow.payment_amount) ||
    formatAmountInr2Decimals(paymentRow.amount_paise);

  const isPremiumPass =
    paymentRow.payment_type === 'premium_pass' ||
    paymentRow.payment_metadata?.payment_type === 'premium_pass' ||
    payload?.udf2 === 'premium_pass';

  if (
    paymentRow.payment_status === 'paid' ||
    paymentRow.status === 'paid'
  ) {
    if (isPremiumPass) {
      const existingPass =
        (deps.findPremiumPassByTxnId
          ? await deps.findPremiumPassByTxnId(txnid)
          : null) ||
        (deps.grantPremiumPassAtomic
          ? await deps.grantPremiumPassAtomic({
              userId: paymentRow.user_id,
              paymentId: paymentRow.id,
              txnid,
              giftsTotal: PREMIUM_PASS_GIFTS,
              durationDays: PREMIUM_PASS_DAYS,
            })
          : null);
      return {
        statusCode: 200,
        outcome: 'already_paid',
        paymentStatus: 'paid',
        paymentType: 'premium_pass',
        orderId: paymentRow.gift_id,
        txnid,
        payment: paymentRow,
        premiumPass: existingPass,
      };
    }

    const existingGift = deps.findGiftByIdOrSlug
      ? await deps.findGiftByIdOrSlug(paymentRow.gift_id)
      : null;
    const giftAlreadyFinalised = Boolean(
      existingGift &&
        (existingGift.status === 'finalised' ||
          existingGift.status === 'paid' ||
          existingGift.active_payment_status === 'paid')
    );

    if (!giftAlreadyFinalised) {
      const nowIso = (deps.now ? deps.now() : new Date()).toISOString();
      const { finalisedAt, expiresAt } = computeExpiryIso(
        new Date(paymentRow.paid_at || nowIso)
      );
      await deps.finaliseGift({
        giftSlug: paymentRow.gift_id,
        userId: paymentRow.user_id,
        finalisedAt,
        expiresAt: existingGift?.expires_at || expiresAt,
      });
    }

    return {
      statusCode: 200,
      outcome: 'already_paid',
      paymentStatus: 'paid',
      paymentType: 'gift',
      orderId: paymentRow.gift_id,
      txnid,
      payment: paymentRow,
      ...(existingGift ? { gift: existingGift } : {}),
    };
  }

  if (requireHashMatch && !hashValid) {
    if (deps.reportSentry) {
      await deps.reportSentry({
        message: 'PayU webhook signature or key verification failed',
        level: 'warning',
        tags: { txnid, eventType: `payu_${source}_invalid_signature` },
        extra: { orderId: paymentRow.gift_id },
      });
    }
    return {
      statusCode: 400,
      outcome: 'invalid_signature',
      paymentStatus: 'failed',
      orderId: paymentRow.gift_id,
      txnid,
      reason: 'Invalid signature.',
    };
  }

  let effectiveStatus = payload?.status || '';
  let effectiveUnmapped = payload?.unmappedstatus || '';
  let effectiveAmount = normalizeAmountString(payload?.amount);
  let effectiveMihpayid =
    typeof payload?.mihpayid === 'string' ? payload.mihpayid.trim() : '';
  let effectiveMode =
    typeof payload?.mode === 'string' ? payload.mode.trim() : '';
  let effectiveMetaPayload = { ...payload };
  let trustSource = hashValid ? source : `${source}_untrusted`;

  const preliminaryClassification = hashValid
    ? classifyVerifiedPayuStatus(effectiveStatus, effectiveUnmapped, payload?.field9)
    : 'pending';

  if ((!hashValid || preliminaryClassification === 'pending') && allowVerifyFallback) {
    const verifiedRes = await deps.verifyPaymentWithPayu(txnid);
    if (!verifiedRes.ok) {
      const fallbackStatus = hashValid ? 'pending' : 'failed';
      return {
        statusCode: hashValid ? 200 : 400,
        outcome: fallbackStatus,
        paymentStatus: fallbackStatus,
        orderId: paymentRow.gift_id,
        txnid,
        payment: paymentRow,
      };
    }
    effectiveStatus = verifiedRes.status;
    effectiveUnmapped = verifiedRes.unmappedstatus;
    effectiveAmount = verifiedRes.amt;
    effectiveMihpayid = verifiedRes.mihpayid || effectiveMihpayid;
    effectiveMode = verifiedRes.mode || effectiveMode;
    effectiveMetaPayload = { ...effectiveMetaPayload, ...verifiedRes };
    trustSource = `${source}_verify_payment`;
  }

  if (effectiveAmount !== expectedAmount) {
    const metadata = buildSafePaymentMetadata(
      { ...effectiveMetaPayload, error: 'amount_mismatch' },
      trustSource
    );
    await deps.markPaymentStatusNonPaid({
      paymentRowId: paymentRow.id,
      txnid,
      paymentStatus: 'failed',
      mode: effectiveMode,
      metadata,
      existingMetadata: paymentRow.payment_metadata,
    });
    if (deps.reportSentry) {
      await deps.reportSentry({
        message: 'PayU transaction amount mismatch',
        level: 'error',
        tags: { txnid, eventType: `payu_${source}_amount_mismatch` },
        extra: { orderId: paymentRow.gift_id },
      });
    }
    return {
      statusCode: 400,
      outcome: 'amount_mismatch',
      paymentStatus: 'failed',
      orderId: paymentRow.gift_id,
      txnid,
      reason: 'Transaction amount mismatch.',
    };
  }

  const finalClass = classifyVerifiedPayuStatus(
    effectiveStatus,
    effectiveUnmapped,
    effectiveMetaPayload?.error_Message || effectiveMetaPayload?.field9
  );
  const metadata = buildSafePaymentMetadata(effectiveMetaPayload, trustSource);

  if (finalClass === 'paid') {
    if (isPremiumPass) {
      const now = deps.now ? deps.now() : new Date();
      const paidAt = now.toISOString();
      const transition = await deps.transitionPaymentToPaid({
        paymentRowId: paymentRow.id,
        txnid,
        mihpayid: effectiveMihpayid,
        mode: effectiveMode,
        paidAt,
        metadata,
        existingMetadata: paymentRow.payment_metadata,
      });

      const premiumPass = deps.grantPremiumPassAtomic
        ? await deps.grantPremiumPassAtomic({
            userId: paymentRow.user_id,
            paymentId: paymentRow.id,
            txnid,
            giftsTotal: PREMIUM_PASS_GIFTS,
            durationDays: PREMIUM_PASS_DAYS,
          })
        : null;

      if (transition.transitioned || !paymentRow.receipt_email_sent) {
        const emailClaimed = await deps.claimReceiptEmailSend(paymentRow.id);
        if (emailClaimed && deps.sendReceiptEmail) {
          const storedBuyerEmail =
            paymentRow.payment_metadata?.buyer_email ||
            (typeof payload?.email === 'string' ? payload.email.trim() : '') ||
            (deps.getUserEmailById ? await deps.getUserEmailById(paymentRow.user_id) : null);
          const storedBuyerName =
            paymentRow.payment_metadata?.buyer_name ||
            (typeof payload?.firstname === 'string' ? payload.firstname.trim() : '') ||
            'Creator';

          try {
            const emailRes = await deps.sendReceiptEmail({
              toEmail: storedBuyerEmail,
              toName: storedBuyerName,
              giftTitle: paymentRow.gift_title || 'Adorelet Premium (30-Day Pass · 30 Gifts)',
              giftUrl: `${deps.appBaseUrl}/create`,
              amountFormatted: `₹${expectedAmount.replace(/\.00$/, '')}`,
              txnid,
              mihpayid: effectiveMihpayid,
              paymentType: 'premium_pass',
              premiumGiftsTotal: PREMIUM_PASS_GIFTS,
              premiumDays: PREMIUM_PASS_DAYS,
            });
            if (!emailRes?.sent && deps.releaseReceiptEmailClaim) {
              await deps.releaseReceiptEmailClaim(paymentRow.id);
            }
          } catch {
            if (deps.releaseReceiptEmailClaim) {
              await deps.releaseReceiptEmailClaim(paymentRow.id);
            }
          }
        }
      }

      return {
        statusCode: 200,
        outcome: transition.transitioned ? 'paid' : 'already_paid',
        paymentStatus: 'paid',
        paymentType: 'premium_pass',
        orderId: paymentRow.gift_id,
        txnid,
        payment: transition.payment || paymentRow,
        premiumPass,
      };
    }

    const giftForVerification = await deps.findGiftByIdOrSlug(paymentRow.gift_id);
    const snapshotFeatures =
      paymentRow.purchased_features ||
      paymentRow.payment_metadata?.purchased_features;

    if (
      !giftForVerification ||
      !doesDraftMatchPurchasedFeatures(giftForVerification.payload, snapshotFeatures)
    ) {
      const mismatchMeta = buildSafePaymentMetadata(
        { ...effectiveMetaPayload, error: 'feature_mismatch' },
        trustSource
      );
      await deps.markPaymentStatusNonPaid({
        paymentRowId: paymentRow.id,
        txnid,
        paymentStatus: 'failed',
        mode: effectiveMode,
        metadata: mismatchMeta,
        existingMetadata: paymentRow.payment_metadata,
      });
      if (deps.reportSentry) {
        await deps.reportSentry({
          message: 'PayU reconciliation refused due to post-payment draft feature mismatch',
          level: 'error',
          tags: { txnid, eventType: `payu_${source}_feature_mismatch` },
          extra: { orderId: paymentRow.gift_id },
        });
      }
      return {
        statusCode: 400,
        outcome: 'feature_mismatch',
        paymentStatus: 'failed',
        orderId: paymentRow.gift_id,
        txnid,
        reason: 'Draft features were modified after payment initiation.',
      };
    }

    const giftAlreadyFinalised =
      giftForVerification.status === 'finalised' ||
      giftForVerification.status === 'paid' ||
      giftForVerification.active_payment_status === 'paid';

    const now = deps.now ? deps.now() : new Date();
    const { finalisedAt, expiresAt } = computeExpiryIso(now);
    const transition = await deps.transitionPaymentToPaid({
      paymentRowId: paymentRow.id,
      txnid,
      mihpayid: effectiveMihpayid,
      mode: effectiveMode,
      paidAt: finalisedAt,
      metadata,
      existingMetadata: paymentRow.payment_metadata,
    });

    const giftRow = giftAlreadyFinalised
      ? giftForVerification
      : await deps.finaliseGift({
          giftSlug: paymentRow.gift_id,
          userId: paymentRow.user_id,
          finalisedAt,
          expiresAt: giftForVerification.expires_at || expiresAt,
          purchasedFeatures: snapshotFeatures,
        });

    if (transition.transitioned || !paymentRow.receipt_email_sent) {
      const emailClaimed = await deps.claimReceiptEmailSend(paymentRow.id);
      if (emailClaimed && deps.sendReceiptEmail) {
        const storedBuyerEmail =
          paymentRow.payment_metadata?.buyer_email ||
          (typeof payload?.email === 'string' ? payload.email.trim() : '') ||
          (deps.getUserEmailById ? await deps.getUserEmailById(paymentRow.user_id) : null);
        const storedBuyerName =
          paymentRow.payment_metadata?.buyer_name ||
          (typeof payload?.firstname === 'string' ? payload.firstname.trim() : '') ||
          'Creator';
        const giftUrl = `${deps.appBaseUrl}/gift/${paymentRow.gift_id}`;

        try {
          const emailRes = await deps.sendReceiptEmail({
            toEmail: storedBuyerEmail,
            toName: storedBuyerName,
            giftTitle: paymentRow.gift_title || resolveGiftDisplayTitle(giftRow),
            giftUrl,
            amountFormatted: `₹${expectedAmount.replace(/\.00$/, '')}`,
            txnid,
            mihpayid: effectiveMihpayid,
            paymentType: 'gift',
          });
          if (!emailRes?.sent && deps.releaseReceiptEmailClaim) {
            await deps.releaseReceiptEmailClaim(paymentRow.id);
          }
        } catch {
          if (deps.releaseReceiptEmailClaim) {
            await deps.releaseReceiptEmailClaim(paymentRow.id);
          }
        }
      }
    }

    return {
      statusCode: 200,
      outcome: transition.transitioned ? 'paid' : 'already_paid',
      paymentStatus: 'paid',
      paymentType: 'gift',
      orderId: paymentRow.gift_id,
      txnid,
      payment: transition.payment || paymentRow,
      gift: giftRow,
    };
  }

  const nextStatus =
    finalClass === 'pending'
      ? 'pending'
      : finalClass === 'cancelled'
        ? 'cancelled'
        : 'failed';
  const updatedNonPaid = await deps.markPaymentStatusNonPaid({
    paymentRowId: paymentRow.id,
    txnid,
    paymentStatus: nextStatus,
    mode: effectiveMode,
    metadata,
    existingMetadata: paymentRow.payment_metadata,
  });

  return {
    statusCode: 200,
    outcome: nextStatus,
    paymentStatus: nextStatus,
    orderId: paymentRow.gift_id,
    txnid,
    payment: updatedNonPaid || paymentRow,
  };
}
