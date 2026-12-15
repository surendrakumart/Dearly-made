import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import Razorpay from 'razorpay';
import {
  CURRENCY_INR,
  computePaidAmountPaise,
  extractActiveGiftFeatures,
} from '../src/utils/giftPricing.js';
import type { GiftProject } from '../src/utils/giftProject.js';

export const GIFT_EXPIRY_DAYS = 90;

export interface AuthenticatedServerUser {
  id: string;
  email?: string | null;
}

export interface ServerGiftRow {
  id?: string;
  slug: string;
  user_id: string | null;
  status: 'draft' | 'finalised';
  finalised_at?: string | null;
  expires_at?: string | null;
  recipient_name?: string | null;
  sender_name?: string | null;
  gift_title?: string | null;
  payload: GiftProject;
}

export interface ServerPaymentRow {
  id: string;
  user_id: string;
  gift_id: string;
  gift_title?: string | null;
  feature_count: number;
  amount_paise: number;
  currency: string;
  razorpay_order_id: string;
  razorpay_payment_id: string | null;
  razorpay_signature: string | null;
  status: 'created' | 'paid' | 'failed';
  paid_at: string | null;
  created_at?: string;
}

export interface CreateOrderDeps {
  getUserFromToken: (token: string) => Promise<AuthenticatedServerUser | null>;
  findGiftByIdOrSlug: (giftId: string) => Promise<ServerGiftRow | null>;
  getFreeGiftUsed: (userId: string) => Promise<boolean>;
  /**
   * Atomically transitions profiles.free_gift_used from false -> true.
   * Returns true if this request won the 1-time free trial, false if already used.
   */
  consumeFreeGift: (userId: string) => Promise<boolean>;
  finaliseGift: (params: {
    giftSlug: string;
    userId: string;
    finalisedAt: string;
    expiresAt: string;
  }) => Promise<ServerGiftRow>;
  createRazorpayOrder: (params: {
    amountPaise: number;
    currency: string;
    receipt: string;
    notes: Record<string, string>;
  }) => Promise<{ id: string; amount: number; currency: string }>;
  insertCreatedPayment: (params: {
    userId: string;
    giftId: string;
    giftTitle: string;
    featureCount: number;
    amountPaise: number;
    currency: string;
    razorpayOrderId: string;
  }) => Promise<ServerPaymentRow>;
  razorpayKeyId: string;
  now?: () => Date;
}

export interface VerifyPaymentDeps {
  getUserFromToken: (token: string) => Promise<AuthenticatedServerUser | null>;
  findPaymentByOrderId: (
    orderId: string,
    userId: string
  ) => Promise<ServerPaymentRow | null>;
  hasPaymentWithPaymentId: (paymentId: string) => Promise<boolean>;
  markPaymentPaid: (params: {
    paymentRowId: string;
    userId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
    paidAt: string;
  }) => Promise<ServerPaymentRow>;
  markPaymentFailed?: (params: {
    paymentRowId: string;
    userId: string;
  }) => Promise<void>;
  finaliseGift: (params: {
    giftSlug: string;
    userId: string;
    finalisedAt: string;
    expiresAt: string;
  }) => Promise<ServerGiftRow>;
  razorpayKeySecret: string;
  now?: () => Date;
}

export interface ApiHandlerResponse<T = Record<string, unknown>> {
  status: number;
  body: T;
}

export function extractBearerToken(
  authHeader?: string | string[] | null
): string | null {
  const raw = Array.isArray(authHeader) ? authHeader[0] : authHeader;
  if (!raw || typeof raw !== 'string') return null;
  const match = raw.match(/^Bearer\s+(.+)$/i);
  const token = match?.[1]?.trim();
  return token ? token : null;
}

export function computeExpiryIso(fromDate: Date): {
  finalisedAt: string;
  expiresAt: string;
} {
  const finalisedAt = fromDate.toISOString();
  const expiresAt = new Date(
    fromDate.getTime() + GIFT_EXPIRY_DAYS * 24 * 60 * 60 * 1000
  ).toISOString();
  return { finalisedAt, expiresAt };
}

/**
 * Constant-time HMAC-SHA256 verification of Razorpay Checkout signatures.
 * Computes HMAC-SHA256(stored_order_id + "|" + razorpay_payment_id, secret).
 */
