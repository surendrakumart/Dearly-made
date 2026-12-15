import {
  getRecipientSummary,
  isGiftFinalised,
  isValidGiftProject,
  normalizeGiftProject,
  type GiftProject,
} from './giftProject';
import type { SelectableStudioItemId } from './studioPicker';

export const DRAFT_RECOVERY_SNAPSHOT_KEY = 'dearly_made_draft_recovery_v1';
export const DRAFT_RECOVERY_DISMISSED_SESSION_PREFIX =
  'dearly_made_recovery_dismissed_';

export interface DraftRecoverySnapshot {
  projectId: string;
  title: string;
  recipientName: string;
  savedAt: string;
  chapterCount: number;
  project: GiftProject;
  selectedItems?: SelectableStudioItemId[];
}

function getDefaultStorage(): Storage | null {
  return typeof window !== 'undefined' ? window.localStorage : null;
}

function getDefaultSessionStorage(): Storage | null {
  return typeof window !== 'undefined' ? window.sessionStorage : null;
}

/**
 * Snapshots the active editable Studio draft to `localStorage` with an ISO timestamp
 * so unexpected refreshes or crashes can offer one-tap Resume or Discard recovery.
 * Finalised gifts automatically clear any pending recovery snapshot.
 */
export function saveDraftRecoverySnapshot(
  project: GiftProject,
  selectedItems?: SelectableStudioItemId[],
  storage: Storage | null = getDefaultStorage(),
  nowIso: string = new Date().toISOString()
): DraftRecoverySnapshot | null {
  if (!storage) return null;

  if (isGiftFinalised(project)) {
    clearDraftRecoverySnapshot(storage);
    return null;
  }

  try {
    const normalized = normalizeGiftProject(project);
    const snapshot: DraftRecoverySnapshot = {
      projectId: normalized.id,
      title: normalized.title?.trim() || 'Untitled Keepsake',
      recipientName: getRecipientSummary(normalized),
      savedAt: nowIso,
      chapterCount: normalized.chapters.length,
      project: normalized,
      ...(selectedItems && selectedItems.length > 0 ? { selectedItems } : {}),
    };
    storage.setItem(DRAFT_RECOVERY_SNAPSHOT_KEY, JSON.stringify(snapshot));
    return snapshot;
  } catch {
    return null;
  }
}

export function loadDraftRecoverySnapshot(
  storage: Storage | null = getDefaultStorage()
): DraftRecoverySnapshot | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(DRAFT_RECOVERY_SNAPSHOT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DraftRecoverySnapshot> | null;
    if (!parsed || !isValidGiftProject(parsed.project)) {
      return null;
    }
    const normalized = normalizeGiftProject(parsed.project);
    if (isGiftFinalised(normalized)) {
      return null;
    }
    const savedAt =
      typeof parsed.savedAt === 'string' && Number.isFinite(Date.parse(parsed.savedAt))
        ? parsed.savedAt
        : normalized.updatedAt || new Date().toISOString();

    return {
      projectId: normalized.id,
      title:
        typeof parsed.title === 'string' && parsed.title.trim()
          ? parsed.title.trim()
          : normalized.title?.trim() || 'Untitled Keepsake',
      recipientName:
        typeof parsed.recipientName === 'string' && parsed.recipientName.trim()
          ? parsed.recipientName.trim()
          : getRecipientSummary(normalized),
      savedAt,
      chapterCount: normalized.chapters.length,
      project: normalized,
      ...(Array.isArray(parsed.selectedItems)
        ? { selectedItems: parsed.selectedItems as SelectableStudioItemId[] }
        : {}),
    };
  } catch {
    return null;
  }
}

export function clearDraftRecoverySnapshot(
  storage: Storage | null = getDefaultStorage()
): void {
  if (!storage) return;
  try {
    storage.removeItem(DRAFT_RECOVERY_SNAPSHOT_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function markDraftRecoveryHandledInSession(
  projectId: string,
  session: Storage | null = getDefaultSessionStorage()
): void {
  if (!session || !projectId) return;
  try {
    session.setItem(`${DRAFT_RECOVERY_DISMISSED_SESSION_PREFIX}${projectId}`, '1');
  } catch {
    // Ignore sessionStorage restrictions
  }
}

export function isDraftRecoveryHandledInSession(
  projectId: string,
  session: Storage | null = getDefaultSessionStorage()
): boolean {
  if (!session || !projectId) return false;
  try {
    return (
      session.getItem(`${DRAFT_RECOVERY_DISMISSED_SESSION_PREFIX}${projectId}`) ===
      '1'
    );
  } catch {
    return false;
  }
}

export function shouldPromptDraftRecovery(
  snapshot: DraftRecoverySnapshot | null,
  options?: {
    hasExplicitRouteIntent?: boolean;
    session?: Storage | null;
  }
): boolean {
  if (!snapshot) return false;
  if (isGiftFinalised(snapshot.project)) return false;
  if (options?.hasExplicitRouteIntent) return false;
  if (
    isDraftRecoveryHandledInSession(
      snapshot.projectId,
      options?.session !== undefined ? options.session : getDefaultSessionStorage()
    )
  ) {
    return false;
  }
  return true;
}

export function formatRecoverySavedAgo(
  savedAtIso: string,
  nowMs: number = Date.now()
): string {
  const savedMs = Date.parse(savedAtIso);
  if (!Number.isFinite(savedMs)) return 'Saved recently';
  const diffSec = Math.max(0, Math.floor((nowMs - savedMs) / 1000));
  if (diffSec < 60) return 'Saved just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `Saved ${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `Saved ${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Saved yesterday';
  return `Saved ${diffDays}d ago`;
}
