import { useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  CircleOff,
  Flame,
  Flower2,
  GripVertical,
  Heart,
  Lock,
  MessageCircleHeart,
  Play,
  RotateCcw,
  Share2,
  Sparkles,
} from 'lucide-react';
import {
  DEFAULT_YES_NO_GATE,
  GIFT_MOODS,
  OPENING_VARIANTS,
  getDefaultTeaserForOpening,
  getMoodConfig,
  getOpeningVariantMeta,
  isDarkMood,
  isPasscodeComplete,
  moveChapterInProject,
  reorderChaptersInProject,
  resolveDisplayTeaser,
  resolvePasscodeLength,
  sanitizePasscodeInput,
  updateKeepsakeBoxInProject,
  updateOpeningEffectInProject,
  updateRevealFlowInProject,
  updateYesNoGateInProject,
  type GiftMood,
  type GiftProject,
  type OpeningEffectId,
  type OpeningVariantOption,
  type PasscodeLength,
} from '../../utils/giftProject';
import {
  OPENING_EFFECT_OPTIONS,
  getOpeningEffectOption,
  normalizeOpeningEffect,
} from '../../utils/openingEffects';
import {
  BOTANICAL_TUCK_OPTIONS,
  BOX_COLOR_SWATCHES,
  BOX_STYLE_OPTIONS,
  RIBBON_COLOR_SWATCHES,
  TIE_PLACEMENT_OPTIONS,
  TIE_STYLE_OPTIONS,
  normalizeKeepsakeBoxConfig,
} from '../../utils/keepsakeBox';
import {
  REVEAL_PACING_OPTIONS,
  REVEAL_TRANSITION_OPTIONS,
  getChapterFlowMeta,
  hasMultipleContentChapters,
  normalizeRevealFlow,
} from '../../utils/revealFlow';
import { WrapMiniArt } from './WrapMiniArt';
import { MoodBackdrop } from '../gift/MoodBackdrop';
import { OpeningCelebrationOverlay } from '../gift/OpeningCelebrationOverlay';
import { GiftBox3TapReveal } from '../gift/GiftBox3TapReveal';
import { KeepsakeBookReveal } from '../gift/KeepsakeBookReveal';
import { VintageMailerReveal } from '../gift/VintageMailerReveal';
import { EmbossedSealReveal } from '../gift/EmbossedSealReveal';
import { VisualQrCodeCard } from './VisualQrCodeCard';

interface WrapAndFlowStageProps {
  project: GiftProject;
  onUpdateProject: (updater: (prev: GiftProject) => GiftProject) => void;
  onBackToStudio: () => void;
  onTestFullUnwrap: () => void;
  onOpenShare: () => void;
}

const MOOD_ICONS: Record<GiftMood, typeof Heart> = {
  sweet: Flower2,
  cozy: Flame,
  playful: Heart,
  dramatic: Sparkles,
};

