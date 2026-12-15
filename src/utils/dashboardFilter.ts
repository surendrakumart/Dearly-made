import type { UnifiedGiftRecord } from '../lib/giftStorage';

export type DashboardFilterTab = 'all' | 'drafts' | 'published';

export interface DashboardTabCounts {
  all: number;
  drafts: number;
  published: number;
}

export function isRecordPublished(record: UnifiedGiftRecord): boolean {
  return (
    record.lifecycleStatus === 'finalised' ||
    record.lifecycleStatus === 'expired'
  );
}

export function computeDashboardTabCounts(
  records: UnifiedGiftRecord[]
): DashboardTabCounts {
  let drafts = 0;
  let published = 0;
  for (const record of records) {
    if (isRecordPublished(record)) {
      published += 1;
    } else {
      drafts += 1;
    }
  }
  return {
    all: records.length,
    drafts,
    published,
  };
}

export function filterDashboardRecords(
  records: UnifiedGiftRecord[],
  tab: DashboardFilterTab
): UnifiedGiftRecord[] {
  if (tab === 'drafts') {
    return records.filter((record) => !isRecordPublished(record));
  }
  if (tab === 'published') {
    return records.filter((record) => isRecordPublished(record));
  }
  return records;
}
