import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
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
  computePaidAmountPaise as payuComputePaidAmountPaise,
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
  slug: string;
  user_id: string;
  status: 'draft' | 'finalised';
  title?: string;
  recipient_name?: string;
  finalised_at?: string | null;
  expires_at?: string | null;
  payload: GiftProject;
}

interface MockPaymentRow {
  id: string;
  user_id: string;
  gift_id: string;
  gift_title: string;
  feature_count: number;
  amount_paise: number;
  payment_amount: number;
  currency: string;
  txnid: string;
  payu_mihpayid: string | null;
  payment_provider: string;
  payment_status: 'pending' | 'paid' | 'failed';
  payment_mode: string | null;
  status: 'created' | 'pending' | 'paid' | 'failed';
  receipt_email_sent: boolean;
  payment_metadata: Record<string, unknown>;
  paid_at: string | null;
  created_at: string;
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
  const users = new Map<string, { id: string; email: string }>([
    ['token-alice', { id: 'user-alice', email: 'alice@example.com' }],
    ['token-bob', { id: 'user-bob', email: 'bob@example.com' }],
  ]);

  const profiles = new Map<string, { free_gift_used: boolean }>([
    ['user-alice', { free_gift_used: false }],
    ['user-bob', { free_gift_used: true }],
  ]);

  const gifts = new Map<string, MockGiftRow>();
  const paymentsByTxn = new Map<string, MockPaymentRow>();
  const sentEmails: Array<Record<string, unknown>> = [];
  const sentryEvents: Array<Record<string, unknown>> = [];
  let txnSeq = 1;
  let payRowSeq = 1;

