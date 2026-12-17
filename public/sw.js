/* Dearly Made — Static-asset-only Service Worker.
 * Strictly bypasses /api/*, PayU callbacks, Supabase auth/DB, Cloudinary,
 * navigation/HTML documents, and mutable draft/checkout queries.
 */

const STATIC_CACHE = 'dearly-made-static-v1';

const IMMUTABLE_STATIC_PREFIXES = ['/assets/', '/flowers/', '/wraps/', '/effects/'];
const IMMUTABLE_STATIC_PATHS = new Set([
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
  '/apple-touch-icon.png',
  '/favicon.svg',
]);

const PRIVATE_QUERY_KEYS = [
  'payment',
  'order',
  'draft',
  'checkout',
  'preview',
  'txnid',
  'token',
];

function isCacheableStaticAsset(url) {
  if (IMMUTABLE_STATIC_PATHS.has(url.pathname)) {
    return true;
  }
  return IMMUTABLE_STATIC_PREFIXES.some((prefix) => url.pathname.startsWith(prefix));
}

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== STATIC_CACHE)
            .map((staleKey) => caches.delete(staleKey))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  if (request.method !== 'GET') {
    return;
  }

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  // Never intercept cross-origin requests (Supabase, PayU, Cloudinary, Sentry, Brevo, Analytics).
  if (url.origin !== self.location.origin) {
    return;
  }

  // Never intercept serverless API routes (/api/payu/*, /api/gifts/*, etc.).
  if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
    return;
  }

  // Never intercept HTML navigations or mutable payment/draft query URLs.
  const accept = request.headers.get('accept') || '';
  if (
    request.mode === 'navigate' ||
    request.destination === 'document' ||
    accept.includes('text/html')
  ) {
    return;
  }

  for (const key of PRIVATE_QUERY_KEYS) {
    if (url.searchParams.has(key)) {
      return;
    }
  }

  if (!isCacheableStaticAsset(url)) {
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) {
        return cached;
      }
      return fetch(request).then((networkResponse) => {
        if (
          networkResponse &&
          networkResponse.status === 200 &&
          networkResponse.type === 'basic'
        ) {
          const clone = networkResponse.clone();
          caches.open(STATIC_CACHE).then((cache) => {
            cache.put(request, clone).catch(() => {});
          });
        }
        return networkResponse;
      });
    })
  );
});
