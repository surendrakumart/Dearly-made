import {
  PREMIUM_PASS_DAYS,
  PREMIUM_PASS_GIFTS,
  buildSafePaymentMetadata,
  classifyVerifiedPayuStatus,
  computeExpiryIso,
  createPayuServerDeps,
  doesDraftMatchPurchasedFeatures,
  extractBearerToken,
  formatAmountInr2Decimals,
  normalizeAmountString,
  parseRequestBody,
  resolveGiftDisplayTitle,
} from './_utils.js';

export async function handlePayuVerify({ authHeader, body }, deps) {
  const rawOrderId = body?.orderId ?? body?.giftId ?? body?.gift_id;
  const rawTxnId = body?.txnid;

  const orderId = typeof rawOrderId === 'string' ? rawOrderId.trim() : '';
  const txnidInput = typeof rawTxnId === 'string' ? rawTxnId.trim() : '';

  if (!orderId && !txnidInput) {
    return {
      status: 400,
      body: { error: 'Either orderId or txnid is required.' },
    };
  }

  let optionalUser = null;
  const token = extractBearerToken(authHeader);
  if (token) {
    optionalUser = await deps.getUserFromToken(token);
  }

  let paymentRow = txnidInput
    ? await deps.findPaymentByTxnId(txnidInput)
    : null;

  if (!paymentRow && orderId) {
    paymentRow = await deps.findLatestPaymentByOrderId(
      orderId,
      optionalUser?.id || null
    );
  }

  if (!paymentRow) {
    // Check if the gift was already finalised (e.g., via Adorelet Premium pass)
    if (orderId) {
      const gift = await deps.findGiftByIdOrSlug(orderId);
      if (gift && gift.status === 'finalised') {
        return {
          status: 200,
          body: {
            ok: true,
            status: 'paid',
            paymentType: 'gift',
            orderId: gift.slug,
            giftTitle: resolveGiftDisplayTitle(gift),
            finalisedAt: gift.finalised_at || null,
            expiresAt: gift.expires_at || null,
          },
        };
      }
    }
    return {
      status: 404,
      body: { error: 'Payment record not found.' },
    };
  }

  const isPremiumPass =
    paymentRow.payment_type === 'premium_pass' ||
    paymentRow.payment_metadata?.payment_type === 'premium_pass';
  const defaultTitle = isPremiumPass
    ? 'Adorelet Premium (30-Day Pass · 30 Gifts)'
    : 'Adorelet Keepsake';

  if (
    paymentRow.payment_status === 'paid' ||
    paymentRow.status === 'paid'
  ) {
    let premiumPass = null;
    if (isPremiumPass && paymentRow.txnid) {
      premiumPass =
        (deps.findPremiumPassByTxnId
          ? await deps.findPremiumPassByTxnId(paymentRow.txnid)
          : null) ||
        (deps.grantPremiumPassAtomic
          ? await deps.grantPremiumPassAtomic({
              userId: paymentRow.user_id,
              paymentId: paymentRow.id,
              txnid: paymentRow.txnid,
              giftsTotal: PREMIUM_PASS_GIFTS,
              durationDays: PREMIUM_PASS_DAYS,
            })
          : null);
    }

    let emailSent = Boolean(paymentRow.receipt_email_sent);
    if (!emailSent && deps.sendReceiptEmail && deps.claimReceiptEmailSend) {
      const emailClaimed = await deps.claimReceiptEmailSend(paymentRow.id);
      if (emailClaimed) {
        const storedBuyerEmail =
          paymentRow.payment_metadata?.buyer_email ||
          (deps.getUserEmailById ? await deps.getUserEmailById(paymentRow.user_id) : null);
        const storedBuyerName = paymentRow.payment_metadata?.buyer_name || 'Creator';
        const amountStr =
          normalizeAmountString(paymentRow.payment_amount) ||
          formatAmountInr2Decimals(paymentRow.amount_paise);
        try {
          const emailRes = await deps.sendReceiptEmail({
            toEmail: storedBuyerEmail,
            toName: storedBuyerName,
            giftTitle: paymentRow.gift_title || defaultTitle,
            giftUrl: isPremiumPass
              ? `${deps.appBaseUrl}/create`
              : `${deps.appBaseUrl}/gift/${paymentRow.gift_id}`,
            amountFormatted: `₹${amountStr.replace(/\.00$/, '')}`,
            txnid: paymentRow.txnid,
            mihpayid: paymentRow.payu_mihpayid,
            paymentType: isPremiumPass ? 'premium_pass' : 'gift',
            ...(isPremiumPass
              ? { premiumGiftsTotal: PREMIUM_PASS_GIFTS, premiumDays: PREMIUM_PASS_DAYS }
              : {}),
          });
          emailSent = Boolean(emailRes?.sent);
          if (!emailSent && deps.releaseReceiptEmailClaim) {
            await deps.releaseReceiptEmailClaim(paymentRow.id);
          }
        } catch {
          emailSent = false;
          if (deps.releaseReceiptEmailClaim) {
            await deps.releaseReceiptEmailClaim(paymentRow.id);
          }
        }
      }
    }

    return {
      status: 200,
      body: {
        ok: true,
        status: 'paid',
        paymentType: isPremiumPass ? 'premium_pass' : 'gift',
        orderId: paymentRow.gift_id,
        giftTitle: paymentRow.gift_title || defaultTitle,
        txnid: paymentRow.txnid,
        mihpayid: paymentRow.payu_mihpayid || null,
        mode: paymentRow.payment_mode || null,
        amount:
          normalizeAmountString(paymentRow.payment_amount) ||
          formatAmountInr2Decimals(paymentRow.amount_paise),
        paidAt: paymentRow.paid_at || null,
        emailSent,
        ...(premiumPass ? { premiumPass } : {}),
      },
    };
  }

  if (!paymentRow.txnid) {
    return {
      status: 200,
      body: {
        ok: true,
        status: paymentRow.payment_status || paymentRow.status || 'pending',
        paymentType: isPremiumPass ? 'premium_pass' : 'gift',
        orderId: paymentRow.gift_id,
        giftTitle: paymentRow.gift_title || defaultTitle,
      },
    };
  }

  const verifiedRes = await deps.verifyPaymentWithPayu(paymentRow.txnid);
  if (!verifiedRes.ok) {
    return {
      status: 200,
      body: {
        ok: true,
        status: 'pending',
        paymentType: isPremiumPass ? 'premium_pass' : 'gift',
        orderId: paymentRow.gift_id,
        giftTitle: paymentRow.gift_title || defaultTitle,
        txnid: paymentRow.txnid,
      },
    };
  }

  const expectedAmount =
    normalizeAmountString(paymentRow.payment_amount) ||
    formatAmountInr2Decimals(paymentRow.amount_paise);

  if (verifiedRes.amt !== expectedAmount) {
    await deps.markPaymentStatusNonPaid({
      paymentRowId: paymentRow.id,
      txnid: paymentRow.txnid,
      paymentStatus: 'failed',
      mode: verifiedRes.mode,
      metadata: buildSafePaymentMetadata(
        { ...verifiedRes, error: 'amount_mismatch' },
        'verify_endpoint'
      ),
      existingMetadata: paymentRow.payment_metadata,
    });
    return {
      status: 200,
      body: {
        ok: false,
        status: 'failed',
        paymentType: isPremiumPass ? 'premium_pass' : 'gift',
        orderId: paymentRow.gift_id,
        giftTitle: paymentRow.gift_title || defaultTitle,
        txnid: paymentRow.txnid,
        reason: 'Payment amount did not match expected order total.',
      },
    };
  }

  const nextStatus = classifyVerifiedPayuStatus(
    verifiedRes.status,
    verifiedRes.unmappedstatus,
    verifiedRes.error_Message
  );
  const metadata = buildSafePaymentMetadata(verifiedRes, 'verify_endpoint');

  if (nextStatus === 'paid') {
    if (isPremiumPass) {
      const now = deps.now ? deps.now() : new Date();
      const paidAt = now.toISOString();
      const transition = await deps.transitionPaymentToPaid({
        paymentRowId: paymentRow.id,
        txnid: paymentRow.txnid,
        mihpayid: verifiedRes.mihpayid,
        mode: verifiedRes.mode,
        paidAt,
        metadata,
        existingMetadata: paymentRow.payment_metadata,
      });

      const premiumPass = deps.grantPremiumPassAtomic
        ? await deps.grantPremiumPassAtomic({
            userId: paymentRow.user_id,
            paymentId: paymentRow.id,
            txnid: paymentRow.txnid,
            giftsTotal: PREMIUM_PASS_GIFTS,
            durationDays: PREMIUM_PASS_DAYS,
          })
        : null;

      let emailSent = Boolean(paymentRow.receipt_email_sent);
      if (transition.transitioned || !emailSent) {
        const emailClaimed = await deps.claimReceiptEmailSend(paymentRow.id);
        if (emailClaimed && deps.sendReceiptEmail) {
          const storedBuyerEmail =
            paymentRow.payment_metadata?.buyer_email ||
            (deps.getUserEmailById ? await deps.getUserEmailById(paymentRow.user_id) : null);
          const storedBuyerName =
            paymentRow.payment_metadata?.buyer_name || 'Creator';
          try {
            const emailRes = await deps.sendReceiptEmail({
              toEmail: storedBuyerEmail,
              toName: storedBuyerName,
              giftTitle: paymentRow.gift_title || defaultTitle,
              giftUrl: `${deps.appBaseUrl}/create`,
              amountFormatted: `₹${expectedAmount.replace(/\.00$/, '')}`,
              txnid: paymentRow.txnid,
              mihpayid: verifiedRes.mihpayid,
              paymentType: 'premium_pass',
              premiumGiftsTotal: PREMIUM_PASS_GIFTS,
              premiumDays: PREMIUM_PASS_DAYS,
            });
            emailSent = Boolean(emailRes?.sent);
            if (!emailSent && deps.releaseReceiptEmailClaim) {
              await deps.releaseReceiptEmailClaim(paymentRow.id);
            }
          } catch {
            emailSent = false;
            if (deps.releaseReceiptEmailClaim) {
              await deps.releaseReceiptEmailClaim(paymentRow.id);
            }
          }
        }
      }

      return {
        status: 200,
        body: {
          ok: true,
          status: 'paid',
          paymentType: 'premium_pass',
          orderId: paymentRow.gift_id,
          giftTitle: paymentRow.gift_title || defaultTitle,
          txnid: paymentRow.txnid,
          mihpayid: verifiedRes.mihpayid || null,
          mode: verifiedRes.mode || null,
          amount: expectedAmount,
          paidAt,
          emailSent,
          ...(premiumPass ? { premiumPass } : {}),
        },
      };
    }

    const giftForVerification = await deps.findGiftByIdOrSlug(paymentRow.gift_id);
    const snapshotFeatures =
      paymentRow.purchased_features ||
      paymentRow.payment_metadata?.purchased_features;

    if (
      !giftForVerification ||
      !doesDraftMatchPurchasedFeatures(giftForVerification.payload, snapshotFeatures)
    ) {
      await deps.markPaymentStatusNonPaid({
        paymentRowId: paymentRow.id,
        txnid: paymentRow.txnid,
        paymentStatus: 'failed',
        mode: verifiedRes.mode,
        metadata: buildSafePaymentMetadata(
          { ...verifiedRes, error: 'feature_mismatch' },
          'verify_endpoint'
        ),
        existingMetadata: paymentRow.payment_metadata,
      });
      if (deps.reportSentry) {
        await deps.reportSentry({
          message: 'PayU verify refused due to post-payment draft feature mismatch',
          level: 'error',
          tags: { txnid: paymentRow.txnid, eventType: 'payu_verify_feature_mismatch' },
          extra: { orderId: paymentRow.gift_id },
        });
      }
      return {
        status: 200,
        body: {
          ok: false,
          status: 'failed',
          paymentType: 'gift',
          orderId: paymentRow.gift_id,
          giftTitle: paymentRow.gift_title || defaultTitle,
          txnid: paymentRow.txnid,
          reason: 'Draft features were modified after payment initiation.',
        },
      };
    }

    const now = deps.now ? deps.now() : new Date();
    const { finalisedAt, expiresAt } = computeExpiryIso(now);
    const transition = await deps.transitionPaymentToPaid({
      paymentRowId: paymentRow.id,
      txnid: paymentRow.txnid,
      mihpayid: verifiedRes.mihpayid,
      mode: verifiedRes.mode,
      paidAt: finalisedAt,
      metadata,
      existingMetadata: paymentRow.payment_metadata,
    });

    const giftRow = await deps.finaliseGift({
      giftSlug: paymentRow.gift_id,
      userId: paymentRow.user_id,
      finalisedAt,
      expiresAt,
      purchasedFeatures: snapshotFeatures,
    });

    let emailSent = Boolean(paymentRow.receipt_email_sent);
    if (transition.transitioned || !emailSent) {
      const emailClaimed = await deps.claimReceiptEmailSend(paymentRow.id);
      if (emailClaimed && deps.sendReceiptEmail) {
        const storedBuyerEmail =
          paymentRow.payment_metadata?.buyer_email ||
          (deps.getUserEmailById ? await deps.getUserEmailById(paymentRow.user_id) : null);
        const storedBuyerName =
          paymentRow.payment_metadata?.buyer_name || 'Creator';
        try {
          const emailRes = await deps.sendReceiptEmail({
            toEmail: storedBuyerEmail,
            toName: storedBuyerName,
            giftTitle: paymentRow.gift_title || resolveGiftDisplayTitle(giftRow),
            giftUrl: `${deps.appBaseUrl}/gift/${paymentRow.gift_id}`,
            amountFormatted: `₹${expectedAmount.replace(/\.00$/, '')}`,
            txnid: paymentRow.txnid,
            mihpayid: verifiedRes.mihpayid,
            paymentType: 'gift',
          });
          emailSent = Boolean(emailRes?.sent);
          if (!emailSent && deps.releaseReceiptEmailClaim) {
            await deps.releaseReceiptEmailClaim(paymentRow.id);
          }
        } catch {
          emailSent = false;
          if (deps.releaseReceiptEmailClaim) {
            await deps.releaseReceiptEmailClaim(paymentRow.id);
          }
        }
      }
    }

    return {
      status: 200,
      body: {
        ok: true,
        status: 'paid',
        paymentType: 'gift',
        orderId: paymentRow.gift_id,
        giftTitle: paymentRow.gift_title || resolveGiftDisplayTitle(giftRow),
        txnid: paymentRow.txnid,
        mihpayid: verifiedRes.mihpayid || null,
        mode: verifiedRes.mode || null,
        amount: expectedAmount,
        paidAt: finalisedAt,
        emailSent,
      },
    };
  }

  await deps.markPaymentStatusNonPaid({
    paymentRowId: paymentRow.id,
    txnid: paymentRow.txnid,
    paymentStatus: nextStatus,
    mode: verifiedRes.mode,
    metadata,
    existingMetadata: paymentRow.payment_metadata,
  });

  return {
    status: 200,
    body: {
      ok: true,
      status: nextStatus,
      paymentType: isPremiumPass ? 'premium_pass' : 'gift',
      orderId: paymentRow.gift_id,
      giftTitle: paymentRow.gift_title || defaultTitle,
      txnid: paymentRow.txnid,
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
    const result = await handlePayuVerify(
      {
        authHeader: req.headers?.authorization ?? req.headers?.Authorization,
        body,
      },
      deps
    );
    res.status(result.status).json(result.body);
  } catch (err) {
    if (deps?.reportSentry) {
      await deps.reportSentry({
        message: 'PayU verify endpoint error',
        level: 'error',
        tags: { eventType: 'payu_verify_exception' },
      });
    }
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Unable to verify PayU payment.',
    });
  }
}
