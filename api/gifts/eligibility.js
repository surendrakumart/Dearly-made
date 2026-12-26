import { createClient } from '@supabase/supabase-js';
import { extractBearerToken, reportServerSentryEvent } from '../payu/_utils.js';

export function createEligibilityDeps() {
  const supabaseUrl =
    process.env.SUPABASE_URL?.trim() || process.env.VITE_SUPABASE_URL?.trim() || '';
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || '';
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

    async getRedemptionState(userId) {
      const [redemptionRes, profileRes] = await Promise.all([
        supabaseAdmin
          .from('free_gift_redemptions')
          .select('id, redeemed_at')
          .eq('user_id', userId)
          .maybeSingle(),
        supabaseAdmin
          .from('profiles')
          .select('free_gift_used')
          .eq('id', userId)
          .maybeSingle(),
      ]);

      const freeGiftUsed =
        Boolean(redemptionRes.data?.id) ||
        Boolean(profileRes.data?.free_gift_used);

      return {
        freeGiftUsed,
        redeemedAt: redemptionRes.data?.redeemed_at ?? null,
      };
    },

    async getPremiumPassSummary(userId) {
      const nowIso = new Date().toISOString();
      const { data, error } = await supabaseAdmin
        .from('premium_passes')
        .select('id, gifts_total, gifts_remaining, starts_at, expires_at, status')
        .eq('user_id', userId)
        .eq('status', 'active')
        .gt('gifts_remaining', 0)
        .gt('expires_at', nowIso)
        .order('expires_at', { ascending: true })
        .limit(1)
        .maybeSingle();

      if (error || !data) return null;
      return {
        active: true,
        passId: data.id,
        giftsTotal: data.gifts_total,
        giftsRemaining: data.gifts_remaining,
        startsAt: data.starts_at,
        expiresAt: data.expires_at,
        status: data.status,
      };
    },

    async reportSentry(eventParams) {
      return reportServerSentryEvent(eventParams);
    },
  };
}

export async function handleCheckFreeGiftEligibility({ authHeader }, deps) {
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
      status: 200,
      body: {
        ok: true,
        eligible: false,
        freeGiftUsed: true,
        emailVerified: false,
        isAnonymous: true,
        redeemedAt: null,
        premiumPass: null,
      },
    };
  }

  const emailVerified = Boolean(user.email_confirmed_at);
  const [{ freeGiftUsed, redeemedAt }, premiumPass] = await Promise.all([
    deps.getRedemptionState(user.id),
    deps.getPremiumPassSummary ? deps.getPremiumPassSummary(user.id) : Promise.resolve(null),
  ]);

  return {
    status: 200,
    body: {
      ok: true,
      eligible: !freeGiftUsed && emailVerified,
      freeGiftUsed,
      emailVerified,
      isAnonymous: false,
      redeemedAt,
      premiumPass: premiumPass ?? null,
    },
  };
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).json({ error: 'Method Not Allowed' });
    return;
  }

  let deps;
  try {
    deps = createEligibilityDeps();
    const result = await handleCheckFreeGiftEligibility(
      {
        authHeader: req.headers?.authorization ?? req.headers?.Authorization,
      },
      deps
    );
    res.status(result.status).json(result.body);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to check free gift eligibility.';
    if (deps?.reportSentry) {
      await deps.reportSentry({
        message: 'Free gift eligibility check failed',
        level: 'error',
        tags: { eventType: 'gift_eligibility_error' },
      });
    }
    res.status(500).json({ error: message });
  }
}
