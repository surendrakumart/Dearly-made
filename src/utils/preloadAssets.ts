import type { FlowersManifest } from './bouquet';

export const KEEPSAKE_ASSET_CACHE_NAME = 'dearly-made-assets-v1';
export const PRELOAD_BATCH_SIZE = 4;
export const PRELOAD_FALLBACK_DELAY_MS = 300;

export const WRAP_ASSET_PATHS: readonly string[] = [
  '/wraps/blush-back.webp',
  '/wraps/blush-front.webp',
  '/wraps/champagne-back.webp',
  '/wraps/champagne-front.webp',
  '/wraps/kraft-back.webp',
  '/wraps/kraft-front.webp',
  '/wraps/sage-back.webp',
  '/wraps/sage-front.webp',
];

export const EFFECT_ASSET_PATHS: readonly string[] = [
  '/effects/antique-gold-leaf.png',
  '/effects/blush-rose.png',
  '/effects/cream-petal.png',
  '/effects/crimson-petal.png',
  '/effects/crimson-rose.png',
  '/effects/eucalyptus-leaf.png',
  '/effects/peach-ranunculus.png',
  '/effects/rose-petal.png',
  '/effects/white-wildflower.png',
  '/effects/yellow-wildflower.png',
];

/**
 * Complete static inventory matching `/flowers/manifest.json` so background
 * preloading starts immediately without blocking on a manifest round-trip,
 * while also staying resilient if new manifest entries are added later.
 */
export const STATIC_FLOWER_ASSET_PATHS: readonly string[] = [
  // Flowers (28)
  '/flowers/flowers/cherry-blossom-pink.png',
  '/flowers/flowers/cherry-blossom-rose.png',
  '/flowers/flowers/cherry-blossom-white.png',
  '/flowers/flowers/lavender-lilac.png',
  '/flowers/flowers/lavender-violet.png',
  '/flowers/flowers/lavender-white.png',
  '/flowers/flowers/lily-blush.png',
  '/flowers/flowers/lily-butter.png',
  '/flowers/flowers/lily-cream.png',
  '/flowers/flowers/lily-peach.png',
  '/flowers/flowers/lotus-blue.png',
  '/flowers/flowers/lotus-pink.png',
  '/flowers/flowers/lotus-white.png',
  '/flowers/flowers/peony-berry.png',
  '/flowers/flowers/peony-coral.png',
  '/flowers/flowers/peony-cream.png',
  '/flowers/flowers/peony-dusty-rose.png',
  '/flowers/flowers/rose-blush.png',
  '/flowers/flowers/rose-cream.png',
  '/flowers/flowers/rose-crimson.png',
  '/flowers/flowers/rose-lavender.png',
  '/flowers/flowers/sunflower-golden.png',
  '/flowers/flowers/sunflower-lemon.png',
  '/flowers/flowers/sunflower-terracotta.png',
  '/flowers/flowers/tulip-cream.png',
  '/flowers/flowers/tulip-lavender.png',
  '/flowers/flowers/tulip-pink.png',
  '/flowers/flowers/tulip-yellow.png',
  // Fillers (5)
  '/flowers/fillers/babys-breath-blush.png',
  '/flowers/fillers/babys-breath-white.png',
  '/flowers/fillers/waxflower-blush.png',
  '/flowers/fillers/waxflower-lavender.png',
  '/flowers/fillers/waxflower-white.png',
  // Greenery (4)
  '/flowers/greenery/eucalyptus.png',
  '/flowers/greenery/fern.png',
  '/flowers/greenery/leafy.png',
  '/flowers/greenery/willow.png',
  // Bows & Threads (5)
  '/flowers/bows/antique-teal.png',
  '/flowers/bows/cream-satin.png',
  '/flowers/bows/dusty-pink.png',
  '/flowers/threads/florist-twine.png',
  '/flowers/threads/gold-thread.png',
];

export const STATIC_VESSEL_ASSET_PATHS: readonly string[] = [
  '/flowers/manifest.json',
];

export interface PreloadResult {
  total: number;
  decoded: number;
  cached: number;
  skippedDuplicateRun: boolean;
}

