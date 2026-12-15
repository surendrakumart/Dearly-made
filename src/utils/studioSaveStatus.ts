import type { GiftSaveErrorCode, GiftSaveSource } from '../lib/giftStorage';

export type StudioSaveState =
  | 'saving_locally'
  | 'saved_locally'
  | 'published_to_cloud'
  | 'save_failed';

export interface StudioSaveStatusMeta {
  state: StudioSaveState;
  label: string;
  shortLabel: string;
  canRetry: boolean;
  tone: 'neutral' | 'local' | 'cloud' | 'error';
}

export function resolveStudioSaveStatusMeta(
  state: StudioSaveState,
  errorDetail?: string | null
): StudioSaveStatusMeta & { title: string } {
  switch (state) {
    case 'saving_locally':
      return {
        state,
        label: 'Saving locally...',
        shortLabel: 'Saving...',
        canRetry: false,
        tone: 'neutral',
        title: 'Saving your latest draft changes in this browser',
      };
    case 'published_to_cloud':
      return {
        state,
        label: 'Published to cloud',
        shortLabel: 'Published',
        canRetry: false,
        tone: 'cloud',
        title: 'Sealed and published to your cloud keepsake link',
      };
    case 'save_failed':
      return {
        state,
        label: 'Save failed — Retry',
        shortLabel: 'Retry save',
        canRetry: true,
        tone: 'error',
        title:
          errorDetail ||
          'Could not save your keepsake right now. Click to retry.',
      };
    case 'saved_locally':
    default:
      return {
        state: 'saved_locally',
        label: 'Saved locally',
        shortLabel: 'Saved locally',
        canRetry: false,
        tone: 'local',
        title:
          'Draft saved privately in this browser. Finalise & share when ready to publish to cloud.',
      };
  }
}

/**
 * Maps a publish/cloud save result callback into the explicit Studio header save state.
 */
export function mapPublishResultToSaveState(
  source: GiftSaveSource,
  errorCode?: GiftSaveErrorCode
): StudioSaveState {
  if (source === 'cloud' && !errorCode) {
    return 'published_to_cloud';
  }
  if (errorCode === 'network_error') {
    return 'save_failed';
  }
  return 'saved_locally';
}