export function verifyRazorpaySignature(
  storedOrderId: string,
  razorpayPaymentId: string,
  razorpaySignature: string,
  secret: string
): boolean {
  if (
    !storedOrderId ||
    !razorpayPaymentId ||
    !razorpaySignature ||
    !secret ||
    typeof storedOrderId !== 'string' ||
    typeof razorpayPaymentId !== 'string' ||
    typeof razorpaySignature !== 'string' ||
    typeof secret !== 'string'
  ) {
    return false;
  }

  const expectedHex = crypto
    .createHmac('sha256', secret)
    .update(`${storedOrderId}|${razorpayPaymentId}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedHex, 'utf8');
  const providedBuf = Buffer.from(razorpaySignature.trim(), 'utf8');

  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

function resolveGiftDisplayTitle(gift: ServerGiftRow): string {
  const letterRecipient = gift.payload?.chapters?.find(
    (ch) => ch.type === 'letter'
  )?.data?.recipientName;
  const title =
    gift.gift_title?.trim() ||
    gift.payload?.title?.trim() ||
    (gift.recipient_name ? `Gift for ${gift.recipient_name}` : '') ||
    (letterRecipient ? `Gift for ${letterRecipient}` : '');
  return title || 'Dearly Made Keepsake';
}

export async function handleCreateOrderRequest(
  input: {
    authHeader?: string | string[] | null;
    body?: { gift_id?: unknown; giftId?: unknown } | null;
  },
  deps: CreateOrderDeps
): Promise<ApiHandlerResponse> {
  const token = extractBearerToken(input.authHeader);
  if (!token) {
    return { status: 401, body: { error: 'Missing Authorization bearer token.' } };
  }

  const user = await deps.getUserFromToken(token);
  if (!user?.id) {
    return { status: 401, body: { error: 'Invalid or expired session token.' } };
  }

  const rawGiftId = input.body?.gift_id ?? input.body?.giftId;
  const giftId = typeof rawGiftId === 'string' ? rawGiftId.trim() : '';
  if (!giftId || giftId.length > 128) {
    return { status: 400, body: { error: 'A valid gift_id is required.' } };
  }

  const gift = await deps.findGiftByIdOrSlug(giftId);
  if (!gift) {
    return { status: 404, body: { error: 'Gift draft not found.' } };
  }

  if (!gift.user_id || gift.user_id !== user.id) {
    return {
      status: 403,
      body: { error: 'You do not have permission to finalise this gift.' },
    };
  }

  if (gift.status === 'finalised') {
    return {
      status: 409,
      body: { error: 'This gift has already been finalised.' },
    };
  }

  const now = deps.now ? deps.now() : new Date();
  const alreadyUsedFreeGift = await deps.getFreeGiftUsed(user.id);

  if (!alreadyUsedFreeGift) {
    const consumed = await deps.consumeFreeGift(user.id);
    if (consumed) {
      const { finalisedAt, expiresAt } = computeExpiryIso(now);
      const finalisedGift = await deps.finaliseGift({
        giftSlug: gift.slug,
        userId: user.id,
        finalisedAt,
        expiresAt,
      });

      return {
        status: 200,
        body: {
          free: true,
          gift: finalisedGift,
        },
      };
    }
  }

  // Authoritative server-side feature counting from saved DB gift record.
  const activeFeatures = extractActiveGiftFeatures(gift.payload);
  const featureCount = Math.max(1, activeFeatures.length);
  const amountPaise = computePaidAmountPaise(featureCount);
  const giftTitle = resolveGiftDisplayTitle(gift);

  const receipt = `dm_${gift.slug}`.slice(0, 40);
  const razorpayOrder = await deps.createRazorpayOrder({
    amountPaise,
    currency: CURRENCY_INR,
    receipt,
    notes: {
      gift_slug: gift.slug,
      user_id: user.id,
      feature_count: String(featureCount),
    },
  });

  await deps.insertCreatedPayment({
    userId: user.id,
    giftId: gift.slug,
    giftTitle,
    featureCount,
    amountPaise,
    currency: CURRENCY_INR,
    razorpayOrderId: razorpayOrder.id,
  });

  return {
    status: 200,
    body: {
      free: false,
      orderId: razorpayOrder.id,
      amountPaise,
      currency: CURRENCY_INR,
      featureCount,
      keyId: deps.razorpayKeyId,
      giftSlug: gift.slug,
      giftTitle,
    },
  };
}

export async function handleVerifyPaymentRequest(
  input: {
    authHeader?: string | string[] | null;
    body?: {
      razorpay_order_id?: unknown;
      razorpay_payment_id?: unknown;
      razorpay_signature?: unknown;
    } | null;
  },
  deps: VerifyPaymentDeps
): Promise<ApiHandlerResponse> {
  const token = extractBearerToken(input.authHeader);
  if (!token) {
    return { status: 401, body: { error: 'Missing Authorization bearer token.' } };
  }

  const user = await deps.getUserFromToken(token);
  if (!user?.id) {
    return { status: 401, body: { error: 'Invalid or expired session token.' } };
  }

  const orderId =
    typeof input.body?.razorpay_order_id === 'string'
      ? input.body.razorpay_order_id.trim()
      : '';
  const paymentId =
    typeof input.body?.razorpay_payment_id === 'string'
      ? input.body.razorpay_payment_id.trim()
      : '';
  const signature =
    typeof input.body?.razorpay_signature === 'string'
      ? input.body.razorpay_signature.trim()
      : '';

  if (!orderId || !paymentId || !signature) {
    return {
      status: 400,
      body: {
        error:
          'razorpay_order_id, razorpay_payment_id, and razorpay_signature are required.',
      },
    };
  }

  const paymentRow = await deps.findPaymentByOrderId(orderId, user.id);
  if (!paymentRow) {
    return {
      status: 404,
      body: { error: 'Payment order not found for this account.' },
    };
  }

  if (paymentRow.user_id !== user.id) {
    return {
      status: 403,
      body: { error: 'You do not have permission to verify this payment.' },
    };
  }

  if (paymentRow.status === 'paid') {
    return {
      status: 409,
      body: { error: 'This payment order has already been verified.' },
    };
  }

  const duplicatePaymentId = await deps.hasPaymentWithPaymentId(paymentId);
  if (duplicatePaymentId) {
    return {
      status: 409,
      body: { error: 'Duplicate payment ID detected. Replay rejected.' },
    };
  }

  // Always verify against the SERVER-STORED order ID, never trusting the client alone.
  const isValid = verifyRazorpaySignature(
    paymentRow.razorpay_order_id,
    paymentId,
    signature,
    deps.razorpayKeySecret
  );

  if (!isValid) {
    if (deps.markPaymentFailed) {
      await deps.markPaymentFailed({
        paymentRowId: paymentRow.id,
        userId: user.id,
      });
    }
    return {
      status: 400,
      body: { error: 'Invalid payment signature. Verification rejected.' },
    };
  }

  const now = deps.now ? deps.now() : new Date();
  const { finalisedAt, expiresAt } = computeExpiryIso(now);

  const paidPayment = await deps.markPaymentPaid({
    paymentRowId: paymentRow.id,
    userId: user.id,
    razorpayPaymentId: paymentId,
    razorpaySignature: signature,
    paidAt: finalisedAt,
  });

  const finalisedGift = await deps.finaliseGift({
    giftSlug: paymentRow.gift_id,
    userId: user.id,
    finalisedAt,
    expiresAt,
  });

  return {
    status: 200,
    body: {
      ok: true,
      paid: true,
      payment: paidPayment,
      gift: finalisedGift,
    },
  };
}

export function createProductionServerDeps(): CreateOrderDeps & VerifyPaymentDeps {
  const supabaseUrl =
    process.env.SUPABASE_URL?.trim() || process.env.VITE_SUPABASE_URL?.trim() || '';
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || '';
  const razorpayKeyId = process.env.RAZORPAY_KEY_ID?.trim() || '';
  const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || '';

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      'Server configuration missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.'
    );
  }

  if (!razorpayKeyId || !razorpayKeySecret) {
    throw new Error(
      'Server configuration missing RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET.'
    );
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  const razorpay = new Razorpay({
    key_id: razorpayKeyId,
    key_secret: razorpayKeySecret,
  });

  return {
    razorpayKeyId,
    razorpayKeySecret,

    async getUserFromToken(token: string): Promise<AuthenticatedServerUser | null> {
      const { data, error } = await supabaseAdmin.auth.getUser(token);
      if (error || !data?.user?.id) return null;
      return { id: data.user.id, email: data.user.email };
    },

    async findGiftByIdOrSlug(giftId: string): Promise<ServerGiftRow | null> {
      const { data: bySlug, error: slugErr } = await supabaseAdmin
        .from('gifts')
        .select(
          'slug, user_id, status, finalised_at, expires_at, recipient_name, sender_name, gift_title, payload'
        )
        .eq('slug', giftId)
        .maybeSingle();

      if (!slugErr && bySlug) {
        return bySlug as ServerGiftRow;
      }

      // Fallback if caller passed a UUID primary key id
      const uuidPattern =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (uuidPattern.test(giftId)) {
        const { data: byId } = await supabaseAdmin
          .from('gifts')
          .select(
            'id, slug, user_id, status, finalised_at, expires_at, recipient_name, sender_name, gift_title, payload'
          )
          .eq('id', giftId)
          .maybeSingle();
        if (byId) return byId as ServerGiftRow;
      }

      return null;
    },

    async getFreeGiftUsed(userId: string): Promise<boolean> {
      const { data } = await supabaseAdmin
        .from('profiles')
        .select('free_gift_used')
        .eq('id', userId)
        .maybeSingle();

      if (!data) {
        // Ensure profile row exists for legacy users created before migration 002
        await supabaseAdmin
          .from('profiles')
          .upsert({ id: userId, free_gift_used: false }, { onConflict: 'id' });
        return false;
      }
      return Boolean(data.free_gift_used);
    },

    async consumeFreeGift(userId: string): Promise<boolean> {
      // Ensure row exists first
      await supabaseAdmin
        .from('profiles')
        .upsert({ id: userId, free_gift_used: false }, { onConflict: 'id', ignoreDuplicates: true });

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
        .select(
          'slug, user_id, status, finalised_at, expires_at, recipient_name, sender_name, gift_title, payload'
        )
        .single();

      if (error || !data) {
        throw new Error(error?.message || 'Failed to finalise gift in database.');
      }
      return data as ServerGiftRow;
    },

    async createRazorpayOrder({ amountPaise, currency, receipt, notes }) {
      const order = await razorpay.orders.create({
        amount: amountPaise,
        currency,
        receipt,
        notes,
      });
      return {
        id: String(order.id),
        amount: Number(order.amount),
        currency: String(order.currency),
      };
    },

    async insertCreatedPayment({
      userId,
      giftId,
      giftTitle,
      featureCount,
      amountPaise,
      currency,
      razorpayOrderId,
    }) {
      const { data, error } = await supabaseAdmin
        .from('payments')
        .insert({
          user_id: userId,
          gift_id: giftId,
          gift_title: giftTitle,
          feature_count: featureCount,
          amount_paise: amountPaise,
          currency,
          razorpay_order_id: razorpayOrderId,
          status: 'created',
        })
        .select('*')
        .single();

      if (error || !data) {
        throw new Error(error?.message || 'Failed to record payment order.');
      }
      return data as ServerPaymentRow;
    },

    async findPaymentByOrderId(orderId: string, userId: string) {
      const { data } = await supabaseAdmin
        .from('payments')
        .select('*')
        .eq('razorpay_order_id', orderId)
        .eq('user_id', userId)
        .maybeSingle();

      return (data as ServerPaymentRow | null) ?? null;
    },

    async hasPaymentWithPaymentId(paymentId: string): Promise<boolean> {
      const { data } = await supabaseAdmin
        .from('payments')
        .select('id')
        .eq('razorpay_payment_id', paymentId)
        .maybeSingle();

      return Boolean(data?.id);
    },

    async markPaymentPaid({
      paymentRowId,
      userId,
      razorpayPaymentId,
      razorpaySignature,
      paidAt,
    }) {
      const { data, error } = await supabaseAdmin
        .from('payments')
        .update({
          status: 'paid',
          razorpay_payment_id: razorpayPaymentId,
          razorpay_signature: razorpaySignature,
          paid_at: paidAt,
        })
        .eq('id', paymentRowId)
        .eq('user_id', userId)
        .eq('status', 'created')
        .select('*')
        .single();

      if (error || !data) {
        throw new Error(error?.message || 'Failed to mark payment as paid.');
      }
      return data as ServerPaymentRow;
    },

    async markPaymentFailed({ paymentRowId, userId }) {
      await supabaseAdmin
        .from('payments')
        .update({ status: 'failed' })
        .eq('id', paymentRowId)
        .eq('user_id', userId)
        .eq('status', 'created');
    },
  };
}
