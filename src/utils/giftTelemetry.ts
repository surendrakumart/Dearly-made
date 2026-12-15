import { getSupabaseClient } from '../lib/supabase';
import { isDemoGiftId } from './demoGifts';
import {
  getDaysUntilGiftExpiry,
  isGiftExpired,
  isGiftFinalised,
  type GiftProject,
} from './giftProject';

export const VIEW_SESSION_STORAGE_PREFIX = 'dearlymade:viewed_gift:';
export const EXPIRING_SOON_DAYS = 7;
export const SUPABASE_GIFT_REPORTS_TABLE = 'gift_reports';
export const MAX_REPORT_DETAILS_LENGTH = 500;

export const GIFT_REPORT_REASONS = [
  'Inappropriate content',
  'Harassment',
  'Spam',
  'Other',
] as const;

export type GiftReportReason = (typeof GIFT_REPORT_REASONS)[number];

export interface SupabaseTelemetryClientLike {
  rpc?: (
    fn: string,
    args?: Record<string, unknown>
  ) => PromiseLike<{ data?: unknown; error: { message?: string } | null }>;
  from?: (table: string) => {
    insert: (
      row: Record<string, unknown>
    ) => PromiseLike<{ error: { message?: string } | null }>;
  };
}

export interface RecordGiftViewResult {
  called: boolean;
  ok: boolean;
  reason?: 'demo' | 'empty_slug' | 'already_recorded' | 'unconfigured' | 'error';
  errorMessage?: string;
}

export interface OpenedStatusSummary {
  opened: boolean;
  viewCount: number;
  primaryLabel: string;
  firstOpenedLabel: string | null;
}

export interface ExpiryReminderInfo {
  isExpiringSoon: boolean;
  daysLeft: number | null;
  label: string | null;
}

export interface GiftReportSubmissionInput {
  giftSlug: string;
  reason: GiftReportReason;
  details?: string;
}

export interface SubmitGiftReportResult {
  ok: boolean;
  persisted?: 'cloud' | 'local_fallback';
  errorMessage?: string;
}

function getViewSessionKey(slug: string): string {
  return `${VIEW_SESSION_STORAGE_PREFIX}${slug}`;
}

/**
 * Calls the Supabase RPC `increment_gift_view(gift_slug)` at most once per
 * browser session (guarded by `sessionStorage`) when a recipient unwraps a
 * shared keepsake. Demo gifts are intentionally skipped.
 */
export async function recordGiftViewOnce(
  slug: string,
  options?: {
    sessionStorage?: Pick<Storage, 'getItem' | 'setItem'> | null;
    client?: SupabaseTelemetryClientLike | null;
  }
): Promise<RecordGiftViewResult> {
  const cleanSlug = typeof slug === 'string' ? slug.trim() : '';
  if (!cleanSlug) {
    return { called: false, ok: false, reason: 'empty_slug' };
  }
  if (isDemoGiftId(cleanSlug)) {
    return { called: false, ok: true, reason: 'demo' };
  }

  const storage =
    options?.sessionStorage !== undefined
      ? options.sessionStorage
      : typeof window !== 'undefined'
        ? window.sessionStorage
        : null;

  const sessionKey = getViewSessionKey(cleanSlug);
  if (storage) {
    try {
      if (storage.getItem(sessionKey) === '1') {
        return { called: false, ok: true, reason: 'already_recorded' };
      }
      storage.setItem(sessionKey, '1');
    } catch {
      // Ignore private-mode storage errors and proceed with best-effort RPC
    }
  }

  const client =
    options?.client !== undefined
      ? options.client
      : (getSupabaseClient() as unknown as SupabaseTelemetryClientLike | null);

  if (!client || typeof client.rpc !== 'function') {
    return { called: false, ok: true, reason: 'unconfigured' };
  }

  try {
    const { error } = await client.rpc('increment_gift_view', {
      gift_slug: cleanSlug,
    });
    if (error) {
      return {
        called: true,
        ok: false,
        reason: 'error',
        errorMessage: error.message || 'Could not record gift view',
      };
    }
    return { called: true, ok: true };
  } catch (err) {
    return {
      called: true,
      ok: false,
      reason: 'error',
      errorMessage:
        err instanceof Error && err.message
          ? err.message
          : 'Could not record gift view',
    };
  }
}

