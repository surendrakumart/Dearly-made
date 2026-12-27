import {
  createPayuServerDeps,
  extractBearerToken,
  parseRequestBody,
  sendBrevoRecoverySummaryEmail,
} from '../payu/_utils.js';

const EMAIL_COOLDOWN_MS = 30_000;
const recentEmailRequests = new Map();

export function resetRecoveryCooldowns() {
  recentEmailRequests.clear();
}

export function isValidRecoveryEmail(raw) {
  const email = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  return Boolean(email && email.length <= 160 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email));
}

export async function handleRecoverGifts({ authHeader, body }, deps) {
  const rawEmail = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (!isValidRecoveryEmail(rawEmail)) {
    return {
      status: 400,
      body: { error: 'Please enter a valid checkout email address.' },
    };
  }

  const nowMs = deps.now ? deps.now().getTime() : Date.now();
  const lastAt = recentEmailRequests.get(rawEmail) || 0;
  const skipCooldown = Boolean(deps.skipCooldown);

  let optionalUser = null;
  const token = extractBearerToken(authHeader);
  if (token && deps.getUserFromToken) {
    optionalUser = await deps.getUserFromToken(token);
  }

  const rows = deps.findRecoverablePaymentsByEmail
    ? await deps.findRecoverablePaymentsByEmail(rawEmail)
    : [];

  const giftOrders = rows
    .filter((row) => row && row.payment_type !== 'premium_pass')
    .map((row) => {
      const isPaid = row.payment_status === 'paid' || row.status === 'paid';
      const giftUrl = isPaid
        ? `${deps.appBaseUrl}/gift/${row.gift_id}`
        : `${deps.appBaseUrl}/?payment=pending&order=${encodeURIComponent(row.gift_id)}`;
      return {
        row,
        orderId: row.gift_id,
        giftTitle: row.gift_title || 'Adorelet Keepsake',
        status: isPaid ? 'paid' : 'pending',
        txnid: row.txnid || null,
        paidAt: row.paid_at || null,
        giftUrl,
      };
    });

  let emailDispatched = false;
  if (giftOrders.length > 0 && deps.sendRecoveryEmail && (skipCooldown || nowMs - lastAt >= EMAIL_COOLDOWN_MS)) {
    recentEmailRequests.set(rawEmail, nowMs);
    try {
      const emailRes = await deps.sendRecoveryEmail({
        toEmail: rawEmail,
        orders: giftOrders.map(({ orderId, giftTitle, status, txnid, giftUrl }) => ({
          orderId,
          giftTitle,
          status,
          txnid,
          giftUrl,
        })),
      });
      emailDispatched = Boolean(emailRes?.sent);
    } catch {
      emailDispatched = false;
    }
  }

  // Only return direct gift URLs in JSON when the caller holds a valid session matching row.user_id
  const ownedOrders = optionalUser?.id
    ? giftOrders
        .filter((entry) => entry.row.user_id && entry.row.user_id === optionalUser.id)
        .map(({ orderId, giftTitle, status, txnid, paidAt, giftUrl }) => ({
          orderId,
          giftTitle,
          status,
          txnid,
          paidAt,
          giftUrl,
        }))
    : undefined;

  return {
    status: 200,
    body: {
      ok: true,
      emailDispatched,
      message:
        'If we found any keepsakes linked to that checkout email, we have emailed their live gift links and payment status to your inbox.',
      ...(ownedOrders && ownedOrders.length > 0 ? { orders: ownedOrders } : {}),
    },
  };
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Method Not Allowed' });
    return;
  }

  let deps;
  try {
    const baseDeps = createPayuServerDeps();
    deps = {
      ...baseDeps,
      async sendRecoveryEmail(params) {
        return sendBrevoRecoverySummaryEmail(params);
      },
    };
    const body = await parseRequestBody(req);
    const result = await handleRecoverGifts(
      {
        authHeader: req.headers?.authorization ?? req.headers?.Authorization,
        body,
      },
      deps
    );
    res.status(result.status).json(result.body);
  } catch (err) {
    if (deps?.reportSentry) {
      await deps.reportSentry({
        message: 'Gift recovery endpoint error',
        level: 'error',
        tags: { eventType: 'gift_recover_error' },
      });
    }
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Unable to process recovery request.',
    });
  }
}
