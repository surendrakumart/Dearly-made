import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  MAX_FEATURES_PER_GIFT,
  PREMIUM_PASS_DAYS,
  PREMIUM_PASS_GIFTS,
  PREMIUM_PASS_PRICE_INR,
  PREMIUM_PASS_PRICE_PAISE,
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
  PREMIUM_PASS_PRICE_PAISE as payuPremiumPricePaise,
  computePaidAmountPaise as payuComputePaidAmountPaise,
  computeServerGiftQuote,
  doesDraftMatchPurchasedFeatures,
  extractActiveGiftFeatureCount as payuExtractActiveGiftFeatureCount,
  generatePayuRequestHash,
  generatePayuReverseHash,
  generatePayuTxnId,
  generatePayuVerifyHash,
  getPayuEndpoints,
  parseRequestBody,
  resolvePayuMode,
  verifyPayuReverseHash,
} from '../../api/payu/_utils.js';
import { handleClaimFreeGift } from '../../api/gifts/claim-free.js';
import { handleCheckFreeGiftEligibility } from '../../api/gifts/eligibility.js';
import { handleUsePremiumGift } from '../../api/gifts/use-premium.js';
import { handlePayuInitiate } from '../../api/payu/initiate.js';
import { handlePayuCallback } from '../../api/payu/callback.js';
import { handlePayuWebhook } from '../../api/payu/webhook.js';
import { handlePayuVerify } from '../../api/payu/verify.js';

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

interface MockGiftRow {
  id: string;
  slug: string;
  user_id: string;
  status: 'draft' | 'finalised';
  title?: string;
  recipient_name?: string;
  finalised_at?: string | null;
  published_at?: string | null;
  expires_at?: string | null;
  purchased_features?: string[] | null;
  active_payment_status?: 'none' | 'pending' | 'paid' | 'failed';
  locked_at?: string | null;
  payload: GiftProject;
}

interface MockPaymentRow {
  id: string;
  user_id: string;
  gift_id: string;
  gift_title: string;
  feature_count: number;
  purchased_features: string[];
  purchased_features_hash?: string | null;
  amount_paise: number;
  payment_amount: number;
  currency: string;
  txnid: string;
  payu_mihpayid: string | null;
  payment_provider: string;
  payment_type?: 'gift' | 'premium_pass';
  premium_pass_id?: string | null;
  payment_status: 'pending' | 'paid' | 'failed';
  payment_mode: string | null;
  status: 'created' | 'pending' | 'paid' | 'failed';
  receipt_email_sent: boolean;
  payment_metadata: Record<string, unknown>;
  paid_at: string | null;
  created_at: string;
}

interface MockPremiumPassRow {
  id: string;
  user_id: string;
  payment_id: string | null;
  txnid: string;
  gifts_total: number;
  gifts_remaining: number;
  starts_at: string;
  expires_at: string;
  status: 'active' | 'exhausted' | 'expired' | 'revoked';
}

