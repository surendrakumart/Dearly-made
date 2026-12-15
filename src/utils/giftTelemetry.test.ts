import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatOpenedStatus,
  getExpiryReminderInfo,
  recordGiftViewOnce,
  sanitizeReportDetails,
  submitGiftReport,
  type SupabaseTelemetryClientLike,
} from './giftTelemetry';
import { createProjectFromScratch } from './giftProject';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (key: string) => {
      store.delete(key);
    },
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
  };
}

test('recordGiftViewOnce invokes increment_gift_view RPC at most once per session and skips demos', async () => {
  const session = createMemoryStorage();
  const rpcCalls: Array<{ fn: string; args: Record<string, unknown> | undefined }> = [];
  const client: SupabaseTelemetryClientLike = {
    rpc: async (fn, args) => {
      rpcCalls.push({ fn, args });
      return { data: null, error: null };
    },
  };

  // Demo gifts are skipped
  const demoResult = await recordGiftViewOnce('demo-sunday-letter', {
    sessionStorage: session,
    client,
  });
  assert.equal(demoResult.called, false);
  assert.equal(demoResult.reason, 'demo');
  assert.equal(rpcCalls.length, 0);

  // First real unwrap invokes RPC
  const first = await recordGiftViewOnce('gift-rose-123', {
    sessionStorage: session,
    client,
  });
  assert.equal(first.called, true);
  assert.equal(first.ok, true);
  assert.equal(rpcCalls.length, 1);
  assert.equal(rpcCalls[0].fn, 'increment_gift_view');
  assert.deepEqual(rpcCalls[0].args, { gift_slug: 'gift-rose-123' });

  // Second unwrap in same session is deduplicated
  const second = await recordGiftViewOnce('gift-rose-123', {
    sessionStorage: session,
    client,
  });
  assert.equal(second.called, false);
  assert.equal(second.reason, 'already_recorded');
  assert.equal(rpcCalls.length, 1);
});

test('formatOpenedStatus formats unopened, single view, and multi-view with first-opened date', () => {
  const unopened = formatOpenedStatus(0, null);
  assert.equal(unopened.opened, false);
  assert.equal(unopened.primaryLabel, 'Not opened yet');
  assert.equal(unopened.firstOpenedLabel, null);

  const single = formatOpenedStatus(1, '2026-12-10T15:00:00.000Z');
  assert.equal(single.opened, true);
  assert.equal(single.primaryLabel, 'Opened · 1 view');
  assert.ok(single.firstOpenedLabel?.includes('2026'));

  const multi = formatOpenedStatus(5, '2026-12-10T15:00:00.000Z');
  assert.equal(multi.opened, true);
  assert.equal(multi.primaryLabel, 'Opened · 5 views');
});

test('getExpiryReminderInfo flags published keepsakes with 7 days or fewer remaining', () => {
  const nowMs = Date.parse('2026-12-15T12:00:00.000Z');
  const base = createProjectFromScratch();

  // 4 days left -> amber reminder active
  const expiringSoon = {
    ...base,
    status: 'finalised' as const,
    expiresAt: new Date(nowMs + 4 * 24 * 60 * 60 * 1000).toISOString(),
  };
  const soonInfo = getExpiryReminderInfo(expiringSoon, nowMs);
  assert.equal(soonInfo.isExpiringSoon, true);
  assert.equal(soonInfo.daysLeft, 4);
  assert.equal(soonInfo.label, 'Expiring soon (4 days left)');

  // 30 days left -> no reminder
  const plentyOfTime = {
    ...base,
    status: 'finalised' as const,
    expiresAt: new Date(nowMs + 30 * 24 * 60 * 60 * 1000).toISOString(),
  };
  assert.equal(getExpiryReminderInfo(plentyOfTime, nowMs).isExpiringSoon, false);

  // Already expired -> no expiring-soon banner (shows Expired badge instead)
  const expired = {
    ...base,
    status: 'finalised' as const,
    expiresAt: new Date(nowMs - 2 * 24 * 60 * 60 * 1000).toISOString(),
  };
  assert.equal(getExpiryReminderInfo(expired, nowMs).isExpiringSoon, false);
});

test('submitGiftReport validates reason, sanitizes details, and inserts into gift_reports', async () => {
  const inserted: Array<{ table: string; row: Record<string, unknown> }> = [];
  const client: SupabaseTelemetryClientLike = {
    from: (table) => ({
      insert: async (row) => {
        inserted.push({ table, row });
        return { error: null };
      },
    }),
  };

  const result = await submitGiftReport(
    {
      giftSlug: 'gift-abc',
      reason: 'Harassment',
      details: '  Unwanted message\u0000 here  ',
    },
    { client }
  );

  assert.equal(result.ok, true);
  assert.equal(result.persisted, 'cloud');
  assert.equal(inserted.length, 1);
  assert.equal(inserted[0].table, 'gift_reports');
  assert.deepEqual(inserted[0].row, {
    gift_slug: 'gift-abc',
    reason: 'Harassment',
    details: 'Unwanted message here',
  });

  assert.equal(sanitizeReportDetails('x'.repeat(600)).length, 500);
});
