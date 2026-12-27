import { isSupabaseConfigured, supabase } from './supabase';
import { logPaymentError } from './monitoring';
import type { PremiumPassSummary } from '../utils/giftPricing';

export interface UserPaymentRecord {
  id: string;
  user_id: string;
  gift_id: string;
  gift_title?: string | null;
  feature_count: number;
  purchased_features?: string[] | null;
  amount_paise: number;
  payment_amount?: number | string | null;
  currency: string;
  txnid?: string | null;
  payu_mihpayid?: string | null;
  payment_provider?: string | null;
  payment_type?: 'gift' | 'premium_pass' | null;
  premium_pass_id?: string | null;
  payment_status?: 'pending' | 'paid' | 'failed' | null;
  payment_mode?: string | null;
  status: 'created' | 'pending' | 'paid' | 'failed';
  paid_at: string | null;
  created_at: string;
}

export interface UserBillingSummary {
  freeGiftUsed: boolean;
  payments: UserPaymentRecord[];
  premiumPass: PremiumPassSummary | null;
  isAnonymous?: boolean;
  loaded: boolean;
}

export interface ClaimFreeGiftResponse {
  ok: true;
  free: true;
  features?: string[];
  featureCount?: number;
  gift: {
    slug: string;
    status: 'finalised';
    finalised_at: string | null;
    published_at?: string | null;
    expires_at: string | null;
  };
}

export interface UsePremiumGiftResponse {
  ok: true;
  usedPremiumPass: true;
  features?: string[];
  featureCount?: number;
  gift: {
    slug: string;
    status: 'finalised';
    finalised_at: string | null;
    published_at?: string | null;
    expires_at: string | null;
  };
  premiumPass: PremiumPassSummary | null;
}

export interface InitiatePayuFreeResponse {
  free: true;
  gift: {
    slug: string;
    status: 'finalised';
    finalised_at: string | null;
    expires_at: string | null;
  };
}

export interface InitiatePayuPaidResponse {
  free: false;
  purchaseType?: 'gift' | 'premium_pass';
  actionUrl: string;
  params: Record<string, string>;
  orderId: string;
  txnid: string;
  amount: string;
  featureCount: number;
  purchasedFeatures?: string[];
}

export type InitiatePayuResponse =
  | InitiatePayuFreeResponse
  | InitiatePayuPaidResponse;

export interface VerifyPayuPaymentResponse {
  ok: boolean;
  status: 'paid' | 'pending' | 'cancelled' | 'failed';
  paymentType?: 'gift' | 'premium_pass';
  orderId: string;
  giftTitle?: string;
  txnid?: string | null;
  mihpayid?: string | null;
  mode?: string | null;
  amount?: string | null;
  paidAt?: string | null;
  emailSent?: boolean;
  premiumPass?: PremiumPassSummary | null;
  reason?: string;
}

export interface RecoveredGiftOrder {
  orderId: string;
  giftTitle: string;
  status: 'paid' | 'pending';
  txnid: string | null;
  paidAt: string | null;
  giftUrl: string;
}

export interface RecoverGiftsResponse {
  ok: boolean;
  emailDispatched: boolean;
  message: string;
  orders?: RecoveredGiftOrder[];
}

const LOCAL_BILLING_STORAGE_KEY = 'dearly_made_local_billing_v1';

interface LocalBillingState {
  freeGiftUsed: boolean;
  payments: UserPaymentRecord[];
}

export function readLocalBillingState(): LocalBillingState {
  try {
    const raw = window.localStorage.getItem(LOCAL_BILLING_STORAGE_KEY);
    if (!raw) return { freeGiftUsed: false, payments: [] };
    const parsed = JSON.parse(raw) as Partial<LocalBillingState>;
    return {
      freeGiftUsed: Boolean(parsed.freeGiftUsed),
      payments: Array.isArray(parsed.payments) ? parsed.payments : [],
    };
  } catch {
    return { freeGiftUsed: false, payments: [] };
  }
}