export function formatShortTelemetryDate(iso?: string | null): string | null {
  if (!iso) return null;
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) return null;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(parsed));
}

export function formatOpenedStatus(
  viewCount?: number | null,
  firstOpenedAt?: string | null
): OpenedStatusSummary {
  const safeCount =
    typeof viewCount === 'number' && Number.isFinite(viewCount) && viewCount > 0
      ? Math.floor(viewCount)
      : 0;
  const firstOpenedLabel = formatShortTelemetryDate(firstOpenedAt);
  const opened = safeCount > 0 || Boolean(firstOpenedLabel);

  if (!opened) {
    return {
      opened: false,
      viewCount: 0,
      primaryLabel: 'Not opened yet',
      firstOpenedLabel: null,
    };
  }

  const displayCount = Math.max(1, safeCount);
  return {
    opened: true,
    viewCount: displayCount,
    primaryLabel: `Opened · ${displayCount} ${displayCount === 1 ? 'view' : 'views'}`,
    firstOpenedLabel,
  };
}

export function getExpiryReminderInfo(
  project?: Pick<GiftProject, 'status' | 'expiresAt'> | null,
  nowMs: number = Date.now()
): ExpiryReminderInfo {
  if (!project || !isGiftFinalised(project) || isGiftExpired(project, nowMs)) {
    return {
      isExpiringSoon: false,
      daysLeft: null,
      label: null,
    };
  }

  const daysLeft = getDaysUntilGiftExpiry(project, nowMs);
  if (daysLeft !== null && daysLeft > 0 && daysLeft <= EXPIRING_SOON_DAYS) {
    return {
      isExpiringSoon: true,
      daysLeft,
      label: `Expiring soon (${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left)`,
    };
  }

  return {
    isExpiringSoon: false,
    daysLeft,
    label: null,
  };
}

export function isValidGiftReportReason(
  value: unknown
): value is GiftReportReason {
  return (
    typeof value === 'string' &&
    (GIFT_REPORT_REASONS as readonly string[]).includes(value)
  );
}

export function sanitizeReportDetails(raw?: string | null): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, MAX_REPORT_DETAILS_LENGTH);
}

export async function submitGiftReport(
  input: GiftReportSubmissionInput,
  options?: {
    client?: SupabaseTelemetryClientLike | null;
  }
): Promise<SubmitGiftReportResult> {
  const cleanSlug =
    typeof input.giftSlug === 'string' ? input.giftSlug.trim().slice(0, 120) : '';
  if (!cleanSlug) {
    return {
      ok: false,
      errorMessage: 'Missing keepsake identifier for this report.',
    };
  }

  if (!isValidGiftReportReason(input.reason)) {
    return {
      ok: false,
      errorMessage: 'Please select a reason before submitting your report.',
    };
  }

  const cleanDetails = sanitizeReportDetails(input.details);

  const client =
    options?.client !== undefined
      ? options.client
      : (getSupabaseClient() as unknown as SupabaseTelemetryClientLike | null);

  if (!client || typeof client.from !== 'function') {
    return {
      ok: true,
      persisted: 'local_fallback',
    };
  }

  try {
    const { error } = await client.from(SUPABASE_GIFT_REPORTS_TABLE).insert({
      gift_slug: cleanSlug,
      reason: input.reason,
      details: cleanDetails || null,
    });

    if (error) {
      return {
        ok: false,
        errorMessage:
          error.message || 'Could not submit your report right now. Please try again.',
      };
    }

    return {
      ok: true,
      persisted: 'cloud',
    };
  } catch (err) {
    return {
      ok: false,
      errorMessage:
        err instanceof Error && err.message
          ? err.message
          : 'Could not submit your report right now. Please try again.',
    };
  }
}
