import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

export const CURRENCY_INR = 'INR';
export const GIFT_EXPIRY_DAYS = 90;

export const PRICING_TIER_PAISE = {
  ONE_FEATURE: 1000, // ₹10
  TWO_TO_THREE_FEATURES: 1500, // ₹15
  FOUR_FEATURES: 2000, // ₹20
  FIVE_PLUS_FEATURES: 2500, // ₹25
};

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
 * Computes authoritative distinct active feature count from a saved GiftProject payload.
 * Mirrors src/utils/giftPricing.ts exactly without importing .ts modules in Node.js ESM.
 */
export function extractActiveGiftFeatureCount(project) {
  if (!project || !Array.isArray(project.chapters) || project.chapters.length === 0) {
    return 1;
  }
  const seen = new Set();
  for (const ch of project.chapters) {
    if (!ch || typeof ch.type !== 'string') continue;
    seen.add(ch.type);
  }
  return Math.max(1, seen.size);
}

export function computePaidAmountPaise(featureCount) {
  const safeCount = Number.isFinite(featureCount)
    ? Math.max(1, Math.floor(featureCount))
    : 1;

  if (safeCount <= 1) return PRICING_TIER_PAISE.ONE_FEATURE;
  if (safeCount <= 3) return PRICING_TIER_PAISE.TWO_TO_THREE_FEATURES;
  if (safeCount === 4) return PRICING_TIER_PAISE.FOUR_FEATURES;
  return PRICING_TIER_PAISE.FIVE_PLUS_FEATURES;
}

