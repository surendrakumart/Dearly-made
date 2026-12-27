import {
  PREMIUM_PASS_DAYS,
  PREMIUM_PASS_GIFTS,
  PREMIUM_PASS_PRICE_INR_2DEC,
  PREMIUM_PASS_PRICE_PAISE,
  computeServerGiftQuote,
  createPayuServerDeps,
  doesDraftMatchPurchasedFeatures,
  extractBearerToken,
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

  const isPremiumPass =
    body?.purchaseType === 'premium_pass' ||
    body?.orderType === 'premium_pass';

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

  // === ADORELET PREMIUM (₹150 one-time 30-day pass, 30 gifts, login required) ===
  if (isPremiumPass) {
    if (user.is_anonymous || !user.email) {
      return {
        status: 403,
        body: {
          error: 'Please sign in with an email or Google account before purchasing Adorelet Premium.',
          code: 'LOGIN_REQUIRED_FOR_PREMIUM',
        },
      };
    }

    if (!buyerEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyerEmail)) {
      return {
        status: 400,
        body: { error: 'A valid email address is required for Adorelet Premium checkout.' },
      };
    }

    const txnid = (deps.generateTxnId || generatePayuTxnId)();
    const orderId = `premium-${txnid}`;
    const giftTitle = 'Adorelet Premium (30-Day Pass · 30 Gifts)';
    const productinfo = sanitizeAsciiProductInfo(
      'Adorelet Premium (30-Day Pass - 30 Gifts)'
    );
    const udf1 = sanitizeHashField(orderId, 100);
    const udf2 = 'premium_pass';
    const callbackUrl = `${deps.appBaseUrl}/api/payu/callback`;

    await deps.upsertPendingPremiumPayuPayment({
      userId: user.id,
      orderId,
      giftTitle,
      amountPaise: PREMIUM_PASS_PRICE_PAISE,
      amountInr2Dec: PREMIUM_PASS_PRICE_INR_2DEC,
      txnid,
      buyerEmail,
      buyerName: buyerFirstname,
      buyerPhone,
    });

    const hash = generatePayuRequestHash({
      key: deps.payuKey,
      txnid,
      amount: PREMIUM_PASS_PRICE_INR_2DEC,
      productinfo,
      firstname: buyerFirstname,
      email: buyerEmail,
      udf1,
      udf2,
      udf3: '',
      udf4: '',
      udf5: '',
      salt: deps.payuSalt,
    });

    const params = {
      key: deps.payuKey,
      txnid,
      amount: PREMIUM_PASS_PRICE_INR_2DEC,
      productinfo,
      firstname: buyerFirstname,
      email: buyerEmail,
      phone: buyerPhone,
      surl: callbackUrl,
      furl: callbackUrl,
      udf1,
      udf2,
      udf3: '',
      udf4: '',
      udf5: '',
      hash,
    };

    return {
      status: 200,
      body: {
        free: false,
        paymentType: 'premium_pass',
        actionUrl: deps.payuPaymentUrl,
        params,
        orderId,
        txnid,
        amount: PREMIUM_PASS_PRICE_INR_2DEC,
        giftsTotal: PREMIUM_PASS_GIFTS,
        durationDays: PREMIUM_PASS_DAYS,
      },
    };
  }

  // === INDIVIDUAL GIFT CHECKOUT (supports email-verified & anonymous guest buyers) ===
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

  if (gift.status === 'finalised' || gift.active_payment_status === 'paid') {
    return {
      status: 409,
      body: { error: 'This keepsake has already been finalised.' },
    };
  }

  // Reject attempts to alter draft features while a payment transaction is pending
  if (
    gift.active_payment_status === 'pending' &&
    Array.isArray(gift.purchased_features) &&
    gift.purchased_features.length > 0 &&
    !doesDraftMatchPurchasedFeatures(gift.payload, gift.purchased_features)
  ) {
    return {
      status: 409,
      body: {
        error: 'Draft features are locked while a PayU payment is pending verification.',
        code: 'FEATURES_LOCKED_PENDING_PAYMENT',
      },
    };
  }

  if (!buyerEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyerEmail)) {
    return {
      status: 400,
      body: { error: 'A valid email address is required to send your keepsake link and receipt.' },
    };
  }

  if (!buyerPhone || buyerPhone.length < 10) {
    return {
      status: 400,
      body: { error: 'A valid phone number (at least 10 digits) is required for PayU checkout.' },
    };
  }

  // Prevent duplicate charges while an active pending payment is awaiting verification
  if (deps.findRecentPendingPaymentForGift) {
    const activePending = await deps.findRecentPendingPaymentForGift(gift.slug, user.id, 20);
    if (activePending?.txnid) {
      return {
        status: 409,
        body: {
          error:
            'A payment for this keepsake is already awaiting confirmation. Please check its status instead of paying again.',
          code: 'PENDING_PAYMENT_EXISTS',
          orderId: gift.slug,
          txnid: activePending.txnid,
        },
      };
    }
  }

  const giftTitle = resolveGiftDisplayTitle(gift);

  // Always compute price & validate features server-side — NEVER trust client price
  const quote = computeServerGiftQuote(gift.payload);
  if (!quote.ok) {
    return {
      status: quote.statusCode,
      body: { error: quote.error, code: quote.code },
    };
  }

  const txnid = (deps.generateTxnId || generatePayuTxnId)();
  const productinfo = sanitizeAsciiProductInfo(
    `Adorelet Keepsake (${quote.featureCount} ${
      quote.featureCount === 1 ? 'feature' : 'features'
    })`
  );
  const udf1 = sanitizeHashField(gift.slug, 100);
  const udf2 = '';
  const udf3 = '';
  const udf4 = '';
  const udf5 = '';

  const callbackUrl = `${deps.appBaseUrl}/api/payu/callback`;

  // Persist pending PayU payment row & lock gift features BEFORE returning signed params
  await deps.upsertPendingPayuPayment({
    userId: user.id,
    giftId: gift.slug,
    giftTitle,
    featureCount: quote.featureCount,
    purchasedFeatures: quote.features,
    featuresHash: quote.featuresHash,
    amountPaise: quote.amountPaise,
    amountInr2Dec: quote.amountInr2Dec,
    txnid,
    buyerEmail,
    buyerName: buyerFirstname,
    buyerPhone,
  });

  const hash = generatePayuRequestHash({
    key: deps.payuKey,
    txnid,
    amount: quote.amountInr2Dec,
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
    amount: quote.amountInr2Dec,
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
      paymentType: 'gift',
      actionUrl: deps.payuPaymentUrl,
      params,
      orderId: gift.slug,
      txnid,
      amount: quote.amountInr2Dec,
      featureCount: quote.featureCount,
      purchasedFeatures: quote.features,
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
