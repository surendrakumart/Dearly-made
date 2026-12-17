import * as Sentry from '@sentry/react';

let monitoringInitialized = false;
let sentryEnabled = false;

export interface MonitoringErrorContext {
  slug?: string;
  chapter?: string;
  stage?: string;
  errorCode?: string;
  componentStack?: string;
}

function readSentryDsn(): string {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> })?.env;
  const raw = env?.VITE_SENTRY_DSN ?? '';
  return typeof raw === 'string' ? raw.trim() : '';
}

function sanitizeContext(context?: MonitoringErrorContext): Record<string, string> {
  if (!context) return {};
  const clean: Record<string, string> = {};
  if (context.slug) clean.slug = context.slug.slice(0, 80);
  if (context.chapter) clean.chapter = context.chapter.slice(0, 60);
  if (context.stage) clean.stage = context.stage.slice(0, 60);
  if (context.errorCode) clean.errorCode = context.errorCode.slice(0, 60);
  return clean;
}

const SENSITIVE_QUERY_PARAMS = new Set([
  'token',
  'access_token',
  'refresh_token',
  'code',
  'hash',
  'key',
  'salt',
  'payu_key',
  'payu_salt',
  'txnid',
  'mihpayid',
  'passcode',
  'email',
  'phone',
  'udf1',
  'udf2',
  'udf3',
  'udf4',
  'udf5',
  'payment',
  'order',
  'draft',
  'auth',
]);

const SENSITIVE_KEY_PATTERN =
  /^(hash|salt|payu[_-]?(key|salt)|service_role|supabase_service_role_key|brevo_api_key|authorization|cookie|set-cookie|token|access_token|refresh_token|passcode|password|secret|phone|email|api_key)$/i;

export function sanitizeUrlForTelemetry(rawUrl: string): string {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  try {
    const isAbsolute = /^https?:\/\//i.test(rawUrl);
    const parsed = new URL(
      rawUrl,
      isAbsolute ? undefined : 'https://dearly-made.vercel.app'
    );
    parsed.hash = '';
    for (const key of [...parsed.searchParams.keys()]) {
      if (SENSITIVE_QUERY_PARAMS.has(key.toLowerCase())) {
        parsed.searchParams.delete(key);
      }
    }
    const result = isAbsolute
      ? parsed.toString()
      : `${parsed.pathname}${parsed.search}`;
    return result;
  } catch {
    return rawUrl.split('#')[0]?.split('?')[0] ?? '';
  }
}

export function scrubTelemetryValue(value: unknown, depth = 0): unknown {
  if (depth > 5 || value === null || value === undefined) return value;
  if (typeof value === 'string') {
    if (value.startsWith('http://') || value.startsWith('https://')) {
      return sanitizeUrlForTelemetry(value);
    }
    if (/^Bearer\s+/i.test(value)) {
      return '[Filtered]';
    }
    return value;
  }
  if (Array.isArray(value)) {
    return value.slice(0, 30).map((item) => scrubTelemetryValue(item, depth + 1));
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEY_PATTERN.test(k)) {
        out[k] = '[Filtered]';
      } else if (k === 'url' || k === 'to' || k === 'from') {
        out[k] = typeof v === 'string' ? sanitizeUrlForTelemetry(v) : scrubTelemetryValue(v, depth + 1);
      } else {
        out[k] = scrubTelemetryValue(v, depth + 1);
      }
    }
    return out;
  }
  return value;
}