function createInMemoryPayuBackend(options?: {
  payuMode?: 'test' | 'live';
  verifyResult?: {
    ok: boolean;
    status: string;
    unmappedstatus: string;
    mihpayid: string;
    amt: string | null;
    mode: string;
  };
}) {
  const users = new Map<
    string,
    { id: string; email: string; email_confirmed_at: string | null; is_anonymous: boolean }
  >([
    [
      'token-alice',
      {
        id: 'user-alice',
        email: 'alice@example.com',
        email_confirmed_at: '2026-01-01T00:00:00.000Z',
        is_anonymous: false,
      },
    ],
    [
      'token-bob',
      {
        id: 'user-bob',
        email: 'bob@example.com',
        email_confirmed_at: '2026-01-01T00:00:00.000Z',
        is_anonymous: false,
      },
    ],
    [
      'token-unverified',
      {
        id: 'user-unverified',
        email: 'unverified@example.com',
        email_confirmed_at: null,
        is_anonymous: false,
      },
    ],
    [
      'token-anon-guest',
      {
        id: 'user-anon-guest',
        email: '',
        email_confirmed_at: null,
        is_anonymous: true,
      },
    ],
  ]);

  const profiles = new Map<string, { free_gift_used: boolean }>([
    ['user-alice', { free_gift_used: false }],
    ['user-bob', { free_gift_used: true }],
    ['user-unverified', { free_gift_used: false }],
  ]);

  const freeRedemptions = new Map<
    string,
    { id: string; gift_id: string; gift_slug: string; redeemed_at: string }
  >();
  const premiumPasses = new Map<string, MockPremiumPassRow>();
  const gifts = new Map<string, MockGiftRow>();
  const paymentsByTxn = new Map<string, MockPaymentRow>();
  const sentEmails: Array<Record<string, unknown>> = [];
  const sentryEvents: Array<Record<string, unknown>> = [];
  let txnSeq = 1;
  let payRowSeq = 1;
  let passSeq = 1;

  const payuMode = resolvePayuMode(options?.payuMode || 'test');
  const endpoints = getPayuEndpoints(payuMode);
  const payuKey = 'test_payu_key_123';
  const payuSalt = 'test_payu_salt_secret_xyz';
  const appBaseUrl = 'https://adorelet.example.com';

  let verifyMockResult = options?.verifyResult ?? {
    ok: true,
    status: 'pending',
    unmappedstatus: 'in progress',
    mihpayid: '',
    amt: null as string | null,
    mode: 'UPI',
  };

  const fixedNow = () => new Date('2026-06-01T10:00:00.000Z');

  const deps = {
    payuMode,
    payuKey,
    payuSalt,
    appBaseUrl,
    payuPaymentUrl: endpoints.paymentUrl,
    payuVerifyUrl: endpoints.verifyUrl,
    now: fixedNow,

    generateTxnId() {
      return `DM_TEST_TXN_${txnSeq++}`;
    },

    async getUserFromToken(token: string) {
      return users.get(token) ?? null;
    },

    async getUserEmailById(userId: string) {
      for (const u of users.values()) {
        if (u.id === userId) return u.email;
      }
      return null;
    },

    async findGiftByIdOrSlug(giftId: string) {
      return gifts.get(giftId) ?? null;
    },

    async getFreeGiftUsed(userId: string) {
      if (freeRedemptions.has(userId)) return true;
      return profiles.get(userId)?.free_gift_used ?? false;
    },

    async getRedemptionState(userId: string) {
      const redemption = freeRedemptions.get(userId);
      const freeGiftUsed =
        Boolean(redemption) || Boolean(profiles.get(userId)?.free_gift_used);
      return {
        freeGiftUsed,
        redeemedAt: redemption?.redeemed_at ?? null,
      };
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
    }: {
      userId: string;
      giftId?: string;
      giftSlug: string;
      giftTitle?: string;
      features: string[];
      featureCount: number;
      finalisedAt: string;
      expiresAt: string;
      buyerEmail?: string;
      buyerName?: string;
    }) {
      const existing = gifts.get(giftSlug);
      if (!existing || existing.user_id !== userId) {
        return { ok: false, outcome: 'error', reason: 'Gift draft not found.' };
      }
      if (existing.status === 'finalised') {
        return { ok: false, outcome: 'already_finalised', reason: 'Already finalised.' };
      }
      if (freeRedemptions.has(userId) || profiles.get(userId)?.free_gift_used) {
        return {
          ok: false,
          outcome: 'already_claimed',
          reason: 'Your free 1st gift has already been used.',
        };
      }

      freeRedemptions.set(userId, {
        id: `redemp-${userId}`,
        gift_id: giftId || existing.id,
        gift_slug: giftSlug,
        redeemed_at: finalisedAt,
      });
      profiles.set(userId, { free_gift_used: true });

      const freeTxn = `FREE_${payRowSeq++}`;
      paymentsByTxn.set(freeTxn, {
        id: `payrow_${payRowSeq}`,
        user_id: userId,
        gift_id: giftSlug,
        gift_title: giftTitle || existing.title || 'Adorelet Keepsake',
        feature_count: featureCount,
        purchased_features: [...features],
        amount_paise: 0,
        payment_amount: 0,
        currency: 'INR',
        txnid: freeTxn,
        payu_mihpayid: null,
        payment_provider: 'free_first_gift',
        payment_status: 'paid',
        payment_mode: 'FREE_TRIAL',
        status: 'paid',
        receipt_email_sent: false,
        payment_metadata: {
          source: 'claim_free_first_gift',
          buyer_email: buyerEmail || null,
          buyer_name: buyerName || null,
          purchased_features: features,
        },
        paid_at: finalisedAt,
        created_at: finalisedAt,
      });

      const updated: MockGiftRow = {
        ...existing,
        status: 'finalised',
        finalised_at: finalisedAt,
        published_at: finalisedAt,
        expires_at: expiresAt,
        purchased_features: [...features],
        active_payment_status: 'paid',
        locked_at: finalisedAt,
      };
      gifts.set(giftSlug, updated);
      return { ok: true, outcome: 'claimed', gift: updated };
    },

    async finaliseGift({
      giftSlug,
      userId,
      finalisedAt,
      expiresAt,
      purchasedFeatures,
    }: {
      giftSlug: string;
      userId: string;
      finalisedAt: string;
      expiresAt: string;
      purchasedFeatures?: string[];
    }) {
      const existing = gifts.get(giftSlug);
      if (!existing || existing.user_id !== userId) {
        throw new Error('Cannot finalise gift');
      }
      if (existing.status === 'finalised') {
        return existing;
      }
      const updated: MockGiftRow = {
        ...existing,
        status: 'finalised',
        finalised_at: finalisedAt,
        published_at: finalisedAt,
        expires_at: expiresAt,
        active_payment_status: 'paid',
        locked_at: existing.locked_at || finalisedAt,
        ...(Array.isArray(purchasedFeatures) ? { purchased_features: purchasedFeatures } : {}),
      };
      gifts.set(giftSlug, updated);
      return updated;
    },

    async upsertPendingPayuPayment({
      userId,
      giftId,
      giftTitle,
      featureCount,
      purchasedFeatures,
      featuresHash,
      amountPaise,
      amountInr2Dec,
      txnid,
      buyerEmail,
      buyerName,
    }: {
      userId: string;
      giftId: string;
      giftTitle: string;
      featureCount: number;
      purchasedFeatures: string[];
      featuresHash?: string;
      amountPaise: number;
      amountInr2Dec: string;
      txnid: string;
      buyerEmail: string;
      buyerName: string;
    }) {
      const existingGift = gifts.get(giftId);
      if (existingGift && existingGift.user_id === userId && existingGift.status === 'draft') {
        gifts.set(giftId, {
          ...existingGift,
          active_payment_status: 'pending',
          purchased_features: [...purchasedFeatures],
          locked_at: fixedNow().toISOString(),
        });
      }

      const row: MockPaymentRow = {
        id: `payrow_${payRowSeq++}`,
        user_id: userId,
        gift_id: giftId,
        gift_title: giftTitle,
        feature_count: featureCount,
        purchased_features: [...purchasedFeatures],
        purchased_features_hash: featuresHash || null,
        amount_paise: amountPaise,
        payment_amount: Number(amountInr2Dec),
        currency: 'INR',
        txnid,
        payu_mihpayid: null,
        payment_provider: 'payu',
        payment_type: 'gift',
        premium_pass_id: null,
        payment_status: 'pending',
        payment_mode: null,
        status: 'pending',
        receipt_email_sent: false,
        payment_metadata: {
          source: 'initiate',
          payment_type: 'gift',
          buyer_email: buyerEmail || null,
          buyer_name: buyerName || null,
          purchased_features: [...purchasedFeatures],
        },
        paid_at: null,
        created_at: fixedNow().toISOString(),
      };
      paymentsByTxn.set(txnid, row);
      return row;
    },

    async upsertPendingPremiumPayuPayment({
      userId,
      orderId,
      giftTitle,
      amountPaise,
      amountInr2Dec,
      txnid,
      buyerEmail,
      buyerName,
    }: {
      userId: string;
      orderId: string;
      giftTitle: string;
      amountPaise: number;
      amountInr2Dec: string;
      txnid: string;
      buyerEmail: string;
      buyerName: string;
    }) {
      const row: MockPaymentRow = {
        id: `payrow_${payRowSeq++}`,
        user_id: userId,
        gift_id: orderId,
        gift_title: giftTitle,
        feature_count: 0,
        purchased_features: [],
        purchased_features_hash: null,
        amount_paise: amountPaise,
        payment_amount: Number(amountInr2Dec),
        currency: 'INR',
        txnid,
        payu_mihpayid: null,
        payment_provider: 'payu',
        payment_type: 'premium_pass',
        premium_pass_id: null,
        payment_status: 'pending',
        payment_mode: null,
        status: 'pending',
        receipt_email_sent: false,
        payment_metadata: {
          source: 'initiate_premium_pass',
          payment_type: 'premium_pass',
          buyer_email: buyerEmail || null,
          buyer_name: buyerName || null,
        },
        paid_at: null,
        created_at: fixedNow().toISOString(),
      };
      paymentsByTxn.set(txnid, row);
      return row;
    },

    async findPremiumPassByTxnId(txnid: string) {
      for (const pass of premiumPasses.values()) {
        if (pass.txnid === txnid) {
          return {
            active: pass.status === 'active' && pass.gifts_remaining > 0,
            passId: pass.id,
            giftsTotal: pass.gifts_total,
            giftsRemaining: pass.gifts_remaining,
            startsAt: pass.starts_at,
            expiresAt: pass.expires_at,
            status: pass.status,
          };
        }
      }
      return null;
    },

    async grantPremiumPassAtomic({
      userId,
      paymentId,
      txnid,
      giftsTotal = 30,
      durationDays = 30,
    }: {
      userId: string;
      paymentId?: string | null;
      txnid: string;
      giftsTotal?: number;
      durationDays?: number;
    }) {
      for (const pass of premiumPasses.values()) {
        if (pass.txnid === txnid) {
          return {
            active: pass.status === 'active' && pass.gifts_remaining > 0,
            passId: pass.id,
            giftsTotal: pass.gifts_total,
            giftsRemaining: pass.gifts_remaining,
            startsAt: pass.starts_at,
            expiresAt: pass.expires_at,
            status: pass.status,
          };
        }
      }
      const now = fixedNow();
      const expiresAt = new Date(
        now.getTime() + durationDays * 24 * 60 * 60 * 1000
      ).toISOString();
      const pass: MockPremiumPassRow = {
        id: `pass_${passSeq++}`,
        user_id: userId,
        payment_id: paymentId || null,
        txnid,
        gifts_total: giftsTotal,
        gifts_remaining: giftsTotal,
        starts_at: now.toISOString(),
        expires_at: expiresAt,
        status: 'active',
      };
      premiumPasses.set(pass.id, pass);
      const payRow = paymentsByTxn.get(txnid);
      if (payRow && !payRow.premium_pass_id) {
        paymentsByTxn.set(txnid, { ...payRow, premium_pass_id: pass.id });
      }
      return {
        active: true,
        passId: pass.id,
        giftsTotal: pass.gifts_total,
        giftsRemaining: pass.gifts_remaining,
        startsAt: pass.starts_at,
        expiresAt: pass.expires_at,
        status: pass.status,
      };
    },

    async getPremiumPassSummary(userId: string) {
      const nowMs = fixedNow().getTime();
      const activePasses = [...premiumPasses.values()]
        .filter(
          (p) =>
            p.user_id === userId &&
            p.status === 'active' &&
            p.gifts_remaining > 0 &&
            new Date(p.expires_at).getTime() > nowMs
        )
        .sort(
          (a, b) =>
            new Date(a.expires_at).getTime() - new Date(b.expires_at).getTime()
        );
      const pass = activePasses[0];
      if (!pass) return null;
      return {
        active: true,
        passId: pass.id,
        giftsTotal: pass.gifts_total,
        giftsRemaining: pass.gifts_remaining,
        startsAt: pass.starts_at,
        expiresAt: pass.expires_at,
        status: pass.status,
      };
    },

    async consumePremiumGiftAtomic({
      userId,
      giftSlug,
      giftTitle,
      features,
      featureCount,
      finalisedAt,
      expiresAt,
      buyerEmail,
      buyerName,
    }: {
      userId: string;
      giftId?: string;
      giftSlug: string;
      giftTitle?: string;
      features: string[];
      featureCount: number;
      finalisedAt: string;
      expiresAt: string;
      buyerEmail?: string;
      buyerName?: string;
    }) {
      const existing = gifts.get(giftSlug);
      if (!existing || existing.user_id !== userId) {
        return { ok: false, outcome: 'error', reason: 'Gift draft not found.' };
      }
      if (existing.status === 'finalised') {
        return { ok: false, outcome: 'already_finalised', reason: 'Already finalised.' };
      }
      const nowMs = fixedNow().getTime();
      const activePass = [...premiumPasses.values()]
        .filter(
          (p) =>
            p.user_id === userId &&
            p.status === 'active' &&
            p.gifts_remaining > 0 &&
            new Date(p.expires_at).getTime() > nowMs
        )
        .sort(
          (a, b) =>
            new Date(a.expires_at).getTime() - new Date(b.expires_at).getTime()
        )[0];

      if (!activePass) {
        return {
          ok: false,
          outcome: 'no_active_pass',
          reason: 'No active Adorelet Premium pass with remaining gifts was found.',
        };
      }

      const nextRemaining = activePass.gifts_remaining - 1;
      const updatedPass: MockPremiumPassRow = {
        ...activePass,
        gifts_remaining: nextRemaining,
        status: nextRemaining <= 0 ? 'exhausted' : 'active',
      };
      premiumPasses.set(activePass.id, updatedPass);

      const premTxn = `PREM_${payRowSeq++}`;
      paymentsByTxn.set(premTxn, {
        id: `payrow_${payRowSeq}`,
        user_id: userId,
        gift_id: giftSlug,
        gift_title: giftTitle || existing.title || 'Adorelet Keepsake',
        feature_count: featureCount,
        purchased_features: [...features],
        amount_paise: 0,
        payment_amount: 0,
        currency: 'INR',
        txnid: premTxn,
        payu_mihpayid: null,
        payment_provider: 'adorelet_premium',
        payment_type: 'gift',
        premium_pass_id: activePass.id,
        payment_status: 'paid',
        payment_mode: 'Adorelet Premium Pass',
        status: 'paid',
        receipt_email_sent: true,
        payment_metadata: {
          source: 'adorelet_premium_rpc',
          premium_pass_id: activePass.id,
          gifts_remaining_after: nextRemaining,
          buyer_email: buyerEmail || null,
          buyer_name: buyerName || null,
        },
        paid_at: finalisedAt,
        created_at: finalisedAt,
      });

      const updatedGift: MockGiftRow = {
        ...existing,
        status: 'finalised',
        finalised_at: finalisedAt,
        published_at: finalisedAt,
        expires_at: expiresAt,
        purchased_features: [...features],
        active_payment_status: 'paid',
        locked_at: finalisedAt,
      };
      gifts.set(giftSlug, updatedGift);
      return { ok: true, outcome: 'published', gift: updatedGift, pass: updatedPass };
    },

    async findPaymentByTxnId(txnid: string) {
      return paymentsByTxn.get(txnid) ?? null;
    },

    async findLatestPaymentByOrderId(orderId: string, userId?: string | null) {
      const matches = [...paymentsByTxn.values()].filter(
        (row) => row.gift_id === orderId && (!userId || row.user_id === userId)
      );
      return matches[matches.length - 1] ?? null;
    },

    async transitionPaymentToPaid({
      paymentRowId,
      txnid,
      mihpayid,
      mode,
      paidAt,
      metadata,
    }: {
      paymentRowId: string;
      txnid: string;
      mihpayid?: string;
      mode?: string;
      paidAt: string;
      metadata: Record<string, unknown>;
    }) {
      const row = paymentsByTxn.get(txnid);
      if (!row || row.id !== paymentRowId) {
        throw new Error('Payment row not found');
      }
      if (row.payment_status === 'paid') {
        return { transitioned: false, payment: row };
      }
      const updated: MockPaymentRow = {
        ...row,
        status: 'paid',
        payment_status: 'paid',
        payu_mihpayid: mihpayid || null,
        payment_mode: mode || null,
        paid_at: paidAt,
        payment_metadata: metadata,
      };
      paymentsByTxn.set(txnid, updated);
      return { transitioned: true, payment: updated };
    },

    async markPaymentStatusNonPaid({
      paymentRowId,
      txnid,
      paymentStatus,
      mode,
      metadata,
    }: {
      paymentRowId: string;
      txnid: string;
      paymentStatus: 'pending' | 'failed';
      mode?: string;
      metadata: Record<string, unknown>;
    }) {
      const row = paymentsByTxn.get(txnid);
      if (!row || row.id !== paymentRowId || row.payment_status === 'paid') {
        return row ?? null;
      }
      const updated: MockPaymentRow = {
        ...row,
        status: paymentStatus,
        payment_status: paymentStatus,
        payment_mode: mode || row.payment_mode,
        payment_metadata: metadata,
      };
      paymentsByTxn.set(txnid, updated);
      return updated;
    },

    async claimReceiptEmailSend(paymentRowId: string) {
      for (const [txn, row] of paymentsByTxn.entries()) {
        if (row.id === paymentRowId) {
          if (row.receipt_email_sent) return false;
          paymentsByTxn.set(txn, { ...row, receipt_email_sent: true });
          return true;
        }
      }
      return false;
    },

    async verifyPaymentWithPayu() {
      return verifyMockResult;
    },

    async sendReceiptEmail(emailParams: Record<string, unknown>) {
      sentEmails.push(emailParams);
      return { sent: true, status: 201 };
    },

    async reportSentry(eventParams: Record<string, unknown>) {
      sentryEvents.push(eventParams);
      return true;
    },
  };

  return {
    deps,
    gifts,
    profiles,
    freeRedemptions,
    premiumPasses,
    paymentsByTxn,
    sentEmails,
    sentryEvents,
    payuKey,
    payuSalt,
    appBaseUrl,
    setVerifyResult(next: typeof verifyMockResult) {
      verifyMockResult = next;
    },
    seedGift(slug: string, userId: string, chapters: ChapterType[]) {
      const payload = makeProjectWithChapters(chapters);
      payload.id = slug;
      const row: MockGiftRow = {
        id: `uuid-${slug}`,
        slug,
        user_id: userId,
        status: 'draft',
        active_payment_status: 'none',
        purchased_features: null,
        title: payload.title,
        payload,
      };
      gifts.set(slug, row);
      return row;
    },
    deleteGift(slug: string) {
      gifts.delete(slug);
    },
  };
}