export function WrapAndFlowStage({
  project,
  onUpdateProject,
  onBackToStudio,
  onTestFullUnwrap,
  onOpenShare,
}: WrapAndFlowStageProps) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [previewSeed, setPreviewSeed] = useState(0);
  const [previewCompleted, setPreviewCompleted] = useState(false);

  const moodConfig = getMoodConfig(project.mood);
  const openingMeta = getOpeningVariantMeta(project.openingVariant);
  const revealFlow = normalizeRevealFlow(project.revealFlow);
  const yesNoGate = {
    ...DEFAULT_YES_NO_GATE,
    ...project.yesNoGate,
  };
  const lockLength = resolvePasscodeLength(project.lock);
  const sanitizedLockCode = sanitizePasscodeInput(project.lock.code, lockLength);
  const passcodeReady = isPasscodeComplete(sanitizedLockCode, lockLength);
  const hasMultiChapters = hasMultipleContentChapters(project.chapters);
  const firstLetter = project.chapters.find((ch) => ch.type === 'letter')?.data;
  const firstChapterLabel = project.chapters[0]
    ? getChapterFlowMeta(project.chapters[0]).label
    : 'Page 1 Inside';
  const displayTeaser = resolveDisplayTeaser(project);
  const keepsakeBox = normalizeKeepsakeBoxConfig(project.keepsakeBox);
  const activeOpeningEffect = normalizeOpeningEffect(project.openingEffect);
  const openingEffectMeta = getOpeningEffectOption(activeOpeningEffect);
  const darkMood = isDarkMood(project.mood);

  const handleSelectVariant = (variant: OpeningVariantOption) => {
    setPreviewCompleted(false);
    setPreviewSeed((s) => s + 1);
    onUpdateProject((prev) => ({
      ...prev,
      openingMode: variant.mode,
      openingVariant: variant.id,
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleSelectMood = (mood: GiftMood) => {
    onUpdateProject((prev) => ({
      ...prev,
      mood,
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleReplayPreview = () => {
    setPreviewCompleted(false);
    setPreviewSeed((s) => s + 1);
  };

  const handlePasscodeLengthChange = (nextLen: PasscodeLength) => {
    onUpdateProject((prev) => ({
      ...prev,
      lock: {
        ...prev.lock,
        enabled: true,
        length: nextLen,
        code: sanitizePasscodeInput(prev.lock.code, nextLen),
      },
      updatedAt: new Date().toISOString(),
    }));
  };

  const handlePasscodeChange = (raw: string) => {
    const clean = sanitizePasscodeInput(raw, lockLength);
    onUpdateProject((prev) => ({
      ...prev,
      lock: {
        ...prev.lock,
        enabled: true,
        length: lockLength,
        code: clean,
      },
      updatedAt: new Date().toISOString(),
    }));
  };

  const activePacingLabel =
    project.openingVariant === 'keepsake_book'
      ? 'Interactive 3D Book Pages'
      : REVEAL_PACING_OPTIONS.find((opt) => opt.id === revealFlow.pacing)?.label ??
        'Layered Keepsake Stack';

  const activeGatesSummary = [
    project.lock.enabled ? 'Passcode Lock' : null,
    yesNoGate.enabled ? 'Yes / No Tease' : null,
  ]
    .filter(Boolean)
    .join(' + ');

  return (
    <div
      data-testid="wrap-and-flow-stage"
      className="paper-texture flex min-h-screen flex-col text-ink"
    >
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-hairline bg-ivory shadow-2xs">
        <div className="mx-auto flex min-h-[64px] max-w-7xl items-center justify-between gap-2 px-3 py-2 sm:gap-4 sm:px-6">
          {/* Left: Back to Studio + Compact Step Indicator */}
          <div className="flex min-w-0 items-center gap-2 sm:gap-4">
            <button
              type="button"
              data-testid="back-to-studio-btn"
              onClick={onBackToStudio}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-ink-muted transition-colors hover:bg-parchment hover:text-ink whitespace-nowrap shrink-0 sm:text-sm"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to Studio</span>
            </button>

            <span className="hidden h-4 w-px bg-hairline md:inline-block" aria-hidden="true" />

            <p
              aria-label="Creation progress"
              data-testid="stage3-step-indicator"
              className="hidden items-center gap-2 text-xs text-ink-subtle md:inline-flex whitespace-nowrap"
            >
              <span>1. Pick</span>
              <span aria-hidden="true">&rarr;</span>
              <span>2. Create</span>
              <span aria-hidden="true">&rarr;</span>
              <span className="font-semibold text-teal-dark">3. Wrap &amp; Style</span>
            </p>
          </div>

          {/* Right: Test Full Unwrap + Primary Share Gift */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="test-full-unwrap-btn"
              onClick={onTestFullUnwrap}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-hairline bg-ivory px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:border-rose-deep/70 hover:bg-rose-soft/35 whitespace-nowrap shrink-0 sm:px-4 sm:text-sm"
            >
              <Play className="h-3.5 w-3.5 fill-rose-deep text-rose-deep" aria-hidden="true" />
              <span className="hidden xs:inline sm:inline">Test Full Unwrap</span>
              <span className="sm:hidden">Test Unwrap</span>
            </button>

            <button
              type="button"
              data-testid="wrap-share-gift-btn"
              onClick={onOpenShare}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full bg-teal px-4 py-2 text-xs font-semibold text-ivory shadow-xs transition-colors hover:bg-teal-dark whitespace-nowrap shrink-0 sm:px-5 sm:text-sm"
            >
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Create Share Link</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content: 2-Column Desktop / Stacked Mobile */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:py-8">
        <div className="mb-6">
          <p className="font-hand text-2xl font-medium text-rose-deep">
            Final touches &amp; presentation
          </p>
          <h1 className="mt-0.5 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Wrap, Flow &amp; Gates
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-ink-muted">
            Choose how your recipient opens this gift, set the order and rhythm of your keepsakes, and optionally add playful gates before the reveal.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-7">
          {/* LEFT COLUMN: 3 Clean Craft Cards */}
          <div className="space-y-6 lg:col-span-7">
            {/* CARD 1: OPENING STYLE */}
            <section
              aria-labelledby="wrap-opening-heading"
              data-testid="wrap-opening-card"
              className="card-paper rounded-3xl border border-hairline p-5 shadow-[var(--shadow-card)] sm:p-6"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2
                    id="wrap-opening-heading"
                    className="font-serif text-2xl font-semibold text-ink"
                  >
                    1. Opening Style
                  </h2>
                  <p className="mt-0.5 text-xs text-ink-muted sm:text-sm">
                    Pick the tactile unwrap ritual your recipient experiences first.
                  </p>
                </div>
                <span className="text-xs font-medium text-teal-dark">
                  {openingMeta.shortLabel}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {OPENING_VARIANTS.map((variant) => {
                  const active = project.openingVariant === variant.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      aria-pressed={active}
                      data-testid={`wrap-variant-${variant.id}`}
                      onClick={() => handleSelectVariant(variant)}
                      className={`relative flex items-start gap-3.5 rounded-2xl border-2 p-3.5 text-left transition-colors ${
                        active
                          ? 'border-teal bg-teal-soft/45'
                          : 'border-hairline bg-ivory/85 hover:border-gold/80'
                      }`}
                    >
                      <div className="flex h-14 w-16 shrink-0 items-center justify-center rounded-xl border border-hairline/75 bg-parchment/75">
                        <WrapMiniArt id={variant.id} />
                      </div>
                      <div className="min-w-0 flex-1 pr-5">
                        <p className="font-serif text-lg font-semibold leading-snug text-ink">
                          {variant.label}
                        </p>
                        <p className="mt-0.5 text-[11px] font-semibold text-teal-dark">
                          {variant.gestureHint}
                        </p>
                        <p className="mt-1 text-xs leading-snug text-ink-muted">
                          {variant.description}
                        </p>
                      </div>
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute right-3 top-3 inline-flex h-5 w-5 items-center justify-center rounded-full bg-teal text-ivory"
                        >
                          <Check className="h-3 w-3" strokeWidth={2.5} />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Modular Keepsake Box Customizer (shown when Keepsake Gift Box is selected) */}
              {project.openingVariant === 'gift_box_3tap' && (
                <div
                  data-testid="keepsake-box-customizer"
                  className="mt-5 space-y-4 rounded-2xl border border-hairline bg-parchment/55 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-serif text-lg font-semibold text-ink">
                      Customize Your Keepsake Box
                    </p>
                    <span className="text-[11px] font-medium text-teal-dark">
                      Live updates on right
                    </span>
                  </div>

                  {/* Box Style */}
                  <div>
                    <p className="mb-1.5 text-xs font-semibold text-ink-muted">
                      Box Style
                    </p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {BOX_STYLE_OPTIONS.map((opt) => {
                        const active = keepsakeBox.boxStyle === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={active}
                            data-testid={`box-style-${opt.id}`}
                            onClick={() =>
                              onUpdateProject((prev) =>
                                updateKeepsakeBoxInProject(prev, { boxStyle: opt.id })
                              )
                            }
                            className={`rounded-xl border px-3 py-2 text-left transition-colors ${
                              active
                                ? 'border-teal bg-teal-soft/55 text-ink'
                                : 'border-hairline bg-ivory text-ink hover:border-gold/80'
                            }`}
                          >
                            <span className="block text-xs font-semibold">{opt.label}</span>
                            <span className="mt-0.5 block text-[11px] text-ink-muted">
                              {opt.description}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Box Color */}
                  <div>
                    <p className="mb-1.5 text-xs font-semibold text-ink-muted">
                      Bookcloth &amp; Linen Color
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      {BOX_COLOR_SWATCHES.map((swatch) => {
                        const active =
                          keepsakeBox.boxColor.toUpperCase() === swatch.hex.toUpperCase();
                        return (
                          <button
                            key={swatch.id}
                            type="button"
                            title={swatch.label}
                            aria-label={`Box color: ${swatch.label}`}
                            aria-pressed={active}
                            data-testid={`box-color-${swatch.id}`}
                            onClick={() =>
                              onUpdateProject((prev) =>
                                updateKeepsakeBoxInProject(prev, { boxColor: swatch.hex })
                              )
                            }
                            className={`h-8 w-8 rounded-full border-2 transition-transform hover:scale-105 ${
                              active
                                ? 'scale-105 border-teal ring-2 ring-teal/35 ring-offset-1'
                                : 'border-ivory shadow-xs'
                            }`}
                            style={{ backgroundColor: swatch.hex }}
                          />
                        );
                      })}
                      <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-hairline bg-ivory px-2.5 text-[11px] font-medium text-ink-muted hover:border-gold/80">
                        <span>Custom</span>
                        <input
                          type="color"
                          aria-label="Custom keepsake box color"
                          value={keepsakeBox.boxColor}
                          onChange={(e) =>
                            onUpdateProject((prev) =>
                              updateKeepsakeBoxInProject(prev, { boxColor: e.target.value })
                            )
                          }
                          className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
                        />
                      </label>
                    </div>
                  </div>

                  {/* Tie / Bow Style */}
                  <div>
                    <p className="mb-1.5 text-xs font-semibold text-ink-muted">
                      Ribbon or Twine
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {TIE_STYLE_OPTIONS.map((opt) => {
                        const active = keepsakeBox.tieStyle === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={active}
                            data-testid={`box-tie-${opt.id}`}
                            onClick={() =>
                              onUpdateProject((prev) =>
                                updateKeepsakeBoxInProject(prev, { tieStyle: opt.id })
                              )
                            }
                            className={`min-h-[34px] rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                              active
                                ? 'border-teal bg-teal text-ivory'
                                : 'border-hairline bg-ivory text-ink-muted hover:border-gold/80 hover:text-ink'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Ribbon Color + Tie Placement + Botanical Tuck (when tieStyle !== 'none') */}
                  {keepsakeBox.tieStyle !== 'none' && (
                    <>
                      <div>
                        <p className="mb-1.5 text-xs font-semibold text-ink-muted">
                          Ribbon / Twine Color
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          {RIBBON_COLOR_SWATCHES.map((swatch) => {
                            const active =
                              keepsakeBox.ribbonColor.toUpperCase() ===
                              swatch.hex.toUpperCase();
                            return (
                              <button
                                key={swatch.id}
                                type="button"
                                title={swatch.label}
                                aria-label={`Ribbon color: ${swatch.label}`}
                                aria-pressed={active}
                                data-testid={`ribbon-color-${swatch.id}`}
                                onClick={() =>
                                  onUpdateProject((prev) =>
                                    updateKeepsakeBoxInProject(prev, {
                                      ribbonColor: swatch.hex,
                                    })
                                  )
                                }
                                className={`h-7 w-7 rounded-full border-2 transition-transform hover:scale-105 ${
                                  active
                                    ? 'scale-105 border-teal ring-2 ring-teal/35 ring-offset-1'
                                    : 'border-ivory shadow-xs'
                                }`}
                                style={{ backgroundColor: swatch.hex }}
                              />
                            );
                          })}
                          <label className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border border-hairline bg-ivory px-2 text-[11px] font-medium text-ink-muted hover:border-gold/80">
                            <span>Custom</span>
                            <input
                              type="color"
                              aria-label="Custom ribbon color"
                              value={keepsakeBox.ribbonColor}
                              onChange={(e) =>
                                onUpdateProject((prev) =>
                                  updateKeepsakeBoxInProject(prev, {
                                    ribbonColor: e.target.value,
                                  })
                                )
                              }
                              className="h-3.5 w-3.5 cursor-pointer border-0 bg-transparent p-0"
                            />
                          </label>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <p className="mb-1.5 text-xs font-semibold text-ink-muted">
                            Tie Placement
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {TIE_PLACEMENT_OPTIONS.map((opt) => {
                              const active = keepsakeBox.tiePlacement === opt.id;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  aria-pressed={active}
                                  data-testid={`box-placement-${opt.id}`}
                                  onClick={() =>
                                    onUpdateProject((prev) =>
                                      updateKeepsakeBoxInProject(prev, {
                                        tiePlacement: opt.id,
                                      })
                                    )
                                  }
                                  className={`min-h-[32px] rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                                    active
                                      ? 'border-teal bg-teal text-ivory'
                                      : 'border-hairline bg-ivory text-ink-muted hover:border-gold/80 hover:text-ink'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div>
                          <p className="mb-1.5 text-xs font-semibold text-ink-muted">
                            Botanical Tuck
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {BOTANICAL_TUCK_OPTIONS.map((opt) => {
                              const active = keepsakeBox.botanicalTuck === opt.id;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  aria-pressed={active}
                                  data-testid={`box-tuck-${opt.id}`}
                                  onClick={() =>
                                    onUpdateProject((prev) =>
                                      updateKeepsakeBoxInProject(prev, {
                                        botanicalTuck: opt.id,
                                      })
                                    )
                                  }
                                  className={`min-h-[32px] rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                                    active
                                      ? 'border-teal bg-teal text-ivory'
                                      : 'border-hairline bg-ivory text-ink-muted hover:border-gold/80 hover:text-ink'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}
            </section>

            {/* CARD 2: ORDER, FLOW & ANIMATIONS */}
            <section
              aria-labelledby="wrap-flow-heading"
              data-testid="wrap-flow-card"
              className="card-paper rounded-3xl border border-hairline p-5 shadow-[var(--shadow-card)] sm:p-6"
            >
              <div>
                <h2
                  id="wrap-flow-heading"
                  className="font-serif text-2xl font-semibold text-ink"
                >
                  2. Order, Flow &amp; Animations
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted sm:text-sm">
                  Arrange the order of your keepsakes and how they unfold once opened.
                </p>
              </div>

              {/* Chapter Sequence (when 2+ chapters exist) */}
              <div className="mt-5">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-ink-muted">
                    Chapter Sequence ({project.chapters.length}{' '}
                    {project.chapters.length === 1 ? 'piece' : 'pieces'})
                  </p>
                  {hasMultiChapters && (
                    <p className="text-[11px] text-ink-subtle">
                      Drag or use arrows to reorder
                    </p>
                  )}
                </div>

                {hasMultiChapters ? (
                  <ol
                    data-testid="wrap-chapter-order-list"
                    className="space-y-2"
                  >
                    {project.chapters.map((chapter, idx) => {
                      const meta = getChapterFlowMeta(chapter);
                      const isDragging = dragIndex === idx;
                      const isDropTarget =
                        dragOverIndex === idx && dragIndex !== null && dragIndex !== idx;

                      return (
                        <li
                          key={chapter.id}
                          draggable
                          data-testid={`flow-order-item-${chapter.type}`}
                          onDragStart={() => setDragIndex(idx)}
                          onDragOver={(e) => {
                            e.preventDefault();
                            if (dragOverIndex !== idx) setDragOverIndex(idx);
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            if (dragIndex !== null && dragIndex !== idx) {
                              onUpdateProject((prev) =>
                                reorderChaptersInProject(prev, dragIndex, idx)
                              );
                            }
                            setDragIndex(null);
                            setDragOverIndex(null);
                          }}
                          onDragEnd={() => {
                            setDragIndex(null);
                            setDragOverIndex(null);
                          }}
                          className={`flex items-center justify-between gap-2 rounded-2xl border px-3 py-2 transition-colors ${
                            isDropTarget
                              ? 'border-teal bg-teal-soft/55'
                              : isDragging
                                ? 'border-gold bg-parchment/80 opacity-65'
                                : 'border-hairline bg-parchment/40'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <GripVertical
                              className="h-4 w-4 shrink-0 cursor-grab text-ink-subtle/75"
                              aria-hidden="true"
                            />
                            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-hairline bg-ivory text-xs font-semibold text-teal-dark tabular-nums">
                              {idx + 1}
                            </span>
                            <span className="truncate text-sm font-semibold text-ink">
                              <span className="mr-1.5" aria-hidden="true">
                                {meta.emoji}
                              </span>
                              {meta.label}
                            </span>
                          </div>

                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              aria-label={`Move ${meta.label} up`}
                              data-testid={`flow-move-up-${chapter.type}`}
                              onClick={() =>
                                onUpdateProject((prev) =>
                                  moveChapterInProject(prev, chapter.id, 'up')
                                )
                              }
                              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-hairline bg-ivory text-ink-muted transition-colors hover:border-teal/60 hover:text-teal disabled:cursor-not-allowed disabled:opacity-35"
                            >
                              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === project.chapters.length - 1}
                              aria-label={`Move ${meta.label} down`}
                              data-testid={`flow-move-down-${chapter.type}`}
                              onClick={() =>
                                onUpdateProject((prev) =>
                                  moveChapterInProject(prev, chapter.id, 'down')
                                )
                              }
                              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-hairline bg-ivory text-ink-muted transition-colors hover:border-teal/60 hover:text-teal disabled:cursor-not-allowed disabled:opacity-35"
                            >
                              <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                ) : (
                  <p className="rounded-2xl border border-dashed border-hairline bg-parchment/35 px-4 py-3 text-xs text-ink-muted">
                    You currently have 1 chapter ({project.chapters[0] ? getChapterFlowMeta(project.chapters[0]).label : 'Letter'}). Add a Bouquet, Polaroids, Music, or Doodles in Studio to sequence multiple surprises.
                  </p>
                )}
              </div>

              {/* How Chapters Appear (Reveal Mode) */}
              <div className="mt-5 border-t border-hairline/75 pt-5">
                <p className="text-xs font-semibold text-ink-muted">
                  How Chapters Appear
                </p>

                {project.openingVariant === 'keepsake_book' ? (
                  <p
                    data-testid="keepsake-book-pages-note"
                    className="mt-2.5 rounded-2xl border border-teal/35 bg-teal-soft/40 px-4 py-3 text-xs leading-relaxed text-teal-dark"
                  >
                    Because <strong>Keepsake Book</strong> is selected, chapters automatically become <strong>interactive 3D drag-to-turn pages</strong> in the exact sequence listed above.
                  </p>
                ) : (
                  <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    {REVEAL_PACING_OPTIONS.map((option) => {
                      const active = revealFlow.pacing === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          aria-pressed={active}
                          data-testid={`flow-pacing-${option.id}`}
                          onClick={() =>
                            onUpdateProject((prev) =>
                              updateRevealFlowInProject(prev, { pacing: option.id })
                            )
                          }
                          className={`flex flex-col items-start rounded-2xl border-2 px-3.5 py-2.5 text-left transition-colors ${
                            active
                              ? 'border-teal bg-teal-soft/45 text-ink'
                              : 'border-hairline bg-ivory/85 text-ink hover:border-gold/80'
                          }`}
                        >
                          <span className="text-xs font-semibold text-ink sm:text-sm">
                            {option.label}
                          </span>
                          <span className="mt-0.5 text-[11px] leading-snug text-ink-muted">
                            {option.description}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Entrance Animation Style */}
              <div className="mt-5 border-t border-hairline/75 pt-5">
                <p className="mb-2 text-xs font-semibold text-ink-muted">
                  Entrance Animation Style
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {REVEAL_TRANSITION_OPTIONS.map((option) => {
                    const active = revealFlow.transition === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        aria-pressed={active}
                        data-testid={`flow-transition-${option.id}`}
                        onClick={() =>
                          onUpdateProject((prev) =>
                            updateRevealFlowInProject(prev, { transition: option.id })
                          )
                        }
                        className={`flex flex-col items-start rounded-2xl border px-3.5 py-2.5 text-left transition-colors ${
                          active
                            ? 'border-teal bg-teal text-ivory shadow-xs'
                            : 'border-hairline bg-parchment/45 text-ink hover:border-gold/80'
                        }`}
                      >
                        <span className="text-xs font-semibold">{option.label}</span>
                        <span
                          className={`mt-0.5 text-[11px] leading-snug ${
                            active ? 'text-ivory/85' : 'text-ink-muted'
                          }`}
                        >
                          {option.description}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* CARD 3: MOOD & PRE-OPENING GATES */}
            <section
              aria-labelledby="wrap-gates-heading"
              data-testid="wrap-gates-card"
              className="card-paper rounded-3xl border border-hairline p-5 shadow-[var(--shadow-card)] sm:p-6"
            >
              <h2
                id="wrap-gates-heading"
                className="font-serif text-2xl font-semibold text-ink"
              >
                3. Mood &amp; Pre-Opening Gates
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted sm:text-sm">
                Set the ambient glow &amp; particles, plus optional playful or passcode gates.
              </p>

              {/* Opening Celebration Effect Selector (Zero Emojis) */}
              <div className="mt-5">
                <div className="mb-2 flex items-baseline justify-between gap-2">
                  <p className="text-xs font-semibold text-ink-muted">
                    Opening Celebration Effect
                  </p>
                  <span className="text-[11px] font-medium text-teal-dark">
                    Live preview on right
                  </span>
                </div>
                <div
                  data-testid="opening-effect-selector"
                  className="grid grid-cols-2 gap-2.5 sm:grid-cols-4"
                >
                  {OPENING_EFFECT_OPTIONS.map((effectOpt) => {
                    const active = activeOpeningEffect === effectOpt.id;
                    return (
                      <button
                        key={effectOpt.id}
                        type="button"
                        aria-pressed={active}
                        data-testid={`wrap-effect-${effectOpt.id}`}
                        onClick={() =>
                          onUpdateProject((prev) =>
                            updateOpeningEffectInProject(
                              prev,
                              effectOpt.id as OpeningEffectId
                            )
                          )
                        }
                        className={`flex flex-col items-start rounded-2xl border-2 px-3 py-2.5 text-left transition-colors ${
                          active
                            ? 'border-teal bg-teal-soft/45'
                            : 'border-hairline bg-ivory/85 hover:border-gold/80'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between gap-1">
                          {effectOpt.id === 'flowers' && (
                            <Flower2
                              className={`h-4 w-4 ${active ? 'text-teal-dark' : 'text-rose-deep'}`}
                              aria-hidden="true"
                            />
                          )}
                          {effectOpt.id === 'sparkles' && (
                            <Sparkles
                              className={`h-4 w-4 ${active ? 'text-teal-dark' : 'text-gold-deep'}`}
                              aria-hidden="true"
                            />
                          )}
                          {effectOpt.id === 'butterflies' && (
                            <svg
                              viewBox="0 0 20 20"
                              fill="none"
                              aria-hidden="true"
                              className={`h-4 w-4 ${active ? 'text-teal-dark' : 'text-rose-deep'}`}
                            >
                              <path
                                d="M10 9.5C8.5 5.5 4.2 3.2 2.4 5.4C1.2 6.8 2.4 9.8 5.2 10.6C3.2 11.4 2.5 14 4.1 15.3C5.6 16.5 8.5 14.8 10 12C11.5 14.8 14.4 16.5 15.9 15.3C17.5 14 16.8 11.4 14.8 10.6C17.6 9.8 18.8 6.8 17.6 5.4C15.8 3.2 11.5 5.5 10 9.5Z"
                                stroke="currentColor"
                                strokeWidth="1.5"
                                strokeLinejoin="round"
                              />
                              <path
                                d="M10 7V15.5"
                                stroke="currentColor"
                                strokeWidth="1.4"
                                strokeLinecap="round"
                              />
                            </svg>
                          )}
                          {effectOpt.id === 'none' && (
                            <CircleOff
                              className={`h-4 w-4 ${active ? 'text-teal-dark' : 'text-ink-subtle'}`}
                              aria-hidden="true"
                            />
                          )}
                          {active && (
                            <Check className="h-3.5 w-3.5 text-teal-dark" aria-hidden="true" />
                          )}
                        </div>
                        <span className="mt-2 text-xs font-semibold text-ink sm:text-sm">
                          {effectOpt.label}
                        </span>
                        <span className="mt-0.5 text-[11px] leading-snug text-ink-muted">
                          {effectOpt.description}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Gift Mood / Theme */}
              <div className="mt-5 border-t border-hairline/75 pt-5">
                <p className="mb-2 text-xs font-semibold text-ink-muted">
                  Gift Mood &amp; Atmosphere
                </p>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {GIFT_MOODS.map((mood) => {
                    const active = project.mood === mood.id;
                    const Icon = MOOD_ICONS[mood.id];
                    return (
                      <button
                        key={mood.id}
                        type="button"
                        aria-pressed={active}
                        data-testid={`wrap-mood-${mood.id}`}
                        onClick={() => handleSelectMood(mood.id)}
                        className={`flex flex-col items-start rounded-2xl border-2 px-3 py-2.5 text-left transition-colors ${
                          active
                            ? 'border-teal bg-teal-soft/45'
                            : 'border-hairline bg-ivory/85 hover:border-gold/80'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between gap-1">
                          <Icon
                            className={`h-4 w-4 ${active ? 'text-teal-dark' : 'text-rose-deep'}`}
                            aria-hidden="true"
                          />
                          {active && (
                            <Check className="h-3.5 w-3.5 text-teal-dark" aria-hidden="true" />
                          )}
                        </div>
                        <span className="mt-2 text-xs font-semibold text-ink sm:text-sm">
                          {mood.label}
                        </span>
                        <span className="mt-0.5 text-[11px] leading-snug text-ink-muted">
                          {mood.description}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional Playful "Yes / No" Tease Gate */}
              <div className="mt-5 rounded-2xl border border-hairline bg-ivory/80 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-soft text-rose-deep">
                      <MessageCircleHeart className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="font-serif text-xl font-semibold text-ink">
                        Playful &ldquo;Yes / No&rdquo; Tease Gate
                      </p>
                      <p className="text-xs text-ink-muted">
                        Ask a cute teasing question before the envelope unwraps.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    data-testid="yesno-gate-toggle"
                    aria-checked={yesNoGate.enabled}
                    aria-label="Toggle playful Yes or No tease gate"
                    onClick={() =>
                      onUpdateProject((prev) =>
                        updateYesNoGateInProject(prev, { enabled: !yesNoGate.enabled })
                      )
                    }
                    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                      yesNoGate.enabled ? 'bg-teal' : 'bg-hairline'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`inline-block h-5 w-5 rounded-full bg-ivory shadow-xs transition-transform ${
                        yesNoGate.enabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {yesNoGate.enabled && (
                  <div className="mt-4 grid grid-cols-1 gap-3 border-t border-hairline/75 pt-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="yesno-question-input"
                        className="block text-xs font-semibold text-ink-muted"
                      >
                        Question
                      </label>
                      <input
                        id="yesno-question-input"
                        data-testid="yesno-question-input"
                        type="text"
                        value={yesNoGate.question}
                        onChange={(e) =>
                          onUpdateProject((prev) =>
                            updateYesNoGateInProject(prev, { question: e.target.value })
                          )
                        }
                        placeholder={DEFAULT_YES_NO_GATE.question}
                        className="mt-1.5 min-h-[42px] w-full rounded-xl border border-hairline bg-parchment/45 px-3 py-2 text-xs text-ink focus:border-teal focus:bg-ivory focus:outline-none sm:text-sm"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="yesno-noreaction-input"
                        className="block text-xs font-semibold text-ink-muted"
                      >
                        Cheeky &ldquo;No&rdquo; Reaction
                      </label>
                      <input
                        id="yesno-noreaction-input"
                        data-testid="yesno-noreaction-input"
                        type="text"
                        value={yesNoGate.noReaction}
                        onChange={(e) =>
                          onUpdateProject((prev) =>
                            updateYesNoGateInProject(prev, { noReaction: e.target.value })
                          )
                        }
                        placeholder={DEFAULT_YES_NO_GATE.noReaction}
                        className="mt-1.5 min-h-[42px] w-full rounded-xl border border-hairline bg-parchment/45 px-3 py-2 text-xs text-ink focus:border-teal focus:bg-ivory focus:outline-none sm:text-sm"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Optional Secret Passcode Lock */}
              <div className="mt-4 rounded-2xl border border-hairline bg-ivory/80 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold-soft text-gold-deep">
                      <Lock className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="font-serif text-xl font-semibold text-ink">
                        Secret Passcode Lock
                      </p>
                      <p className="text-xs text-ink-muted">
                        Require a 4-digit or 6-digit meaningful date or code first.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    data-testid="passcode-lock-toggle"
                    aria-checked={project.lock.enabled}
                    aria-label="Toggle secret passcode lock"
                    onClick={() =>
                      onUpdateProject((prev) => ({
                        ...prev,
                        lock: {
                          ...prev.lock,
                          enabled: !prev.lock.enabled,
                          length: resolvePasscodeLength(prev.lock),
                        },
                        updatedAt: new Date().toISOString(),
                      }))
                    }
                    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                      project.lock.enabled ? 'bg-teal' : 'bg-hairline'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`inline-block h-5 w-5 rounded-full bg-ivory shadow-xs transition-transform ${
                        project.lock.enabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {project.lock.enabled && (
                  <div className="mt-4 space-y-3 border-t border-hairline/75 pt-4">
                    <div className="flex flex-wrap items-end gap-3">
                      <div className="min-w-[170px] flex-1">
                        <label
                          htmlFor="wrap-passcode-input"
                          className="block text-xs font-semibold text-ink-muted"
                        >
                          Numeric Passcode ({lockLength} digits)
                        </label>
                        <input
                          id="wrap-passcode-input"
                          data-testid="wrap-passcode-input"
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          maxLength={lockLength}
                          value={sanitizedLockCode}
                          onChange={(e) => handlePasscodeChange(e.target.value)}
                          placeholder={lockLength === 6 ? '140226' : '0412'}
                          className="mt-1.5 min-h-[42px] w-full rounded-xl border border-hairline bg-parchment/45 px-3.5 py-2 text-sm font-semibold tracking-[0.28em] text-ink tabular-nums focus:border-teal focus:bg-ivory focus:outline-none"
                        />
                      </div>

                      <div className="inline-flex items-center gap-1 rounded-full border border-hairline bg-parchment/60 p-1">
                        {([4, 6] as PasscodeLength[]).map((len) => {
                          const active = lockLength === len;
                          return (
                            <button
                              key={len}
                              type="button"
                              aria-pressed={active}
                              onClick={() => handlePasscodeLengthChange(len)}
                              className={`min-h-[34px] rounded-full px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                                active
                                  ? 'bg-teal text-ivory'
                                  : 'text-ink-muted hover:text-ink'
                              }`}
                            >
                              {len}-digit
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="wrap-lock-hint-input"
                          className="block text-xs font-semibold text-ink-muted"
                        >
                          Passcode Hint
                        </label>
                        <input
                          id="wrap-lock-hint-input"
                          data-testid="wrap-lock-hint-input"
                          type="text"
                          value={project.lock.hint}
                          onChange={(e) =>
                            onUpdateProject((prev) => ({
                              ...prev,
                              lock: { ...prev.lock, hint: e.target.value },
                              updatedAt: new Date().toISOString(),
                            }))
                          }
                          placeholder="The day we met ♥"
                          className="mt-1.5 min-h-[42px] w-full rounded-xl border border-hairline bg-parchment/45 px-3 py-2 text-xs text-ink focus:border-teal focus:bg-ivory focus:outline-none sm:text-sm"
                        />
                      </div>

                      <div className="flex items-end pb-1">
                        <p
                          className={`text-xs font-medium ${
                            passcodeReady ? 'text-teal-dark' : 'text-ink-subtle'
                          }`}
                        >
                          {passcodeReady
                            ? `${lockLength}-digit passcode armed`
                            : `Enter ${lockLength - sanitizedLockCode.length} more ${
                                lockLength - sanitizedLockCode.length === 1 ? 'digit' : 'digits'
                              } to arm lock`}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Cover & Link Preview Teaser */}
              <div className="mt-4">
                <label
                  htmlFor="wrap-teaser-title-input"
                  className="block text-xs font-semibold text-ink-muted"
                >
                  Cover &amp; Link Preview Teaser
                </label>
                <input
                  id="wrap-teaser-title-input"
                  data-testid="wrap-teaser-title-input"
                  type="text"
                  value={project.teaserTitle}
                  onChange={(e) =>
                    onUpdateProject((prev) => ({
                      ...prev,
                      teaserTitle: e.target.value,
                      updatedAt: new Date().toISOString(),
                    }))
                  }
                  placeholder={getDefaultTeaserForOpening(project.openingVariant)}
                  className="mt-1.5 min-h-[42px] w-full rounded-xl border border-hairline bg-ivory px-3.5 py-2 text-sm text-ink focus:border-teal focus:outline-none"
                />
              </div>
            </section>

            {/* 4. VISUAL QR CODE & SHARE LINK */}
            <VisualQrCodeCard
              project={project}
              onUpdateProject={onUpdateProject}
            />
          </div>

          {/* RIGHT COLUMN: Sticky Live Stage Preview */}
          <aside
            aria-label="Live opening preview"
            className="lg:sticky lg:top-24 lg:col-span-5"
          >
            <div
              data-testid="wrap-live-preview-card"
              className={`relative flex min-h-[470px] flex-col justify-between overflow-hidden rounded-3xl border p-5 shadow-[var(--shadow-card)] sm:p-6 ${
                darkMood
                  ? 'border-[#D4B982]/35 bg-[#121A2F] text-[#FAF4E8]'
                  : 'paper-texture border-hairline'
              }`}
            >
              <MoodBackdrop mood={project.mood} showAmbientParticles={false} />
              <OpeningCelebrationOverlay
                key={`stage-preview-effect-${activeOpeningEffect}`}
                effect={activeOpeningEffect}
                active={true}
                darkMood={darkMood}
                density="preview"
              />

              <div className="relative z-30 flex items-center justify-between gap-3">
                <div>
                  <p
                    className={`text-[11px] font-semibold uppercase tracking-[0.14em] ${
                      darkMood ? 'text-[#E6C987]' : 'text-ink-subtle'
                    }`}
                  >
                    Live Stage Preview
                  </p>
                  <p
                    className={`text-xs font-medium ${
                      darkMood ? 'text-[#E8DFCE]/80' : 'text-ink-muted'
                    }`}
                  >
                    {openingMeta.label} &middot; {openingEffectMeta.label}
                  </p>
                </div>

                <button
                  type="button"
                  data-testid="wrap-replay-opening-btn"
                  onClick={handleReplayPreview}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold shadow-2xs transition-colors whitespace-nowrap ${
                    darkMood
                      ? 'border-[#D4B982]/40 bg-[#1B2540] text-[#FAF4E8] hover:border-[#E6C987]'
                      : 'border-hairline bg-ivory/95 text-ink hover:border-teal/60 hover:text-teal'
                  }`}
                >
                  <RotateCcw className="h-3.5 w-3.5 text-teal" aria-hidden="true" />
                  <span>Replay Opening</span>
                </button>
              </div>

              {/* Active Opening Component Preview */}
              <div className="relative z-10 my-4 flex flex-1 flex-col items-center justify-center">
                {previewCompleted ? (
                  <div
                    data-testid="wrap-preview-completed"
                    className={`w-full max-w-sm rounded-3xl border p-6 text-center shadow-sm ${
                      darkMood
                        ? 'border-[#D4B982]/40 bg-[#1A243E] text-[#FAF4E8]'
                        : 'card-paper border-hairline'
                    }`}
                  >
                    <p
                      className={`font-hand text-2xl font-medium ${
                        darkMood ? 'text-[#E6C987]' : 'text-rose-deep'
                      }`}
                    >
                      Unwrapped!
                    </p>
                    <h3
                      className={`mt-1 font-serif text-2xl font-semibold ${
                        darkMood ? 'text-[#FAF4E8]' : 'text-ink'
                      }`}
                    >
                      {displayTeaser}
                    </h3>
                    <p
                      className={`mt-2 text-xs leading-relaxed ${
                        darkMood ? 'text-[#E8DFCE]/80' : 'text-ink-muted'
                      }`}
                    >
                      Your recipient will enter your keepsake chapters in{' '}
                      <strong>{activePacingLabel}</strong> mode next.
                    </p>
                    <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={handleReplayPreview}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-hairline bg-ivory px-4 py-1.5 text-xs font-semibold text-ink hover:border-teal/60 hover:text-teal"
                      >
                        <RotateCcw className="h-3.5 w-3.5 text-teal" aria-hidden="true" />
                        <span>Replay Opening</span>
                      </button>
                      <button
                        type="button"
                        onClick={onTestFullUnwrap}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-teal px-4 py-1.5 text-xs font-semibold text-ivory hover:bg-teal-dark"
                      >
                        <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                        <span>Test Full Unwrap</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {project.openingVariant === 'gift_box_3tap' && (
                      <GiftBox3TapReveal
                        key={`live-box3tap-${previewSeed}`}
                        teaserTitle={displayTeaser}
                        recipientPreview={firstLetter?.recipientName}
                        config={keepsakeBox}
                        speedMultiplier={moodConfig.speedMultiplier}
                        isDarkTheme={darkMood}
                        onComplete={() => setPreviewCompleted(true)}
                      />
                    )}
                    {project.openingVariant === 'keepsake_book' && (
                      <KeepsakeBookReveal
                        key={`live-book-${previewSeed}`}
                        teaserTitle={displayTeaser}
                        recipientPreview={firstLetter?.recipientName}
                        firstChapterLabel={firstChapterLabel}
                        mood={project.mood}
                        speedMultiplier={moodConfig.speedMultiplier}
                        onComplete={() => setPreviewCompleted(true)}
                      />
                    )}
                    {project.openingVariant === 'vintage_mailer' && (
                      <VintageMailerReveal
                        key={`live-mailer-${previewSeed}`}
                        teaserTitle={displayTeaser}
                        recipientPreview={firstLetter?.recipientName}
                        speedMultiplier={moodConfig.speedMultiplier}
                        isDarkTheme={darkMood}
                        onComplete={() => setPreviewCompleted(true)}
                      />
                    )}
                    {project.openingVariant === 'embossed_seal' && (
                      <EmbossedSealReveal
                        key={`live-seal-${previewSeed}`}
                        teaserTitle={displayTeaser}
                        recipientPreview={firstLetter?.recipientName}
                        speedMultiplier={moodConfig.speedMultiplier}
                        isDarkTheme={darkMood}
                        onComplete={() => setPreviewCompleted(true)}
                      />
                    )}
                  </>
                )}
              </div>

              {/* Clean unboxed summary footer */}
              <div
                className={`relative z-10 border-t pt-3 text-center text-xs ${
                  darkMood
                    ? 'border-[#D4B982]/25 text-[#E8DFCE]/80'
                    : 'border-hairline/75 text-ink-muted'
                }`}
              >
                <span>Flow: {activePacingLabel}</span>
                <span aria-hidden="true"> &middot; </span>
                <span>
                  Gates: {activeGatesSummary || 'None'}
                </span>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
