import { useEffect, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Flower2,
  Heart,
  Layers,
  Mail,
  Music2,
  Pencil,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  StickyNote,
  X,
} from 'lucide-react';
import {
  INK_COLORS,
  LETTER_BACKGROUNDS,
  LETTER_FONTS,
  PAPER_STYLES,
  TEXT_SIZES,
  resolveLetterMode,
  type LetterChapterData,
  type PaperStyleId,
} from '../../utils/giftProject';
import { normalizeOpenWhenData } from '../../utils/openWhen';
import {
  STUDIO_PICKER_ITEMS,
  canOpenStudio,
  countSelectedContentItems,
  getContentDockTabs,
  type DockCanvasTab,
  type SelectableStudioItemId,
} from '../../utils/studioPicker';
import {
  getTierById,
  isTierLimitReached,
  type PricingTierId,
} from '../../utils/giftPricing';
import { AdvancedOptionsAccordion } from './AdvancedOptionsAccordion';

export type OpenPopoverId = 'letter' | 'add' | null;

interface FloatingStudioDockProps {
  chosenTier: PricingTierId;
  selectedItems: SelectableStudioItemId[];
  activeCanvasTab: DockCanvasTab;
  openPopover: OpenPopoverId;
  activeLetterData: LetterChapterData | null;
  onSelectDockTab: (tab: DockCanvasTab) => void;
  onToggleLetterPopover: () => void;
  onToggleAddPopover: () => void;
  onClosePopover: () => void;
  onUpdateLetter: (patch: Partial<LetterChapterData>) => void;
  onReplayTypewriter: () => void;
  onToggleStudioItem: (itemId: SelectableStudioItemId) => void;
  onOpenChangePlan: () => void;
  onReopenPicker: () => void;
  onGoToWrapStage: () => void;
}

const PAPER_SWATCH_CLASS: Record<PaperStyleId, string> = {
  'classic-cream': 'paper-classic-cream',
  'torn-vintage': 'paper-torn-vintage',
  'burnt-edge': 'paper-burnt-edge',
  'rose-gold': 'paper-rose-gold',
  'watercolor-wash': 'paper-watercolor-wash',
  midnight: 'paper-midnight',
  'kraft-card': 'paper-kraft-card',
};

const TEXT_SIZE_SHORT: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'S',
  md: 'M',
  lg: 'L',
};

const DOCK_META: Record<
  DockCanvasTab,
  { label: string; shortLabel?: string; icon: typeof Mail }
> = {
  letter: { label: 'Letter', icon: Mail },
  bouquet: { label: 'Bouquet', icon: Flower2 },
  polaroids: { label: 'Photos', icon: Camera },
  music: { label: 'Music', icon: Music2 },
  drawing: { label: 'Doodles', icon: Pencil },
  balloons: { label: 'Balloons', icon: Heart },
  love_notes: { label: 'Little Notes', shortLabel: 'Notes', icon: StickyNote },
  scratch_card: { label: 'Scratch Card', shortLabel: 'Scratch', icon: Layers },
};

