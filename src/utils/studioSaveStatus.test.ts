import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mapPublishResultToSaveState,
  resolveStudioSaveStatusMeta,
} from './studioSaveStatus';

test('resolveStudioSaveStatusMeta returns explicit labels and tones for all 4 states', () => {
  const saving = resolveStudioSaveStatusMeta('saving_locally');
  assert.equal(saving.label, 'Saving locally...');
  assert.equal(saving.canRetry, false);
  assert.equal(saving.tone, 'neutral');

  const saved = resolveStudioSaveStatusMeta('saved_locally');
  assert.equal(saved.label, 'Saved locally');
  assert.equal(saved.canRetry, false);
  assert.equal(saved.tone, 'local');

  const published = resolveStudioSaveStatusMeta('published_to_cloud');
  assert.equal(published.label, 'Published to cloud');
  assert.equal(published.canRetry, false);
  assert.equal(published.tone, 'cloud');

  const failed = resolveStudioSaveStatusMeta('save_failed', 'Quota exceeded');
  assert.equal(failed.label, 'Save failed — Retry');
  assert.equal(failed.canRetry, true);
  assert.equal(failed.tone, 'error');
  assert.equal(failed.title, 'Quota exceeded');
});

test('mapPublishResultToSaveState maps cloud publish, network failure, and local fallback cleanly', () => {
  assert.equal(mapPublishResultToSaveState('cloud'), 'published_to_cloud');
  assert.equal(
    mapPublishResultToSaveState('local', 'network_error'),
    'save_failed'
  );
  assert.equal(
    mapPublishResultToSaveState('local', 'rls_auth_required'),
    'saved_locally'
  );
  assert.equal(mapPublishResultToSaveState('local'), 'saved_locally');
});