export interface CacheBucketLike {
  match: (request: string) => Promise<Response | undefined>;
  put: (request: string, response: Response) => Promise<void>;
}

export interface CacheStorageLike {
  open: (cacheName: string) => Promise<CacheBucketLike>;
}

export interface PreloadOptions {
  batchSize?: number;
  assetPaths?: readonly string[];
  fetchImpl?: typeof fetch;
  cachesImpl?: CacheStorageLike | null;
  decodeImageImpl?: (url: string) => Promise<boolean>;
}

// Keep decoded HTMLImageElement instances referenced so browsers retain warm textures
const decodedMemoryImages = new Map<string, HTMLImageElement>();
let singletonPreloadPromise: Promise<PreloadResult> | null = null;
const scopedPreloadPromises = new Map<string, Promise<PreloadResult>>();

/**
 * Returns the companion `.webp` path for a `.png` asset path so `<picture>` elements
 * automatically prefer compressed WebP files once generated while falling back to PNG.
 */
export function toWebpAssetPath(assetPath: string): string {
  return assetPath.replace(/\.png$/i, '.webp');
}

export function isCacheableKeepsakeAsset(url: string): boolean {
  return (
    url.startsWith('/flowers/') ||
    url.startsWith('/wraps/') ||
    url.startsWith('/effects/')
  );
}

export function extractFlowerManifestPaths(
  manifest?: Partial<FlowersManifest> | null
): string[] {
  if (!manifest) return [];
  const paths: string[] = [];

  for (const flower of manifest.flowers ?? []) {
    for (const color of flower.colors ?? []) {
      if (typeof color.src === 'string' && color.src.trim()) {
        paths.push(color.src.trim());
      }
    }
  }
  for (const filler of manifest.fillers ?? []) {
    for (const color of filler.colors ?? []) {
      if (typeof color.src === 'string' && color.src.trim()) {
        paths.push(color.src.trim());
      }
    }
  }
  for (const green of manifest.greenery ?? []) {
    if (typeof green.src === 'string' && green.src.trim()) {
      paths.push(green.src.trim());
    }
  }
  for (const bow of manifest.bows ?? []) {
    if (typeof bow.src === 'string' && bow.src.trim()) {
      paths.push(bow.src.trim());
    }
  }
  for (const thread of manifest.threads ?? []) {
    if (typeof thread.src === 'string' && thread.src.trim()) {
      paths.push(thread.src.trim());
    }
  }

  return paths;
}

export function collectAllKeepsakeAssetPaths(
  manifest?: Partial<FlowersManifest> | null
): string[] {
  const ordered = [
    ...WRAP_ASSET_PATHS,
    ...EFFECT_ASSET_PATHS,
    ...STATIC_FLOWER_ASSET_PATHS,
    ...extractFlowerManifestPaths(manifest),
  ];
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const raw of ordered) {
    const trimmed = raw.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    unique.push(trimmed);
  }
  return unique;
}

async function defaultDecodeImage(url: string): Promise<boolean> {
  if (typeof Image === 'undefined') {
    return false;
  }

  if (decodedMemoryImages.has(url)) {
    return true;
  }

  const img = new Image();
  img.decoding = 'async';
  img.src = url;

  try {
    if (typeof img.decode === 'function') {
      await img.decode();
    } else {
      await new Promise<void>((resolve, reject) => {
        if (img.complete) {
          resolve();
          return;
        }
        img.onload = () => resolve();
        img.onerror = () => reject(new Error(`Failed to load ${url}`));
      });
    }
    decodedMemoryImages.set(url, img);
    return true;
  } catch {
    return false;
  }
}

async function cacheAssetResponse(
  url: string,
  cacheBucket: CacheBucketLike | null,
  fetchImpl: typeof fetch | null
): Promise<boolean> {
  if (!cacheBucket || !fetchImpl || !isCacheableKeepsakeAsset(url)) {
    return false;
  }

  try {
    const existing = await cacheBucket.match(url);
    if (existing) {
      return true;
    }
    const response = await fetchImpl(url, { cache: 'force-cache' });
    if (response && response.ok) {
      await cacheBucket.put(url, response.clone());
      return true;
    }
  } catch {
    // Gracefully ignore Cache Storage or offline errors
  }
  return false;
}

