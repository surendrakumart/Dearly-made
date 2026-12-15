import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  PRICING_TIER_PAISE,
  calculateGiftPricing,
  computePaidAmountPaise,
  extractActiveGiftFeatures,
  formatInrFromPaise,
} from './giftPricing';
import {
  createProjectFromScratch,
  type ChapterType,
  type GiftProject,
} from './giftProject';
import {
  handleCreateOrderRequest,
  handleVerifyPaymentRequest,
  verifyRazorpaySignature,
  type CreateOrderDeps,
  type ServerGiftRow,
  type ServerPaymentRow,
  type VerifyPaymentDeps,
} from '../../api/_razorpayCore';

function makeProjectWithChapters(types: ChapterType[]): GiftProject {
  const base = createProjectFromScratch();
  const chapters = types.map((type, idx) => ({
    id: `ch-${idx}-${type}`,
    type,
    data: {} as never,
  })) as GiftProject['chapters'];

  return {
    ...base,
    id: `gift-${types.length}-${Math.random().toString(36).slice(2, 7)}`,
    title: `Keepsake (${types.length} features)`,
    status: 'draft',
    chapters,
  };
}

function createInMemoryPaymentBackend(secret = 'rzp_test_secret_12345') {
  const users = new Map<string, { id: string; email: string }>([
    ['token-alice', { id: 'user-alice', email: 'alice@example.com' }],
    ['token-bob', { id: 'user-bob', email: 'bob@example.com' }],
  ]);

  const profiles = new Map<string, { free_gift_used: boolean }>([
    ['user-alice', { free_gift_used: false }],
    ['user-bob', { free_gift_used: true }],
  ]);

  const gifts = new Map<string, ServerGiftRow>();
  const payments = new Map<string, ServerPaymentRow>();
  let orderSeq = 1;
  let paymentRowSeq = 1;

  const fixedNow = () => new Date('2026-06-01T10:00:00.000Z');

  const deps: CreateOrderDeps & VerifyPaymentDeps = {
    razorpayKeyId: 'rzp_test_key_public',
    razorpayKeySecret: secret,
    now: fixedNow,

    async getUserFromToken(token) {
      return users.get(token) ?? null;
    },

    async findGiftByIdOrSlug(giftId) {
      return gifts.get(giftId) ?? null;
    },

    async getFreeGiftUsed(userId) {
      return profiles.get(userId)?.free_gift_used ?? false;
    },

    async consumeFreeGift(userId) {
      const profile = profiles.get(userId) ?? { free_gift_used: false };
      if (profile.free_gift_used) return false;
      profile.free_gift_used = true;
      profiles.set(userId, profile);
      return true;
    },

    async finaliseGift({ giftSlug, userId, finalisedAt, expiresAt }) {
      const existing = gifts.get(giftSlug);
      if (!existing || existing.user_id !== userId || existing.status !== 'draft') {
        throw new Error('Cannot finalise gift');
      }
      const updated: ServerGiftRow = {
        ...existing,
        status: 'finalised',
        finalised_at: finalisedAt,
        expires_at: expiresAt,
      };
      gifts.set(giftSlug, updated);
      return updated;
    },

    async createRazorpayOrder({ amountPaise, currency }) {
      const id = `order_test_${orderSeq++}`;
      return { id, amount: amountPaise, currency };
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
      const row: ServerPaymentRow = {
        id: `payrow_${paymentRowSeq++}`,
        user_id: userId,
        gift_id: giftId,
        gift_title: giftTitle,
        feature_count: featureCount,
        amount_paise: amountPaise,
        currency,
        razorpay_order_id: razorpayOrderId,
        razorpay_payment_id: null,
        razorpay_signature: null,
        status: 'created',
        paid_at: null,
        created_at: fixedNow().toISOString(),
      };
      payments.set(razorpayOrderId, row);
      return row;
    },

    async findPaymentByOrderId(orderId, userId) {
      const row = payments.get(orderId);
      if (!row || row.user_id !== userId) return null;
      return row;
    },

    async hasPaymentWithPaymentId(paymentId) {
      for (const row of payments.values()) {
        if (row.razorpay_payment_id === paymentId) return true;
      }
      return false;
    },

    async markPaymentPaid({
      paymentRowId,
      userId,
      razorpayPaymentId,
      razorpaySignature,
      paidAt,
    }) {
      for (const [key, row] of payments.entries()) {
        if (row.id === paymentRowId && row.user_id === userId) {
          const updated: ServerPaymentRow = {
            ...row,
            status: 'paid',
            razorpay_payment_id: razorpayPaymentId,
            razorpay_signature: razorpaySignature,
            paid_at: paidAt,
          };
          payments.set(key, updated);
          return updated;
        }
      }
      throw new Error('Payment row not found');
    },

    async markPaymentFailed({ paymentRowId, userId }) {
      for (const [key, row] of payments.entries()) {
        if (row.id === paymentRowId && row.user_id === userId) {
          payments.set(key, { ...row, status: 'failed' });
        }
      }
    },
  };

  return {
    deps,
    gifts,
    profiles,
    payments,
    secret,
    seedGift(slug: string, userId: string, chapters: ChapterType[]) {
      const payload = makeProjectWithChapters(chapters);
      payload.id = slug;
      const row: ServerGiftRow = {
        slug,
        user_id: userId,
        status: 'draft',
        gift_title: payload.title,
        payload,
      };
      gifts.set(slug, row);
      return row;
    },
    deleteGift(slug: string) {
      gifts.delete(slug);
    },
    sign(orderId: string, paymentId: string, customSecret = secret) {
      return crypto
        .createHmac('sha256', customSecret)
        .update(`${orderId}|${paymentId}`)
        .digest('hex');
    },
  };
}