describe('Pricing Tiers & Client/Server Parity (₹10 / ₹15 / ₹20, 1..5 features)', () => {
  it('computes exact INR amounts per distinct feature count (1→₹10, 2–3→₹15, 4–5→₹20) across TS and server JS', () => {
    const scenarios: Array<{ chapters: ChapterType[]; expectedPaise: number; expectedCount: number }> = [
      { chapters: ['letter'], expectedPaise: PRICING_TIER_PAISE.ONE_FEATURE, expectedCount: 1 },
      { chapters: ['letter', 'letter'], expectedPaise: PRICING_TIER_PAISE.ONE_FEATURE, expectedCount: 1 },
      { chapters: ['letter', 'bouquet'], expectedPaise: PRICING_TIER_PAISE.TWO_TO_THREE_FEATURES, expectedCount: 2 },
      { chapters: ['letter', 'bouquet', 'polaroids'], expectedPaise: PRICING_TIER_PAISE.TWO_TO_THREE_FEATURES, expectedCount: 3 },
      { chapters: ['letter', 'bouquet', 'polaroids', 'balloons'], expectedPaise: PRICING_TIER_PAISE.FOUR_TO_FIVE_FEATURES, expectedCount: 4 },
      { chapters: ['letter', 'bouquet', 'polaroids', 'balloons', 'scratch_card'], expectedPaise: PRICING_TIER_PAISE.FOUR_TO_FIVE_FEATURES, expectedCount: 5 },
    ];

    for (const s of scenarios) {
      const gift = makeProjectWithChapters(s.chapters);
      const clientFeatures = extractActiveGiftFeatures(gift);
      const clientPaise = computePaidAmountPaise(clientFeatures.length);
      const serverCount = payuExtractActiveGiftFeatureCount(gift);
      const serverPaise = payuComputePaidAmountPaise(serverCount);
      const serverQuote = computeServerGiftQuote(gift, { isFreeTrial: false }) as {
        ok: boolean;
        amountPaise?: number;
      };

      assert.equal(MAX_FEATURES_PER_GIFT, 5);
      assert.equal(clientFeatures.length, s.expectedCount);
      assert.equal(serverCount, clientFeatures.length);
      assert.equal(clientPaise, s.expectedPaise);
      assert.equal(serverPaise, s.expectedPaise);
      assert.equal(serverQuote.ok, true);
      assert.equal(serverQuote.amountPaise, s.expectedPaise);
    }

    assert.equal(formatInrFromPaise(1000), '₹10');
    assert.equal(formatInrFromPaise(1500), '₹15');
    assert.equal(formatInrFromPaise(2000), '₹20');
  });

  it('rejects 0 features, >5 features, and unknown feature IDs with HTTP 400 server-side and invalid quote client-side', () => {
    const zeroGift = makeProjectWithChapters([]);
    const sixGift = makeProjectWithChapters([
      'letter',
      'bouquet',
      'polaroids',
      'balloons',
      'scratch_card',
      'spotify_songs',
    ]);
    const unknownGift = makeProjectWithChapters(['unknown_widget' as ChapterType]);

    assert.equal(calculateGiftPricing(zeroGift, { freeGiftUsed: true }).isValid, false);
    assert.equal(calculateGiftPricing(sixGift, { freeGiftUsed: true }).isValid, false);
    assert.equal(calculateGiftPricing(sixGift, { freeGiftUsed: false }).isValid, false);

    const qZero = computeServerGiftQuote(zeroGift, { isFreeTrial: false }) as {
      ok: boolean;
      statusCode?: number;
      code?: string;
    };
    assert.equal(qZero.ok, false);
    assert.equal(qZero.statusCode, 400);
    assert.equal(qZero.code, 'NO_FEATURES');

    const qSix = computeServerGiftQuote(sixGift, { isFreeTrial: true }) as {
      ok: boolean;
      statusCode?: number;
      code?: string;
    };
    assert.equal(qSix.ok, false);
    assert.equal(qSix.statusCode, 400);
    assert.equal(qSix.code, 'TOO_MANY_FEATURES');

    const qUnknown = computeServerGiftQuote(unknownGift, { isFreeTrial: false }) as {
      ok: boolean;
      statusCode?: number;
      code?: string;
    };
    assert.equal(qUnknown.ok, false);
    assert.equal(qUnknown.statusCode, 400);
    assert.equal(qUnknown.code, 'UNKNOWN_FEATURE');
  });

  it('marks 1st gift free for new users and paid after free_gift_used=true', () => {
    const project = makeProjectWithChapters(['letter', 'bouquet', 'polaroids']);
    const freeQuote = calculateGiftPricing(project, { freeGiftUsed: false });
    assert.equal(freeQuote.isFreeTrial, true);
    assert.equal(freeQuote.isValid, true);
    assert.equal(freeQuote.amountPaise, 0);

    const paidQuote = calculateGiftPricing(project, { freeGiftUsed: true });
    assert.equal(paidQuote.isFreeTrial, false);
    assert.equal(paidQuote.isValid, true);
    assert.equal(paidQuote.amountPaise, 1500);
  });
});