/**
 * Background-preloads and decodes all bouquet flower PNGs and all 8 watercolor
 * wrap WebPs in small concurrent batches (4 at a time), storing responses in
 * Cache Storage (`dearly-made-assets-v1`) when available.
 *
 * Protected by a session singleton guard so it never fires duplicate requests.
 */
export function preloadAllKeepsakeAssets(
  options: PreloadOptions = {}
): Promise<PreloadResult> {
  if (singletonPreloadPromise) {
    return singletonPreloadPromise.then((res) => ({
      ...res,
      skippedDuplicateRun: true,
    }));
  }

  const batchSize = Math.max(1, Math.floor(options.batchSize ?? PRELOAD_BATCH_SIZE));
  const fetchImpl =
    options.fetchImpl ?? (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
  const cachesImpl: CacheStorageLike | null =
    options.cachesImpl !== undefined
      ? options.cachesImpl
      : typeof window !== 'undefined' && 'caches' in window && window.caches
        ? (window.caches as unknown as CacheStorageLike)
        : null;
  const decodeImageImpl = options.decodeImageImpl ?? defaultDecodeImage;

  singletonPreloadPromise = (async (): Promise<PreloadResult> => {
    let cacheBucket: CacheBucketLike | null = null;
    if (cachesImpl) {
      try {
        cacheBucket = await cachesImpl.open(KEEPSAKE_ASSET_CACHE_NAME);
      } catch {
        cacheBucket = null;
      }
    }

    // Optionally discover any additional manifest assets without blocking static paths
    let dynamicManifest: Partial<FlowersManifest> | null = null;
    if (!options.assetPaths && fetchImpl) {
      try {
        const res = await fetchImpl('/flowers/manifest.json', { cache: 'force-cache' });
        if (res && res.ok) {
          if (cacheBucket) {
            void cacheBucket.put('/flowers/manifest.json', res.clone()).catch(() => {});
          }
          dynamicManifest = (await res.json()) as Partial<FlowersManifest>;
        }
      } catch {
        // Static paths still preload cleanly
      }
    }

    const urls = options.assetPaths
      ? Array.from(new Set(options.assetPaths))
      : collectAllKeepsakeAssetPaths(dynamicManifest);

    let decoded = 0;
    let cached = 0;

    for (let i = 0; i < urls.length; i += batchSize) {
      const batch = urls.slice(i, i + batchSize);
      const batchOutcomes = await Promise.all(
        batch.map(async (url) => {
          const wasCached = await cacheAssetResponse(url, cacheBucket, fetchImpl);
          const wasDecoded = await decodeImageImpl(url).catch(() => false);
          return { wasCached, wasDecoded };
        })
      );

      for (const outcome of batchOutcomes) {
        if (outcome.wasCached) cached += 1;
        if (outcome.wasDecoded) decoded += 1;
      }
    }

    return {
      total: urls.length,
      decoded,
      cached,
      skippedDuplicateRun: false,
    };
  })();

  return singletonPreloadPromise;
}

export type AssetPreloadScope = 'wraps' | 'bouquet' | 'effects';

function scheduleIdleTask(task: () => void): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  let cancelled = false;
  const run = () => {
    if (cancelled) return;
    task();
  };

  type WindowWithIdle = Window & {
    requestIdleCallback?: (
      cb: () => void,
      opts?: { timeout: number }
    ) => number;
    cancelIdleCallback?: (id: number) => void;
  };
  const win = window as WindowWithIdle;

  if (typeof win.requestIdleCallback === 'function') {
    const idleId = win.requestIdleCallback(run, { timeout: 1200 });
    return () => {
      cancelled = true;
      win.cancelIdleCallback?.(idleId);
    };
  }

  const timerId = window.setTimeout(run, PRELOAD_FALLBACK_DELAY_MS);
  return () => {
    cancelled = true;
    window.clearTimeout(timerId);
  };
}

/**
 * Preloads a single feature-scoped asset group (wraps, bouquet flowers, or effects)
 * once per session so visitors never download unused megabytes on the homepage.
 */
