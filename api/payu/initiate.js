import {
  computeExpiryIso,
  computePaidAmountPaise,
  createPayuServerDeps,
  extractActiveGiftFeatureCount,
  extractBearerToken,
  formatAmountInr2Decimals,
  generatePayuRequestHash,
  generatePayuTxnId,
  parseRequestBody,
  resolveGiftDisplayTitle,
  sanitizeAsciiProductInfo,
  sanitizeHashField,
  sanitizePhone,
} from './_utils.js';

export async function handlePayuInitiate(
  { authHeader, body },
  deps
) {
  const token = extractBearerToken(authHeader);
  if (!token) {
    return { status: 401, body: { error: 'Missing Authorization bearer token.' } };
  }

  const user = await deps.getUserFromToken(token);
  if (!user?.id) {
    return { status: 401, body: { error: 'Invalid or expired session token.' } };
  }

  const rawOrderId = body?.orderId ?? body?.giftId ?? body?.gift_id;
  const giftId = typeof rawOrderId === 'string' ? rawOrderId.trim() : '';
  if (!giftId || giftId.length > 128) {
    return { status: 400, body: { error: 'A valid order/gift ID is required.' } };
  }

  const gift = await deps.findGiftByIdOrSlug(giftId);
  if (!gift) {
    return { status: 404, body: { error: 'Gift draft not found.' } };
  }

  if (!gift.user_id || gift.user_id !== user.id) {
    return {
      status: 403,
      body: { error: 'You do not have permission to pay for or publish this gift.' },
    };
  }

  if (gift.status === 'finalised') {
    return {
      status: 409,
      body: { error: 'This keepsake has already been finalised.' },
    };
  }

  const now = deps.now ? deps.now() : new Date();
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
  const buyerPhone = sanitizePhone(
    typeof body?.phone === 'string' ? body.phone : ''
  );

  // Enforce 1-free-gift trial per verified account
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

      if (deps.sendReceiptEmail && buyerEmail) {
        await deps.sendReceiptEmail({
          toEmail: buyerEmail,
          toName: buyerFirstname,
          giftTitle,
          giftUrl: `${deps.appBaseUrl}/gift/${gift.slug}`,
          amountFormatted: 'Free (1st Gift Trial)',
          txnid: 'FREE_TRIAL',
          mihpayid: '—',
        });
      }

      return {
        status: 200,
        body: {
          free: true,
          gift: finalisedGift,
        },
      };
    }
  }

  if (!buyerEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyerEmail)) {
    return {
      status: 400,
      body: { error: 'A valid email address is required for PayU checkout.' },
    };
  }

  // Always compute price server-side from the saved gift record — NEVER trust client price
  const featureCount = extractActiveGiftFeatureCount(gift.payload);
  const amountPaise = computePaidAmountPaise(featureCount);
  const amountStr = formatAmountInr2Decimals(amountPaise);
  const txnid = (deps.generateTxnId || generatePayuTxnId)();
  const productinfo = sanitizeAsciiProductInfo(
    `Dearly Made Keepsake (${featureCount} ${
      featureCount === 1 ? 'feature' : 'features'
    })`
  );
  const udf1 = sanitizeHashField(gift.slug, 100);
  const udf2 = '';
  const udf3 = '';
  const udf4 = '';
  const udf5 = '';

  const callbackUrl = `${deps.appBaseUrl}/api/payu/callback`;

  // Persist pending PayU payment row BEFORE returning signed params to browser
  await deps.upsertPendingPayuPayment({
    userId: user.id,
    giftId: gift.slug,
    giftTitle,
    featureCount,
    amountPaise,
    amountInr2Dec: amountStr,
    txnid,
    buyerEmail,
    buyerName: buyerFirstname,
  });

  const hash = generatePayuRequestHash({
    key: deps.payuKey,
    txnid,
    amount: amountStr,
    productinfo,
    firstname: buyerFirstname,
    email: buyerEmail,
    udf1,
    udf2,
    udf3,
    udf4,
    udf5,
    salt: deps.payuSalt,
  });

  const params = {
    key: deps.payuKey,
    txnid,
    amount: amountStr,
    productinfo,
    firstname: buyerFirstname,
    email: buyerEmail,
    phone: buyerPhone,
    surl: callbackUrl,
    furl: callbackUrl,
    udf1,
    udf2,
    udf3,
    udf4,
    udf5,
    hash,
  };

  return {
    status: 200,
    body: {
      free: false,
      actionUrl: deps.payuPaymentUrl,
      params,
      orderId: gift.slug,
      txnid,
      amount: amountStr,
      featureCount,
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
    deps = createPayuServerDeps();
    const body = await parseRequestBody(req);
    const result = await handlePayuInitiate(
      {
        authHeader: req.headers?.authorization ?? req.headers?.Authorization,
        body,
      },
      deps
    );
    res.status(result.status).json(result.body);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to initiate PayU checkout.';
    if (deps?.reportSentry) {
      await deps.reportSentry({
        message: 'PayU initiate failed cleanly',
        level: 'error',
        tags: { eventType: 'payu_initiate_error' },
      });
    }
    res.status(500).json({ error: message });
  }
}
