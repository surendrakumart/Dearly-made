import {
  POLAROID_LAYOUT_OPTIONS,
  normalizePolaroidLayoutStyle,
  type PolaroidLayoutStyle,
} from '../../utils/chaptersMedia';

interface PolaroidLayoutSelectorProps {
  value?: PolaroidLayoutStyle;
  onChange: (next: PolaroidLayoutStyle) => void;
  photoCount?: number;
  variant?: 'compact' | 'popover';
  testIdPrefix?: string;
}

function LayoutMiniIcon({ id }: { id: PolaroidLayoutStyle }) {
  if (id === 'memory_universe') {
    return (
      <svg viewBox="0 0 28 20" fill="none" className="h-4 w-5 shrink-0" aria-hidden="true">
        <ellipse
          cx="14"
          cy="10"
          rx="11"
          ry="4.2"
          transform="rotate(-18 14 10)"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeDasharray="2 1.8"
        />
        <path
          d="M14 5.5 L15.1 8.9 L18.5 10 L15.1 11.1 L14 14.5 L12.9 11.1 L9.5 10 L12.9 8.9 Z"
          fill="#E6B85C"
        />
        <circle cx="6" cy="13.5" r="1.2" fill="currentColor" opacity="0.7" />
        <circle cx="22" cy="6.5" r="1.2" fill="currentColor" opacity="0.7" />
      </svg>
    );
  }
  if (id === 'clothesline') {
    return (
      <svg viewBox="0 0 28 20" fill="none" className="h-4 w-5 shrink-0" aria-hidden="true">
        <path
          d="M1 4 Q14 9 27 4"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        <circle cx="6" cy="5.5" r="1.4" fill="#E6B85C" />
        <circle cx="22" cy="5.5" r="1.4" fill="#E6B85C" />
        <rect x="9.5" y="4.5" width="9" height="11" rx="1.2" stroke="currentColor" strokeWidth="1.2" fill="none" />
        <line x1="14" y1="3" x2="14" y2="6.2" stroke="#C99B53" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  if (id === 'gallery_wall') {
    return (
      <svg viewBox="0 0 28 20" fill="none" className="h-4 w-5 shrink-0" aria-hidden="true">
        <ellipse cx="8" cy="10" rx="5" ry="6.5" stroke="#C99B53" strokeWidth="1.4" />
        <path d="M16 16 V8.5 A4.5 4.5 0 0 1 25 8.5 V16 Z" stroke="currentColor" strokeWidth="1.3" />
      </svg>
    );
  }
  if (id === 'photo_booth_strip') {
    return (
      <svg viewBox="0 0 28 20" fill="none" className="h-4 w-5 shrink-0" aria-hidden="true">
        <rect x="9" y="1.5" width="10" height="17" rx="1.2" stroke="currentColor" strokeWidth="1.3" />
        <rect x="11.2" y="3.5" width="5.6" height="3.2" fill="currentColor" opacity="0.65" />
        <rect x="11.2" y="8.2" width="5.6" height="3.2" fill="currentColor" opacity="0.65" />
        <rect x="11.2" y="12.9" width="5.6" height="3.2" fill="currentColor" opacity="0.65" />
      </svg>
    );
  }
  if (id === 'scattered_wall') {
    return (
      <svg viewBox="0 0 28 20" fill="none" className="h-4 w-5 shrink-0" aria-hidden="true">
        <rect
          x="3.5"
          y="4"
          width="11"
          height="12"
          rx="1.2"
          transform="rotate(-11 9 10)"
          stroke="currentColor"
          strokeWidth="1.2"
        />
        <rect
          x="13"
          y="3.5"
          width="11"
          height="12"
          rx="1.2"
          transform="rotate(9 18.5 9.5)"
          fill="#FAF7F0"
          stroke="currentColor"
          strokeWidth="1.2"
        />
        <rect x="15.5" y="1.8" width="6" height="2" rx="0.5" fill="#C99B53" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 28 20" fill="none" className="h-4 w-5 shrink-0" aria-hidden="true">
      <rect
        x="7"
        y="3.5"
        width="13"
        height="14"
        rx="1.5"
        transform="rotate(-6 13.5 10.5)"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <rect x="10.5" y="1.5" width="7" height="2.4" rx="0.6" fill="#E68FA3" />
    </svg>
  );
}

export function PolaroidLayoutSelector({
  value,
  onChange,
  photoCount = 1,
  variant = 'compact',
  testIdPrefix = 'polaroid-layout',
}: PolaroidLayoutSelectorProps) {
  const activeStyle = normalizePolaroidLayoutStyle(value);

  return (
    <div
      role="radiogroup"
      aria-label="Photo display layout"
      className={
        variant === 'popover'
          ? 'grid grid-cols-2 gap-1.5'
          : 'inline-flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-hairline bg-ivory/92 p-1.5 shadow-xs sm:rounded-full'
      }
    >
      {POLAROID_LAYOUT_OPTIONS.map((option) => {
        const isUniverse = option.id === 'memory_universe';
        const disabled = isUniverse && photoCount <= 0;
        const active = activeStyle === option.id && !disabled;
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={active}
            aria-disabled={disabled}
            disabled={disabled}
            title={
              disabled
                ? 'Upload at least 1 photo to enable Memory Universe (3D Galaxy)'
                : option.description
            }
            data-testid={`${testIdPrefix}-${option.id}`}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => {
              if (!disabled) onChange(option.id);
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-full transition-colors whitespace-nowrap shrink-0 ${
              variant === 'popover'
                ? `min-h-[36px] border px-2.5 py-1.5 text-[11px] font-semibold ${
                    disabled
                      ? 'cursor-not-allowed border-hairline/70 bg-parchment/35 text-ink-subtle opacity-55'
                      : active
                        ? 'border-teal bg-teal text-ivory shadow-2xs'
                        : 'border-hairline bg-parchment/55 text-ink-muted hover:border-gold/80 hover:text-ink'
                  }`
                : `min-h-[34px] px-3 py-1 text-xs font-semibold ${
                    disabled
                      ? 'cursor-not-allowed text-ink-subtle opacity-45'
                      : active
                        ? 'bg-teal text-ivory shadow-2xs'
                        : 'text-ink-muted hover:bg-parchment/80 hover:text-ink'
                  }`
            }`}
          >
            <LayoutMiniIcon id={option.id} />
            <span>{option.shortLabel}</span>
          </button>
        );
      })}
    </div>
  );
}
