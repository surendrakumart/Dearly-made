import test from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitizeAnalyticsEvent,
  sanitizeSentryEvent,
  sanitizeUrlForTelemetry,
  scrubTelemetryValue,
} from './monitoring';

test('sanitizeUrlForTelemetry removes tokens, PayU params, payment/order query params, and hash fragments', () => {
  const cleaned = sanitizeUrlForTelemetry(
    'https://dearly-made.vercel.app/?payment=success&order=ord_123&txnid=txn_99&hash=abc123&token=secret&utm_source=ig#access_token=jwt'
  );
  assert.equal(
    cleaned,
    'https://dearly-made.vercel.app/?utm_source=ig'
  );

  const relativeCleaned = sanitizeUrlForTelemetry(
    '/create?draft=draft-1&email=user@example.com&phone=9999999999#top'
  );
  assert.equal(relativeCleaned, '/create');
});

test('sanitizeSentryEvent strips authorization headers, cookies, user PII, secrets, and query_string', () => {
  const scrubbed = sanitizeSentryEvent({
    user: {
      id: 'usr_123',
      email: 'alice@example.com',
      ip_address: '203.0.113.5',
      username: 'alice',
    },
    request: {
      url: 'https://dearly-made.vercel.app/api/payu/callback?txnid=txn_1&hash=deadbeef',
      query_string: 'txnid=txn_1&hash=deadbeef',
      cookies: 'session=abc',
      headers: {
        Authorization: 'Bearer super-secret-jwt',
        Cookie: 'sb-auth=xyz',
        'Content-Type': 'application/json',
      },
      data: {
        PAYU_KEY: 'merchantKey',
        PAYU_SALT: 'merchantSalt',
        hash: 'sha512hex',
        email: 'alice@example.com',
        phone: '9876543210',
        safeField: 'keepsake-step',
      },
    },
    extra: {
      bearerToken: 'Bearer secret-token-value',
      token: 'abc',
      componentStack: 'at GiftExperience',
    },
    breadcrumbs: [
      {
        category: 'fetch',
        data: {
          url: 'https://dearly-made.vercel.app/?payment=failure&txnid=t1',
          authorization: 'Bearer abc',
        },
      },
    ],
  });

  assert.equal(scrubbed.user.id, 'usr_123');
  assert.equal('email' in scrubbed.user, false);
  assert.equal('ip_address' in scrubbed.user, false);
  assert.equal('username' in scrubbed.user, false);

  assert.equal(scrubbed.request.url, 'https://dearly-made.vercel.app/api/payu/callback');
  assert.equal(scrubbed.request.query_string, '[Filtered]');
  assert.equal('cookies' in scrubbed.request, false);
  assert.equal('Authorization' in scrubbed.request.headers, false);
  assert.equal('Cookie' in scrubbed.request.headers, false);
  assert.equal(scrubbed.request.headers['Content-Type'], 'application/json');

  assert.equal(scrubbed.request.data.PAYU_KEY, '[Filtered]');
  assert.equal(scrubbed.request.data.PAYU_SALT, '[Filtered]');
  assert.equal(scrubbed.request.data.hash, '[Filtered]');
  assert.equal(scrubbed.request.data.email, '[Filtered]');
  assert.equal(scrubbed.request.data.phone, '[Filtered]');
  assert.equal(scrubbed.request.data.safeField, 'keepsake-step');

  assert.equal(scrubbed.extra.bearerToken, '[Filtered]');
  assert.equal(scrubbed.extra.token, '[Filtered]');
  assert.equal(scrubbed.extra.componentStack, 'at GiftExperience');

  assert.equal(
    scrubbed.breadcrumbs[0].data.url,
    'https://dearly-made.vercel.app/'
  );
  assert.equal(scrubbed.breadcrumbs[0].data.authorization, '[Filtered]');
});

test('sanitizeAnalyticsEvent removes sensitive query/hash tokens from Vercel Analytics pageview URLs', () => {
  const clean = sanitizeAnalyticsEvent({
    type: 'pageview',
    url: 'https://dearly-made.vercel.app/dashboard?payment=success&order=o1&access_token=abc#hash=1',
  });
  assert.equal(clean.url, 'https://dearly-made.vercel.app/dashboard');
  assert.equal(
    scrubTelemetryValue('Bearer my-secret'),
    '[Filtered]'
  );
});
