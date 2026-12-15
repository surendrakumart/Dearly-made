import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearDraftRecoverySnapshot,
  formatRecoverySavedAgo,
  isDraftRecoveryHandledInSession,
  loadDraftRecoverySnapshot,
  markDraftRecoveryHandledInSession,
  saveDraftRecoverySnapshot,
  shouldPromptDraftRecovery,
} from './draftRecovery';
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

test('saveDraftRecoverySnapshot persists local draft with timestamp and clears on finalised gifts', () => {
  const local = createMemoryStorage();
  const draft = {
    ...createProjectFromScratch(),
    title: 'Midnight Postcard',
    status: 'draft' as const,
  };

  const saved = saveDraftRecoverySnapshot(
    draft,
    ['letter', 'bouquet'],
    local,
    '2026-12-15T10:00:00.000Z'
  );
  assert.ok(saved);
  assert.equal(saved.savedAt, '2026-12-15T10:00:00.000Z');
  assert.deepEqual(saved.selectedItems, ['letter', 'bouquet']);

  const loaded = loadDraftRecoverySnapshot(local);
  assert.ok(loaded);
  assert.equal(loaded.projectId, draft.id);
  assert.equal(loaded.title, 'Midnight Postcard');

  // Finalising clears any active recovery snapshot
  const finalised = { ...draft, status: 'finalised' as const };
  const afterFinalise = saveDraftRecoverySnapshot(finalised, ['letter'], local);
  assert.equal(afterFinalise, null);
  assert.equal(loadDraftRecoverySnapshot(local), null);
});

test('shouldPromptDraftRecovery respects session handling, explicit route intent, and clear', () => {
  const local = createMemoryStorage();
  const session = createMemoryStorage();
  const draft = {
    ...createProjectFromScratch(),
    title: 'Unsaved Draft',
    status: 'draft' as const,
  };

  const snapshot = saveDraftRecoverySnapshot(draft, ['letter'], local);
  assert.ok(snapshot);

  assert.equal(
    shouldPromptDraftRecovery(snapshot, {
      session,
      hasExplicitRouteIntent: false,
    }),
    true
  );

  assert.equal(
    shouldPromptDraftRecovery(snapshot, {
      session,
      hasExplicitRouteIntent: true,
    }),
    false
  );

  markDraftRecoveryHandledInSession(draft.id, session);
  assert.equal(isDraftRecoveryHandledInSession(draft.id, session), true);
  assert.equal(
    shouldPromptDraftRecovery(snapshot, {
      session,
      hasExplicitRouteIntent: false,
    }),
    false
  );

  clearDraftRecoverySnapshot(local);
  assert.equal(loadDraftRecoverySnapshot(local), null);
});

test('formatRecoverySavedAgo produces clean human-readable relative labels', () => {
  const nowMs = Date.parse('2026-12-15T12:00:00.000Z');
  assert.equal(
    formatRecoverySavedAgo('2026-12-15T11:59:45.000Z', nowMs),
    'Saved just now'
  );
  assert.equal(
    formatRecoverySavedAgo('2026-12-15T11:48:00.000Z', nowMs),
    'Saved 12m ago'
  );
  assert.equal(
    formatRecoverySavedAgo('2026-12-15T09:00:00.000Z', nowMs),
    'Saved 3h ago'
  );
});