  const payuMode = resolvePayuMode(options?.payuMode || 'test');
  const endpoints = getPayuEndpoints(payuMode);
  const payuKey = 'test_payu_key_123';
  const payuSalt = 'test_payu_salt_secret_xyz';
  const appBaseUrl = 'https://dearlymade.example.com';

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
      return profiles.get(userId)?.free_gift_used ?? false;
    },

    async consumeFreeGift(userId: string) {
      const profile = profiles.get(userId) ?? { free_gift_used: false };
      if (profile.free_gift_used) return false;
      profile.free_gift_used = true;
      profiles.set(userId, profile);
      return true;
    },

    async finaliseGift({
      giftSlug,
      userId,
      finalisedAt,
      expiresAt,
    }: {
      giftSlug: string;
      userId: string;
      finalisedAt: string;
      expiresAt: string;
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
        expires_at: expiresAt,
      };
      gifts.set(giftSlug, updated);
      return updated;
    },

    async upsertPendingPayuPayment({
      userId,
      giftId,
      giftTitle,
      featureCount,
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
      amountPaise: number;
      amountInr2Dec: string;
      txnid: string;
      buyerEmail: string;
      buyerName: string;
    }) {
      const row: MockPaymentRow = {
        id: `payrow_${payRowSeq++}`,
        user_id: userId,
        gift_id: giftId,
        gift_title: giftTitle,
        feature_count: featureCount,
        amount_paise: amountPaise,
        payment_amount: Number(amountInr2Dec),
        currency: 'INR',
        txnid,
        payu_mihpayid: null,
        payment_provider: 'payu',
        payment_status: 'pending',
        payment_mode: null,
        status: 'pending',
        receipt_email_sent: false,
        payment_metadata: {
          source: 'initiate',
          buyer_email: buyerEmail || null,
          buyer_name: buyerName || null,
        },
        paid_at: null,
        created_at: fixedNow().toISOString(),
      };
      paymentsByTxn.set(txnid, row);
      return row;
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
        slug,
        user_id: userId,
        status: 'draft',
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

describe('Pricing Tiers & Client/Server Parity', () => {
  it('computes exact INR amounts per distinct feature count and stays identical between frontend TS and PayU backend JS', () => {
    const scenarios: Array<{ chapters: ChapterType[]; expectedPaise: number; expectedCount: number }> = [
      { chapters: ['letter'], expectedPaise: PRICING_TIER_PAISE.ONE_FEATURE, expectedCount: 1 },
      { chapters: ['letter', 'letter'], expectedPaise: PRICING_TIER_PAISE.ONE_FEATURE, expectedCount: 1 },
      { chapters: ['letter', 'bouquet'], expectedPaise: PRICING_TIER_PAISE.TWO_TO_THREE_FEATURES, expectedCount: 2 },
      { chapters: ['letter', 'bouquet', 'polaroids'], expectedPaise: PRICING_TIER_PAISE.TWO_TO_THREE_FEATURES, expectedCount: 3 },
      { chapters: ['letter', 'bouquet', 'polaroids', 'balloons'], expectedPaise: PRICING_TIER_PAISE.FOUR_FEATURES, expectedCount: 4 },
      { chapters: ['letter', 'bouquet', 'polaroids', 'balloons', 'scratch_card'], expectedPaise: PRICING_TIER_PAISE.FIVE_PLUS_FEATURES, expectedCount: 5 },
      { chapters: ['letter', 'bouquet', 'polaroids', 'balloons', 'scratch_card', 'spotify_songs'], expectedPaise: PRICING_TIER_PAISE.FIVE_PLUS_FEATURES, expectedCount: 6 },
    ];

    for (const s of scenarios) {
      const gift = makeProjectWithChapters(s.chapters);
      const clientFeatures = extractActiveGiftFeatures(gift);
      const clientPaise = computePaidAmountPaise(clientFeatures.length);
      const serverCount = payuExtractActiveGiftFeatureCount(gift);
      const serverPaise = payuComputePaidAmountPaise(serverCount);

      assert.equal(clientFeatures.length, s.expectedCount);
      assert.equal(serverCount, clientFeatures.length);
      assert.equal(clientPaise, s.expectedPaise);
      assert.equal(serverPaise, s.expectedPaise);
    }

    assert.equal(formatInrFromPaise(1000), '₹10');
    assert.equal(formatInrFromPaise(1500), '₹15');
    assert.equal(formatInrFromPaise(2000), '₹20');
    assert.equal(formatInrFromPaise(2500), '₹25');
  });

  it('marks 1st gift free for new users and paid after free_gift_used=true', () => {
    const project = makeProjectWithChapters(['letter', 'bouquet', 'polaroids']);
    const freeQuote = calculateGiftPricing(project, { freeGiftUsed: false });
    assert.equal(freeQuote.isFreeTrial, true);
    assert.equal(freeQuote.amountPaise, 0);

    const paidQuote = calculateGiftPricing(project, { freeGiftUsed: true });
    assert.equal(paidQuote.isFreeTrial, false);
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
      productinfo: 'Dearly Made Keepsake (3 features)',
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
      productinfo: 'Dearly Made Keepsake (3 features)',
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
          productinfo: 'Dearly Made Keepsake (3 features)',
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
      productinfo: 'Dearly Made Keepsake (3 features)',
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
          productinfo: 'Dearly Made Keepsake (3 features)',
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

describe('PayU Endpoints Integration', () => {
  it('enforces 1 free gift per verified user even after deleting the 1st keepsake', async () => {
    const env = createInMemoryPayuBackend();
    env.seedGift('alice-first-gift', 'user-alice', [
      'letter',
      'bouquet',
      'polaroids',
      'balloons',
      'scratch_card',
    ]);

    const firstRes = await handlePayuInitiate(
      {
        authHeader: 'Bearer token-alice',
        body: { orderId: 'alice-first-gift' },
      },
      env.deps
    );
    assert.equal(firstRes.status, 200);
    assert.equal(firstRes.body.free, true);
    assert.equal(firstRes.body.gift?.status, 'finalised');
    assert.equal(env.sentEmails.length, 1);

    // Delete 1st keepsake — free trial must remain consumed
    env.deleteGift('alice-first-gift');
    env.seedGift('alice-second-gift', 'user-alice', ['letter', 'bouquet']);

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

  it('ignores tampered client pricing, writes pending row first, and uses APP_BASE_URL/api/payu/callback', async () => {
    const env = createInMemoryPayuBackend();
    env.seedGift('bob-5-features', 'user-bob', [
      'letter',
      'bouquet',
      'polaroids',
      'balloons',
      'scratch_card',
    ]);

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
    assert.equal(initRes.body.amount, '25.00');
    assert.equal(initRes.body.params?.amount, '25.00');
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
    assert.equal(pendingRow.amount_paise, 2500);
    assert.equal(pendingRow.payment_provider, 'payu');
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
});
