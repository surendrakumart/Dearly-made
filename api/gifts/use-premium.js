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

export function createUsePremiumDeps(req) {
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

    async consumePremiumGiftAtomic({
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
      const { data, error } = await supabaseAdmin.rpc('consume_adorelet_premium_gift', {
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
        throw new Error(error.message || 'Unable to publish gift with Adorelet Premium.');
      }

      const payload = Array.isArray(data) ? data[0] : data;
      if (!payload || payload.ok === false) {
        const code = String(payload?.code || '');
        if (code === 'NO_ACTIVE_PREMIUM_PASS') {
          return {
            ok: false,
            outcome: 'no_active_pass',
            reason:
              payload?.reason ||
              'No active Adorelet Premium pass with remaining gifts was found.',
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
          reason: payload?.reason || 'Unable to publish gift with Adorelet Premium.',
        };
      }

      return {
        ok: true,
        outcome: 'published',
        gift: payload.gift || {
          id: giftId,
          slug: giftSlug,
          status: 'finalised',
          finalised_at: finalisedAt,
          published_at: finalisedAt,
          expires_at: expiresAt,
          purchased_features: features,
        },
        pass: payload.pass,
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

export async function handleUsePremiumGift({ authHeader, body }, deps) {
  const token = extractBearerToken(authHeader);
  if (!token) {
    return { status: 401, body: { error: 'Missing Authorization bearer token.' } };
  }

  const user = await deps.getUserFromToken(token);
  if (!user?.id) {
    return { status: 401, body: { error: 'Invalid or expired session token.' } };
  }

  if (user.is_anonymous || !user.email) {
    return {
      status: 403,
      body: {
        error: 'Please sign in with an email or Google account to use Adorelet Premium.',
        code: 'LOGIN_REQUIRED_FOR_PREMIUM',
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
      body: { error: 'This keepsake has already been finalised.', code: 'ALREADY_FINALISED' },
    };
  }

  // Validate 1+ features server-side
  const quote = computeServerGiftQuote(gift.payload);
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

  const consumeResult = await deps.consumePremiumGiftAtomic({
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

  if (!consumeResult.ok) {
    return {
      status: 409,
      body: {
        error:
          consumeResult.reason ||
          'No active Adorelet Premium pass with remaining gifts was found.',
        code:
          consumeResult.outcome === 'already_finalised'
            ? 'ALREADY_FINALISED'
            : 'NO_ACTIVE_PREMIUM_PASS',
      },
    };
  }

  let emailSent = false;
  if (deps.sendReceiptEmail && buyerEmail && deps.appBaseUrl) {
    try {
      const emailRes = await deps.sendReceiptEmail({
        toEmail: buyerEmail,
        toName: buyerFirstname,
        giftTitle,
        giftUrl: `${deps.appBaseUrl}/gift/${gift.slug}`,
        amountFormatted: 'Included in Adorelet Premium',
        txnid: 'ADORELET_PREMIUM',
        mihpayid: '—',
        paymentType: 'gift',
      });
      emailSent = Boolean(emailRes?.sent);
    } catch {
      emailSent = false;
    }
  }

  const pass = consumeResult.pass
    ? {
        active: consumeResult.pass.status === 'active' && consumeResult.pass.gifts_remaining > 0,
        passId: consumeResult.pass.id,
        giftsTotal: consumeResult.pass.gifts_total,
        giftsRemaining: consumeResult.pass.gifts_remaining,
        expiresAt: consumeResult.pass.expires_at,
        status: consumeResult.pass.status,
      }
    : null;

  return {
    status: 200,
    body: {
      ok: true,
      usedPremiumPass: true,
      emailSent,
      features: quote.features,
      featureCount: quote.featureCount,
      gift: consumeResult.gift,
      premiumPass: pass,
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
    deps = createUsePremiumDeps(req);
    const body = await parseRequestBody(req);
    const result = await handleUsePremiumGift(
      {
        authHeader: req.headers?.authorization ?? req.headers?.Authorization,
        body,
      },
      deps
    );
    res.status(result.status).json(result.body);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to publish with Adorelet Premium.';
    if (deps?.reportSentry) {
      await deps.reportSentry({
        message: 'Adorelet Premium gift publish failed',
        level: 'error',
        tags: { eventType: 'gift_use_premium_error' },
      });
    }
    res.status(500).json({ error: message });
  }
}
