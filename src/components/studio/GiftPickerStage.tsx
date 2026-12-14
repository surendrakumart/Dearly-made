import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import {
  STUDIO_PICKER_ITEMS,
  canOpenStudio,
  formatSelectedItemsLabel,
  type SelectableStudioItemId,
  type StudioItemId,
} from '../../utils/studioPicker';
import { BrandMark } from '../BrandMark';

interface GiftPickerStageProps {
  selectedItems: SelectableStudioItemId[];
  onToggleItem: (itemId: SelectableStudioItemId) => void;
  onOpenStudio: () => void;
  hasExistingDraft: boolean;
  onResumeDraft: () => void;
}

function PickerWatercolorIcon({ id }: { id: StudioItemId }) {
  switch (id) {
    case 'letter':
      return (
        <svg viewBox="0 0 88 72" fill="none" aria-hidden="true" className="h-14 w-16 sm:h-16 sm:w-20">
          <ellipse cx="44" cy="40" rx="34" ry="22" fill="#FCEEF2" fillOpacity="0.85" />
          <rect x="14" y="18" width="60" height="40" rx="6" fill="#FFFDF8" stroke="#C99B53" strokeWidth="1.4" />
          <path d="M16 20L44 41L72 20" fill="#FAF2E2" stroke="#C99B53" strokeWidth="1.2" />
          <circle cx="44" cy="40" r="8" fill="#E68FA3" stroke="#B85C72" strokeWidth="1" />
          <path
            d="M44 43.6C44 43.6 39.8 40.9 39.8 38.2C39.8 36.9 40.8 35.9 42 35.9C42.9 35.9 43.6 36.4 44 37.1C44.4 36.4 45.1 35.9 46 35.9C47.2 35.9 48.2 36.9 48.2 38.2C48.2 40.9 44 43.6 44 43.6Z"
            fill="#FFFDF8"
          />
        </svg>
      );

    case 'bouquet':
      return (
        <svg viewBox="0 0 88 72" fill="none" aria-hidden="true" className="h-14 w-16 sm:h-16 sm:w-20">
          <ellipse cx="44" cy="30" rx="30" ry="20" fill="#E9F2EC" fillOpacity="0.95" />
          <path d="M44 44V16M36 40L26 22M52 40L62 22" stroke="#2E6F68" strokeWidth="1.6" strokeLinecap="round" />
          <ellipse cx="26" cy="28" rx="6" ry="3" transform="rotate(-32 26 28)" fill="#588E83" />
          <ellipse cx="62" cy="28" rx="6" ry="3" transform="rotate(32 62 28)" fill="#588E83" />
          <circle cx="44" cy="22" r="9.5" fill="#F4B8C5" />
          <circle cx="44" cy="22" r="5.5" fill="#FAD7E0" />
          <circle cx="32" cy="30" r="7.5" fill="#E68FA3" />
          <circle cx="56" cy="30" r="7.5" fill="#F2AEBE" />
          <circle cx="44" cy="33" r="7" fill="#FFFDF8" stroke="#F4B8C5" strokeWidth="1.2" />
          <path d="M24 38L44 65L64 38L54 34L44 40L34 34L24 38Z" fill="#F6EAD4" stroke="#C99B53" strokeWidth="1.2" />
          <path d="M36 50C39 47 42 48 44 51C46 48 49 47 52 50C49 53 46 53 44 51C42 53 39 53 36 50Z" fill="#E68FA3" />
        </svg>
      );

    case 'wrap':
      return (
        <svg viewBox="0 0 88 72" fill="none" aria-hidden="true" className="h-14 w-16 sm:h-16 sm:w-20">
          <ellipse cx="44" cy="40" rx="32" ry="21" fill="#F7EFE0" fillOpacity="0.9" />
          <path d="M44 22C39 11 27 11 26 19C26 24 35 25 44 23Z" fill="#2B6F71" />
          <path d="M44 22C49 11 61 11 62 19C62 24 53 25 44 23Z" fill="#2B6F71" />
          <circle cx="44" cy="22" r="3" fill="#C99B53" />
          <rect x="20" y="23" width="48" height="11" rx="3.5" fill="#F4B8C5" stroke="#C97388" strokeWidth="1.2" />
          <rect x="24" y="34" width="40" height="28" rx="4.5" fill="#FFFDF8" stroke="#C97388" strokeWidth="1.2" />
          <rect x="40" y="23" width="8" height="39" fill="#2B6F71" fillOpacity="0.88" />
          <rect x="24" y="45" width="40" height="5" fill="#E68FA3" fillOpacity="0.45" />
        </svg>
      );

    case 'lock':
      return (
        <svg viewBox="0 0 88 72" fill="none" aria-hidden="true" className="h-14 w-16 sm:h-16 sm:w-20">
          <ellipse cx="44" cy="40" rx="30" ry="21" fill="#FCEEF2" fillOpacity="0.9" />
          <path
            d="M32 32V23C32 16.4 37.4 11 44 11C50.6 11 56 16.4 56 23V32"
            stroke="#C99B53"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <rect x="24" y="30" width="40" height="31" rx="8" fill="#FFFDF8" stroke="#C99B53" strokeWidth="1.4" />
          <path
            d="M44 52.5C44 52.5 34.5 46.5 34.5 40.5C34.5 37.6 36.8 35.3 39.6 35.3C41.5 35.3 43.1 36.4 44 38C44.9 36.4 46.5 35.3 48.4 35.3C51.2 35.3 53.5 37.6 53.5 40.5C53.5 46.5 44 52.5 44 52.5Z"
            fill="#E68FA3"
          />
        </svg>
      );

    case 'polaroids':
      return (
        <svg viewBox="0 0 88 72" fill="none" aria-hidden="true" className="h-14 w-16 sm:h-16 sm:w-20">
          <g transform="rotate(-9 34 38)">
            <rect x="14" y="14" width="36" height="44" rx="3.5" fill="#FFFDF8" stroke="#DFD2BE" strokeWidth="1.2" />
            <rect x="18" y="18" width="28" height="27" rx="2" fill="#FCEEF2" />
          </g>
          <g transform="rotate(8 54 38)">
            <rect x="38" y="15" width="36" height="44" rx="3.5" fill="#FFFDF8" stroke="#DFD2BE" strokeWidth="1.2" />
            <rect x="42" y="19" width="28" height="27" rx="2" fill="#E9F2EC" />
            <circle cx="56" cy="32" r="5" fill="#E68FA3" fillOpacity="0.8" />
          </g>
        </svg>
      );

    case 'music':
      return (
        <svg viewBox="0 0 88 72" fill="none" aria-hidden="true" className="h-14 w-16 sm:h-16 sm:w-20">
          <rect x="14" y="18" width="60" height="38" rx="7" fill="#FCEEF2" stroke="#D295A4" strokeWidth="1.3" />
          <rect x="21" y="24" width="46" height="22" rx="4" fill="#FFFDF8" stroke="#E5D7C2" strokeWidth="1" />
          <circle cx="33" cy="35" r="5" fill="#2B6F71" fillOpacity="0.8" />
          <circle cx="55" cy="35" r="5" fill="#2B6F71" fillOpacity="0.8" />
          <line x1="38" y1="35" x2="50" y2="35" stroke="#C99B53" strokeWidth="1.2" strokeDasharray="2.5 2.5" />
        </svg>
      );

    case 'finale':
      return (
        <svg viewBox="0 0 88 72" fill="none" aria-hidden="true" className="h-14 w-16 sm:h-16 sm:w-20">
          <ellipse cx="44" cy="38" rx="33" ry="22" fill="#FCEEF2" fillOpacity="0.9" />
          <path
            d="M44 17L47.8 27.6L58.8 31L47.8 34.4L44 45L40.2 34.4L29.2 31L40.2 27.6L44 17Z"
            fill="#C99B53"
            fillOpacity="0.9"
          />
          <circle cx="24" cy="24" r="3" fill="#E68FA3" />
          <circle cx="65" cy="22" r="2.5" fill="#2B6F71" fillOpacity="0.7" />
          <circle cx="62" cy="48" r="3.5" fill="#E68FA3" fillOpacity="0.75" />
          <path
            d="M27 51C34 48 54 48 61 51"
            stroke="#C99B53"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeDasharray="2 3"
          />
        </svg>
      );

    case 'drawing':
      return (
        <svg viewBox="0 0 88 72" fill="none" aria-hidden="true" className="h-14 w-16 sm:h-16 sm:w-20">
          <rect x="20" y="15" width="48" height="44" rx="5" fill="#FFFDF8" stroke="#D6C4AA" strokeWidth="1.3" />
          {[28, 38, 48, 58].map((x) => (
            <path key={x} d={`M${x} 11C${x + 2} 11 ${x + 3} 17 ${x} 18`} stroke="#C99B53" strokeWidth="1.6" strokeLinecap="round" />
          ))}
          <path
            d="M44 48C44 48 33 41.3 33 34.7C33 31.3 35.6 28.8 38.7 28.8C40.8 28.8 42.6 30 44 31.8C45.4 30 47.2 28.8 49.3 28.8C52.4 28.8 55 31.3 55 34.7C55 41.3 44 48 44 48Z"
            fill="#FCEEF2"
            stroke="#E68FA3"
            strokeWidth="1.8"
          />
        </svg>
      );

    case 'balloons':
      return (
        <svg viewBox="0 0 88 72" fill="none" aria-hidden="true" className="h-14 w-16 sm:h-16 sm:w-20">
          <ellipse cx="44" cy="39" rx="32" ry="20" fill="#FCEEF2" fillOpacity="0.85" />
          <path d="M31 41C29 51 35 58 39 64" stroke="#B89B72" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M46 39C45 50 47 57 45 64" stroke="#B89B72" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M60 43C59 52 54 58 50 64" stroke="#B89B72" strokeWidth="1.2" strokeLinecap="round" />
          <ellipse cx="30" cy="26" rx="11" ry="13.5" fill="#E89BAE" fillOpacity="0.92" stroke="#C86E84" strokeWidth="1" />
          <ellipse cx="26.5" cy="21" rx="3" ry="5" transform="rotate(-18 26.5 21)" fill="#FFFDF8" fillOpacity="0.65" />
          <ellipse cx="59" cy="29" rx="10" ry="12.5" fill="#DFB670" fillOpacity="0.92" stroke="#BA8B40" strokeWidth="1" />
          <ellipse cx="55.8" cy="24" rx="2.7" ry="4.4" transform="rotate(-16 55.8 24)" fill="#FFFDF8" fillOpacity="0.62" />
          <ellipse cx="45" cy="22" rx="12" ry="14.5" fill="#F1D4CB" stroke="#C59A8F" strokeWidth="1.1" />
          <ellipse cx="41" cy="17" rx="3.3" ry="5.5" transform="rotate(-18 41 17)" fill="#FFFDF8" fillOpacity="0.72" />
        </svg>
      );

    case 'love_notes':
      return (
        <svg viewBox="0 0 88 72" fill="none" aria-hidden="true" className="h-14 w-16 sm:h-16 sm:w-20">
          <ellipse cx="44" cy="40" rx="32" ry="20" fill="#E9F2EC" fillOpacity="0.85" />
          <g transform="rotate(-8 34 38)">
            <rect x="16" y="19" width="32" height="39" rx="4" fill="#FAF2E2" stroke="#DFCFAF" strokeWidth="1.3" />
            <line x1="22" y1="31" x2="41" y2="31" stroke="#D1BFA0" strokeWidth="1.4" strokeLinecap="round" />
            <line x1="22" y1="38" x2="38" y2="38" stroke="#D1BFA0" strokeWidth="1.4" strokeLinecap="round" />
          </g>
          <g transform="rotate(6 52 38)">
            <rect x="37" y="16" width="34" height="41" rx="4.5" fill="#FFFDF8" stroke="#C99B53" strokeWidth="1.4" />
            <circle cx="54" cy="31" r="6" fill="#A63A50" />
            <path d="M54 33.4C54 33.4 51.3 31.6 51.3 29.8C51.3 29 51.9 28.4 52.7 28.4C53.3 28.4 53.7 28.7 54 29.2C54.3 28.7 54.7 28.4 55.3 28.4C56.1 28.4 56.7 29 56.7 29.8C56.7 31.6 54 33.4 54 33.4Z" fill="#FFFDF8" />
            <line x1="44" y1="45" x2="64" y2="45" stroke="#DFD2BE" strokeWidth="1.5" strokeLinecap="round" />
          </g>
        </svg>
      );

    case 'scratch_card':
      return (
        <svg viewBox="0 0 88 72" fill="none" aria-hidden="true" className="h-14 w-16 sm:h-16 sm:w-20">
          <defs>
            <linearGradient id="pickerFoilGrad" x1="16" y1="18" x2="72" y2="56" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#C3A97E" />
              <stop offset="45%" stopColor="#E7D7B9" />
              <stop offset="70%" stopColor="#D8C39E" />
              <stop offset="100%" stopColor="#BA9B6C" />
            </linearGradient>
          </defs>
          <ellipse cx="44" cy="40" rx="33" ry="20" fill="#F5ECDC" fillOpacity="0.9" />
          <rect x="13" y="16" width="62" height="42" rx="6" fill="#FAF7F0" stroke="#C3A97E" strokeWidth="1.4" />
          <rect x="18" y="21" width="52" height="32" rx="3.5" fill="url(#pickerFoilGrad)" />
          {/* Revealed diagonal scratch ribbon showing Botanical Linen paper underneath */}
          <path d="M23 43C31 37 42 35 55 29" stroke="#FAF7F0" strokeWidth="6.5" strokeLinecap="round" />
          <path d="M35 37.5L47 33" stroke="#233329" strokeWidth="1.3" strokeLinecap="round" strokeOpacity="0.65" />
          {/* Tiny shimmering foil flecks */}
          <rect x="57" y="25" width="3" height="2" rx="0.5" transform="rotate(24 57 25)" fill="#FFF8E8" />
          <rect x="26" y="26" width="2.5" height="2" rx="0.5" transform="rotate(-18 26 26)" fill="#FFF8E8" />
        </svg>
      );

    case 'open_when':
      return (
        <svg viewBox="0 0 88 72" fill="none" aria-hidden="true" className="h-14 w-16 sm:h-16 sm:w-20">
          <ellipse cx="44" cy="40" rx="34" ry="21" fill="#F5ECD9" fillOpacity="0.9" />
          <g transform="rotate(-10 34 40)">
            <rect x="13" y="18" width="46" height="31" rx="4" fill="#EFE4CE" stroke="#C4AA83" strokeWidth="1.2" />
            <path d="M14 20L36 35L58 20" stroke="#C4AA83" strokeWidth="1.1" />
          </g>
          <g transform="rotate(9 54 40)">
            <rect x="29" y="18" width="46" height="31" rx="4" fill="#F7EFE0" stroke="#C4AA83" strokeWidth="1.2" />
            <path d="M30 20L52 35L74 20" stroke="#C4AA83" strokeWidth="1.1" />
          </g>
          <rect x="20" y="23" width="48" height="33" rx="4.5" fill="#FFFDF8" stroke="#B99C72" strokeWidth="1.4" />
          <path d="M21 25L44 41L67 25" fill="#FAF2E2" stroke="#B99C72" strokeWidth="1.2" />
          <line x1="20" y1="39" x2="68" y2="39" stroke="#A63A50" strokeWidth="2.2" strokeOpacity="0.82" />
          <circle cx="44" cy="39" r="6" fill="#A63A50" />
          <circle cx="44" cy="39" r="2.2" fill="#F5DFA8" />
        </svg>
      );
  }
}

