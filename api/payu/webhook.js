import {
  createPayuServerDeps,
  parseRequestBody,
  reconcilePayuTransaction,
  resolvePayuMode,
} from './_utils.js';

export async function handlePayuWebhook({ method, body }, deps) {
  if (method === 'GET') {
    const mode = deps?.payuMode || resolvePayuMode();
    return {
      status: 200,
      body: {
        ok: true,
        endpoint: 'payu-webhook',
        mode,
      },
    };
  }

  if (method !== 'POST') {
    return {
      status: 405,
      body: { error: 'Method Not Allowed' },
    };
  }

  const result = await reconcilePayuTransaction({
    payload: body || {},
    source: 'webhook',
    allowVerifyFallback: true,
    requireHashMatch: true,
    deps,
  });

  if (result.outcome === 'invalid_signature' || result.outcome === 'amount_mismatch') {
    return {
      status: 400,
      body: { error: result.reason || 'Webhook verification failed.' },
    };
  }

  if (result.outcome === 'invalid') {
    return {
      status: 400,
      body: { error: result.reason || 'Invalid webhook payload.' },
    };
  }

  return {
    status: 200,
    body: {
      received: true,
      outcome: result.outcome,
    },
  };
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    try {
      const mode = resolvePayuMode();
      res.status(200).json({
        ok: true,
        endpoint: 'payu-webhook',
        mode,
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Invalid PAYU_MODE.',
      });
    }
    return;
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    res.status(405).json({ error: 'Method Not Allowed' });
    return;
  }

  let deps;
  try {
    deps = createPayuServerDeps();
    const body = await parseRequestBody(req);
    const result = await handlePayuWebhook({ method: 'POST', body }, deps);
    res.status(result.status).json(result.body);
  } catch {
    if (deps?.reportSentry) {
      await deps.reportSentry({
        message: 'PayU webhook handler exception',
        level: 'error',
        tags: { eventType: 'payu_webhook_exception' },
      });
    }
    res.status(500).json({ error: 'Unable to process PayU webhook.' });
  }
}
