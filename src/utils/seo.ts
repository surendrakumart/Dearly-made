import { getRecipientSummary, type GiftProject } from './giftProject';

export const DEFAULT_SITE_URL = 'https://dearly-made.vercel.app';
export const DEFAULT_PAGE_TITLE =
  'Dearly Made — Handcrafted Digital Keepsakes, Bouquets & Letters';
export const DEFAULT_PAGE_DESCRIPTION =
  'Craft a tactile digital keepsake—seal a letter, wrap a watercolor bouquet, arrange framed Polaroids, and send a private link they unwrap by hand.';

export interface RouteSeoMeta {
  title: string;
  description: string;
  robots: string | null;
  canonicalUrl: string;
}

function hasPrivateQueryParam(search: string = ''): boolean {
  const normalizedSearch = search.trim().toLowerCase();
  if (!normalizedSearch) return false;
  const query = normalizedSearch.startsWith('?')
    ? normalizedSearch.slice(1)
    : normalizedSearch;
  const params = new URLSearchParams(query);
  return (
    params.has('payment') ||
    params.has('preview') ||
    params.has('draft') ||
    params.has('checkout')
  );
}

function stripContactInfoForMeta(raw: string): string {
  return raw
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '')
    .replace(/(?:\+?\d[\d\s\-()]{6,}\d)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isPrivateNoIndexPath(
  pathname: string,
  search: string = ''
): boolean {
  const normalized = pathname.trim().toLowerCase();
  return (
    normalized === '/gift' ||
    normalized.startsWith('/gift/') ||
    normalized === '/preview' ||
    normalized.startsWith('/preview/') ||
    normalized === '/create' ||
    normalized.startsWith('/create/') ||
    normalized === '/dashboard' ||
    normalized.startsWith('/dashboard/') ||
    normalized === '/login' ||
    normalized.startsWith('/login/') ||
    hasPrivateQueryParam(search)
  );
}

export function buildGiftSeoMeta(
  project: Pick<GiftProject, 'id' | 'title' | 'occasion' | 'chapters'>,
  options?: { isExpired?: boolean; origin?: string }
): RouteSeoMeta {
  const cleanOrigin =
    (options?.origin ?? DEFAULT_SITE_URL).replace(/\/+$/, '') || DEFAULT_SITE_URL;
  const slug = project.id.trim();
  const canonicalUrl = `${cleanOrigin}/gift/${encodeURIComponent(slug)}`;

  if (options?.isExpired) {
    return {
      title: 'Expired Keepsake — Dearly Made',
      description:
        'This keepsake has expired after 90 days. Craft your own digital letter, watercolor bouquet, and Polaroid keepsake on Dearly Made.',
      robots: 'noindex, nofollow',
      canonicalUrl,
    };
  }

  const recipient = stripContactInfoForMeta(
    getRecipientSummary(project as GiftProject)
  );
  const titleText = stripContactInfoForMeta(project.title?.trim() ?? '');
  const title =
    recipient && recipient !== 'Someone Special'
      ? `A Keepsake For ${recipient} — Dearly Made`
      : titleText
        ? `${titleText} — Dearly Made`
        : 'A Keepsake For You — Dearly Made';

  const occasion = stripContactInfoForMeta(project.occasion?.trim() ?? '');
  const description =
    recipient && recipient !== 'Someone Special'
      ? `Unseal a handcrafted ${occasion ? `${occasion.toLowerCase()} ` : ''}keepsake made for ${recipient} on Dearly Made.`
      : 'Unseal a handcrafted digital keepsake with letters, watercolor flowers, and treasured memories on Dearly Made.';

  return {
    title,
    description,
    robots: 'noindex, nofollow',
    canonicalUrl,
  };
}

export function getRouteSeoMeta(
  pathname: string,
  origin: string = DEFAULT_SITE_URL,
  search: string = ''
): RouteSeoMeta {
  const cleanOrigin = origin.replace(/\/+$/, '') || DEFAULT_SITE_URL;
  const cleanPath = pathname.startsWith('/') ? pathname : `/${pathname}`;
  const isPrivate = isPrivateNoIndexPath(cleanPath, search);

  if (cleanPath.startsWith('/gift/')) {
    return {
      title: 'A Keepsake For You — Dearly Made',
      description:
        'Unseal a handcrafted digital keepsake made on Dearly Made.',
      robots: 'noindex, nofollow',
      canonicalUrl: `${cleanOrigin}${cleanPath}`,
    };
  }
  if (cleanPath === '/preview' || cleanPath.startsWith('/preview/')) {
    return {
      title: 'Preview Keepsake — Dearly Made',
      description: DEFAULT_PAGE_DESCRIPTION,
      robots: 'noindex, nofollow',
      canonicalUrl: `${cleanOrigin}${cleanPath}`,
    };
  }
  if (cleanPath === '/create') {
    return {
      title: 'Craft Studio — Dearly Made',
      description:
        'Compose a handwritten letter, arrange a 3-layer watercolor bouquet, frame Polaroids, and seal your private digital keepsake.',
      robots: 'noindex, nofollow',
      canonicalUrl: `${cleanOrigin}/create`,
    };
  }
  if (cleanPath === '/dashboard') {
    return {
      title: 'My Gifts — Dearly Made',
      description:
        'Manage your saved drafts, sealed keepsakes, and active 90-day share links in Dearly Made.',
      robots: 'noindex, nofollow',
      canonicalUrl: `${cleanOrigin}/dashboard`,
    };
  }
  if (cleanPath === '/login') {
    return {
      title: 'Sign In — Dearly Made',
      description:
        'Sign in with email or Google to publish and sync your handcrafted Dearly Made keepsakes across devices.',
      robots: 'noindex, nofollow',
      canonicalUrl: `${cleanOrigin}/login`,
    };
  }
  if (cleanPath === '/privacy') {
    return {
      title: 'Privacy Policy — Dearly Made',
      description:
        'Learn how Dearly Made handles your letters, photos, Supabase storage, Cloudinary media, PayU payments, and private 90-day keepsake links.',
      robots: isPrivate ? 'noindex, nofollow' : null,
      canonicalUrl: `${cleanOrigin}/privacy`,
    };
  }
  if (cleanPath === '/terms') {
    return {
      title: 'Terms of Service — Dearly Made',
      description:
        'Terms of Service for crafting, publishing, and sharing digital keepsakes on Dearly Made, including 90-day links and INR pricing.',
      robots: isPrivate ? 'noindex, nofollow' : null,
      canonicalUrl: `${cleanOrigin}/terms`,
    };
  }
  if (cleanPath === '/refunds') {
    return {
      title: 'Refund & Cancellation Policy — Dearly Made',
      description:
        'Review Dearly Made cancellation and refund rules for immediate digital keepsake delivery, failed payments, and duplicate debits via PayU.',
      robots: isPrivate ? 'noindex, nofollow' : null,
      canonicalUrl: `${cleanOrigin}/refunds`,
    };
  }
  if (cleanPath === '/contact' || cleanPath === '/support') {
    return {
      title: 'Contact & Support — Dearly Made',
      description:
        'Contact Dearly Made support for help with keepsakes, 90-day share links, Gift IDs, or PayU payment and refund inquiries.',
      robots: isPrivate ? 'noindex, nofollow' : null,
      canonicalUrl: `${cleanOrigin}/contact`,
    };
  }

  return {
    title: DEFAULT_PAGE_TITLE,
    description: DEFAULT_PAGE_DESCRIPTION,
    robots: isPrivate ? 'noindex, nofollow' : null,
    canonicalUrl: `${cleanOrigin}/`,
  };
}

function upsertMetaTag(
  attr: 'name' | 'property',
  key: string,
  content: string
): void {
  let el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function writeSeoMetaToDocument(meta: RouteSeoMeta, robotsValue: string | null): void {
  if (typeof document === 'undefined') return;

  document.title = meta.title;
  upsertMetaTag('name', 'description', meta.description);
  upsertMetaTag('property', 'og:title', meta.title);
  upsertMetaTag('property', 'og:description', meta.description);
  upsertMetaTag('property', 'og:url', meta.canonicalUrl);
  upsertMetaTag('name', 'twitter:title', meta.title);
  upsertMetaTag('name', 'twitter:description', meta.description);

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

/**
 * Synchronizes document title, description, OpenGraph/Twitter tags, canonical link,
 * and dynamic robots noindex meta tag so private `/gift/:id` and `/preview` views
 * are never indexed by search engines.
 */
export function applyRouteSeoToDocument(
  pathname: string,
  options?: { forceNoIndex?: boolean; origin?: string; search?: string }
): void {
  if (typeof document === 'undefined') return;
  const origin =
    options?.origin ??
    (typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : DEFAULT_SITE_URL);
  const search =
    options?.search ??
    (typeof window !== 'undefined' ? window.location.search : '');
  const meta = getRouteSeoMeta(pathname, origin, search);
  const robotsValue = options?.forceNoIndex ? 'noindex, nofollow' : meta.robots;
  writeSeoMetaToDocument(meta, robotsValue);
}

/**
 * Applies gift-specific `<title>`, `<meta name="description">`, OpenGraph, and Twitter
 * preview tags once a `/gift/:slug` record resolves, preserving `noindex, nofollow`.
 */
export function applyGiftSeoToDocument(
  project: Pick<GiftProject, 'id' | 'title' | 'occasion' | 'chapters'>,
  options?: { isExpired?: boolean; origin?: string }
): void {
  if (typeof document === 'undefined') return;
  const origin =
    options?.origin ??
    (typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : DEFAULT_SITE_URL);
  const meta = buildGiftSeoMeta(project, {
    isExpired: options?.isExpired,
    origin,
  });
  writeSeoMetaToDocument(meta, meta.robots);
}
