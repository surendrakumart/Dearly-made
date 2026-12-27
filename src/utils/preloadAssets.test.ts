import test from 'node:test';
import assert from 'node:assert/strict';
import {
  KEEPSAKE_ASSET_CACHE_NAME,
  STATIC_FLOWER_ASSET_PATHS,
  WRAP_ASSET_PATHS,
  collectAllKeepsakeAssetPaths,
  hasStartedKeepsakePreload,
  hasStartedScopedPreload,
  preloadAllKeepsakeAssets,
  preloadScopedAssets,
  resetPreloadStateForTests,
  toWebpAssetPath,
  type CacheStorageLike,
} from './preloadAssets';

test('collectAllKeepsakeAssetPaths includes all 8 wraps and all flower catalog assets without duplicates', () => {
  const paths = collectAllKeepsakeAssetPaths({
    flowers: [
      {
        id: 'rose',
        name: 'Garden Rose',
        meaning: 'Love',
        colors: [
          { id: 'blush', label: 'Blush', hex: '#F2B5BC', src: '/flowers/flowers/rose-blush.png' },
          { id: 'extra', label: 'Extra', hex: '#FFFFFF', src: '/flowers/flowers/custom-new.png' },
        ],
      },
    ],
  });

  for (const wrap of WRAP_ASSET_PATHS) {
    assert.ok(paths.includes(wrap), `Expected wrap asset ${wrap}`);
  }
  assert.equal(WRAP_ASSET_PATHS.length, 8);
  assert.ok(paths.length >= STATIC_FLOWER_ASSET_PATHS.length + WRAP_ASSET_PATHS.length + 1);
  assert.ok(paths.includes('/flowers/flowers/custom-new.png'));
  assert.equal(new Set(paths).size, paths.length);
});

test('preloadAllKeepsakeAssets batches at most 4 concurrent requests, caches in dearly-made-assets-v1, and guards against duplicate runs', async () => {
  resetPreloadStateForTests();
  assert.equal(hasStartedKeepsakePreload(), false);

  const testUrls = [
    '/wraps/kraft-back.webp',
    '/wraps/kraft-front.webp',
    '/wraps/blush-back.webp',
    '/wraps/blush-front.webp',
    '/flowers/flowers/rose-blush.png',
    '/flowers/flowers/peony-dusty-rose.png',
    '/flowers/greenery/eucalyptus.png',
  ];

  let activeConcurrency = 0;
  let maxObservedConcurrency = 0;
  const cachedMap = new Map<string, Response>();
  let openedCacheName = '';

  const mockCaches: CacheStorageLike = {
    open: async (name: string) => {
      openedCacheName = name;
      return {
        match: async (req: string) => cachedMap.get(req),
        put: async (req: string, res: Response) => {
          cachedMap.set(req, res);
        },
      };
    },
  };

  const mockFetch = (async () => {
    return new Response('png-bytes', { status: 200 });
  }) as unknown as typeof fetch;

  let decodeCalls = 0;
  const mockDecode = async () => {
    decodeCalls += 1;
    activeConcurrency += 1;
    maxObservedConcurrency = Math.max(maxObservedConcurrency, activeConcurrency);
    await new Promise((r) => setTimeout(r, 8));
    activeConcurrency -= 1;
    return true;
  };

  const first = await preloadAllKeepsakeAssets({
    assetPaths: testUrls,
    batchSize: 4,
    cachesImpl: mockCaches,
    fetchImpl: mockFetch,
    decodeImageImpl: mockDecode,
  });

  assert.equal(hasStartedKeepsakePreload(), true);
  assert.equal(openedCacheName, KEEPSAKE_ASSET_CACHE_NAME);
  assert.equal(first.total, testUrls.length);
  assert.equal(first.decoded, testUrls.length);
  assert.equal(first.cached, testUrls.length);
  assert.equal(first.skippedDuplicateRun, false);
  assert.ok(maxObservedConcurrency <= 4, `Expected concurrency <= 4, saw ${maxObservedConcurrency}`);
  assert.equal(cachedMap.size, testUrls.length);

  // Calling again returns cached promise without firing duplicate work
  const second = await preloadAllKeepsakeAssets({
    assetPaths: testUrls,
    cachesImpl: mockCaches,
    fetchImpl: mockFetch,
    decodeImageImpl: mockDecode,
  });
  assert.equal(second.skippedDuplicateRun, true);
  assert.equal(decodeCalls, testUrls.length);

  resetPreloadStateForTests();
});

test('preloadAllKeepsakeAssets degrades gracefully when window.caches is unavailable', async () => {
  resetPreloadStateForTests();

  const res = await preloadAllKeepsakeAssets({
    assetPaths: ['/wraps/sage-front.webp', '/flowers/flowers/tulip-pink.png'],
    cachesImpl: null,
    fetchImpl: undefined,
    decodeImageImpl: async () => true,
  });

  assert.equal(res.total, 2);
  assert.equal(res.decoded, 2);
  assert.equal(res.cached, 0);
  resetPreloadStateForTests();
});

test('preloadScopedAssets isolates wraps and effects per feature and maps PNG to WebP paths', async () => {
  resetPreloadStateForTests();

  assert.equal(toWebpAssetPath('/wraps/sage-back.png'), '/wraps/sage-back.webp');
  assert.equal(toWebpAssetPath('/wraps/blush-front.PNG'), '/wraps/blush-front.webp');

  const decodedWrapUrls: string[] = [];
  const wrapRes = await preloadScopedAssets('wraps', {
    cachesImpl: null,
    fetchImpl: undefined,
    decodeImageImpl: async (url) => {
      decodedWrapUrls.push(url);
      return true;
    },
  });

  assert.equal(wrapRes.total, WRAP_ASSET_PATHS.length);
  assert.equal(decodedWrapUrls.every((u) => u.startsWith('/wraps/')), true);
  assert.equal(hasStartedScopedPreload('wraps'), true);
  assert.equal(hasStartedScopedPreload('bouquet'), false);
  assert.equal(hasStartedScopedPreload('effects'), false);

  const duplicateWrap = await preloadScopedAssets('wraps', {
    cachesImpl: null,
    decodeImageImpl: async () => true,
  });
  assert.equal(duplicateWrap.skippedDuplicateRun, true);

  resetPreloadStateForTests();
});