describe('PayU Crypto, Endpoints & Body Parsing', () => {
  it('selects test and live PayU endpoints and rejects invalid PAYU_MODE', () => {
    assert.equal(resolvePayuMode(undefined), 'test');
    assert.equal(resolvePayuMode('test'), 'test');
    assert.equal(resolvePayuMode('live'), 'live');
    assert.throws(() => resolvePayuMode('sandbox'), /Invalid PAYU_MODE/);

    assert.deepEqual(getPayuEndpoints('test'), {
      paymentUrl: 'https://test.payu.in/_payment',
      verifyUrl: 'https://test.payu.in/merchant/postservice.php?form=2',
    });
    assert.deepEqual(getPayuEndpoints('live'), {
      paymentUrl: 'https://secure.payu.in/_payment',
      verifyUrl: 'https://info.payu.in/merchant/postservice.php?form=2',
    });
  });

  it('parses both application/x-www-form-urlencoded and JSON request bodies', async () => {
    const formParsed = await parseRequestBody({
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: 'txnid=DM_123&status=success&amount=15.00&additionalCharges=1.50',
    });
    assert.equal(formParsed.txnid, 'DM_123');
    assert.equal(formParsed.status, 'success');
    assert.equal(formParsed.amount, '15.00');
    assert.equal(formParsed.additionalCharges, '1.50');

    const jsonParsed = await parseRequestBody({
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ orderId: 'my-gift' }),
    });
    assert.equal(jsonParsed.orderId, 'my-gift');
  });

  it('computes and verifies PayU SHA-512 request, reverse (with & without additionalCharges), and verify_payment hashes', () => {
    const key = 'merchantKey';
    const salt = 'merchantSalt';
    const reqHash = generatePayuRequestHash({
      key,
      txnid: 'DM_TXN_1',
      amount: '15.00',
      productinfo: 'Adorelet Keepsake (3 features)',
      firstname: 'Bob',
      email: 'bob@example.com',
      udf1: 'slug-1',
      salt,
    });
    assert.equal(reqHash.length, 128);

    const revHash = generatePayuReverseHash({
      salt,
      status: 'success',
      udf1: 'slug-1',
      email: 'bob@example.com',
      firstname: 'Bob',
      productinfo: 'Adorelet Keepsake (3 features)',
      amount: '15.00',
      txnid: 'DM_TXN_1',
      key,
    });
    assert.equal(
      verifyPayuReverseHash(
        {
          key,
          txnid: 'DM_TXN_1',
          amount: '15.00',
          productinfo: 'Adorelet Keepsake (3 features)',
          firstname: 'Bob',
          email: 'bob@example.com',
          udf1: 'slug-1',
          status: 'success',
          hash: revHash,
        },
        { key, salt }
      ),
      true
    );

    // Additional charges prepended hash format
    const revWithCharges = generatePayuReverseHash({
      salt,
      status: 'success',
      udf1: 'slug-1',
      email: 'bob@example.com',
      firstname: 'Bob',
      productinfo: 'Adorelet Keepsake (3 features)',
      amount: '15.00',
      txnid: 'DM_TXN_1',
      key,
      additionalCharges: '1.25',
    });
    assert.notEqual(revWithCharges, revHash);
    assert.equal(
      verifyPayuReverseHash(
        {
          key,
          txnid: 'DM_TXN_1',
          amount: '15.00',
          productinfo: 'Adorelet Keepsake (3 features)',
          firstname: 'Bob',
          email: 'bob@example.com',
          udf1: 'slug-1',
          status: 'success',
          additional_charges: '1.25',
          hash: revWithCharges,
        },
        { key, salt }
      ),
      true
    );

    // Wrong hash fails verification
    assert.equal(
      verifyPayuReverseHash(
        {
          key,
          txnid: 'DM_TXN_1',
          amount: '15.00',
          status: 'success',
          hash: '0'.repeat(128),
        },
        { key, salt }
      ),
      false
    );

    const verifyHash = generatePayuVerifyHash({
      key,
      var1: 'DM_TXN_1',
      salt,
    });
    assert.equal(verifyHash.length, 128);

    const txnId = generatePayuTxnId();
    assert.ok(txnId.length <= 25);
    assert.match(txnId, /^[A-Za-z0-9_]+$/);
  });
});