export function formatAmountInr2Decimals(amountPaise) {
  const paise = Number(amountPaise);
  if (!Number.isFinite(paise) || paise <= 0) return '0.00';
  return (paise / 100).toFixed(2);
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
  return clean || 'Dearly Made Keepsake';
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

export function classifyVerifiedPayuStatus(statusRaw, unmappedRaw) {
  const status = String(statusRaw || '').trim().toLowerCase();
  const unmapped = String(unmappedRaw || '').trim().toLowerCase();

  if (status === 'success') {
    if (!unmapped || unmapped === 'captured') {
      return 'paid';
    }
    if (unmapped === 'pending' || unmapped === 'in progress' || unmapped === 'initiated') {
      return 'pending';
    }
    return 'failed';
  }

  if (status === 'pending' || status === 'in progress' || status === 'initiated') {
    return 'pending';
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
    console.warn(`[Dearly Made][${level}] ${message}`, safeTags);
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
        'X-Sentry-Auth': `Sentry sentry_version=7, sentry_key=${publicKey}, sentry_client=dearly-made-vercel/1.0`,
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
  fetchImpl = fetch,
}) {
  const apiKey = process.env.BREVO_API_KEY?.trim() || '';
  if (!apiKey || !toEmail) {
    return { sent: false, reason: !apiKey ? 'missing_brevo_key' : 'missing_email' };
  }

  const senderEmail =
    process.env.BREVO_SENDER_EMAIL?.trim() || 'no-reply@dearlymade.app';
  const senderName = process.env.BREVO_SENDER_NAME?.trim() || 'Dearly Made';

  const safeName = escapeHtml(toName || 'Creator');
  const safeTitle = escapeHtml(giftTitle || 'Your Handmade Keepsake');
  const safeUrl = escapeHtml(giftUrl);
  const safeAmount = escapeHtml(amountFormatted);
  const safeTxn = escapeHtml(txnid || 'Free 1st Gift');
  const safeMih = escapeHtml(mihpayid || '—');

  const htmlContent = `
    <div style="font-family: Georgia, serif; background-color: #FAF7F0; color: #233329; padding: 28px; border-radius: 16px; border: 1px solid #D8C39E; max-width: 560px; margin: 0 auto;">
      <p style="font-size: 12px; letter-spacing: 0.12em; text-transform: uppercase; color: #4F6354; margin: 0 0 8px;">Dearly Made Keepsake</p>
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
        subject: `Receipt & Share Link: ${String(giftTitle || 'Dearly Made Keepsake').slice(0, 70)}`,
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
  return title || 'Dearly Made Keepsake';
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
      return { id: data.user.id, email: data.user.email || null };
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
      const { data: bySlug, error: slugErr } = await supabaseAdmin
        .from('gifts')
        .select(
          'id, slug, user_id, title, status, finalised_at, expires_at, recipient_name, payload'
        )
        .eq('slug', giftId)
        .maybeSingle();

      if (!slugErr && bySlug) return bySlug;

      const uuidPattern =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (uuidPattern.test(giftId)) {
        const { data: byId } = await supabaseAdmin
          .from('gifts')
          .select(
            'id, slug, user_id, title, status, finalised_at, expires_at, recipient_name, payload'
          )
          .eq('id', giftId)
          .maybeSingle();
        if (byId) return byId;
      }
      return null;
    },

    async getFreeGiftUsed(userId) {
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

    async consumeFreeGift(userId) {
      await supabaseAdmin
        .from('profiles')
        .upsert(
          { id: userId, free_gift_used: false },
          { onConflict: 'id', ignoreDuplicates: true }
        );

      const { data, error } = await supabaseAdmin
        .from('profiles')
        .update({ free_gift_used: true, updated_at: new Date().toISOString() })
        .eq('id', userId)
        .eq('free_gift_used', false)
        .select('id, free_gift_used')
        .maybeSingle();

      if (error || !data) return false;
      return Boolean(data.free_gift_used);
    },

    async finaliseGift({ giftSlug, userId, finalisedAt, expiresAt }) {
      const { data: existing } = await supabaseAdmin
        .from('gifts')
        .select('slug, user_id, title, status, finalised_at, expires_at, recipient_name, payload')
        .eq('slug', giftSlug)
        .eq('user_id', userId)
        .maybeSingle();

      if (existing?.status === 'finalised') {
        return existing;
      }

      const { data, error } = await supabaseAdmin
        .from('gifts')
        .update({
          status: 'finalised',
          finalised_at: finalisedAt,
          expires_at: expiresAt,
        })
        .eq('slug', giftSlug)
        .eq('user_id', userId)
        .eq('status', 'draft')
        .select('slug, user_id, title, status, finalised_at, expires_at, recipient_name, payload')
        .single();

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
      amountPaise,
      amountInr2Dec,
      txnid,
      buyerEmail,
      buyerName,
    }) {
      const { data, error } = await supabaseAdmin
        .from('payments')
        .insert({
          user_id: userId,
          gift_id: giftId,
          gift_title: giftTitle,
          feature_count: featureCount,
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
            buyer_email: buyerEmail || null,
            buyer_name: buyerName || null,
          },
        })
        .select('*')
        .single();

      if (error || !data) {
        throw new Error(error?.message || 'Failed to store pending PayU transaction.');
      }
      return data;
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

    async transitionPaymentToPaid({
      paymentRowId,
      txnid,
      mihpayid,
      mode: payMode,
      paidAt,
      metadata,
    }) {
      const { data, error } = await supabaseAdmin
        .from('payments')
        .update({
          status: 'paid',
          payment_status: 'paid',
          payu_mihpayid: mihpayid || null,
          payment_mode: payMode || null,
          paid_at: paidAt,
          payment_metadata: metadata,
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
    }) {
      const { data } = await supabaseAdmin
        .from('payments')
        .update({
          status: paymentStatus,
          payment_status: paymentStatus,
          payment_mode: payMode || null,
          payment_metadata: metadata,
        })
        .eq('id', paymentRowId)
        .eq('txnid', txnid)
        .neq('payment_status', 'paid')
        .select('*')
        .maybeSingle();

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

  const paymentRow = await deps.findPaymentByTxnId(txnid);
  if (!paymentRow) {
    return { statusCode: 404, outcome: 'not_found', reason: 'Transaction not found.' };
  }

  const expectedAmount =
    normalizeAmountString(paymentRow.payment_amount) ||
    formatAmountInr2Decimals(paymentRow.amount_paise);

  if (
    paymentRow.payment_status === 'paid' ||
    paymentRow.status === 'paid'
  ) {
    const nowIso = (deps.now ? deps.now() : new Date()).toISOString();
    const { expiresAt } = computeExpiryIso(new Date(paymentRow.paid_at || nowIso));
    await deps.finaliseGift({
      giftSlug: paymentRow.gift_id,
      userId: paymentRow.user_id,
      finalisedAt: paymentRow.paid_at || nowIso,
      expiresAt,
    });
    return {
      statusCode: 200,
      outcome: 'already_paid',
      paymentStatus: 'paid',
      orderId: paymentRow.gift_id,
      txnid,
      payment: paymentRow,
    };
  }

  const payloadKey = typeof payload?.key === 'string' ? payload.key.trim() : '';
  const keyMatches = payloadKey === deps.payuKey;
  const hashValid =
    keyMatches &&
    verifyPayuReverseHash(payload, {
      key: deps.payuKey,
      salt: deps.payuSalt,
    });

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
    ? classifyVerifiedPayuStatus(effectiveStatus, effectiveUnmapped)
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

  const finalClass = classifyVerifiedPayuStatus(effectiveStatus, effectiveUnmapped);
  const metadata = buildSafePaymentMetadata(effectiveMetaPayload, trustSource);

  if (finalClass === 'paid') {
    const now = deps.now ? deps.now() : new Date();
    const { finalisedAt, expiresAt } = computeExpiryIso(now);
    const transition = await deps.transitionPaymentToPaid({
      paymentRowId: paymentRow.id,
      txnid,
      mihpayid: effectiveMihpayid,
      mode: effectiveMode,
      paidAt: finalisedAt,
      metadata,
    });

    const giftRow = await deps.finaliseGift({
      giftSlug: paymentRow.gift_id,
      userId: paymentRow.user_id,
      finalisedAt,
      expiresAt,
    });

    if (transition.transitioned) {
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

        await deps.sendReceiptEmail({
          toEmail: storedBuyerEmail,
          toName: storedBuyerName,
          giftTitle: paymentRow.gift_title || resolveGiftDisplayTitle(giftRow),
          giftUrl,
          amountFormatted: `₹${expectedAmount.replace(/\.00$/, '')}`,
          txnid,
          mihpayid: effectiveMihpayid,
        });
      }
    }

    return {
      statusCode: 200,
      outcome: transition.transitioned ? 'paid' : 'already_paid',
      paymentStatus: 'paid',
      orderId: paymentRow.gift_id,
      txnid,
      payment: transition.payment || paymentRow,
      gift: giftRow,
    };
  }

  const nextStatus = finalClass === 'pending' ? 'pending' : 'failed';
  const updatedNonPaid = await deps.markPaymentStatusNonPaid({
    paymentRowId: paymentRow.id,
    txnid,
    paymentStatus: nextStatus,
    mode: effectiveMode,
    metadata,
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
