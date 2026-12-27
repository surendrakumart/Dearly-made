import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Crown,
  Lock,
  Sparkles,
} from 'lucide-react';
import {
  OPENING_VARIANTS,
  type OpeningEffectId,
  type OpeningVariant,
} from '../../utils/giftProject';
import {
  GIFT_BACKGROUND_PRESETS,
  type GiftBackgroundPresetId,
} from '../../utils/giftBackgrounds';
import { OPENING_EFFECT_OPTIONS } from '../../utils/openingEffects';
import {
  STUDIO_PICKER_ITEMS,
  canOpenStudio,
  formatSelectedItemsLabel,
  type SelectableStudioItemId,
  type StudioItemId,
} from '../../utils/studioPicker';
import {
  PREMIUM_PASS_TAGLINE,
  PRICING_TIERS,
  getEffectiveCheckoutTier,
  getLowerTierSavingsNotice,
  getTierById,
  getTierUpgradeNotice,
  isTierLimitReached,
  type PricingTierId,
} from '../../utils/giftPricing';
import { BrandMark } from '../BrandMark';
import { HelpTopBarButton } from '../onboarding/HelpButtonAndPanel';

export interface PickerPresentationSettings {
  openingVariant: OpeningVariant;
  backgroundPreset: GiftBackgroundPresetId;
  openingEffect: OpeningEffectId;
}

interface GiftPickerStageProps {
  chosenTier: PricingTierId | null;
  onSelectTier: (tierId: PricingTierId | null) => void;
  onOpenChangePlan: () => void;
  selectedItems: SelectableStudioItemId[];
  presentation: PickerPresentationSettings;
  onToggleItem: (itemId: SelectableStudioItemId) => void;
  onChangePresentation: (patch: Partial<PickerPresentationSettings>) => void;
  onOpenStudio: () => void;
}