describe('Free Gift Claim & PayU Endpoints Integration', () => {
  it('enforces 1 free gift per verified user via /api/gifts/claim-free even concurrently or after deleting the 1st keepsake', async () => {
    const env = createInMemoryPayuBackend();
    env.seedGift('alice-first-gift', 'user-alice', [
      'letter',
      'bouquet',
      'polaroids',
      'balloons',
      'scratch_card',
    ]);
    env.seedGift('alice-concurrent-gift', 'user-alice', ['letter']);

    // Direct /api/payu/initiate must reject free-eligible user until claimed via /api/gifts/claim-free
    const directPayuRes = await handlePayuInitiate(
      {
        authHeader: 'Bearer token-alice',
        body: { orderId: 'alice-first-gift' },
      },
      env.deps
    );
    assert.equal(directPayuRes.status, 409);
    assert.equal(directPayuRes.body.code, 'FREE_GIFT_AVAILABLE');

    // Unauthorized and non-owner free claim must fail cleanly
    const unauthClaim = await handleClaimFreeGift(
      { authHeader: '', body: { orderId: 'alice-first-gift' } },
      env.deps
    );
    assert.equal(unauthClaim.status, 401);

    const crossOwnerClaim = await handleClaimFreeGift(
      { authHeader: 'Bearer token-bob', body: { orderId: 'alice-first-gift' } },
      env.deps
    );
    assert.equal(crossOwnerClaim.status, 403);

    // Valid first claim succeeds & records permanent ₹0 free_first_gift audit payment row
    const firstRes = await handleClaimFreeGift(
      {
        authHeader: 'Bearer token-alice',
        body: { orderId: 'alice-first-gift' },
      },
      env.deps
    );
    assert.equal(firstRes.status, 200);
    assert.equal(firstRes.body.free, true);
    assert.equal(firstRes.body.gift?.status, 'finalised');
    assert.ok(env.freeRedemptions.has('user-alice'));
    assert.equal(env.sentEmails.length, 1);

    // Double-claim attempt is blocked with 409
    const doubleClaim = await handleClaimFreeGift(
      {
        authHeader: 'Bearer token-alice',
        body: { orderId: 'alice-concurrent-gift' },
      },
      env.deps
    );
    assert.equal(doubleClaim.status, 409);
    assert.equal(doubleClaim.body.code, 'FREE_GIFT_ALREADY_CLAIMED');

    // Delete 1st keepsake — free trial must STILL remain consumed
    env.deleteGift('alice-first-gift');
    env.seedGift('alice-second-gift', 'user-alice', ['letter', 'bouquet']);

    const postDeleteClaim = await handleClaimFreeGift(
      {
        authHeader: 'Bearer token-alice',
        body: { orderId: 'alice-second-gift' },
      },
      env.deps
    );
    assert.equal(postDeleteClaim.status, 409);

    const secondRes = await handlePayuInitiate(
      {
        authHeader: 'Bearer token-alice',
        body: { orderId: 'alice-second-gift' },
      },
      env.deps
    );
    assert.equal(secondRes.status, 200);
    assert.equal(secondRes.body.free, false);
    assert.equal(secondRes.body.amount, '15.00');
  });

  it('ignores tampered client pricing, charges ₹20 for 5 features, rejects 0/>5 features, snapshots purchased_features, and uses APP_BASE_URL/api/payu/callback', async () => {
    const env = createInMemoryPayuBackend();
    env.seedGift('bob-5-features', 'user-bob', [
      'letter',
      'bouquet',
      'polaroids',
      'balloons',
      'scratch_card',
    ]);
    env.seedGift('bob-6-features', 'user-bob', [
      'letter',
      'bouquet',
      'polaroids',
      'balloons',
      'scratch_card',
      'spotify_songs',
    ]);
    env.seedGift('bob-0-features', 'user-bob', []);

    const sixErr = await handlePayuInitiate(
      {
        authHeader: 'Bearer token-bob',
        body: { orderId: 'bob-6-features' },
      },
      env.deps
    );
    assert.equal(sixErr.status, 400);
    assert.equal(sixErr.body.code, 'TOO_MANY_FEATURES');

    const zeroErr = await handlePayuInitiate(
      {
        authHeader: 'Bearer token-bob',
        body: { orderId: 'bob-0-features' },
      },
      env.deps
    );
    assert.equal(zeroErr.status, 400);
    assert.equal(zeroErr.body.code, 'NO_FEATURES');

    const initRes = await handlePayuInitiate(
      {
        authHeader: 'Bearer token-bob',
        body: {
          orderId: 'bob-5-features',
          amount: '1.00', // Malicious override attempt
          firstname: 'Bob',
          email: 'bob@example.com',
          phone: '9876543210',
        },
      },
      env.deps
    );

    assert.equal(initRes.status, 200);
    assert.equal(initRes.body.free, false);
    assert.equal(initRes.body.actionUrl, 'https://test.payu.in/_payment');
    assert.equal(initRes.body.amount, '20.00');
    assert.equal(initRes.body.params?.amount, '20.00');
    assert.equal(
      initRes.body.params?.surl,
      `${env.appBaseUrl}/api/payu/callback`
    );
    assert.equal(
      initRes.body.params?.furl,
      `${env.appBaseUrl}/api/payu/callback`
    );

    const pendingRow = env.paymentsByTxn.get(String(initRes.body.txnid));
    assert.ok(pendingRow);
    assert.equal(pendingRow.payment_status, 'pending');
    assert.equal(pendingRow.amount_paise, 2000);
    assert.equal(pendingRow.payment_provider, 'payu');
    assert.deepEqual(pendingRow.purchased_features, [
      'balloons',
      'bouquet',
      'letter',
      'polaroids',
      'scratch_card',
    ]);
    assert.equal(env.gifts.get('bob-5-features')?.active_payment_status, 'pending');
  });

  it('refuses finalisation if draft features were modified after PayU payment initiation', async () => {
    const env = createInMemoryPayuBackend();
    env.seedGift('bob-feature-tamper', 'user-bob', ['letter']); // ₹10.00

    const initRes = await handlePayuInitiate(
      {
        authHeader: 'Bearer token-bob',
        body: { orderId: 'bob-feature-tamper', firstname: 'Bob', email: 'bob@example.com' },
      },
      env.deps
    );
    const params = initRes.body.params as Record<string, string>;

    // Simulate tampering: extra features added to gift payload while payment is pending
    const row = env.gifts.get('bob-feature-tamper')!;
    row.payload = makeProjectWithChapters(['letter', 'bouquet', 'polaroids', 'balloons']);
    row.payload.id = 'bob-feature-tamper';

    assert.equal(
      doesDraftMatchPurchasedFeatures(row.payload, env.paymentsByTxn.get(params.txnid)?.purchased_features),
      false
    );

    const reverseHash = generatePayuReverseHash({
      salt: env.payuSalt,
      status: 'success',
      udf1: params.udf1,
      email: params.email,
      firstname: params.firstname,
      productinfo: params.productinfo,
      amount: params.amount,
      txnid: params.txnid,
      key: env.payuKey,
    });

    const cbRes = await handlePayuCallback(
      {
        body: {
          key: env.payuKey,
          txnid: params.txnid,
          amount: params.amount,
          productinfo: params.productinfo,
          firstname: params.firstname,
          email: params.email,
          udf1: params.udf1,
          status: 'success',
          unmappedstatus: 'captured',
          mihpayid: 'MIH_TAMPER_FEAT',
          mode: 'UPI',
          hash: reverseHash,
        },
      },
      env.deps
    );

    assert.equal(cbRes.result.outcome, 'feature_mismatch');
    assert.equal(env.gifts.get('bob-feature-tamper')?.status, 'draft');
    assert.equal(env.paymentsByTxn.get(params.txnid)?.payment_status, 'failed');
    assert.equal(env.sentEmails.length, 0);
    assert.equal(env.sentryEvents.length, 1);
  });

  it('handles valid callback success -> paid + finalised + single email + clean redirect without sensitive params', async () => {
    const env = createInMemoryPayuBackend();
    env.seedGift('bob-gift-ok', 'user-bob', ['letter', 'bouquet']);

    const initRes = await handlePayuInitiate(
      {
        authHeader: 'Bearer token-bob',
        body: { orderId: 'bob-gift-ok', firstname: 'Bob', email: 'bob@example.com' },
      },
      env.deps
    );
    const params = initRes.body.params as Record<string, string>;

    const reverseHash = generatePayuReverseHash({
      salt: env.payuSalt,
      status: 'success',
      udf1: params.udf1,
      email: params.email,
      firstname: params.firstname,
      productinfo: params.productinfo,
      amount: params.amount,
      txnid: params.txnid,
      key: env.payuKey,
    });

    const cbRes = await handlePayuCallback(
      {
        body: {
          key: env.payuKey,
          txnid: params.txnid,
          amount: params.amount,
          productinfo: params.productinfo,
          firstname: params.firstname,
          email: params.email,
          udf1: params.udf1,
          status: 'success',
          unmappedstatus: 'captured',
          mihpayid: 'MIH_998877',
          mode: 'UPI',
          hash: reverseHash,
        },
      },
      env.deps
    );

    assert.equal(cbRes.status, 303);
    assert.equal(
      cbRes.location,
      `${env.appBaseUrl}/?payment=success&order=bob-gift-ok`
    );
    assert.ok(!cbRes.location.includes(reverseHash));
    assert.ok(!cbRes.location.includes('phone'));

    assert.equal(env.gifts.get('bob-gift-ok')?.status, 'finalised');
    assert.equal(env.paymentsByTxn.get(params.txnid)?.payment_status, 'paid');
    assert.equal(env.paymentsByTxn.get(params.txnid)?.payu_mihpayid, 'MIH_998877');
    assert.equal(env.sentEmails.length, 1);

    // Duplicate webhook after callback must return 200 and NOT send a second email
    const dupHook = await handlePayuWebhook(
      {
        method: 'POST',
        body: {
          key: env.payuKey,
          txnid: params.txnid,
          amount: params.amount,
          status: 'success',
          hash: reverseHash,
        },
      },
      env.deps
    );
    assert.equal(dupHook.status, 200);
    assert.equal(dupHook.body.outcome, 'already_paid');
    assert.equal(env.sentEmails.length, 1);
  });

  it('rejects bad webhook signatures with 400 and logs sanitized Sentry event without secrets', async () => {
    const env = createInMemoryPayuBackend();
    env.seedGift('bob-webhook-test', 'user-bob', ['letter']);

    const initRes = await handlePayuInitiate(
      {
        authHeader: 'Bearer token-bob',
        body: { orderId: 'bob-webhook-test' },
      },
      env.deps
    );
    const txnid = String(initRes.body.txnid);

    const badWebhook = await handlePayuWebhook(
      {
        method: 'POST',
        body: {
          key: env.payuKey,
          txnid,
          amount: '10.00',
          status: 'success',
          hash: 'tampered_hash_value',
        },
      },
      env.deps
    );

    assert.equal(badWebhook.status, 400);
    assert.equal(env.paymentsByTxn.get(txnid)?.payment_status, 'pending');
    assert.equal(env.sentryEvents.length, 1);

    const serializedSentry = JSON.stringify(env.sentryEvents[0]);
    assert.ok(!serializedSentry.includes(env.payuSalt));
    assert.ok(!serializedSentry.includes(env.payuKey));

    // GET health check on webhook returns 200 JSON
    const getWebhook = await handlePayuWebhook(
      { method: 'GET', body: {} },
      env.deps
    );
    assert.equal(getWebhook.status, 200);
    assert.equal(getWebhook.body.ok, true);
    assert.equal(getWebhook.body.endpoint, 'payu-webhook');
  });

  it('falls back to PayU verify_payment when callback hash fails or status is pending, and catches amount mismatch', async () => {
    const env = createInMemoryPayuBackend();
    env.seedGift('bob-pending-gift', 'user-bob', ['letter', 'bouquet', 'polaroids', 'balloons']);

    const initRes = await handlePayuInitiate(
      {
        authHeader: 'Bearer token-bob',
        body: { orderId: 'bob-pending-gift' },
      },
      env.deps
    );
    const txnid = String(initRes.body.txnid);

    // 1. Callback with bad hash while PayU verify_payment says pending -> redirects ?payment=pending
    const pendingVerifyHash = generatePayuReverseHash({
      salt: env.payuSalt,
      status: 'pending',
      udf1: 'bob-pending-gift',
      email: 'bob@example.com',
      firstname: 'bob',
      productinfo: String(initRes.body.params?.productinfo),
      amount: '20.00',
      txnid,
      key: env.payuKey,
    });
    env.setVerifyResult({
      ok: true,
      status: 'pending',
      unmappedstatus: 'in progress',
      mihpayid: '',
      amt: '20.00',
      mode: 'UPI',
    });

    const cbPending = await handlePayuCallback(
      {
        body: {
          key: env.payuKey,
          txnid,
          amount: '20.00',
          status: 'pending',
          hash: pendingVerifyHash,
        },
      },
      env.deps
    );
    assert.equal(
      cbPending.location,
      `${env.appBaseUrl}/?payment=pending&order=bob-pending-gift`
    );

    // 2. User returns and frontend calls /api/payu/verify -> verify_payment now returns success -> paid + 1 email
    env.setVerifyResult({
      ok: true,
      status: 'success',
      unmappedstatus: 'captured',
      mihpayid: 'MIH_VERIFY_OK',
      amt: '20.00',
      mode: 'NB',
    });
    const verifyOk = await handlePayuVerify(
      {
        authHeader: 'Bearer token-bob',
        body: { orderId: 'bob-pending-gift' },
      },
      env.deps
    );
    assert.equal(verifyOk.status, 200);
    assert.equal(verifyOk.body.status, 'paid');
    assert.equal(env.gifts.get('bob-pending-gift')?.status, 'finalised');
    assert.equal(env.sentEmails.length, 1);

    // 3. Separate gift where PayU reports wrong amount -> fails cleanly & logs Sentry alert
    env.seedGift('bob-amount-mismatch', 'user-bob', ['letter']);
    const initMismatch = await handlePayuInitiate(
      {
        authHeader: 'Bearer token-bob',
        body: { orderId: 'bob-amount-mismatch' },
      },
      env.deps
    );
    const mismatchTxn = String(initMismatch.body.txnid);
    env.setVerifyResult({
      ok: true,
      status: 'success',
      unmappedstatus: 'captured',
      mihpayid: 'MIH_TAMPER',
      amt: '1.00', // expected is 10.00
      mode: 'UPI',
    });

    const cbMismatch = await handlePayuCallback(
      {
        body: {
          key: env.payuKey,
          txnid: mismatchTxn,
          amount: '1.00',
          status: 'success',
          hash: 'bad_hash',
        },
      },
      env.deps
    );
    assert.equal(
      cbMismatch.location,
      `${env.appBaseUrl}/?payment=failed&order=bob-amount-mismatch`
    );
    assert.equal(env.paymentsByTxn.get(mismatchTxn)?.payment_status, 'failed');
    assert.equal(env.gifts.get('bob-amount-mismatch')?.status, 'draft');
  });
});