export function sanitizeSentryEvent<T extends Record<string, any>>(event: T): T {
  const cloned: Record<string, any> = { ...event };

  if (cloned.user && typeof cloned.user === 'object') {
    const nextUser = { ...cloned.user };
    delete nextUser.email;
    delete nextUser.ip_address;
    delete nextUser.username;
    cloned.user = nextUser;
  }

  if (cloned.request && typeof cloned.request === 'object') {
    const req: Record<string, any> = { ...cloned.request };
    if (typeof req.url === 'string') {
      req.url = sanitizeUrlForTelemetry(req.url);
    }
    if (req.headers && typeof req.headers === 'object') {
      const headers = { ...req.headers };
      delete headers.authorization;
      delete headers.Authorization;
      delete headers.cookie;
      delete headers.Cookie;
      req.headers = scrubTelemetryValue(headers);
    }
    delete req.cookies;
    if (req.query_string) {
      req.query_string = '[Filtered]';
    }
    if (req.data) {
      req.data = scrubTelemetryValue(req.data);
    }
    cloned.request = req;
  }

  if (cloned.extra) {
    cloned.extra = scrubTelemetryValue(cloned.extra);
  }
  if (cloned.contexts) {
    cloned.contexts = scrubTelemetryValue(cloned.contexts);
  }
  if (Array.isArray(cloned.breadcrumbs)) {
    cloned.breadcrumbs = cloned.breadcrumbs.map((crumb: Record<string, any>) => ({
      ...crumb,
      ...(crumb?.data ? { data: scrubTelemetryValue(crumb.data) } : {}),
    }));
  }

  return cloned as T;
}

export function sanitizeAnalyticsEvent<T extends { url: string }>(event: T): T {
  return {
    ...event,
    url: sanitizeUrlForTelemetry(event.url),
  };
}

/**
 * Initializes Sentry monitoring ONLY when `VITE_SENTRY_DSN` is configured.
 * Safe no-op in local dev, previews, and CI so missing keys never fail builds.
 */
export function initMonitoring(): boolean {
  if (monitoringInitialized) return sentryEnabled;
  monitoringInitialized = true;

  const dsn = readSentryDsn();
  if (!dsn) {
    sentryEnabled = false;
    return false;
  }

  try {
    Sentry.init({
      dsn,
      tracesSampleRate: 0.1,
      beforeSend(event) {
        return sanitizeSentryEvent(event);
      },
      beforeBreadcrumb(breadcrumb) {
        if (breadcrumb?.data) {
          return {
            ...breadcrumb,
            data: scrubTelemetryValue(breadcrumb.data) as Record<string, unknown>,
          };
        }
        return breadcrumb;
      },
    });
    sentryEnabled = true;
  } catch {
    sentryEnabled = false;
  }
  return sentryEnabled;
}

export function isMonitoringEnabled(): boolean {
  return sentryEnabled;
}

function captureEvent(
  eventName: string,
  error: unknown,
  context?: MonitoringErrorContext
): void {
  const safeTags = sanitizeContext(context);
  const errObj =
    error instanceof Error
      ? error
      : new Error(typeof error === 'string' ? error : eventName);

  if (sentryEnabled) {
    try {
      Sentry.withScope((scope) => {
        scope.setTag('dearly_event', eventName);
        for (const [k, v] of Object.entries(safeTags)) {
          scope.setTag(k, v);
        }
        if (context?.componentStack) {
          scope.setExtra('componentStack', context.componentStack.slice(0, 1500));
        }
        Sentry.captureException(errObj);
      });
    } catch {
      // Never let telemetry throw inside app error handlers
    }
  } else if (typeof console !== 'undefined' && typeof console.error === 'function') {
    console.error(`[Dearly Made][${eventName}]`, errObj.message, safeTags);
  }
}

export function logGiftPublishError(
  error: unknown,
  context?: MonitoringErrorContext
): void {
  captureEvent('gift_publish_error', error, context);
}

export function logGiftDeleteError(
  error: unknown,
  context?: MonitoringErrorContext
): void {
  captureEvent('gift_delete_error', error, context);
}

export function logRecipientCrash(
  error: unknown,
  context?: MonitoringErrorContext
): void {
  captureEvent('recipient_crash', error, context);
}

export function logPaymentError(
  error: unknown,
  context?: MonitoringErrorContext
): void {
  captureEvent('payment_error', error, context);
}

