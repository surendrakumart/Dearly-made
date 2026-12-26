import { extractBearerToken, reportServerSentryEvent } from '../payu/_utils.js';

export function createClaimFreeDeps() {
  return {
    async getUserFromToken() {
      return null;
    },
    async reportSentry(eventParams) {
      return reportServerSentryEvent(eventParams);
    },
  };
}

export async function handleClaimFreeGift({ authHeader }) {
  const token = extractBearerToken(authHeader);
  if (!token) {
    return { status: 401, body: { error: 'Missing Authorization bearer token.' } };
  }

  return {
    status: 410,
    body: {
      error:
        'Free first gift trial has been retired. Choose a keepsake plan or Adorelet Premium.',
      code: 'FREE_GIFT_RETIRED',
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

  const result = await handleClaimFreeGift({
    authHeader: req.headers?.authorization ?? req.headers?.Authorization,
  });
  res.status(result.status).json(result.body);
}
