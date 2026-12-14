export const DEFAULT_SITE_URL = 'https://dearly-made.vercel.app';
export const DEFAULT_PAGE_TITLE =
  'Dearly Made — Handcrafted Digital Keepsakes, Bouquets & Letters';
export const DEFAULT_PAGE_DESCRIPTION =
  'Craft a tactile digital keepsake—seal a letter, wrap a watercolor bouquet, arrange framed Polaroids, and send a private link they unwrap by hand.';

export interface RouteSeoMeta {
  title: string;
  robots: string | null;
  canonicalUrl: string;
}

export function isPrivateNoIndexPath(pathname: string): boolean {
  const normalized = pathname.trim().toLowerCase();
  return (
    normalized === '/gift' ||
    normalized.startsWith('/gift/') ||
    normalized === '/preview' ||
    normalized.startsWith('/preview/')
  );
}

export function getRouteSeoMeta(
  pathname: string,
  origin: string = DEFAULT_SITE_URL
): RouteSeoMeta {
  const cleanOrigin = origin.replace(/\/+$/, '') || DEFAULT_SITE_URL;
  const cleanPath = pathname.startsWith('/') ? pathname : `/${pathname}`;
  const isPrivate = isPrivateNoIndexPath(cleanPath);

  if (cleanPath.startsWith('/gift/')) {
    return {
      title: 'A Keepsake For You — Dearly Made',
      robots: 'noindex, nofollow',
      canonicalUrl: `${cleanOrigin}${cleanPath}`,
    };
  }
  if (cleanPath === '/preview' || cleanPath.startsWith('/preview/')) {
    return {
      title: 'Preview Keepsake — Dearly Made',
      robots: 'noindex, nofollow',
      canonicalUrl: `${cleanOrigin}${cleanPath}`,
    };
  }
  if (cleanPath === '/create') {
    return {
      title: 'Craft Studio — Dearly Made',
      robots: null,
      canonicalUrl: `${cleanOrigin}/create`,
    };
  }
  if (cleanPath === '/dashboard') {
    return {
      title: 'My Gifts — Dearly Made',
      robots: null,
      canonicalUrl: `${cleanOrigin}/dashboard`,
    };
  }
  if (cleanPath === '/login') {
    return {
      title: 'Sign In — Dearly Made',
      robots: null,
      canonicalUrl: `${cleanOrigin}/login`,
    };
  }
  if (cleanPath === '/privacy') {
    return {
      title: 'Privacy Policy — Dearly Made',
      robots: null,
      canonicalUrl: `${cleanOrigin}/privacy`,
    };
  }
  if (cleanPath === '/terms') {
    return {
      title: 'Terms of Use — Dearly Made',
      robots: null,
      canonicalUrl: `${cleanOrigin}/terms`,
    };
  }

  return {
    title: DEFAULT_PAGE_TITLE,
    robots: isPrivate ? 'noindex, nofollow' : null,
    canonicalUrl: `${cleanOrigin}/`,
  };
}

/**
 * Synchronizes document title, canonical link, and dynamic robots noindex meta tag
 * so private `/gift/:id` and `/preview` views are never indexed by search engines.
 */
export function applyRouteSeoToDocument(
  pathname: string,
  options?: { forceNoIndex?: boolean; origin?: string }
): void {
  if (typeof document === 'undefined') return;
  const origin =
    options?.origin ??
    (typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : DEFAULT_SITE_URL);
  const meta = getRouteSeoMeta(pathname, origin);
  const robotsValue = options?.forceNoIndex ? 'noindex, nofollow' : meta.robots;

  document.title = meta.title;

  let canonicalEl = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonicalEl) {
    canonicalEl = document.createElement('link');
    canonicalEl.setAttribute('rel', 'canonical');
    document.head.appendChild(canonicalEl);
  }
  canonicalEl.setAttribute('href', meta.canonicalUrl);

  const existingRobots = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
  if (robotsValue) {
    if (existingRobots) {
      existingRobots.setAttribute('content', robotsValue);
    } else {
      const robotsEl = document.createElement('meta');
      robotsEl.setAttribute('name', 'robots');
      robotsEl.setAttribute('content', robotsValue);
      document.head.appendChild(robotsEl);
    }
  } else if (existingRobots) {
    existingRobots.remove();
  }
}