export function preloadScopedAssets(
  scope: AssetPreloadScope,
  options: PreloadOptions = {}
): Promise<PreloadResult> {
  const existing = scopedPreloadPromises.get(scope);
  if (existing) {
    return existing.then((res) => ({
      ...res,
      skippedDuplicateRun: true,
    }));
  }

  const batchSize = Math.max(1, Math.floor(options.batchSize ?? PRELOAD_BATCH_SIZE));
  const fetchImpl =
    options.fetchImpl ?? (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
  const cachesImpl: CacheStorageLike | null =
    options.cachesImpl !== undefined
      ? options.cachesImpl
      : typeof window !== 'undefined' && 'caches' in window && window.caches
        ? (window.caches as unknown as CacheStorageLike)
        : null;
  const decodeImageImpl = options.decodeImageImpl ?? defaultDecodeImage;

  const promise = (async (): Promise<PreloadResult> => {
    let cacheBucket: CacheBucketLike | null = null;
    if (cachesImpl) {
      try {
        cacheBucket = await cachesImpl.open(KEEPSAKE_ASSET_CACHE_NAME);
      } catch {
        cacheBucket = null;
      }
    }

    let urls: string[];
    if (options.assetPaths) {
      urls = Array.from(new Set(options.assetPaths));
    } else if (scope === 'wraps') {
      urls = [...WRAP_ASSET_PATHS];
    } else if (scope === 'effects') {
      urls = [...EFFECT_ASSET_PATHS];
    } else {
      let dynamicManifest: Partial<FlowersManifest> | null = null;
      if (fetchImpl) {
        try {
          const res = await fetchImpl('/flowers/manifest.json', { cache: 'force-cache' });
          if (res && res.ok) {
            if (cacheBucket) {
              void cacheBucket.put('/flowers/manifest.json', res.clone()).catch(() => {});
            }
            dynamicManifest = (await res.json()) as Partial<FlowersManifest>;
          }
        } catch {
          // Static flower paths still preload cleanly
        }
      }
      urls = Array.from(
        new Set([
          ...STATIC_FLOWER_ASSET_PATHS,
          ...extractFlowerManifestPaths(dynamicManifest),
        ])
      );
    }

    let decoded = 0;
    let cached = 0;

    for (let i = 0; i < urls.length; i += batchSize) {
      const batch = urls.slice(i, i + batchSize);
      const batchOutcomes = await Promise.all(
        batch.map(async (url) => {
          const wasCached = await cacheAssetResponse(url, cacheBucket, fetchImpl);
          const wasDecoded = await decodeImageImpl(url).catch(() => false);
          return { wasCached, wasDecoded };
        })
      );
      for (const outcome of batchOutcomes) {
        if (outcome.wasCached) cached += 1;
        if (outcome.wasDecoded) decoded += 1;
      }
    }

    return {
      total: urls.length,
      decoded,
      cached,
      skippedDuplicateRun: false,
    };
  })();

  scopedPreloadPromises.set(scope, promise);
  return promise;
}

/** Preloads wrap paper assets only when `/create` mounts. */
export function scheduleWrapAssetPreload(): () => void {
  return scheduleIdleTask(() => {
    void preloadScopedAssets('wraps');
  });
}

/** Preloads flower & greenery assets only when Bouquet editor or chapter opens. */
export function scheduleBouquetAssetPreload(): () => void {
  return scheduleIdleTask(() => {
    void preloadScopedAssets('bouquet');
  });
}

/** Preloads intro/finale celebration petal assets only when effects are triggered. */
export function scheduleEffectAssetPreload(): () => void {
  return scheduleIdleTask(() => {
    void preloadScopedAssets('effects');
  });
}

/**
 * Legacy helper retained for compatibility; prefer feature-scoped preloaders.
 */
export function scheduleKeepsakeAssetPreload(): () => void {
  return scheduleIdleTask(() => {
    void preloadAllKeepsakeAssets();
  });
}

export function hasStartedKeepsakePreload(): boolean {
  return singletonPreloadPromise !== null;
}

export function hasStartedScopedPreload(scope: AssetPreloadScope): boolean {
  return scopedPreloadPromises.has(scope);
}

export function resetPreloadStateForTests(): void {
  singletonPreloadPromise = null;
  scopedPreloadPromises.clear();
  decodedMemoryImages.clear();
}
