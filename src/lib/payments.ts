import { isSupabaseConfigured, supabase } from './supabase';
import { logPaymentError } from './monitoring';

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
  payment_status?: 'pending' | 'paid' | 'failed' | null;
  payment_mode?: string | null;
  status: 'created' | 'pending' | 'paid' | 'failed';
  paid_at: string | null;
  created_at: string;
}

export interface UserBillingSummary {
  freeGiftUsed: boolean;
  payments: UserPaymentRecord[];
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
  status: 'paid' | 'pending' | 'failed';
  freeTrial?: boolean;
  orderId: string;
  giftTitle?: string;
  txnid?: string | null;
  mihpayid?: string | null;
  mode?: string | null;
  amount?: string | null;
  paidAt?: string | null;
  reason?: string;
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

/**
 * Fetches the authenticated user's free-gift trial flag (`profiles.free_gift_used`)
 * and payment history (`public.payments`) strictly scoped to `userId`.
 * Falls back gracefully to local preview billing state when Supabase is not configured.
 */
export async function fetchUserBillingSummary(
  userId?: string | null
): Promise<UserBillingSummary> {
  if (!userId || !isSupabaseConfigured() || !supabase) {
    const local = readLocalBillingState();
    return {
      freeGiftUsed: local.freeGiftUsed,
      payments: local.payments,
      loaded: true,
    };
  }

  try {
    const [profileRes, paymentsRes, redemptionRes] = await Promise.all([
      supabase
        .from('profiles')
        .select('free_gift_used')
        .eq('id', userId)
        .maybeSingle(),
      supabase
        .from('payments')
        .select(
          'id, user_id, gift_id, gift_title, feature_count, amount_paise, payment_amount, currency, txnid, payu_mihpayid, payment_provider, payment_status, payment_mode, status, paid_at, created_at'
        )
        .eq('user_id', userId)
        .order('created_at', { ascending: false }),
      supabase
        .from('free_gift_redemptions')
        .select('id')
        .eq('user_id', userId)
        .maybeSingle(),
    ]);

    const freeGiftUsed =
      Boolean(profileRes.data?.free_gift_used) ||
      Boolean(!redemptionRes.error && redemptionRes.data?.id);
    const payments = Array.isArray(paymentsRes.data)
      ? (paymentsRes.data as UserPaymentRecord[])
      : [];

    return {
      freeGiftUsed,
      payments,
      loaded: true,
    };
  } catch (err) {
    logPaymentError(err, { stage: 'fetch_billing_summary' });
    return {
      freeGiftUsed: false,
      payments: [],
      loaded: true,
    };
  }
}

export interface FreeGiftEligibilityResult {
  eligible: boolean;
  freeGiftUsed: boolean;
  emailVerified: boolean;
  redeemedAt: string | null;
}

export async function fetchFreeGiftEligibility(params: {
  userId?: string | null;
  accessToken?: string | null;
  emailConfirmedAt?: string | null;
}): Promise<FreeGiftEligibilityResult> {
  if (!params.userId || !isSupabaseConfigured() || !supabase) {
    const local = readLocalBillingState();
    return {
      eligible: !local.freeGiftUsed,
      freeGiftUsed: local.freeGiftUsed,
      emailVerified: true,
      redeemedAt: null,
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
          redeemedAt: typeof data.redeemedAt === 'string' ? data.redeemedAt : null,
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

  const freeGiftUsed =
    Boolean(profileRes.data?.free_gift_used) ||
    Boolean(!redemptionRes.error && redemptionRes.data?.id);
  const emailVerified = Boolean(params.emailConfirmedAt);

  return {
    eligible: !freeGiftUsed && emailVerified,
    freeGiftUsed,
    emailVerified,
    redeemedAt: redemptionRes.data?.redeemed_at ?? null,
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
        : `Unable to claim free first gift (${res.status}).`;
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
    const err = new Error(msg) as Error & { code?: string };
    if (typeof data.code === 'string') {
      err.code = data.code;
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