describe('Feature-count INR pricing tiers', () => {
  it('computes exact INR paise across all tiers (1->₹10, 2-3->₹15, 4->₹20, 5+->₹25)', () => {
    assert.equal(computePaidAmountPaise(1), PRICING_TIER_PAISE.ONE_FEATURE);
    assert.equal(computePaidAmountPaise(1), 1000);
    assert.equal(formatInrFromPaise(computePaidAmountPaise(1)), '₹10');

    assert.equal(computePaidAmountPaise(2), 1500);
    assert.equal(computePaidAmountPaise(3), 1500);
    assert.equal(formatInrFromPaise(computePaidAmountPaise(3)), '₹15');

    assert.equal(computePaidAmountPaise(4), 2000);
    assert.equal(formatInrFromPaise(computePaidAmountPaise(4)), '₹20');

    assert.equal(computePaidAmountPaise(5), 2500);
    assert.equal(computePaidAmountPaise(7), 2500);
    assert.equal(formatInrFromPaise(computePaidAmountPaise(5)), '₹25');
  });

  it('produces live Studio badge labels for free 1st gift and paid feature tiers', () => {
    const threeFeatureGift = makeProjectWithChapters([
      'letter',
      'bouquet',
      'polaroids',
    ]);
    assert.equal(extractActiveGiftFeatures(threeFeatureGift).length, 3);

    const freeBreakdown = calculateGiftPricing(threeFeatureGift, {
      freeGiftUsed: false,
    });
    assert.equal(freeBreakdown.isFreeTrial, true);
    assert.equal(freeBreakdown.amountPaise, 0);
    assert.equal(freeBreakdown.badgeLabel, '1st Gift · Free');

    const paidBreakdown = calculateGiftPricing(threeFeatureGift, {
      freeGiftUsed: true,
    });
    assert.equal(paidBreakdown.isFreeTrial, false);
    assert.equal(paidBreakdown.amountPaise, 1500);
    assert.equal(paidBreakdown.badgeLabel, '3 features · ₹15');
  });

  it('computes authoritative server order amount strictly from saved DB features', async () => {
    const env = createInMemoryPaymentBackend();
    env.seedGift('bob-5-feat', 'user-bob', [
      'letter',
      'bouquet',
      'polaroids',
      'balloons',
      'scratch_card',
    ]);

    const res = await handleCreateOrderRequest(
      {
        authHeader: 'Bearer token-bob',
        // Client attempts to sneak in bogus price fields — server ignores them
        body: {
          gift_id: 'bob-5-feat',
          amount_paise: 100,
          feature_count: 1,
        } as Record<string, unknown>,
      },
      env.deps
    );

    assert.equal(res.status, 200);
    assert.equal(res.body.free, false);
    assert.equal(res.body.featureCount, 5);
    assert.equal(res.body.amountPaise, 2500);
    assert.equal(res.body.currency, 'INR');
  });
});