function PickerWatercolorIcon({ id }: { id: StudioItemId }) {
  switch (id) {
    case 'letter':
      return (
        <svg viewBox="0 0 88 72" fill="none" aria-hidden="true" className="h-12 w-14 sm:h-14 sm:w-16">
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
        <svg viewBox="0 0 88 72" fill="none" aria-hidden="true" className="h-12 w-14 sm:h-14 sm:w-16">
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

    case 'polaroids':
      return (
        <svg viewBox="0 0 88 72" fill="none" aria-hidden="true" className="h-12 w-14 sm:h-14 sm:w-16">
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
        <svg viewBox="0 0 88 72" fill="none" aria-hidden="true" className="h-12 w-14 sm:h-14 sm:w-16">
          <rect x="14" y="18" width="60" height="38" rx="7" fill="#FCEEF2" stroke="#D295A4" strokeWidth="1.3" />
          <rect x="21" y="24" width="46" height="22" rx="4" fill="#FFFDF8" stroke="#E5D7C2" strokeWidth="1" />
          <circle cx="33" cy="35" r="5" fill="#2B6F71" fillOpacity="0.8" />
          <circle cx="55" cy="35" r="5" fill="#2B6F71" fillOpacity="0.8" />
          <line x1="38" y1="35" x2="50" y2="35" stroke="#C99B53" strokeWidth="1.2" strokeDasharray="2.5 2.5" />
        </svg>
      );

    case 'drawing':
      return (
        <svg viewBox="0 0 88 72" fill="none" aria-hidden="true" className="h-12 w-14 sm:h-14 sm:w-16">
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
        <svg viewBox="0 0 88 72" fill="none" aria-hidden="true" className="h-12 w-14 sm:h-14 sm:w-16">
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
        <svg viewBox="0 0 88 72" fill="none" aria-hidden="true" className="h-12 w-14 sm:h-14 sm:w-16">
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
    default:
      return (
        <svg viewBox="0 0 88 72" fill="none" aria-hidden="true" className="h-12 w-14 sm:h-14 sm:w-16">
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
          <path d="M23 43C31 37 42 35 55 29" stroke="#FAF7F0" strokeWidth="6.5" strokeLinecap="round" />
          <path d="M35 37.5L47 33" stroke="#233329" strokeWidth="1.3" strokeLinecap="round" strokeOpacity="0.65" />
          <rect x="57" y="25" width="3" height="2" rx="0.5" transform="rotate(24 57 25)" fill="#FFF8E8" />
          <rect x="26" y="26" width="2.5" height="2" rx="0.5" transform="rotate(-18 26 26)" fill="#FFF8E8" />
        </svg>
      );
  }
}

export function GiftPickerStage({
  chosenTier,
  onSelectTier,
  onOpenChangePlan,
  selectedItems,
  presentation,
  onToggleItem,
  onChangePresentation,
  onOpenStudio,
}: GiftPickerStageProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const contentItems = STUDIO_PICKER_ITEMS.filter(
    (item) => item.selectable && item.isContent
  );
  const readyToOpen = canOpenStudio(selectedItems);
  const selectedContentOnly = selectedItems.filter((id) => id !== 'wrap' && id !== 'lock');
  const summaryLabel = formatSelectedItemsLabel(selectedContentOnly);
  const isLockEnabled = selectedItems.includes('lock');
  const chosenTierMeta = chosenTier ? getTierById(chosenTier) : null;
  const effectiveTier = getEffectiveCheckoutTier(chosenTier, selectedContentOnly.length);
  const limitReached = isTierLimitReached(chosenTier, selectedContentOnly.length);
  const limitNotice = getTierUpgradeNotice(chosenTier, selectedContentOnly.length);
  const lowerTierNotice = getLowerTierSavingsNotice(chosenTier, selectedContentOnly.length);

  if (!chosenTier) {
    return (
      <div
        data-testid="tier-selection-stage"
        className="craft-desk-dots flex min-h-screen flex-col"
      >
        <header className="sticky top-0 z-30 border-b border-hairline/85 bg-parchment/95 backdrop-blur-xs">
          <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3.5">
              <Link
                to="/"
                className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-ink-muted transition-colors hover:text-teal whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back</span>
              </Link>

              <span className="hidden h-4 w-px bg-hairline sm:inline-block" aria-hidden="true" />

              <Link
                to="/"
                className="hidden items-center gap-2 whitespace-nowrap shrink-0 sm:inline-flex"
              >
                <BrandMark className="h-6 w-8" />
                <span className="font-serif text-xl font-semibold tracking-tight text-ink">
                  Adorelet
                </span>
              </Link>
            </div>

            <HelpTopBarButton />
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-start px-4 pb-12 pt-10 sm:justify-center sm:px-6 sm:py-14 lg:px-8">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto max-w-2xl text-center"
          >
            <p className="font-hand text-2xl font-medium text-rose-deep sm:text-3xl">
              Step 1 · Choose your plan
            </p>
            <h1 className="mt-1 font-serif text-[clamp(2rem,4.5vw,3.1rem)] font-semibold leading-[1.08] tracking-tight text-ink text-balance">
              Pick how many keepsake pieces to include
            </h1>
            <p className="mt-2.5 text-sm text-ink-muted sm:text-base">
              Pay only when you wrap and create your shareable 90-day link. You can switch plans any time.
            </p>
          </motion.div>

          <div
            data-testid="tier-cards-grid"
            className="mt-8 grid grid-cols-1 gap-4 sm:mt-10 sm:grid-cols-3 sm:gap-5"
          >
            {PRICING_TIERS.map((tier) => {
              const recommended = tier.id === 'tier_20';
              return (
                <motion.button
                  key={tier.id}
                  type="button"
                  data-testid={`tier-card-${tier.id}`}
                  onClick={() => onSelectTier(tier.id)}
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
                  transition={{ duration: 0.14 }}
                  className={`card-paper relative flex flex-col justify-between rounded-3xl border-2 p-6 text-left shadow-[var(--shadow-card)] transition-all hover:border-teal hover:shadow-lg ${
                    recommended ? 'border-gold/85 bg-ivory' : 'border-hairline bg-ivory/95'
                  }`}
                >
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-serif text-4xl font-semibold text-ink tabular-nums">
                        {tier.priceLabel}
                      </span>
                      <span className="rounded-full bg-teal-soft/75 px-3 py-1 text-xs font-semibold text-teal-dark sm:text-sm">
                        {tier.itemRangeLabel}
                      </span>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-ink-muted sm:text-base">
                      {tier.description}
                    </p>
                  </div>

                  <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-teal">
                    <span>Choose {tier.priceLabel}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </motion.button>
              );
            })}
          </div>

          <p
            data-testid="tier-premium-tagline"
            className="mt-6 flex items-center justify-center gap-1.5 text-center text-sm font-medium text-ink-muted"
          >
            <Crown className="h-4 w-4 shrink-0 text-gold-deep" aria-hidden="true" />
            <span>{PREMIUM_PASS_TAGLINE}</span>
          </p>
        </main>
      </div>
    );
  }

  return (
    <div
      data-testid="gift-picker-stage"
      className="craft-desk-dots flex min-h-screen flex-col pb-[calc(7.5rem+env(safe-area-inset-bottom))]"
    >
      {/* Slim Mobile-First Top Bar */}
      <header className="sticky top-0 z-30 border-b border-hairline/85 bg-parchment/95 backdrop-blur-xs">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3.5">
            <Link
              to="/"
              className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-ink-muted transition-colors hover:text-teal whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back</span>
            </Link>

            <span className="hidden h-4 w-px bg-hairline sm:inline-block" aria-hidden="true" />

            <Link
              to="/"
              className="hidden items-center gap-2 whitespace-nowrap shrink-0 sm:inline-flex"
            >
              <BrandMark className="h-6 w-8" />
              <span className="font-serif text-xl font-semibold tracking-tight text-ink">
                Adorelet
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-2">
            {chosenTierMeta && (
              <button
                type="button"
                data-testid="picker-change-tier-btn"
                onClick={onOpenChangePlan}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-hairline bg-ivory px-3.5 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-teal/60 hover:text-teal whitespace-nowrap sm:text-sm"
              >
                <span>
                  {chosenTierMeta.priceLabel}
                  <span className="hidden sm:inline"> ({chosenTierMeta.itemRangeLabel})</span>
                </span>
                <span className="text-teal underline underline-offset-2">Change plan</span>
              </button>
            )}
            <HelpTopBarButton />
          </div>
        </div>
      </header>

      {/* Main Two-Group Mobile-First Picker */}
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 pb-10 pt-8 sm:px-6 sm:py-12 lg:px-8">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto max-w-2xl text-center"
        >
          <p className="font-hand text-2xl font-medium text-rose-deep">
            Set up your keepsake
          </p>
          <h1 className="mt-0.5 font-serif text-[clamp(1.9rem,4.2vw,3rem)] font-semibold leading-[1.08] tracking-tight text-ink text-balance">
            Choose what goes inside &amp; how it opens
          </h1>
        </motion.div>

        {/* GROUP 1: GIFT CONTENTS */}
        <section
          aria-labelledby="picker-contents-heading"
          data-testid="picker-contents-section"
          data-tour="studio-gift-type"
          className="mt-8 sm:mt-10"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2
                id="picker-contents-heading"
                className="font-serif text-2xl font-semibold text-ink sm:text-[1.65rem]"
              >
                1. Gift Contents
              </h2>
              <p className="mt-0.5 text-sm text-ink-muted">
                {chosenTierMeta?.maxItems
                  ? `Pick up to ${chosenTierMeta.maxItems} pieces on your ${chosenTierMeta.priceLabel} plan.`
                  : 'Pick as many pieces as you like—no limit on your ₹25 plan.'}
              </p>
            </div>
            <span
              data-testid="picker-item-counter"
              className="rounded-full border border-hairline bg-ivory px-3 py-1 text-sm font-semibold text-ink tabular-nums"
            >
              {chosenTierMeta?.maxItems
                ? `${selectedContentOnly.length}/${chosenTierMeta.maxItems} selected · `
                : `${selectedContentOnly.length} selected · `}
              {selectedContentOnly.length > 0 ? effectiveTier.priceLabel : chosenTierMeta?.priceLabel}
            </span>
          </div>

          {limitNotice && (
            <div
              role="status"
              data-testid="picker-tier-limit-notice"
              className="mt-4 flex flex-col items-start justify-between gap-2.5 rounded-2xl border border-gold/80 bg-gold-soft/55 px-4 py-3 text-sm font-medium text-ink sm:flex-row sm:items-center"
            >
              <span className="flex items-start gap-2.5">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-gold-deep" aria-hidden="true" />
                <span>{limitNotice}</span>
              </span>
              <button
                type="button"
                data-testid="picker-limit-change-plan-btn"
                onClick={onOpenChangePlan}
                className="inline-flex min-h-[34px] shrink-0 items-center rounded-full border border-[#8E6F3A]/50 bg-ivory px-3.5 py-1 text-xs font-semibold text-teal-dark transition-colors hover:border-teal hover:bg-teal hover:text-ivory whitespace-nowrap"
              >
                Change plan
              </button>
            </div>
          )}

          {!limitNotice && lowerTierNotice && (
            <div
              role="status"
              data-testid="picker-lower-tier-notice"
              className="mt-4 flex items-start gap-2.5 rounded-2xl border border-teal/35 bg-teal-soft/45 px-4 py-2.5 text-sm font-medium text-teal-dark"
            >
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-teal" aria-hidden="true" />
              <span>{lowerTierNotice}</span>
            </div>
          )}

          <div
            className="mt-5 grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5"
            data-testid="picker-cards-grid"
          >
            {contentItems.map((item) => {
              const selectableId = item.id as SelectableStudioItemId;
              const isSelected = selectedItems.includes(selectableId);
              const disabledByLimit = limitReached && !isSelected;

              return (
                <motion.button
                  key={item.id}
                  type="button"
                  disabled={disabledByLimit}
                  aria-pressed={isSelected}
                  data-testid={`picker-card-${item.id}`}
                  data-limit-disabled={disabledByLimit ? 'true' : 'false'}
                  onClick={() => {
                    if (!disabledByLimit) onToggleItem(selectableId);
                  }}
                  whileTap={prefersReducedMotion || disabledByLimit ? undefined : { scale: 0.985 }}
                  transition={{ duration: 0.14 }}
                  className={`relative flex min-h-[156px] flex-col items-center rounded-2xl border-2 px-3 pb-4 pt-5 text-center transition-all sm:min-h-[176px] sm:px-4 ${
                    isSelected
                      ? 'border-teal bg-teal-soft/45 shadow-[var(--shadow-card)]'
                      : disabledByLimit
                        ? 'cursor-not-allowed border-hairline/70 bg-parchment/55 opacity-45 grayscale-[35%]'
                        : 'card-paper border-hairline shadow-[var(--shadow-card)] hover:border-gold/80'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`absolute right-2.5 top-2.5 inline-flex h-6 w-6 items-center justify-center rounded-full border transition-colors ${
                      isSelected
                        ? 'border-teal bg-teal text-ivory'
                        : 'border-hairline bg-ivory text-transparent'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                  </span>

                  <PickerWatercolorIcon id={item.id} />

                  <h3 className="mt-2.5 font-serif text-lg font-semibold leading-tight text-ink sm:text-xl">
                    {item.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs leading-snug text-ink-muted sm:text-sm">
                    {disabledByLimit
                      ? `Plan limit reached (${chosenTierMeta?.maxItems}/${chosenTierMeta?.maxItems})`
                      : item.description}
                  </p>
                </motion.button>
              );
            })}
          </div>
        </section>

        {/* GROUP 2: PRESENTATION SETTINGS */}
        <section
          aria-labelledby="picker-presentation-heading"
          data-testid="picker-presentation-section"
          className="mt-12 border-t border-[#B0BFB1]/50 pt-10 sm:mt-14 sm:pt-12"
        >
          <div>
            <h2
              id="picker-presentation-heading"
              className="font-serif text-2xl font-semibold text-ink sm:text-[1.65rem]"
            >
              2. How It Opens
            </h2>
            <p className="mt-0.5 text-sm text-ink-muted">
              Choose the keepsake box, background, and opening effect—you can fine-tune everything later too.
            </p>
          </div>

          <div className="card-paper mt-5 divide-y divide-hairline/80 rounded-3xl border border-[#D8C39E]/85 shadow-[var(--shadow-card)]">
            {/* Opening Style */}
            <div className="p-5 sm:p-7">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-sm font-semibold text-ink">
                  Unwrapping Style
                </p>
                <span className="text-xs text-ink-subtle sm:text-sm">
                  Included with every gift
                </span>
              </div>
              <div
                role="radiogroup"
                aria-label="Unwrapping style"
                className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4"
              >
                {OPENING_VARIANTS.map((variant) => {
                  const active = presentation.openingVariant === variant.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      data-testid={`picker-vessel-${variant.id}`}
                      onClick={() =>
                        onChangePresentation({ openingVariant: variant.id })
                      }
                      className={`flex min-h-[52px] flex-col items-start justify-center rounded-xl border px-3 py-2 text-left transition-colors ${
                        active
                          ? 'border-teal bg-teal text-ivory shadow-xs'
                          : 'border-hairline bg-parchment/45 text-ink hover:border-gold/80 hover:bg-ivory'
                      }`}
                    >
                      <span className="text-sm font-semibold leading-tight">
                        {variant.shortLabel}
                      </span>
                      <span
                        className={`mt-0.5 line-clamp-1 text-xs ${
                          active ? 'text-ivory/85' : 'text-ink-muted'
                        }`}
                      >
                        {variant.gestureHint}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Full-Screen Background Preset */}
            <div className="p-5 sm:p-7">
              <p className="text-sm font-semibold text-ink">
                Background Theme
              </p>
              <div
                role="radiogroup"
                aria-label="Gift background theme"
                className="mt-3 flex flex-wrap gap-2"
              >
                {GIFT_BACKGROUND_PRESETS.map((preset) => {
                  const active = presentation.backgroundPreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      data-testid={`picker-bg-${preset.id}`}
                      onClick={() =>
                        onChangePresentation({ backgroundPreset: preset.id })
                      }
                      className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-all whitespace-nowrap ${
                        active
                          ? 'border-teal bg-teal text-ivory ring-2 ring-[#C4A468]/45 shadow-xs'
                          : 'border-hairline bg-ivory text-ink hover:border-gold/80'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="h-4 w-4 shrink-0 rounded-full border border-black/15"
                        style={preset.swatchStyle}
                      />
                      <span>{preset.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Curtain Intro + Optional Secret Lock */}
            <div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-[1fr_auto] sm:items-center sm:p-7">
              <div>
                <p className="text-sm font-semibold text-ink">
                  Opening Curtain Effect
                </p>
                <div
                  role="radiogroup"
                  aria-label="Curtain intro animation"
                  className="mt-2.5 flex flex-wrap gap-2"
                >
                  {OPENING_EFFECT_OPTIONS.map((effect) => {
                    const active = presentation.openingEffect === effect.id;
                    return (
                      <button
                        key={effect.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        data-testid={`picker-curtain-${effect.id}`}
                        onClick={() =>
                          onChangePresentation({ openingEffect: effect.id })
                        }
                        className={`inline-flex min-h-[44px] items-center rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-all whitespace-nowrap ${
                          active
                            ? 'border-teal bg-teal text-ivory shadow-xs'
                            : 'border-hairline bg-ivory text-ink hover:border-gold/80'
                        }`}
                      >
                        {effect.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-hairline/75 pt-3 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
                <button
                  type="button"
                  role="switch"
                  aria-checked={isLockEnabled}
                  data-testid="picker-card-lock"
                  onClick={() => onToggleItem('lock')}
                  className={`inline-flex min-h-[44px] w-full items-center justify-between gap-3 rounded-2xl border px-3.5 py-2 text-left transition-colors sm:w-auto ${
                    isLockEnabled
                      ? 'border-teal bg-teal-soft/55 text-teal-dark'
                      : 'border-hairline bg-parchment/45 text-ink hover:border-gold/80'
                  }`}
                >
                  <span className="flex items-center gap-2 text-sm font-semibold">
                    <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Secret Lock</span>
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      isLockEnabled
                        ? 'bg-teal text-ivory'
                        : 'bg-ivory text-ink-muted'
                    }`}
                  >
                    {isLockEnabled ? 'On' : 'Off'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Sticky Compact Bottom Action Bar */}
      <div className="fixed inset-x-0 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-40 flex justify-center px-3 pointer-events-none sm:bottom-5 sm:px-4">
        <div className="pointer-events-auto flex w-full max-w-xl items-center justify-between gap-3 rounded-full border border-hairline bg-ivory/98 py-2 pl-4 pr-2 shadow-xl sm:pl-5">
          <div className="min-w-0 text-left">
            <p className="truncate text-sm font-medium text-ink-muted">
              <span className="font-semibold text-ink">
                {selectedContentOnly.length > 0 ? `${effectiveTier.priceLabel} · ` : ''}
              </span>
              <span data-testid="picker-selected-summary">{summaryLabel}</span>
            </p>
            {!readyToOpen && (
              <p className="text-xs text-rose-deep">
                Pick at least one gift item above
              </p>
            )}
          </div>

          <button
            type="button"
            disabled={!readyToOpen}
            data-testid="picker-open-studio-btn"
            onClick={onOpenStudio}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-teal px-5 py-2.5 text-sm font-semibold text-ivory shadow-sm transition-all hover:bg-teal-dark active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0 sm:px-6"
          >
            <span>Open Studio</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