describe('PayU Database Migration 003 Contract', () => {
  it('adds PayU columns and partial unique indexes while preserving historical columns & rows', () => {
    const migrationPath = path.resolve(
      process.cwd(),
      'supabase/migrations/003_payu_payments.sql'
    );
    const sql = fs.readFileSync(migrationPath, 'utf8');

    assert.match(sql, /ALTER COLUMN razorpay_order_id DROP NOT NULL/i);
    assert.match(sql, /ADD COLUMN IF NOT EXISTS txnid TEXT/i);
    assert.match(sql, /ADD COLUMN IF NOT EXISTS payu_mihpayid TEXT/i);
    assert.match(sql, /ADD COLUMN IF NOT EXISTS payment_provider TEXT/i);
    assert.match(sql, /ADD COLUMN IF NOT EXISTS payment_status TEXT/i);
    assert.match(sql, /ADD COLUMN IF NOT EXISTS payment_amount NUMERIC/i);
    assert.match(sql, /ADD COLUMN IF NOT EXISTS payment_mode TEXT/i);
    assert.match(sql, /ADD COLUMN IF NOT EXISTS receipt_email_sent BOOLEAN/i);
    assert.match(sql, /payments_txnid_uidx/i);
    assert.match(sql, /payments_payu_mihpayid_uidx/i);
    // Must never drop historical payment table or columns
    assert.doesNotMatch(sql, /DROP TABLE/i);
    assert.doesNotMatch(sql, /DROP COLUMN/i);
  });

  it('Migration 004 enforces strict RLS, atomic free_gift_redemptions, safe public projection, and pending feature locks', () => {
    const migrationPath = path.resolve(
      process.cwd(),
      'supabase/migrations/004_rls_free_gift_and_feature_lock.sql'
    );
    const sql = fs.readFileSync(migrationPath, 'utf8');

    assert.match(sql, /CREATE TABLE IF NOT EXISTS public\.free_gift_redemptions/i);
    assert.match(sql, /user_id UUID NOT NULL UNIQUE/i);
    assert.match(sql, /CREATE OR REPLACE FUNCTION public\.claim_free_first_gift/i);
    assert.match(sql, /GRANT EXECUTE ON FUNCTION public\.claim_free_first_gift[\s\S]*TO service_role/i);
    assert.match(sql, /CHECK \(amount_paise >= 0\)/i);
    assert.match(sql, /CREATE OR REPLACE VIEW public\.public_gifts/i);
    assert.match(sql, /CREATE OR REPLACE FUNCTION public\.get_public_gift_by_slug/i);
    assert.match(sql, /CREATE OR REPLACE FUNCTION public\.enforce_gift_security_invariants/i);
    assert.match(sql, /REVOKE INSERT, UPDATE, DELETE ON public\.payments FROM anon, authenticated/i);
    assert.match(sql, /REVOKE INSERT, UPDATE, DELETE ON public\.free_gift_redemptions FROM anon, authenticated/i);
    assert.doesNotMatch(sql, /DROP TABLE/i);
    assert.doesNotMatch(sql, /DROP COLUMN/i);
  });

  it('rejects unverified email accounts from claiming free 1st gift and exposes /api/gifts/eligibility', async () => {
    const env = createInMemoryPayuBackend();
    env.seedGift('unverified-gift', 'user-unverified', [
      'letter',
      'bouquet',
      'polaroids',
      'balloons',
      'scratch_card',
    ]);

    const eligUnverified = await handleCheckFreeGiftEligibility(
      { authHeader: 'Bearer token-unverified' },
      env.deps
    );
    assert.equal(eligUnverified.status, 200);
    assert.equal(eligUnverified.body.emailVerified, false);
    assert.equal(eligUnverified.body.eligible, false);

    const claimBlocked = await handleClaimFreeGift(
      { authHeader: 'Bearer token-unverified', body: { orderId: 'unverified-gift' } },
      env.deps
    );
    assert.equal(claimBlocked.status, 403);
    assert.equal(claimBlocked.body.code, 'EMAIL_NOT_VERIFIED');

    const eligAlice = await handleCheckFreeGiftEligibility(
      { authHeader: 'Bearer token-alice' },
      env.deps
    );
    assert.equal(eligAlice.status, 200);
    assert.equal(eligAlice.body.eligible, true);
    assert.equal(eligAlice.body.freeGiftUsed, false);
  });

  it('Migration 005 hardens free_gift_redemptions with gift_id ON DELETE SET NULL and 10-arg search_path="" atomic RPC', () => {
    const migrationPath = path.resolve(
      process.cwd(),
      'supabase/migrations/005_free_gift_rpc_hardening.sql'
    );
    const sql = fs.readFileSync(migrationPath, 'utf8');

    assert.match(sql, /ADD COLUMN IF NOT EXISTS gift_id UUID/i);
    assert.match(sql, /ON DELETE SET NULL/i);
    assert.match(sql, /ALTER COLUMN gift_slug DROP NOT NULL/i);
    assert.match(sql, /CREATE OR REPLACE FUNCTION public\.claim_free_first_gift/i);
    assert.match(sql, /p_gift_id UUID/i);
    assert.match(sql, /SET search_path = ''/i);
    assert.match(sql, /ON CONFLICT \(user_id\) DO NOTHING/i);
    assert.match(sql, /GRANT EXECUTE ON FUNCTION public\.claim_free_first_gift[\s\S]*TO service_role/i);
  });

  it('QR cards are strictly read-only on gift status and never call saveGiftToCloudOrLocal or publish drafts client-side', () => {
    for (const rel of [
      'src/components/studio/VisualQrCodeCard.tsx',
      'src/components/studio/QrCodeStudioCard.tsx',
    ]) {
      const code = fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
      assert.doesNotMatch(code, /saveGiftToCloudOrLocal/);
      assert.doesNotMatch(code, /syncLocalMediaToCloudinary/);
      assert.doesNotMatch(code, /status:\s*['"]finalised['"]/);
      assert.match(code, /Publish your gift to generate its shareable QR code/i);
    }
  });
});

describe('Anonymous Guest Paid Checkout & Adorelet Premium (₹150 · 30 Gifts · 30 Days)', () => {
  it('allows anonymous Supabase guests to pay via PayU without FREE_GIFT_AVAILABLE, emails gift link, and blocks free claims', async () => {
    const env = createInMemoryPayuBackend();
    env.seedGift('anon-paid-gift', 'user-anon-guest', ['letter', 'bouquet']);

    // Anonymous guest is NOT eligible for free 1st gift
    const anonElig = await handleCheckFreeGiftEligibility(
      { authHeader: 'Bearer token-anon-guest' },
      env.deps
    );
    assert.equal(anonElig.status, 200);
    assert.equal(anonElig.body.eligible, false);
    assert.equal(anonElig.body.isAnonymous, true);

    const anonFreeBlocked = await handleClaimFreeGift(
      { authHeader: 'Bearer token-anon-guest', body: { orderId: 'anon-paid-gift' } },
      env.deps
    );
    assert.equal(anonFreeBlocked.status, 403);
    assert.equal(anonFreeBlocked.body.code, 'ANONYMOUS_NOT_ELIGIBLE');

    // Missing buyer email on anonymous PayU checkout fails with 400
    const missingEmailRes = await handlePayuInitiate(
      {
        authHeader: 'Bearer token-anon-guest',
        body: { orderId: 'anon-paid-gift' },
      },
      env.deps
    );
    assert.equal(missingEmailRes.status, 400);

    // Valid buyer email succeeds (NEVER blocked with FREE_GIFT_AVAILABLE)
    const initRes = await handlePayuInitiate(
      {
        authHeader: 'Bearer token-anon-guest',
        body: {
          orderId: 'anon-paid-gift',
          email: 'guest.buyer@example.com',
          firstname: 'Guest',
        },
      },
      env.deps
    );
    assert.equal(initRes.status, 200);
    assert.equal(initRes.body.amount, '15.00');
    assert.equal(initRes.body.params?.email, 'guest.buyer@example.com');

    const params = initRes.body.params as Record<string, string>;
    const reverseHash = generatePayuReverseHash({
      salt: env.payuSalt,
      status: 'success',
      udf1: params.udf1,
      email: params.email,
      firstname: params.firstname,
      productinfo: params.productinfo,
      amount: params.amount,
      txnid: params.txnid,
      key: env.payuKey,
    });

    const cbRes = await handlePayuCallback(
      {
        body: {
          key: env.payuKey,
          txnid: params.txnid,
          amount: params.amount,
          productinfo: params.productinfo,
          firstname: params.firstname,
          email: params.email,
          udf1: params.udf1,
          status: 'success',
          unmappedstatus: 'captured',
          mihpayid: 'MIH_ANON_PAID',
          mode: 'UPI',
          hash: reverseHash,
        },
      },
      env.deps
    );

    assert.equal(cbRes.status, 303);
    assert.equal(
      cbRes.location,
      `${env.appBaseUrl}/?payment=success&order=anon-paid-gift`
    );
    assert.equal(env.gifts.get('anon-paid-gift')?.status, 'finalised');
    assert.equal(env.sentEmails.length, 1);
    assert.equal(env.sentEmails[0].toEmail, 'guest.buyer@example.com');
    assert.equal(
      env.sentEmails[0].giftUrl,
      `${env.appBaseUrl}/gift/anon-paid-gift`
    );
  });

  it('requires login for Adorelet Premium (₹150), activates 30-day 30-gift pass on PayU settlement, and deducts gifts atomically', async () => {
    assert.equal(PREMIUM_PASS_PRICE_PAISE, 15000);
    assert.equal(payuPremiumPricePaise, 15000);
    assert.equal(PREMIUM_PASS_PRICE_INR, 150);
    assert.equal(PREMIUM_PASS_GIFTS, 30);
    assert.equal(PREMIUM_PASS_DAYS, 30);

    const env = createInMemoryPayuBackend();

    // Anonymous guest cannot buy or use Adorelet Premium
    const anonPremInit = await handlePayuInitiate(
      {
        authHeader: 'Bearer token-anon-guest',
        body: { purchaseType: 'premium_pass', email: 'guest@example.com' },
      },
      env.deps
    );
    assert.equal(anonPremInit.status, 403);
    assert.equal(anonPremInit.body.code, 'LOGIN_REQUIRED_FOR_PREMIUM');

    const anonUsePrem = await handleUsePremiumGift(
      {
        authHeader: 'Bearer token-anon-guest',
        body: { orderId: 'anything' },
      },
      env.deps
    );
    assert.equal(anonUsePrem.status, 403);
    assert.equal(anonUsePrem.body.code, 'LOGIN_REQUIRED_FOR_PREMIUM');

    // Signed-in user initiates ₹150.00 Adorelet Premium PayU checkout
    const initPrem = await handlePayuInitiate(
      {
        authHeader: 'Bearer token-bob',
        body: {
          purchaseType: 'premium_pass',
          amount: '1.00', // tampering ignored
        },
      },
      env.deps
    );
    assert.equal(initPrem.status, 200);
    assert.equal(initPrem.body.paymentType, 'premium_pass');
    assert.equal(initPrem.body.amount, '150.00');
    assert.equal(initPrem.body.giftsTotal, 30);
    assert.equal(initPrem.body.durationDays, 30);
    const params = initPrem.body.params as Record<string, string>;
    assert.equal(params.udf2, 'premium_pass');

    const reverseHash = generatePayuReverseHash({
      salt: env.payuSalt,
      status: 'success',
      udf1: params.udf1,
      udf2: params.udf2,
      email: params.email,
      firstname: params.firstname,
      productinfo: params.productinfo,
      amount: params.amount,
      txnid: params.txnid,
      key: env.payuKey,
    });

    const cbPrem = await handlePayuCallback(
      {
        body: {
          key: env.payuKey,
          txnid: params.txnid,
          amount: params.amount,
          productinfo: params.productinfo,
          firstname: params.firstname,
          email: params.email,
          udf1: params.udf1,
          udf2: params.udf2,
          status: 'success',
          unmappedstatus: 'captured',
          mihpayid: 'MIH_PREM_150',
          mode: 'UPI',
          hash: reverseHash,
        },
      },
      env.deps
    );
    assert.equal(cbPrem.status, 303);
    assert.equal(
      cbPrem.location,
      `${env.appBaseUrl}/?payment=success&order=${encodeURIComponent(params.udf1)}&type=premium`
    );
    assert.equal(env.premiumPasses.size, 1);
    assert.equal(env.sentEmails.length, 1);
    assert.equal(env.sentEmails[0].paymentType, 'premium_pass');

    // Verify endpoint returns active pass details idempotently without re-emailing
    const verifyRes = await handlePayuVerify(
      { authHeader: 'Bearer token-bob', body: { orderId: params.udf1 } },
      env.deps
    );
    assert.equal(verifyRes.status, 200);
    assert.equal(verifyRes.body.paymentType, 'premium_pass');
    assert.equal(
      (verifyRes.body as { premiumPass?: { giftsRemaining?: number } }).premiumPass
        ?.giftsRemaining,
      30
    );
    assert.equal(env.sentEmails.length, 1);

    // Client pricing shows ₹0 when active Premium pass exists
    const draftForQuote = makeProjectWithChapters([
      'letter',
      'bouquet',
      'polaroids',
      'balloons',
      'scratch_card',
    ]);
    const premClientQuote = calculateGiftPricing(draftForQuote, {
      freeGiftUsed: true,
      hasActivePremiumPass: true,
      premiumGiftsRemaining: 30,
    });
    assert.equal(premClientQuote.isPremiumPass, true);
    assert.equal(premClientQuote.amountPaise, 0);
    assert.match(premClientQuote.badgeLabel, /30/);

    // Consume 1 credit via /api/gifts/use-premium -> 30 becomes 29 & gift finalised
    env.seedGift('bob-premium-gift-1', 'user-bob', [
      'letter',
      'bouquet',
      'polaroids',
      'balloons',
      'scratch_card',
    ]);
    const useRes = await handleUsePremiumGift(
      { authHeader: 'Bearer token-bob', body: { orderId: 'bob-premium-gift-1' } },
      env.deps
    );
    assert.equal(useRes.status, 200);
    assert.equal(useRes.body.usedPremiumPass, true);
    assert.equal(useRes.body.gift?.status, 'finalised');
    assert.equal(useRes.body.premiumPass?.giftsRemaining, 29);
    assert.equal(env.sentEmails.length, 2);

    // Exhaust pass credits and verify next publish returns 409 NO_ACTIVE_PREMIUM_PASS
    for (const pass of env.premiumPasses.values()) {
      pass.gifts_remaining = 0;
      pass.status = 'exhausted';
    }
    env.seedGift('bob-premium-exhausted', 'user-bob', ['letter']);
    const exhaustedRes = await handleUsePremiumGift(
      {
        authHeader: 'Bearer token-bob',
        body: { orderId: 'bob-premium-exhausted' },
      },
      env.deps
    );
    assert.equal(exhaustedRes.status, 409);
    assert.equal(exhaustedRes.body.code, 'NO_ACTIVE_PREMIUM_PASS');
  });

  it('Migration 006 creates premium_passes, payment_type, and atomic grant/consume RPCs with search_path=""', () => {
    const migrationPath = path.resolve(
      process.cwd(),
      'supabase/migrations/006_adorelet_premium_and_anon_checkout.sql'
    );
    const sql = fs.readFileSync(migrationPath, 'utf8');

    assert.match(sql, /CREATE TABLE IF NOT EXISTS public\.premium_passes/i);
    assert.match(sql, /gifts_total INTEGER NOT NULL DEFAULT 30/i);
    assert.match(sql, /gifts_remaining INTEGER NOT NULL DEFAULT 30/i);
    assert.match(sql, /ADD COLUMN IF NOT EXISTS payment_type TEXT NOT NULL DEFAULT 'gift'/i);
    assert.match(sql, /CREATE OR REPLACE FUNCTION public\.grant_adorelet_premium_pass/i);
    assert.match(sql, /CREATE OR REPLACE FUNCTION public\.consume_adorelet_premium_gift/i);
    assert.match(sql, /SET search_path = ''/i);
    assert.match(sql, /GRANT EXECUTE ON FUNCTION public\.consume_adorelet_premium_gift[\s\S]*TO service_role/i);
    assert.doesNotMatch(sql, /DROP TABLE/i);
    assert.doesNotMatch(sql, /DROP COLUMN/i);
  });
});
