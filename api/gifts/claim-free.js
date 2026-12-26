import { createClient } from '@supabase/supabase-js';
import { computeServerGiftQuote } from '../_pricing.js';
import {
  computeExpiryIso,
  extractBearerToken,
  parseRequestBody,
  reportServerSentryEvent,
  resolveGiftDisplayTitle,
  sanitizeHashField,
  sendBrevoReceiptEmail,
} from '../payu/_utils.js';

export function createClaimFreeDeps(req) {
  const supabaseUrl =
    process.env.SUPABASE_URL?.trim() || process.env.VITE_SUPABASE_URL?.trim() || '';
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || '';
  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      'Server configuration missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.'
    );
  }

  const rawAppUrl = process.env.APP_BASE_URL?.trim().replace(/\/+$/, '') || '';
  const forwardedHost = req?.headers?.['x-forwarded-host'] || req?.headers?.host || '';
  const forwardedProto = req?.headers?.['x-forwarded-proto'] || 'https';
  const appBaseUrl =
    rawAppUrl || (forwardedHost ? `${forwardedProto}://${forwardedHost}` : '');

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return {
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
          return {
            ok: false,
            outcome: 'already_claimed',
            reason: 'Your free 1st gift has already been used.',
          };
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

    async sendReceiptEmail(emailParams) {
      return sendBrevoReceiptEmail(emailParams);
    },

    async reportSentry(eventParams) {
      return reportServerSentryEvent(eventParams);
    },
  };
}

export async function handleClaimFreeGift({ authHeader, body }, deps) {
  const token = extractBearerToken(authHeader);
  if (!token) {
    return { status: 401, body: { error: 'Missing Authorization bearer token.' } };
  }

  const user = await deps.getUserFromToken(token);
  if (!user?.id) {
    return { status: 401, body: { error: 'Invalid or expired session token.' } };
  }

  if (user.is_anonymous) {
    return {
      status: 403,
      body: {
        error: 'The free 1st gift trial requires signing in with a verified email account.',
        code: 'ANONYMOUS_NOT_ELIGIBLE',
      },
    };
  }

  if (!user.email_confirmed_at) {
    return {
      status: 403,
      body: {
        error: 'Please verify your email via OTP before claiming your free first gift.',
        code: 'EMAIL_NOT_VERIFIED',
      },
    };
  }

  const rawOrderId = body?.orderId ?? body?.giftId ?? body?.gift_id;
  const giftIdParam = typeof rawOrderId === 'string' ? rawOrderId.trim() : '';
  if (!giftIdParam || giftIdParam.length > 128) {
    return { status: 400, body: { error: 'A valid order/gift ID is required.' } };
  }

  const gift = await deps.findGiftByIdOrSlug(giftIdParam);
  if (!gift) {
    return { status: 404, body: { error: 'Gift draft not found.' } };
  }

  if (!gift.user_id || gift.user_id !== user.id) {
    return {
      status: 403,
      body: { error: 'You do not have permission to publish this gift.' },
    };
  }

  if (gift.status === 'finalised' || gift.active_payment_status === 'paid') {
    return {
      status: 409,
      body: { error: 'This keepsake has already been finalised.' },
    };
  }

  // Enforce server-side feature validation (1..5 valid canonical features)
  const quote = computeServerGiftQuote(gift.payload, { isFreeTrial: true });
  if (!quote.ok) {
    return {
      status: quote.statusCode,
      body: { error: quote.error, code: quote.code },
    };
  }

  const now = deps.now ? deps.now() : new Date();
  const { finalisedAt, expiresAt } = computeExpiryIso(now);
  const giftTitle = resolveGiftDisplayTitle(gift);
  const buyerEmail = sanitizeHashField(
    (typeof body?.email === 'string' && body.email.trim()) || user.email || '',
    120
  );
  const buyerFirstname = sanitizeHashField(
    (typeof body?.firstname === 'string' && body.firstname.trim()) ||
      (buyerEmail ? buyerEmail.split('@')[0] : '') ||
      'Creator',
    60
  );

  const claimResult = await deps.claimFreeFirstGiftAtomic({
    userId: user.id,
    giftId: gift.id,
    giftSlug: gift.slug,
    giftTitle,
    features: quote.features,
    featureCount: quote.featureCount,
    finalisedAt,
    expiresAt,
    buyerEmail,
    buyerName: buyerFirstname,
  });

  if (!claimResult.ok) {
    return {
      status: 409,
      body: {
        error: claimResult.reason || 'Your free 1st gift has already been used.',
        code:
          claimResult.outcome === 'already_finalised'
            ? 'ALREADY_FINALISED'
            : 'FREE_GIFT_ALREADY_CLAIMED',
      },
    };
  }

  if (deps.sendReceiptEmail && buyerEmail && deps.appBaseUrl) {
    try {
      await deps.sendReceiptEmail({
        toEmail: buyerEmail,
        toName: buyerFirstname,
        giftTitle,
        giftUrl: `${deps.appBaseUrl}/gift/${gift.slug}`,
        amountFormatted: 'Free (1st Gift Trial)',
        txnid: 'FREE_TRIAL',
        mihpayid: '—',
      });
    } catch {
      // Email failure must never roll back a completed free claim
    }
  }

  return {
    status: 200,
    body: {
      ok: true,
      free: true,
      features: quote.features,
      featureCount: quote.featureCount,
      gift: claimResult.gift,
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
    deps = createClaimFreeDeps(req);
    const body = await parseRequestBody(req);
    const result = await handleClaimFreeGift(
      {
        authHeader: req.headers?.authorization ?? req.headers?.Authorization,
        body,
      },
      deps
    );
    res.status(result.status).json(result.body);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to claim free keepsake.';
    if (deps?.reportSentry) {
      await deps.reportSentry({
        message: 'Free first gift claim failed',
        level: 'error',
        tags: { eventType: 'gift_claim_free_error' },
      });
    }
    res.status(500).json({ error: message });
  }
}