describe('1-free-gift-per-account enforcement', () => {
  it('finalises the 1st gift for free with 90-day expiry and keeps free_gift_used=true even after deleting it', async () => {
    const env = createInMemoryPaymentBackend();
    env.seedGift('alice-first-gift', 'user-alice', [
      'letter',
      'bouquet',
      'polaroids',
      'spotify_songs',
      'finale',
    ]);

    const firstRes = await handleCreateOrderRequest(
      {
        authHeader: 'Bearer token-alice',
        body: { gift_id: 'alice-first-gift' },
      },
      env.deps
    );

    assert.equal(firstRes.status, 200);
    assert.equal(firstRes.body.free, true);
    assert.equal(env.profiles.get('user-alice')?.free_gift_used, true);
    assert.equal(env.gifts.get('alice-first-gift')?.status, 'finalised');
    assert.ok(env.gifts.get('alice-first-gift')?.expires_at);

    // User deletes their 1st gift
    env.deleteGift('alice-first-gift');
    assert.equal(env.gifts.has('alice-first-gift'), false);
    assert.equal(env.profiles.get('user-alice')?.free_gift_used, true);

    // Creating a 2nd gift MUST require paid Razorpay order (1 feature -> ₹10)
    env.seedGift('alice-second-gift', 'user-alice', ['letter']);
    const secondRes = await handleCreateOrderRequest(
      {
        authHeader: 'Bearer token-alice',
        body: { gift_id: 'alice-second-gift' },
      },
      env.deps
    );

    assert.equal(secondRes.status, 200);
    assert.equal(secondRes.body.free, false);
    assert.equal(secondRes.body.amountPaise, 1000);
    assert.equal(env.gifts.get('alice-second-gift')?.status, 'draft');
  });
});

describe('Unpaid users blocked from finalising paid gifts', () => {
  it('rejects unauthenticated requests, foreign-owner finalisation, and leaves unpaid orders in draft', async () => {
    const env = createInMemoryPaymentBackend();
    env.seedGift('bob-paid-gift', 'user-bob', ['letter', 'bouquet']);

    // Missing token -> 401
    const unauth = await handleCreateOrderRequest(
      { authHeader: null, body: { gift_id: 'bob-paid-gift' } },
      env.deps
    );
    assert.equal(unauth.status, 401);

    // Wrong owner -> 403
    const wrongOwner = await handleCreateOrderRequest(
      { authHeader: 'Bearer token-alice', body: { gift_id: 'bob-paid-gift' } },
      env.deps
    );
    assert.equal(wrongOwner.status, 403);
    assert.equal(env.gifts.get('bob-paid-gift')?.status, 'draft');

    // Legitimate owner creates paid order -> stays draft until server-side verification
    const orderRes = await handleCreateOrderRequest(
      { authHeader: 'Bearer token-bob', body: { gift_id: 'bob-paid-gift' } },
      env.deps
    );
    assert.equal(orderRes.status, 200);
    assert.equal(orderRes.body.free, false);
    assert.equal(orderRes.body.amountPaise, 1500);
    assert.equal(env.gifts.get('bob-paid-gift')?.status, 'draft');
  });

  it('enforces draft-only client RLS on public.gifts in migration 002 so browser clients cannot bypass checkout', () => {
    const sqlPath = path.resolve(
      process.cwd(),
      'supabase/migrations/002_payments_and_profiles.sql'
    );
    const sql = fs.readFileSync(sqlPath, 'utf8');
    assert.match(sql, /CREATE TABLE IF NOT EXISTS public\.profiles/i);
    assert.match(sql, /free_gift_used BOOLEAN NOT NULL DEFAULT false/i);
    assert.match(sql, /CREATE TABLE IF NOT EXISTS public\.payments/i);
    assert.match(sql, /razorpay_payment_id TEXT UNIQUE/i);
    assert.match(sql, /AND status = 'draft'/i);
  });
});