export function FloatingStudioDock({
  chosenTier,
  selectedItems,
  activeCanvasTab,
  openPopover,
  activeLetterData,
  onSelectDockTab,
  onToggleLetterPopover,
  onToggleAddPopover,
  onClosePopover,
  onUpdateLetter,
  onReplayTypewriter,
  onToggleStudioItem,
  onOpenChangePlan,
  onReopenPicker,
  onGoToWrapStage,
}: FloatingStudioDockProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const dockRootRef = useRef<HTMLDivElement | null>(null);

  // Close popover cleanly when clicking outside or pressing Escape
  useEffect(() => {
    if (!openPopover) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (
        dockRootRef.current &&
        !dockRootRef.current.contains(event.target as Node)
      ) {
        onClosePopover();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClosePopover();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [openPopover, onClosePopover]);

  const handlePaperStyleSelect = (paperId: PaperStyleId) => {
    if (!activeLetterData) return;
    const option = PAPER_STYLES.find((p) => p.id === paperId);
    const nextPatch: Partial<LetterChapterData> = { paperStyle: paperId };

    if (
      paperId === 'midnight' &&
      activeLetterData.inkColor !== 'ivory' &&
      activeLetterData.inkColor !== 'warm-gold'
    ) {
      nextPatch.inkColor = option?.recommendedInk ?? 'ivory';
    } else if (
      paperId !== 'midnight' &&
      (activeLetterData.inkColor === 'ivory' || activeLetterData.inkColor === 'warm-gold')
    ) {
      nextPatch.inkColor = option?.recommendedInk ?? 'espresso';
    }

    onUpdateLetter(nextPatch);
  };

  // Stage 2 bottom dock contains Back / Item Indicator / Next + '+ Add'
  const visibleDockTabs = getContentDockTabs(selectedItems);
  const currentTabIndex = Math.max(0, visibleDockTabs.indexOf(activeCanvasTab));
  const activeMeta = DOCK_META[visibleDockTabs[currentTabIndex] ?? activeCanvasTab];
  const ActiveIcon = activeMeta.icon;
  const hasPrevTab = currentTabIndex > 0;
  const hasNextTab = currentTabIndex < visibleDockTabs.length - 1;

  const popoverAriaLabel =
    openPopover === 'add'
      ? 'Add or remove gift content'
      : openPopover === 'letter'
        ? 'Letter style settings'
        : 'Studio settings';

  return (
    <div
      ref={dockRootRef}
      className="fixed inset-x-0 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-40 flex flex-col items-center px-3 pointer-events-none sm:bottom-5 sm:px-4"
    >
      {/* Compact Floating Popover for Letter Style or Add/Remove Items */}
      <AnimatePresence>
        {openPopover && (
          <motion.div
            key={openPopover}
            role="dialog"
            aria-label={popoverAriaLabel}
            data-testid={`studio-popover-${openPopover}`}
            initial={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 0, y: 10, scale: 0.98 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 8, scale: 0.98 }
            }
            transition={{ duration: prefersReducedMotion ? 0 : 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto mb-3 max-h-[calc(100dvh-11rem)] w-full max-w-lg overflow-y-auto rounded-3xl border border-hairline bg-ivory p-4 shadow-2xl sm:max-h-[66vh] sm:p-5"
          >

            {/* LETTER POPOVER */}
            {openPopover === 'letter' && activeLetterData && (() => {
              const currentMode = resolveLetterMode(activeLetterData);
              return (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-serif text-lg font-semibold text-ink">
                    Letter Style
                  </p>
                  <button
                    type="button"
                    onClick={onClosePopover}
                    aria-label="Close Letter style popover"
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-muted hover:bg-parchment hover:text-ink"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                {/* Letter Mode Switcher inside Letter Settings */}
                <div>
                  <p className="mb-1.5 text-[11px] font-semibold text-ink-subtle">
                    Letter Mode
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      data-testid="dock-letter-mode-classic"
                      aria-pressed={currentMode === 'classic'}
                      onClick={() =>
                        onUpdateLetter({
                          letterMode: 'classic',
                          ruledPaperTypewriter: false,
                        })
                      }
                      className={`min-h-[34px] rounded-xl border px-2.5 py-1 text-xs font-semibold transition-colors ${
                        currentMode === 'classic'
                          ? 'border-teal bg-teal text-ivory'
                          : 'border-hairline bg-parchment/50 text-ink hover:border-gold/80'
                      }`}
                    >
                      Classic
                    </button>
                    <button
                      type="button"
                      data-testid="dock-letter-mode-typewriter"
                      aria-pressed={currentMode === 'typewriter'}
                      onClick={() => {
                        onUpdateLetter({
                          letterMode: 'typewriter',
                          ruledPaperTypewriter: true,
                          typewriter: true,
                        });
                        onReplayTypewriter();
                      }}
                      className={`min-h-[34px] rounded-xl border px-2.5 py-1 text-xs font-semibold transition-colors ${
                        currentMode === 'typewriter'
                          ? 'border-teal bg-teal text-ivory'
                          : 'border-hairline bg-parchment/50 text-ink hover:border-gold/80'
                      }`}
                    >
                      Typewriter
                    </button>
                    <button
                      type="button"
                      data-testid="dock-letter-mode-open-when"
                      aria-pressed={currentMode === 'open_when'}
                      onClick={() =>
                        onUpdateLetter({
                          letterMode: 'open_when',
                          ruledPaperTypewriter: false,
                          openWhen: normalizeOpenWhenData(activeLetterData.openWhen),
                        })
                      }
                      className={`min-h-[34px] rounded-xl border px-2.5 py-1 text-xs font-semibold transition-colors ${
                        currentMode === 'open_when'
                          ? 'border-teal bg-teal text-ivory'
                          : 'border-hairline bg-parchment/50 text-ink hover:border-gold/80'
                      }`}
                    >
                      Open When…
                    </button>
                  </div>
                </div>

                {currentMode === 'open_when' ? (
                  <p className="rounded-2xl border border-hairline bg-parchment/55 px-3.5 py-2.5 text-xs leading-relaxed text-ink-muted">
                    Use the envelope tabs right on the canvas to edit labels, companion moods, heartfelt letters, and optional Polaroid photos.
                  </p>
                ) : (
                  <>
                {/* 7 CSS Paper Styles Visual Mini Swatches */}
                <div>
                  <p className="mb-2 text-[11px] font-semibold text-ink-subtle">
                    Paper Texture
                  </p>
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                    {PAPER_STYLES.map((paper) => {
                      const active = activeLetterData.paperStyle === paper.id;
                      return (
                        <button
                          key={paper.id}
                          type="button"
                          aria-pressed={active}
                          aria-label={`Paper style: ${paper.label}`}
                          onClick={() => handlePaperStyleSelect(paper.id)}
                          className={`group flex flex-col items-center gap-1 rounded-xl p-1 transition-all ${
                            active
                              ? 'bg-teal-soft/70 ring-2 ring-teal'
                              : 'hover:bg-parchment'
                          }`}
                        >
                          <span
                            className={`h-9 w-full rounded-lg border border-hairline/70 ${PAPER_SWATCH_CLASS[paper.id]}`}
                            aria-hidden="true"
                          />
                          <span className="max-w-full truncate text-[10px] font-medium text-ink">
                            {paper.label.split(' ')[0]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Font Pills */}
                <div>
                  <p className="mb-1.5 text-[11px] font-semibold text-ink-subtle">
                    Font
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {LETTER_FONTS.map((font) => {
                      const active = activeLetterData.font === font.id;
                      const previewFont =
                        font.id === 'caveat'
                          ? 'font-hand text-base'
                          : font.id === 'cormorant'
                            ? 'font-serif text-sm'
                            : 'font-sans text-xs';
                      return (
                        <button
                          key={font.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => onUpdateLetter({ font: font.id })}
                          className={`min-h-[36px] rounded-full border px-3.5 py-1 font-semibold transition-colors whitespace-nowrap ${previewFont} ${
                            active
                              ? 'border-teal bg-teal text-ivory'
                              : 'border-hairline bg-parchment/50 text-ink hover:border-gold/80'
                          }`}
                        >
                          {font.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Progressive disclosure for secondary typography, ambience & typewriter controls */}
                <AdvancedOptionsAccordion
                  testId="letter-popover-advanced-options"
                  label="Advanced options"
                  summary={`Ink, size ${TEXT_SIZE_SHORT[activeLetterData.textSize]}, ambience`}
                >
                  <div className="space-y-4">
                    {/* Ink Color Dots + Text Size S/M/L */}
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="mb-1.5 text-[11px] font-semibold text-ink-subtle">
                          Ink Color
                        </p>
                        <div className="flex items-center gap-2">
                          {INK_COLORS.map((ink) => {
                            const active = activeLetterData.inkColor === ink.id;
                            return (
                              <button
                                key={ink.id}
                                type="button"
                                aria-pressed={active}
                                aria-label={`Ink color: ${ink.label}`}
                                onClick={() => onUpdateLetter({ inkColor: ink.id })}
                                className={`flex h-8 w-8 items-center justify-center rounded-full border transition-transform ${
                                  active
                                    ? 'scale-110 border-teal ring-2 ring-teal/40'
                                    : 'border-hairline hover:scale-105'
                                }`}
                              >
                                <span
                                  className="h-5 w-5 rounded-full border border-ink/15"
                                  style={{ backgroundColor: ink.hex }}
                                  aria-hidden="true"
                                />
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <p className="mb-1.5 text-[11px] font-semibold text-ink-subtle">
                          Size
                        </p>
                        <div className="inline-flex items-center gap-1 rounded-full border border-hairline bg-parchment/60 p-1">
                          {TEXT_SIZES.map((sz) => {
                            const active = activeLetterData.textSize === sz.id;
                            return (
                              <button
                                key={sz.id}
                                type="button"
                                aria-pressed={active}
                                aria-label={`Text size: ${sz.label}`}
                                onClick={() => onUpdateLetter({ textSize: sz.id })}
                                className={`h-7 min-w-[32px] rounded-full px-2.5 text-xs font-semibold transition-colors ${
                                  active
                                    ? 'bg-teal text-ivory'
                                    : 'text-ink-muted hover:text-ink'
                                }`}
                              >
                                {TEXT_SIZE_SHORT[sz.id]}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Background + Typewriter toggle & Replay */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline/75 pt-3">
                      <div className="flex items-center gap-1.5">
                        {LETTER_BACKGROUNDS.map((bg) => {
                          const active = activeLetterData.background === bg.id;
                          const shortLabel =
                            bg.id === 'petals' ? 'Petals' : bg.label;
                          return (
                            <button
                              key={bg.id}
                              type="button"
                              aria-pressed={active}
                              onClick={() => onUpdateLetter({ background: bg.id })}
                              className={`min-h-[34px] rounded-full border px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                                active
                                  ? 'border-teal bg-teal text-ivory'
                                  : 'border-hairline bg-ivory text-ink-muted hover:text-ink'
                              }`}
                            >
                              {shortLabel}
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={activeLetterData.typewriter}
                          onClick={() => {
                            const nextVal = !activeLetterData.typewriter;
                            onUpdateLetter({ typewriter: nextVal });
                            if (nextVal) {
                              onReplayTypewriter();
                            }
                          }}
                          className={`inline-flex min-h-[34px] items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                            activeLetterData.typewriter
                              ? 'border-teal bg-teal-soft text-teal-dark'
                              : 'border-hairline bg-ivory text-ink-muted hover:text-ink'
                          }`}
                        >
                          <span>Typewriter</span>
                          <span
                            className={`inline-block h-2.5 w-2.5 rounded-full ${
                              activeLetterData.typewriter ? 'bg-teal' : 'bg-hairline'
                            }`}
                            aria-hidden="true"
                          />
                        </button>

                        {activeLetterData.typewriter && (
                          <button
                            type="button"
                            onClick={onReplayTypewriter}
                            aria-label="Replay typewriter animation"
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-hairline bg-ivory px-3 py-1 text-xs font-semibold text-ink hover:border-gold/80 whitespace-nowrap"
                          >
                            <RotateCcw className="h-3 w-3 text-teal" aria-hidden="true" />
                            <span>Replay</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </AdvancedOptionsAccordion>
                  </>
                )}
              </div>
              );
            })()}

            {/* '+' ADD OR REMOVE CONTENT ITEMS POPOVER */}
            {openPopover === 'add' && (() => {
              const tierMeta = getTierById(chosenTier);
              const selectedContentCount = countSelectedContentItems(selectedItems);
              const limitReached = isTierLimitReached(chosenTier, selectedContentCount);
              return (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-serif text-lg font-semibold text-ink">
                      Add or Remove Items
                    </p>
                    <p className="text-xs text-ink-muted tabular-nums">
                      Plan: {tierMeta.priceLabel} (
                      {tierMeta.maxItems
                        ? `${selectedContentCount}/${tierMeta.maxItems} used`
                        : `${selectedContentCount} selected · no limit`}
                      )
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onClosePopover}
                    aria-label="Close Add or Remove Items popover"
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-muted hover:bg-parchment hover:text-ink"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                {limitReached && (
                  <div
                    role="status"
                    data-testid="dock-add-limit-notice"
                    className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-gold/80 bg-gold-soft/55 px-3.5 py-2.5 text-xs font-medium text-ink"
                  >
                    <span>
                      {tierMeta.priceLabel} plan limit reached ({selectedContentCount}/{tierMeta.maxItems}).
                    </span>
                    <button
                      type="button"
                      data-testid="dock-add-change-plan-btn"
                      onClick={() => {
                        onClosePopover();
                        onOpenChangePlan();
                      }}
                      className="rounded-full border border-[#8E6F3A]/55 bg-ivory px-3 py-1 text-xs font-semibold text-teal-dark hover:bg-teal hover:text-ivory"
                    >
                      Change plan
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {STUDIO_PICKER_ITEMS.filter(
                    (item) => item.selectable && item.isContent
                  ).map((item) => {
                    const id = item.id as SelectableStudioItemId;
                    const active = selectedItems.includes(id);
                    const wouldEmptyContent =
                      active && !canOpenStudio(selectedItems.filter((x) => x !== id));
                    const disabledByLimit = !active && limitReached;
                    const isDisabled = wouldEmptyContent || disabledByLimit;

                    return (
                      <button
                        key={id}
                        type="button"
                        disabled={isDisabled}
                        aria-pressed={active}
                        data-testid={`dock-add-item-${id}`}
                        data-limit-disabled={disabledByLimit ? 'true' : 'false'}
                        onClick={() => {
                          if (!isDisabled) onToggleStudioItem(id);
                        }}
                        className={`flex min-h-[48px] items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-left transition-all disabled:cursor-not-allowed ${
                          active
                            ? 'border-teal bg-teal-soft/50 text-ink disabled:opacity-65'
                            : disabledByLimit
                              ? 'border-hairline/70 bg-parchment/55 text-ink-subtle opacity-45 grayscale-[35%]'
                              : 'border-hairline bg-parchment/40 text-ink hover:border-gold/80'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-ink">{item.title}</p>
                          <p className="truncate text-xs text-ink-muted">
                            {wouldEmptyContent
                              ? 'Keep at least 1 gift item'
                              : disabledByLimit
                                ? `Limit reached (${tierMeta.maxItems}/${tierMeta.maxItems})`
                                : item.description}
                          </p>
                        </div>
                        <span
                          aria-hidden="true"
                          className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                            active
                              ? 'border-teal bg-teal text-ivory'
                              : 'border-hairline bg-ivory text-transparent'
                          }`}
                        >
                          <Check className="h-3 w-3" strokeWidth={2.5} />
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline/75 pt-2.5">
                  <button
                    type="button"
                    data-testid="dock-change-plan-btn"
                    onClick={() => {
                      onClosePopover();
                      onOpenChangePlan();
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-ink hover:text-teal"
                  >
                    <span>Change plan ({tierMeta.priceLabel})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClosePopover();
                      onReopenPicker();
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-teal hover:text-teal-dark"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Open Item Picker</span>
                  </button>
                </div>
              </div>
              );
            })()}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Clean Bottom Dock: Back · Item Indicator (+ Style on Letter) · Next · + Add */}
      <nav
        aria-label="Gift studio navigation"
        data-testid="floating-studio-dock"
        data-tour="studio-chapters"
        className="pointer-events-auto flex w-full max-w-xl items-center justify-between gap-1 rounded-full border border-[#D8C39E] bg-[#FAF7F0]/98 p-1 shadow-xl sm:gap-2 sm:p-1.5"
      >
        <button
          type="button"
          data-testid="dock-prev-btn"
          disabled={!hasPrevTab}
          aria-label="Previous gift item"
          onClick={() => {
            if (hasPrevTab) {
              onSelectDockTab(visibleDockTabs[currentTabIndex - 1]);
            }
          }}
          className="inline-flex min-h-[42px] w-10 shrink-0 items-center justify-center gap-1 rounded-full border border-hairline bg-ivory px-0 py-2 text-xs font-semibold text-ink transition-colors hover:border-teal/60 hover:text-teal disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-[44px] sm:w-auto sm:px-4 sm:text-sm"
        >
          <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">Back</span>
        </button>

        <div className="flex min-w-0 flex-1 items-center justify-center gap-1 sm:gap-1.5">
          <div
            data-testid={`dock-tab-${activeCanvasTab}`}
            data-active="true"
            className="inline-flex min-w-0 max-w-full items-center gap-1 rounded-full bg-[#233529] px-2.5 py-2 text-xs font-semibold text-[#FAF7F0] shadow-xs whitespace-nowrap sm:gap-1.5 sm:px-4 sm:text-sm"
          >
            <ActiveIcon className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" aria-hidden="true" />
            <span className="truncate sm:hidden">
              {activeMeta.shortLabel ?? activeMeta.label}
            </span>
            <span className="hidden truncate sm:inline">{activeMeta.label}</span>
            <span className="shrink-0 text-[#FAF7F0]/75 tabular-nums">
              {currentTabIndex + 1}/{visibleDockTabs.length}
            </span>
          </div>

          {activeCanvasTab === 'letter' && (
            <button
              type="button"
              data-testid="dock-letter-style-btn"
              aria-expanded={openPopover === 'letter'}
              onClick={onToggleLetterPopover}
              className={`inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-full border px-2 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap sm:px-3 sm:text-sm ${
                openPopover === 'letter'
                  ? 'border-teal bg-teal text-ivory'
                  : 'border-[#D8C39E] bg-ivory text-ink hover:border-teal/60'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Style</span>
            </button>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            data-testid="dock-tab-add"
            aria-label="Add or remove gift items"
            aria-expanded={openPopover === 'add'}
            onClick={onToggleAddPopover}
            className={`inline-flex min-h-[42px] shrink-0 items-center justify-center gap-0.5 rounded-full px-2.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap sm:min-h-[44px] sm:gap-1 sm:px-3.5 sm:text-sm ${
              openPopover === 'add'
                ? 'bg-[#233529] text-[#FAF7F0] shadow-xs'
                : 'border border-[#D8C39E]/85 bg-parchment/90 text-ink hover:border-teal/60 hover:bg-gold-soft/60'
            }`}
          >
            <Plus className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" aria-hidden="true" />
            <span>Add</span>
          </button>

          <button
            type="button"
            data-testid="dock-next-btn"
            data-tour="studio-wrap"
            aria-label={hasNextTab ? 'Next gift item' : 'Continue to wrap'}
            onClick={() => {
              if (hasNextTab) {
                onSelectDockTab(visibleDockTabs[currentTabIndex + 1]);
              } else {
                onGoToWrapStage();
              }
            }}
            className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-0.5 rounded-full bg-teal px-2.5 py-2 text-xs font-semibold text-ivory shadow-xs transition-colors hover:bg-teal-dark whitespace-nowrap sm:min-h-[44px] sm:gap-1 sm:px-4 sm:text-sm"
          >
            <span>{hasNextTab ? 'Next' : 'Wrap'}</span>
            <ChevronRight className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" aria-hidden="true" />
          </button>
        </div>
      </nav>
    </div>
  );
}
