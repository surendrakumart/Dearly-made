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