describe('Razorpay HMAC-SHA256 signature verification & replay protection', () => {
  it('passes constant-time HMAC-SHA256 verification and rejects tampered signatures', () => {
    const secret = 'rzp_live_secret_xyz';
    const orderId = 'order_ABC123';
    const paymentId = 'pay_XYZ987';
    const validSig = crypto
      .createHmac('sha256', secret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    assert.equal(
      verifyRazorpaySignature(orderId, paymentId, validSig, secret),
      true
    );
    assert.equal(
      verifyRazorpaySignature(orderId, paymentId, `${validSig.slice(0, -1)}0`, secret),
      false
    );
    assert.equal(
      verifyRazorpaySignature('order_TAMPERED', paymentId, validSig, secret),
      false
    );
    assert.equal(
      verifyRazorpaySignature(orderId, paymentId, validSig, 'wrong_secret'),
      false
    );
  });

  it('verifies valid payment, finalises gift atomically, and blocks duplicate payment ID replays', async () => {
    const env = createInMemoryPaymentBackend();
    env.seedGift('bob-gift-1', 'user-bob', [
      'letter',
      'bouquet',
      'polaroids',
      'balloons',
    ]);

    const order1 = await handleCreateOrderRequest(
      { authHeader: 'Bearer token-bob', body: { gift_id: 'bob-gift-1' } },
      env.deps
    );
    assert.equal(order1.status, 200);
    assert.equal(order1.body.amountPaise, 2000);
    const order1Id = String(order1.body.orderId);

    // 1. Tampered signature must fail (400) and leave gift in draft
    const badVerify = await handleVerifyPaymentRequest(
      {
        authHeader: 'Bearer token-bob',
        body: {
          razorpay_order_id: order1Id,
          razorpay_payment_id: 'pay_valid_001',
          razorpay_signature: '0000000000000000000000000000000000000000000000000000000000000000',
        },
      },
      env.deps
    );
    assert.equal(badVerify.status, 400);
    assert.equal(env.gifts.get('bob-gift-1')?.status, 'draft');

    // Reset row back to created to simulate retry on fresh order
    const order1Retry = await handleCreateOrderRequest(
      { authHeader: 'Bearer token-bob', body: { gift_id: 'bob-gift-1' } },
      env.deps
    );
    const retryOrderId = String(order1Retry.body.orderId);
    const validSignature = env.sign(retryOrderId, 'pay_valid_001');

    // 2. Valid signature succeeds and atomically finalises gift + marks payment paid
    const goodVerify = await handleVerifyPaymentRequest(
      {
        authHeader: 'Bearer token-bob',
        body: {
          razorpay_order_id: retryOrderId,
          razorpay_payment_id: 'pay_valid_001',
          razorpay_signature: validSignature,
        },
      },
      env.deps
    );
    assert.equal(goodVerify.status, 200);
    assert.equal(goodVerify.body.paid, true);
    assert.equal(env.gifts.get('bob-gift-1')?.status, 'finalised');
    assert.equal(env.payments.get(retryOrderId)?.status, 'paid');

    // 3. Replaying the exact same razorpay_payment_id against a 2nd gift MUST be rejected (409)
    env.seedGift('bob-gift-2', 'user-bob', ['letter']);
    const order2 = await handleCreateOrderRequest(
      { authHeader: 'Bearer token-bob', body: { gift_id: 'bob-gift-2' } },
      env.deps
    );
    const order2Id = String(order2.body.orderId);
    const replaySig = env.sign(order2Id, 'pay_valid_001');

    const replayVerify = await handleVerifyPaymentRequest(
      {
        authHeader: 'Bearer token-bob',
        body: {
          razorpay_order_id: order2Id,
          razorpay_payment_id: 'pay_valid_001',
          razorpay_signature: replaySig,
        },
      },
      env.deps
    );
    assert.equal(replayVerify.status, 409);
    assert.equal(env.gifts.get('bob-gift-2')?.status, 'draft');
  });
});
