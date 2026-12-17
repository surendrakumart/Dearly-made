import { useEffect, useId, useRef, useState } from 'react';
import { HelpCircle, Sparkles, X } from 'lucide-react';
import { CONTEXTUAL_HINTS } from './tourConfig';
import { useOnboarding } from './OnboardingContext';

type HintKey = keyof typeof CONTEXTUAL_HINTS;

export function ContextualHintBanner({
  hintId,
  className = '',
}: {
  hintId: HintKey;
  className?: string;
}) {
  const { excluded, isHintDismissed, dismissHint } = useOnboarding();
  if (excluded || isHintDismissed(hintId)) return null;

  const meta = CONTEXTUAL_HINTS[hintId];
  return (
    <div
      role="note"
      data-testid={`contextual-hint-banner-${hintId}`}
      className={`flex items-start justify-between gap-3 rounded-2xl border border-[#D8C39E]/90 bg-[#FAF7F0]/95 px-4 py-2.5 text-xs text-ink shadow-2xs ${className}`}
    >
      <div className="flex items-start gap-2.5">
        <Sparkles
          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2B6F71]"
          aria-hidden="true"
        />
        <p className="leading-relaxed text-ink-muted">
          <strong className="font-semibold text-ink">{meta.title}: </strong>
          {meta.body}
        </p>
      </div>
      <button
        type="button"
        onClick={() => dismissHint(hintId)}
        aria-label={`Dismiss tip: ${meta.title}`}
        data-testid={`contextual-hint-dismiss-${hintId}`}
        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-ink-subtle transition-colors hover:bg-parchment hover:text-ink"
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}

export function ContextualHintPopoverButton({
  hintId,
  className = '',
}: {
  hintId: HintKey;
  className?: string;
}) {
  const { excluded } = useOnboarding();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const popoverId = useId();
  const meta = CONTEXTUAL_HINTS[hintId];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (excluded) return null;

  return (
    <div ref={rootRef} className={`relative inline-flex items-center ${className}`}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={popoverId}
        aria-label={`Tip: ${meta.title}`}
        data-testid={`hint-trigger-${hintId}`}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-[#D8C39E] bg-[#FAF7F0] text-[#2B6F71] transition-colors hover:border-[#2B6F71] hover:bg-ivory"
      >
        <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      {open && (
        <div
          id={popoverId}
          role="dialog"
          aria-label={meta.title}
          data-testid={`hint-popover-${hintId}`}
          className="absolute left-0 top-8 z-[75] w-64 rounded-2xl border border-[#D8C39E] bg-[#FAF7F0] p-3 text-left text-xs shadow-xl sm:w-72"
        >
          <div className="flex items-start justify-between gap-2">
            <p className="font-semibold text-ink">{meta.title}</p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close tip"
              className="inline-flex h-5 w-5 items-center justify-center rounded-full text-ink-muted hover:bg-parchment hover:text-ink"
            >
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
          <p className="mt-1 leading-relaxed text-ink-muted">{meta.body}</p>
        </div>
      )}
    </div>
  );
}