export function writeLocalBillingState(state: LocalBillingState): void {
  try {
    window.localStorage.setItem(LOCAL_BILLING_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

interface RawPremiumPassRow {
  id: string;
  gifts_total?: number | null;
  gifts_remaining?: number | null;
  starts_at?: string | null;
  expires_at?: string | null;
  status?: string | null;
}

export function normalizePremiumPassRow(
  row?: RawPremiumPassRow | null
): PremiumPassSummary | null {
  if (!row || !row.id) return null;
  const giftsTotal = Math.max(0, Number(row.gifts_total ?? 30));
  const rawRemaining = Number(row.gifts_remaining ?? 0);
  const giftsRemaining = Number.isFinite(rawRemaining)
    ? Math.max(0, Math.min(giftsTotal, rawRemaining))
    : 0;
  const giftsUsed = Math.max(0, giftsTotal - giftsRemaining);
  const expiresMs = row.expires_at ? new Date(row.expires_at).getTime() : 0;
  const notExpired = !row.expires_at || (Number.isFinite(expiresMs) && expiresMs > Date.now());
  const active = row.status === 'active' && notExpired && giftsRemaining > 0;

  return {
    id: row.id,
    giftsTotal,
    giftsUsed,
    giftsRemaining,
    startsAt: row.starts_at ?? null,
    expiresAt: row.expires_at ?? null,
    active,
    status: row.status ?? (active ? 'active' : 'expired'),
  };
}

/**
 * Fetches the authenticated user's free-gift trial flag (`profiles.free_gift_used`),
 * active Adorelet Premium pass, and payment history (`public.payments`) strictly
 * scoped to `userId`. Anonymous sessions are never eligible for free gifts or
 * Premium passes.
 */
export async function fetchUserBillingSummary(
  userId?: string | null,
  options?: { isAnonymous?: boolean }
): Promise<UserBillingSummary> {
  if (!userId || !isSupabaseConfigured() || !supabase) {
    const local = readLocalBillingState();
    return {
      freeGiftUsed: local.freeGiftUsed,
      payments: local.payments,
      premiumPass: null,
      isAnonymous: Boolean(options?.isAnonymous),
      loaded: true,
    };
  }

  const isAnonymous = Boolean(options?.isAnonymous);

  try {
    const [profileRes, paymentsRes, redemptionRes, passRes] = await Promise.all([
      isAnonymous
        ? Promise.resolve({ data: null, error: null })
        : supabase
            .from('profiles')
            .select('free_gift_used')
            .eq('id', userId)
            .maybeSingle(),
      supabase
        .from('payments')
        .select(
          'id, user_id, gift_id, gift_title, feature_count, amount_paise, payment_amount, currency, txnid, payu_mihpayid, payment_provider, payment_type, premium_pass_id, payment_status, payment_mode, status, paid_at, created_at'
        )
        .eq('user_id', userId)
        .order('created_at', { ascending: false }),
      isAnonymous
        ? Promise.resolve({ data: null, error: null })
        : supabase
            .from('free_gift_redemptions')
            .select('id')
            .eq('user_id', userId)
            .maybeSingle(),
      isAnonymous
        ? Promise.resolve({ data: null, error: null })
        : supabase
            .from('premium_passes')
            .select('id, gifts_total, gifts_remaining, starts_at, expires_at, status')
            .eq('user_id', userId)
            .order('created_at', { ascending: false })
            .limit(5),
    ]);

    const payments = Array.isArray(paymentsRes.data)
      ? (paymentsRes.data as UserPaymentRecord[])
      : [];

    const rawPasses = Array.isArray(passRes.data)
      ? (passRes.data as RawPremiumPassRow[])
      : [];
    const normalizedPasses = rawPasses
      .map((row) => normalizePremiumPassRow(row))
      .filter((item): item is PremiumPassSummary => Boolean(item));
    const premiumPass =
      normalizedPasses.find((p) => p.active) ?? normalizedPasses[0] ?? null;

    return {
      freeGiftUsed: true,
      payments,
      premiumPass,
      isAnonymous,
      loaded: true,
    };
  } catch (err) {
    logPaymentError(err, { stage: 'fetch_billing_summary' });
    return {
      freeGiftUsed: true,
      payments: [],
      premiumPass: null,
      isAnonymous,
      loaded: true,
    };
  }
}

export interface FreeGiftEligibilityResult {
  eligible: boolean;
  freeGiftUsed: boolean;
  emailVerified: boolean;
  isAnonymous?: boolean;
  redeemedAt: string | null;
  premiumPass?: PremiumPassSummary | null;
}

export async function fetchFreeGiftEligibility(params: {
  userId?: string | null;
  accessToken?: string | null;
  emailConfirmedAt?: string | null;
  isAnonymous?: boolean;
}): Promise<FreeGiftEligibilityResult> {
  if (params.isAnonymous) {
    return {
      eligible: false,
      freeGiftUsed: true,
      emailVerified: false,
      isAnonymous: true,
      redeemedAt: null,
      premiumPass: null,
    };
  }

  if (!params.userId || !isSupabaseConfigured() || !supabase) {
    return {
      eligible: false,
      freeGiftUsed: true,
      emailVerified: true,
      isAnonymous: false,
      redeemedAt: null,
      premiumPass: null,
    };
  }

  if (params.accessToken) {
    try {
      const res = await fetch('/api/gifts/eligibility', {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${params.accessToken}`,
        },
      });
      if (res.ok) {
        const data = (await res.json()) as Partial<FreeGiftEligibilityResult>;
        return {
          eligible: Boolean(data.eligible),
          freeGiftUsed: Boolean(data.freeGiftUsed),
          emailVerified: Boolean(data.emailVerified),
          isAnonymous: Boolean(data.isAnonymous),
          redeemedAt: typeof data.redeemedAt === 'string' ? data.redeemedAt : null,
          premiumPass: data.premiumPass ?? null,
        };
      }
    } catch {
      // Fall back cleanly to read-only RLS query below
    }
  }

  const [redemptionRes, profileRes] = await Promise.all([
    supabase
      .from('free_gift_redemptions')
      .select('id, redeemed_at')
      .eq('user_id', params.userId)
      .maybeSingle(),
    supabase
      .from('profiles')
      .select('free_gift_used')
      .eq('id', params.userId)
      .maybeSingle(),
  ]);

  const emailVerified = Boolean(params.emailConfirmedAt);

  return {
    eligible: false,
    freeGiftUsed: true,
    emailVerified,
    isAnonymous: false,
    redeemedAt: null,
    premiumPass: null,
  };
}

export async function requestClaimFreeFirstGift(params: {
  orderId: string;
  firstname?: string;
  email?: string;
  accessToken: string;
}): Promise<ClaimFreeGiftResponse> {
  const res = await fetch('/api/gifts/claim-free', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${params.accessToken}`,
    },
    body: JSON.stringify({
      orderId: params.orderId,
      firstname: params.firstname ?? '',
      email: params.email ?? '',
    }),
  });

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;

  if (!res.ok) {
    const msg =
      typeof data.error === 'string'
        ? data.error
        : `This offer is no longer available (${res.status}).`;
    const err = new Error(msg) as Error & { code?: string };
    if (typeof data.code === 'string') {
      err.code = data.code;
    }
    logPaymentError(err, {
      slug: params.orderId,
      stage: 'claim_free_first_gift',
      errorCode: String(res.status),
    });
    throw err;
  }

  return data as unknown as ClaimFreeGiftResponse;
}

export async function requestInitiatePayuPayment(params: {
  orderId: string;
  firstname?: string;
  email?: string;
  phone?: string;
  accessToken: string;
}): Promise<InitiatePayuResponse> {
  const res = await fetch('/api/payu/initiate', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${params.accessToken}`,
    },
    body: JSON.stringify({
      orderId: params.orderId,
      firstname: params.firstname ?? '',
      email: params.email ?? '',
      phone: params.phone ?? '',
    }),
  });

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;

  if (!res.ok) {
    const msg =
      typeof data.error === 'string'
        ? data.error
        : `Unable to start PayU checkout (${res.status}).`;
    const err = new Error(msg) as Error & {
      code?: string;
      orderId?: string;
      txnid?: string;
    };
    if (typeof data.code === 'string') {
      err.code = data.code;
    }
    if (typeof data.orderId === 'string') {
      err.orderId = data.orderId;
    }
    if (typeof data.txnid === 'string') {
      err.txnid = data.txnid;
    }
    logPaymentError(err, {
      slug: params.orderId,
      stage: 'payu_initiate',
      errorCode: String(res.status),
    });
    throw err;
  }

  return data as unknown as InitiatePayuResponse;
}

export async function requestInitiatePremiumPassPayment(params: {
  firstname?: string;
  email?: string;
  phone?: string;
  accessToken: string;
}): Promise<InitiatePayuPaidResponse> {
  const res = await fetch('/api/payu/initiate', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${params.accessToken}`,
    },
    body: JSON.stringify({
      purchaseType: 'premium_pass',
      firstname: params.firstname ?? '',
      email: params.email ?? '',
      phone: params.phone ?? '',
    }),
  });

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;

  if (!res.ok) {
    const msg =
      typeof data.error === 'string'
        ? data.error
        : `Unable to start Adorelet Premium checkout (${res.status}).`;
    const err = new Error(msg) as Error & { code?: string };
    if (typeof data.code === 'string') {
      err.code = data.code;
    }
    logPaymentError(err, {
      stage: 'payu_initiate_premium_pass',
      errorCode: String(res.status),
    });
    throw err;
  }

  return data as unknown as InitiatePayuPaidResponse;
}

export async function requestUsePremiumGift(params: {
  orderId: string;
  firstname?: string;
  email?: string;
  accessToken: string;
}): Promise<UsePremiumGiftResponse> {
  const res = await fetch('/api/gifts/use-premium', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${params.accessToken}`,
    },
    body: JSON.stringify({
      orderId: params.orderId,
      firstname: params.firstname ?? '',
      email: params.email ?? '',
    }),
  });

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;

  if (!res.ok) {
    const msg =
      typeof data.error === 'string'
        ? data.error
        : `Unable to publish with Adorelet Premium (${res.status}).`;
    const err = new Error(msg) as Error & { code?: string };
    if (typeof data.code === 'string') {
      err.code = data.code;
    }
    logPaymentError(err, {
      slug: params.orderId,
      stage: 'use_premium_gift',
      errorCode: String(res.status),
    });
    throw err;
  }

  return data as unknown as UsePremiumGiftResponse;
}

const ALLOWED_PAYU_ACTION_PREFIXES = [
  'https://test.payu.in/_payment',
  'https://secure.payu.in/_payment',
];

export function isValidPayuActionUrl(actionUrl: string): boolean {
  return ALLOWED_PAYU_ACTION_PREFIXES.some((prefix) =>
    actionUrl.startsWith(prefix)
  );
}

/**
 * Dynamically builds and submits a hidden HTML POST form to PayU Hosted Checkout
 * using the exact server-signed parameters. Never calculates hashes in the browser.
 */
export function submitPayuHostedCheckoutForm(
  actionUrl: string,
  params: Record<string, string>
): void {
  if (!isValidPayuActionUrl(actionUrl)) {
    throw new Error('Unexpected checkout destination URL.');
  }

  const form = document.createElement('form');
  form.method = 'POST';
  form.action = actionUrl;
  form.style.display = 'none';

  for (const [key, value] of Object.entries(params)) {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = key;
    input.value = String(value ?? '');
    form.appendChild(input);
  }

  document.body.appendChild(form);
  form.submit();
}

export async function requestVerifyPayuPayment(params: {
  orderId?: string | null;
  txnid?: string | null;
  accessToken?: string | null;
}): Promise<VerifyPayuPaymentResponse> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (params.accessToken) {
    headers.Authorization = `Bearer ${params.accessToken}`;
  }

  const res = await fetch('/api/payu/verify', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      orderId: params.orderId || undefined,
      txnid: params.txnid || undefined,
    }),
  });

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;

  if (!res.ok) {
    const msg =
      typeof data.error === 'string'
        ? data.error
        : `Unable to verify payment status (${res.status}).`;
    const err = new Error(msg);
    logPaymentError(err, {
      slug: params.orderId || undefined,
      stage: 'payu_verify',
      errorCode: String(res.status),
    });
    throw err;
  }

  return data as unknown as VerifyPayuPaymentResponse;
}

export async function requestRecoverGiftsByEmail(params: {
  email: string;
  accessToken?: string | null;
}): Promise<RecoverGiftsResponse> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (params.accessToken) {
    headers.Authorization = `Bearer ${params.accessToken}`;
  }

  const res = await fetch('/api/gifts/recover', {
    method: 'POST',
    headers,
    body: JSON.stringify({ email: params.email.trim() }),
  });

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const msg =
      typeof data.error === 'string'
        ? data.error
        : `Unable to recover gift links right now (${res.status}).`;
    throw new Error(msg);
  }

  return data as unknown as RecoverGiftsResponse;
}
