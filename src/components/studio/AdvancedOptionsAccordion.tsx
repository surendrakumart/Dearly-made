import { useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

interface AdvancedOptionsAccordionProps {
  label?: string;
  summary?: string;
  defaultOpen?: boolean;
  testId?: string;
  className?: string;
  children: ReactNode;
}

/**
 * Calm Botanical Linen progressive-disclosure accordion (`Advanced options ▾`)
 * for tucking secondary chapter customization controls out of the primary flow
 * without removing any creative options.
 */
export function AdvancedOptionsAccordion({
  label = 'Advanced options',
  summary,
  defaultOpen = false,
  testId,
  className = '',
  children,
}: AdvancedOptionsAccordionProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div
      data-testid={testId}
      data-open={open ? 'true' : 'false'}
      className={`w-full rounded-2xl border border-[#D8C39E]/80 bg-[#FAF7F0] shadow-2xs ${className}`}
    >
      <button
        type="button"
        aria-expanded={open}
        data-testid={testId ? `${testId}-trigger` : undefined}
        onClick={() => setOpen((prev) => !prev)}
        className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-2xl px-4 py-2.5 text-left transition-colors hover:bg-parchment/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal"
      >
        <div className="flex min-w-0 items-center gap-2">
          <span className="text-xs font-semibold text-ink sm:text-sm whitespace-nowrap">
            {label}
          </span>
          {!open && summary && (
            <span className="truncate text-xs text-ink-subtle">
              &middot; {summary}
            </span>
          )}
        </div>
        <ChevronDown
          aria-hidden="true"
          className={`h-4 w-4 shrink-0 text-ink-muted transition-transform duration-150 ${
            open ? 'rotate-180 text-teal' : ''
          }`}
        />
      </button>

      {open && (
        <div className="border-t border-hairline/75 px-4 pb-4 pt-3.5">
          {children}
        </div>
      )}
    </div>
  );
}