export function GiftPickerStage({
  selectedItems,
  onToggleItem,
  onOpenStudio,
  hasExistingDraft,
  onResumeDraft,
}: GiftPickerStageProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const readyToOpen = canOpenStudio(selectedItems);
  const summaryLabel = formatSelectedItemsLabel(selectedItems);

  return (
    <div
      data-testid="gift-picker-stage"
      className="craft-desk-dots flex min-h-screen flex-col pb-32"
    >
      {/* Slim Top Bar with Dearly Made logo and Back to Home */}
      <header className="sticky top-0 z-30 border-b border-hairline/85 bg-parchment/95">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <Link
              to="/"
              className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-ink-muted transition-colors hover:text-teal whitespace-nowrap shrink-0 sm:text-sm"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to Home</span>
            </Link>

            <span className="hidden h-4 w-px bg-hairline sm:inline-block" aria-hidden="true" />

            <Link
              to="/"
              className="hidden items-center gap-2 whitespace-nowrap shrink-0 sm:inline-flex"
            >
              <BrandMark className="h-6 w-8" />
              <span className="font-serif text-xl font-semibold tracking-tight text-ink">
                Dearly Made
              </span>
            </Link>
          </div>

          {hasExistingDraft && (
            <button
              type="button"
              onClick={onResumeDraft}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-hairline bg-ivory px-4 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-teal/60 hover:text-teal whitespace-nowrap shrink-0"
            >
              <span>Resume Saved Draft</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </header>

      {/* Main Picker Content */}
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto max-w-2xl text-center"
        >
          <p className="font-hand text-2xl font-medium text-rose-deep">
            Set up your craft table
          </p>
          <h1 className="mt-1 font-serif text-[clamp(2rem,4.4vw,3.2rem)] font-semibold leading-[1.08] tracking-tight text-ink">
            What would you like inside your gift?
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted sm:text-base">
            Pick just one or combine as many as you like.
          </p>
        </motion.div>

        {/* Responsive Card Grid: 4 across desktop (4 + 4 + 3 balanced rows), 3 tablet, 2 mobile */}
        <div
          className="mt-8 grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4"
          data-testid="picker-cards-grid"
        >
          {STUDIO_PICKER_ITEMS.map((item) => {
            if (!item.selectable) {
              return (
                <div
                  key={item.id}
                  aria-disabled="true"
                  data-testid={`picker-card-${item.id}`}
                  className="relative flex select-none flex-col items-center rounded-2xl border border-dashed border-hairline/95 bg-ivory/65 px-3.5 pb-5 pt-7 text-center opacity-68 sm:px-4"
                >
                  {/* Small "Coming Soon" ribbon badge */}
                  <span className="absolute right-2.5 top-2.5 rounded-full bg-gold-soft px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-gold-deep">
                    Coming Soon
                  </span>

                  <PickerWatercolorIcon id={item.id} />

                  <h2 className="mt-3 font-serif text-lg font-semibold text-ink/80 sm:text-xl">
                    {item.title}
                  </h2>
                  <p className="mt-1 text-xs leading-snug text-ink-subtle">
                    {item.description}
                  </p>
                </div>
              );
            }

            const selectableId = item.id as SelectableStudioItemId;
            const isSelected = selectedItems.includes(selectableId);

            return (
              <motion.button
                key={item.id}
                type="button"
                aria-pressed={isSelected}
                data-testid={`picker-card-${item.id}`}
                onClick={() => onToggleItem(selectableId)}
                whileHover={prefersReducedMotion ? undefined : { y: -3 }}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
                transition={{ duration: 0.16 }}
                className={`relative flex min-h-[186px] flex-col items-center rounded-2xl border-2 px-3.5 pb-5 pt-6 text-center transition-colors sm:min-h-[204px] sm:px-4 ${
                  isSelected
                    ? 'border-teal bg-teal-soft/45 shadow-[var(--shadow-card)]'
                    : 'card-paper border-hairline shadow-[var(--shadow-card)] hover:border-gold/80'
                }`}
              >
                {/* Top-right checkmark circle */}
                <span
                  aria-hidden="true"
                  className={`absolute right-3 top-3 inline-flex h-6 w-6 items-center justify-center rounded-full border transition-colors ${
                    isSelected
                      ? 'border-teal bg-teal text-ivory'
                      : 'border-hairline bg-ivory text-transparent'
                  }`}
                >
                  <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                </span>

                <PickerWatercolorIcon id={item.id} />

                <h2 className="mt-3 font-serif text-xl font-semibold text-ink sm:text-[1.35rem]">
                  {item.title}
                </h2>
                <p className="mt-1 text-xs leading-snug text-ink-muted">
                  {item.description}
                </p>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Bottom Floating Action Pill */}
      <div className="fixed inset-x-0 bottom-5 z-40 flex justify-center px-4 pointer-events-none">
        <div className="pointer-events-auto flex max-w-full items-center gap-3 rounded-full border border-hairline bg-ivory/98 py-2 pl-5 pr-2 shadow-xl sm:gap-5 sm:pl-6">
          <div className="min-w-0 text-left">
            <p className="truncate text-xs font-medium text-ink-muted sm:text-sm">
              <span className="font-semibold text-ink">Selected:</span>{' '}
              <span data-testid="picker-selected-summary">{summaryLabel}</span>
            </p>
            {!readyToOpen && (
              <p className="text-[11px] text-rose-deep">
                Choose at least one gift chapter to begin
              </p>
            )}
          </div>

          <button
            type="button"
            disabled={!readyToOpen}
            onClick={onOpenStudio}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-teal px-5 py-2.5 text-xs font-semibold text-ivory shadow-sm transition-all hover:bg-teal-dark active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0 sm:px-6 sm:text-sm"
          >
            <span>Open Studio</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
