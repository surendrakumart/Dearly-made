import test from 'node:test';
import assert from 'node:assert/strict';
import { createProjectFromScratch } from './giftProject';
import type { UnifiedGiftRecord } from '../lib/giftStorage';
import {
  computeDashboardTabCounts,
  filterDashboardRecords,
  isRecordPublished,
} from './dashboardFilter';

function makeRecord(
  slug: string,
  lifecycleStatus: UnifiedGiftRecord['lifecycleStatus']
): UnifiedGiftRecord {
  const project = createProjectFromScratch();
  project.id = slug;
  project.title = `Gift ${slug}`;
  return {
    slug,
    project,
    storageOrigin: lifecycleStatus === 'draft' ? 'local' : 'cloud',
    isShared: lifecycleStatus !== 'draft',
    lifecycleStatus,
    expiresAt:
      lifecycleStatus === 'finalised'
        ? new Date(Date.now() + 86400000 * 80).toISOString()
        : lifecycleStatus === 'expired'
          ? new Date(Date.now() - 86400000 * 5).toISOString()
          : null,
  };
}

test('isRecordPublished treats finalised and expired gifts as published, drafts as unpublished', () => {
  assert.equal(isRecordPublished(makeRecord('a', 'draft')), false);
  assert.equal(isRecordPublished(makeRecord('b', 'finalised')), true);
  assert.equal(isRecordPublished(makeRecord('c', 'expired')), true);
});

test('computeDashboardTabCounts and filterDashboardRecords separate Drafts and Published cleanly', () => {
  const records = [
    makeRecord('draft-1', 'draft'),
    makeRecord('pub-1', 'finalised'),
    makeRecord('draft-2', 'draft'),
    makeRecord('exp-1', 'expired'),
  ];

  const counts = computeDashboardTabCounts(records);
  assert.deepEqual(counts, { all: 4, drafts: 2, published: 2 });

  assert.deepEqual(
    filterDashboardRecords(records, 'all').map((r) => r.slug),
    ['draft-1', 'pub-1', 'draft-2', 'exp-1']
  );
  assert.deepEqual(
    filterDashboardRecords(records, 'drafts').map((r) => r.slug),
    ['draft-1', 'draft-2']
  );
  assert.deepEqual(
    filterDashboardRecords(records, 'published').map((r) => r.slug),
    ['pub-1', 'exp-1']
  );
});
