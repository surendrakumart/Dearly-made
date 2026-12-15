import { isSupabaseConfigured, supabase } from './supabase';
import { logPaymentError } from './monitoring';

export interface UserPaymentRecord {
  id: string;
  user_id: string;
  gift_id: string;
  gift_title?: string | null;
  feature_count: number;
  amount_paise: number;
  currency: string;
  razorpay_order_id: string;
  razorpay_payment_id: string | null;
  status: 'created' | 'paid' | 'failed';
  paid_at: string | null;
  created_at: string;
}

export interface UserBillingSummary {
  freeGiftUsed: boolean;
  payments: UserPaymentRecord[];
  loaded: boolean;
}

export interface CreateOrderFreeResponse {
  free: true;
  gift: {
    slug: string;
    status: 'finalised';
    finalised_at: string | null;
    expires_at: string | null;
  };
}

export interface CreateOrderPaidResponse {
  free: false;
  orderId: string;
  amountPaise: number;
  currency: string;
  featureCount: number;
  keyId: string;
  giftSlug: string;
  giftTitle: string;
}

export type CreateOrderApiResponse =
  | CreateOrderFreeResponse
  | CreateOrderPaidResponse;

export interface VerifyPaymentApiResponse {
  ok: true;
  paid: true;
  payment: UserPaymentRecord;
  gift: {
    slug: string;
    status: 'finalised';
    finalised_at: string | null;
    expires_at: string | null;
  };
}

export interface RazorpayCheckoutSuccessPayload {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayWindowInstance {
  open: () => void;
  on: (
    event: string,
    cb: (response: { error?: { description?: string; code?: string } }) => void
  ) => void;
}

interface RazorpayWindowConstructor {
  new (options: Record<string, unknown>): RazorpayWindowInstance;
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
  if (!userId || !isSupabaseConfigured || !supabase) {
    const local = readLocalBillingState();
    return {
      freeGiftUsed: local.freeGiftUsed,
      payments: local.payments,
      loaded: true,
    };
  }

  try {
    const [profileRes, paymentsRes] = await Promise.all([
      supabase
        .from('profiles')
        .select('free_gift_used')
        .eq('id', userId)
        .maybeSingle(),
      supabase
        .from('payments')
        .select(
          'id, user_id, gift_id, gift_title, feature_count, amount_paise, currency, razorpay_order_id, razorpay_payment_id, status, paid_at, created_at'
        )
        .eq('user_id', userId)
        .order('created_at', { ascending: false }),
    ]);

    const freeGiftUsed = Boolean(profileRes.data?.free_gift_used);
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

let razorpayScriptPromise: Promise<boolean> | null = null;

/**
 * Dynamically loads Razorpay Standard Checkout (`checkout.js`) once on demand.
 */
export function loadRazorpayCheckoutScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  const win = window as unknown as { Razorpay?: RazorpayWindowConstructor };
  if (win.Razorpay) return Promise.resolve(true);

  if (razorpayScriptPromise) return razorpayScriptPromise;

  razorpayScriptPromise = new Promise<boolean>((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(true), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => {
      razorpayScriptPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });

  return razorpayScriptPromise;
}

export async function requestCreateRazorpayOrder(params: {
  giftId: string;
  accessToken: string;
}): Promise<CreateOrderApiResponse> {
  const res = await fetch('/api/razorpay-create-order', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${params.accessToken}`,
    },
    body: JSON.stringify({ gift_id: params.giftId }),
  });

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;

  if (!res.ok) {
    const msg =
      typeof data.error === 'string'
        ? data.error
        : `Unable to start payment (${res.status}).`;
    const err = new Error(msg);
    logPaymentError(err, {
      slug: params.giftId,
      stage: 'create_order',
      errorCode: String(res.status),
    });
    throw err;
  }

  return data as unknown as CreateOrderApiResponse;
}

export async function requestVerifyRazorpayPayment(params: {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
  accessToken: string;
  giftSlug?: string;
}): Promise<VerifyPaymentApiResponse> {
  const res = await fetch('/api/razorpay-verify', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${params.accessToken}`,
    },
    body: JSON.stringify({
      razorpay_order_id: params.razorpay_order_id,
      razorpay_payment_id: params.razorpay_payment_id,
      razorpay_signature: params.razorpay_signature,
    }),
  });

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;

  if (!res.ok) {
    const msg =
      typeof data.error === 'string'
        ? data.error
        : `Payment verification failed (${res.status}).`;
    const err = new Error(msg);
    logPaymentError(err, {
      slug: params.giftSlug,
      stage: 'verify_payment',
      errorCode: String(res.status),
    });
    throw err;
  }

  return data as unknown as VerifyPaymentApiResponse;
}

/**
 * Opens Razorpay Standard Checkout with UPI enabled.
 * Resolves with the Razorpay signature payload on payment completion,
 * or rejects if dismissed or failed.
 */
export async function openRazorpayUpiCheckout(params: {
  keyId: string;
  orderId: string;
  amountPaise: number;
  currency: string;
  giftTitle: string;
  featureCount: number;
  prefillEmail?: string | null;
  giftSlug?: string;
}): Promise<RazorpayCheckoutSuccessPayload> {
  const loaded = await loadRazorpayCheckoutScript();
  const win = window as unknown as { Razorpay?: RazorpayWindowConstructor };
  if (!loaded || !win.Razorpay) {
    const err = new Error(
      'Unable to load Razorpay Checkout. Please check your connection and retry.'
    );
    logPaymentError(err, { slug: params.giftSlug, stage: 'checkout_script_load' });
    throw err;
  }

  return new Promise<RazorpayCheckoutSuccessPayload>((resolve, reject) => {
    let settled = false;
    const RazorpayCtor = win.Razorpay!;

    const rzp = new RazorpayCtor({
      key: params.keyId,
      amount: params.amountPaise,
      currency: params.currency,
      name: 'Dearly Made',
      description: `${params.giftTitle} (${params.featureCount} ${
        params.featureCount === 1 ? 'feature' : 'features'
      })`,
      order_id: params.orderId,
      prefill: {
        email: params.prefillEmail || undefined,
      },
      theme: {
        color: '#4F6354',
      },
      method: {
        upi: true,
        card: true,
        netbanking: true,
        wallet: true,
      },
      config: {
        display: {
          preferences: {
            show_default_blocks: true,
          },
        },
      },
      handler: (response: RazorpayCheckoutSuccessPayload) => {
        if (settled) return;
        settled = true;
        resolve(response);
      },
      modal: {
        ondismiss: () => {
          if (settled) return;
          settled = true;
          reject(new Error('Checkout closed before payment was completed.'));
        },
      },
    });

    rzp.on('payment.failed', (failure) => {
      if (settled) return;
      settled = true;
      const desc =
        failure?.error?.description ||
        'Payment could not be completed. Please try again.';
      const err = new Error(desc);
      logPaymentError(err, {
        slug: params.giftSlug,
        stage: 'razorpay_payment_failed',
        errorCode: failure?.error?.code,
      });
      reject(err);
    });

    rzp.open();
  });
}
