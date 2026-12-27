import {
  createPayuServerDeps,
  parseRequestBody,
  reconcilePayuTransaction,
} from './_utils.js';

export function buildPayuRedirectLocation(
  appBaseUrl,
  paymentState,
  orderId,
  paymentType
) {
  const safeState =
    paymentState === 'success' ||
    paymentState === 'pending' ||
    paymentState === 'cancelled'
      ? paymentState
      : 'failed';
  const url = new URL(appBaseUrl);
  url.pathname = '/';
  url.searchParams.set('payment', safeState);
  if (orderId && typeof orderId === 'string') {
    url.searchParams.set('order', orderId.trim());
  }
  if (paymentType === 'premium_pass') {
    url.searchParams.set('type', 'premium');
  }
  return url.toString();
}

export async function handlePayuCallback({ body }, deps) {
  const result = await reconcilePayuTransaction({
    payload: body || {},
    source: 'callback',
    allowVerifyFallback: true,
    requireHashMatch: false,
    deps,
  });

  const uiPaymentState =
    result.paymentStatus === 'paid'
      ? 'success'
      : result.paymentStatus === 'pending'
        ? 'pending'
        : result.paymentStatus === 'cancelled'
          ? 'cancelled'
          : 'failed';

  const fallbackOrder =
    result.orderId ||
    (typeof body?.udf1 === 'string' ? body.udf1.trim() : '') ||
    '';

  const paymentType =
    result.paymentType === 'premium_pass' || body?.udf2 === 'premium_pass'
      ? 'premium_pass'
      : 'gift';

  const location = buildPayuRedirectLocation(
    deps.appBaseUrl,
    uiPaymentState,
    fallbackOrder,
    paymentType
  );

  return {
    status: 303,
    location,
    result,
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
    const outcome = await handlePayuCallback({ body }, deps);
    res.setHeader('Location', outcome.location);
    res.status(303).end();
  } catch {
    if (deps?.reportSentry) {
      await deps.reportSentry({
        message: 'PayU callback processing error',
        level: 'error',
        tags: { eventType: 'payu_callback_exception' },
      });
    }
    const base = process.env.APP_BASE_URL?.trim().replace(/\/+$/, '') || '/';
    const fallbackRedirect = base.startsWith('http')
      ? `${base}/?payment=failed`
      : '/?payment=failed';
    res.setHeader('Location', fallbackRedirect);
    res.status(303).end();
  }
}
