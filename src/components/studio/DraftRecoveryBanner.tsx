import { RotateCcw, Trash2, X } from 'lucide-react';
import {
  formatRecoverySavedAgo,
  type DraftRecoverySnapshot,
} from '../../utils/draftRecovery';

interface DraftRecoveryBannerProps {
  snapshot: DraftRecoverySnapshot;
  onResume: () => void;
  onDiscard: () => void;
  onDismiss: () => void;
}

export function DraftRecoveryBanner({
  snapshot,
  onResume,
  onDiscard,
  onDismiss,
}: DraftRecoveryBannerProps) {
  const savedAgo = formatRecoverySavedAgo(snapshot.savedAt);

  return (
    <div
      role="region"
      aria-label="Unsaved keepsake draft recovery"
      data-testid="draft-recovery-banner"
      className="mx-auto w-full max-w-5xl px-4 pt-3 sm:px-6"
    >
      <div className="flex flex-col gap-3 rounded-2xl border border-[#D8C39E] bg-[#FAF7F0] px-4 py-3 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink">
            You have an unsaved keepsake draft
          </p>
          <p className="mt-0.5 truncate text-xs text-ink-muted">
            <span className="font-medium text-ink">{snapshot.title}</span>
            <span aria-hidden="true"> &middot; </span>
            <span>{savedAgo}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="draft-recovery-resume-btn"
            onClick={onResume}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-teal px-4 py-2 text-xs font-semibold text-ivory shadow-2xs transition-colors hover:bg-teal-dark whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Resume</span>
          </button>

          <button
            type="button"
            data-testid="draft-recovery-discard-btn"
            onClick={onDiscard}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-hairline bg-ivory px-4 py-2 text-xs font-semibold text-ink-muted transition-colors hover:border-rose/70 hover:bg-rose-soft/35 hover:text-crimson whitespace-nowrap"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Discard</span>
          </button>

          <button
            type="button"
            data-testid="draft-recovery-dismiss-btn"
            onClick={onDismiss}
            aria-label="Dismiss unsaved draft banner"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-transparent text-ink-muted transition-colors hover:border-hairline hover:bg-parchment/70 hover:text-ink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
