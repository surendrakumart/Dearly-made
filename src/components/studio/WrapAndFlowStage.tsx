import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bell,
  Check,
  CircleOff,
  Copy,
  ExternalLink,
  Flame,
  Flower2,
  GripVertical,
  Heart,
  ImagePlus,
  Lock,
  MessageCircleHeart,
  Music,
  Music2,
  Piano,
  Play,
  RotateCcw,
  Share2,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  DEFAULT_YES_NO_GATE,
  GIFT_MOODS,
  OPENING_VARIANTS,
  getDefaultTeaserForOpening,
  getMoodConfig,
  getOpeningVariantMeta,
  formatGiftExpiryDate,
  isGiftFinalised,
  isMemoryUniversePolaroidsChapter,
  isPasscodeComplete,
  moveChapterInProject,
  reorderChaptersInProject,
  resolveDisplayTeaser,
  resolvePasscodeLength,
  resolveProjectAmbientTrack,
  sanitizePasscodeInput,
  updateAmbientTrackInProject,
  updateBackgroundPresetInProject,
  updateFlowerCurtainThemeInProject,
  updateKeepsakeBoxInProject,
  updateOpeningEffectInProject,
  updateRevealFlowInProject,
  updateYesNoGateInProject,
  type GiftMood,
  type GiftProject,
  type LockPlacement,
  type LockVisualStyle,
  type OpeningEffectId,
  type OpeningVariantOption,
  type PasscodeLength,
  type PopupMascotKind,
} from '../../utils/giftProject';
import {
  AMBIENT_BGM_OPTIONS,
  createAmbientChimeController,
  getAmbientBgmOption,
  type AmbientBgmOption,
  type AmbientBgmTrackId,
} from '../../utils/ambientChime';
import { audioCoordinator } from '../../utils/audioCoordinator';
import {
  FLOWER_CURTAIN_THEMES,
  OPENING_EFFECT_OPTIONS,
  getFlowerCurtainThemeOption,
  getOpeningEffectOption,
  normalizeFlowerCurtainTheme,
  normalizeOpeningEffect,
} from '../../utils/openingEffects';
import {
  GIFT_BACKGROUND_PRESETS,
  getGiftBackgroundPreset,
} from '../../utils/giftBackgrounds';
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
import { prepareLocalImageMedia } from '../../lib/mediaUpload';
import { WrapMiniArt } from './WrapMiniArt';
import { MoodBackdrop } from '../gift/MoodBackdrop';
import { GiftBox3TapReveal } from '../gift/GiftBox3TapReveal';

const IntroCurtainOverlay = lazy(() =>
  import('../gift/IntroCurtainOverlay').then((m) => ({
    default: m.IntroCurtainOverlay,
  }))
);
const OpeningCelebrationOverlay = lazy(() =>
  import('../gift/OpeningCelebrationOverlay').then((m) => ({
    default: m.OpeningCelebrationOverlay,
  }))
);
import { KeepsakeBookReveal } from '../gift/KeepsakeBookReveal';
import { VintageMailerReveal } from '../gift/VintageMailerReveal';
import { EmbossedSealReveal } from '../gift/EmbossedSealReveal';
import { VisualQrCodeCard } from './VisualQrCodeCard';
import { ScrapbookAndEndingStudioCard } from './ScrapbookAndEndingStudioCard';
import {
  calculateGiftPricing,
  type PremiumPassSummary,
} from '../../utils/giftPricing';
import { ContextualHintPopoverButton } from '../onboarding/ContextualHint';

interface WrapAndFlowStageProps {
  project: GiftProject;
  freeGiftUsed?: boolean;
  premiumPass?: PremiumPassSummary | null;
  requestedWrapStep?: { step: 1 | 2 | 3; seq: number } | null;
  onUpdateProject: (updater: (prev: GiftProject) => GiftProject) => void;
  onBackToStudio: () => void;
  onTestFullUnwrap: () => void;
  onOpenShare: () => void;
}

type WrapSubStep = 1 | 2 | 3;

const WRAP_STEPS: Array<{
  step: WrapSubStep;
  shortLabel: string;
  title: string;
  subtitle: string;
}> = [
  {
    step: 1,
    shortLabel: 'Opening & Lock',
    title: 'Opening & Lock',
    subtitle:
      'Choose how your recipient unwraps this gift, pick a cute opening character, and set an optional passcode lock.',
  },
  {
    step: 2,
    shortLabel: 'Atmosphere, Intro & Finale',
    title: 'Atmosphere, Intro & Finale',
    subtitle:
      'Set the full-screen background, parting intro curtain, instrumental music, chapter order, and finale card theme.',
  },
  {
    step: 3,
    shortLabel: 'Preview, QR & Share',
    title: 'Preview, QR Codes & Share',
    subtitle:
      'Test the complete recipient experience, generate your share link, and download a custom photo or heart QR code.',
  },
];

const MOOD_ICONS: Record<GiftMood, typeof Heart> = {
  sweet: Flower2,
  cozy: Flame,
  playful: Heart,
  dramatic: Sparkles,
};

const MASCOT_OPTIONS: Array<{ id: PopupMascotKind; label: string }> = [
  { id: 'bear', label: 'Honey Bear' },
  { id: 'kitten', label: 'Cream Kitten' },
  { id: 'bunny', label: 'Fluffy Bunny' },
  { id: 'shiba', label: 'Blushing Shiba' },
];

function BgmTrackIcon({
  icon,
  className = 'h-4 w-4',
}: {
  icon: AmbientBgmOption['icon'];
  className?: string;
}) {
  switch (icon) {
    case 'piano':
      return <Piano className={className} aria-hidden="true" />;
    case 'strings':
      return <Music2 className={className} aria-hidden="true" />;
    case 'guitar':
      return <Music className={className} aria-hidden="true" />;
    case 'harp':
      return <Sparkles className={className} aria-hidden="true" />;
    case 'chime':
      return <Bell className={className} aria-hidden="true" />;
    case 'silent':
      return <VolumeX className={className} aria-hidden="true" />;
  }
}

export function WrapAndFlowStage({
  project,
  freeGiftUsed = false,
  premiumPass = null,
  requestedWrapStep = null,
  onUpdateProject,
  onBackToStudio,
  onTestFullUnwrap,
  onOpenShare,
}: WrapAndFlowStageProps) {
  const hasActivePremiumPass = Boolean(
    premiumPass?.active && premiumPass.giftsRemaining > 0
  );
  const pricing = useMemo(
    () =>
      calculateGiftPricing(project, {
        freeGiftUsed,
        hasActivePremiumPass,
        premiumGiftsRemaining: premiumPass?.giftsRemaining,
      }),
    [project, freeGiftUsed, hasActivePremiumPass, premiumPass?.giftsRemaining]
  );
  const [wrapStep, setWrapStep] = useState<WrapSubStep>(
    requestedWrapStep?.step ?? 1
  );

  useEffect(() => {
    if (requestedWrapStep?.step) {
      setWrapStep(requestedWrapStep.step);
    }
  }, [requestedWrapStep?.seq, requestedWrapStep?.step]);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [previewSeed, setPreviewSeed] = useState(0);
  const [previewCompleted, setPreviewCompleted] = useState(false);
  const [previewCurtainActive, setPreviewCurtainActive] = useState(false);
  const [previewCurtainSeed, setPreviewCurtainSeed] = useState(0);
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);
  const [previewingBgm, setPreviewingBgm] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const gifInputRef = useRef<HTMLInputElement | null>(null);
  const lockPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const bgmControllerRef = useRef<ReturnType<typeof createAmbientChimeController> | null>(null);

  const moodConfig = getMoodConfig(project.mood);
  const bgPreset = getGiftBackgroundPreset(project.backgroundPreset, project.mood);
  const darkSurface = bgPreset.isDark;
  const openingMeta = getOpeningVariantMeta(project.openingVariant);
  const revealFlow = normalizeRevealFlow(project.revealFlow);
  const yesNoGate = {
    ...DEFAULT_YES_NO_GATE,
    ...project.yesNoGate,
  };
  const lockLength = resolvePasscodeLength(project.lock);
  const lockStyle: LockVisualStyle =
    project.lock.style === 'heart_keypad' ? 'heart_keypad' : 'classic';
  const lockPlacement: LockPlacement =
    project.lock.placement === 'mid_gift' ? 'mid_gift' : 'before_open';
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
  const activeCurtainTheme = normalizeFlowerCurtainTheme(project.curtainTheme);
  const openingEffectMeta = getOpeningEffectOption(activeOpeningEffect);
  const curtainThemeMeta = getFlowerCurtainThemeOption(activeCurtainTheme);
  const activeBgmTrack = resolveProjectAmbientTrack(project);
  const activeBgmMeta = getAmbientBgmOption(activeBgmTrack);

  // Stop any live BGM preview controller cleanly on unmount or when switching steps
  const stopBgmPreview = () => {
    bgmControllerRef.current?.stop();
    setPreviewingBgm(false);
  };

  useEffect(() => {
    return () => {
      bgmControllerRef.current?.stop();
    };
  }, []);

  useEffect(() => {
    if (previewingBgm && bgmControllerRef.current) {
      if (activeBgmTrack === 'none') {
        stopBgmPreview();
      } else {
        audioCoordinator.notifyBgmStarted();
        bgmControllerRef.current.start(project.mood, activeBgmTrack);
      }
    }
  }, [activeBgmTrack, project.mood, previewingBgm]);

  const toggleBgmPreview = () => {
    if (activeBgmTrack === 'none') return;
    if (!bgmControllerRef.current) {
      bgmControllerRef.current = createAmbientChimeController();
    }
    if (previewingBgm) {
      stopBgmPreview();
    } else {
      audioCoordinator.notifyBgmStarted();
      bgmControllerRef.current.start(project.mood, activeBgmTrack);
      setPreviewingBgm(true);
    }
  };

  const goToWrapStep = (next: WrapSubStep) => {
    setWrapStep(next);
    if (next !== 2) {
      stopBgmPreview();
    }
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Collect existing Polaroid photos so creator can reuse one in Heart-Photo Keypad Lock
  const giftPhotoCandidates = useMemo(() => {
    const urls: Array<{ id: string; url: string; label: string }> = [];
    for (const ch of project.chapters) {
      if (ch.type === 'polaroids') {
        for (const photo of ch.data.photos) {
          if (photo.imageUrl && !urls.some((u) => u.url === photo.imageUrl)) {
            urls.push({
              id: photo.id,
              url: photo.imageUrl,
              label: photo.caption || 'Gift photo',
            });
          }
        }
      }
    }
    return urls.slice(0, 6);
  }, [project.chapters]);

  const shareUrl = useMemo(() => {
    const origin =
      typeof window !== 'undefined' && window.location.origin
        ? window.location.origin
        : 'https://dearly-made.vercel.app';
    return `${origin}/gift/${project.id}`;
  }, [project.id]);

  const triggerPreviewCurtain = () => {
    if (activeOpeningEffect === 'none') return;
    setPreviewCurtainSeed((s) => s + 1);
    setPreviewCurtainActive(true);
  };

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
    if (activeOpeningEffect !== 'none') {
      setPreviewCurtainSeed((s) => s + 1);
      setPreviewCurtainActive(true);
    }
  };

  const handleUploadPopupGif = async (file: File | null) => {
    if (!file) return;
    setMediaNotice(null);
    try {
      const prepared = await prepareLocalImageMedia(file);
      onUpdateProject((prev) =>
        updateYesNoGateInProject(prev, { customGifUrl: prepared.url })
      );
    } catch (err) {
      setMediaNotice(
        err instanceof Error ? err.message : 'Could not read that image/GIF file.'
      );
    }
  };

  const handleUploadLockPhoto = async (file: File | null) => {
    if (!file) return;
    setMediaNotice(null);
    try {
      const prepared = await prepareLocalImageMedia(file);
      onUpdateProject((prev) => ({
        ...prev,
        lock: {
          ...prev.lock,
          enabled: true,
          style: 'heart_keypad',
          photoUrl: prepared.url,
        },
        updatedAt: new Date().toISOString(),
      }));
    } catch (err) {
      setMediaNotice(
        err instanceof Error ? err.message : 'Could not read that portrait photo.'
      );
    }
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

  const handleCopyPublishedUrl = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        setCopiedLink(true);
        window.setTimeout(() => setCopiedLink(false), 2200);
      }
    } catch {
      // Ignore clipboard failures cleanly
    }
  };

  const activePacingLabel =
    project.openingVariant === 'keepsake_book'
      ? 'Interactive 3D Book Pages'
      : REVEAL_PACING_OPTIONS.find((opt) => opt.id === revealFlow.pacing)?.label ??
        'Layered Keepsake Stack';

  const activeGatesSummary = [
    yesNoGate.enabled ? 'Cute Popup (1st)' : null,
    project.lock.enabled
      ? lockPlacement === 'mid_gift'
        ? 'Mid-Gift Secret Padlock'
        : lockStyle === 'heart_keypad'
          ? 'Heart Keypad Lock (2nd)'
          : 'Passcode Lock (2nd)'
      : null,
  ]
    .filter(Boolean)
    .join(' → ');

  const currentStepMeta = WRAP_STEPS[wrapStep - 1];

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
              <span className="font-semibold text-teal-dark">
                3. Wrap &amp; Style ({wrapStep}/3)
              </span>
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
        {/* Slim 3-Step Sub-Navigation Header */}
        <div
          data-testid="wrap-substep-header"
          className="mb-6 rounded-3xl border border-hairline bg-ivory/90 p-4 shadow-2xs sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-rose-deep">
                Step {wrapStep} of 3 &middot; {currentStepMeta.shortLabel}
              </p>
              <h1 className="mt-0.5 font-serif text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                {currentStepMeta.title}
              </h1>
              <p className="mt-1 max-w-2xl text-xs text-ink-muted sm:text-sm">
                {currentStepMeta.subtitle}
              </p>
            </div>

            {/* Step Pill Switcher */}
            <nav
              aria-label="Wrap and share steps"
              className="flex flex-wrap items-center gap-1.5"
            >
              {WRAP_STEPS.map((item) => {
                const isActive = wrapStep === item.step;
                const isPast = wrapStep > item.step;
                return (
                  <button
                    key={item.step}
                    type="button"
                    data-testid={`wrap-step-${item.step}`}
                    aria-current={isActive ? 'step' : undefined}
                    onClick={() => goToWrapStep(item.step)}
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                      isActive
                        ? 'border-teal bg-teal text-ivory shadow-2xs'
                        : isPast
                          ? 'border-teal/40 bg-teal-soft/55 text-teal-dark hover:bg-teal-soft'
                          : 'border-hairline bg-parchment/50 text-ink-muted hover:border-gold/80 hover:text-ink'
                    }`}
                  >
                    <span
                      className={`inline-flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold ${
                        isActive
                          ? 'bg-ivory/25 text-ivory'
                          : isPast
                            ? 'bg-teal text-ivory'
                            : 'bg-ivory text-ink-subtle'
                      }`}
                    >
                      {isPast ? <Check className="h-2.5 w-2.5" strokeWidth={3} /> : item.step}
                    </span>
                    <span className="hidden sm:inline">{item.shortLabel}</span>
                    <span className="sm:hidden">Step {item.step}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-7">
          {/* LEFT COLUMN: Sequential Sub-Screens (1, 2, or 3) */}
          <div className="space-y-6 lg:col-span-7">
            {/* ==============================================================
                WRAP SCREEN 1 — OPENING & LOCK
               ============================================================== */}
            {wrapStep === 1 && (
              <div data-testid="wrap-screen-1" className="space-y-6">
                {/* 1A. OPENING STYLE & KEEPSAKE BOX */}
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
                        Opening Style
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

                  {/* Modular Keepsake Box Customizer */}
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

                  {/* Cover & Link Preview Teaser */}
                  <div className="mt-5 border-t border-hairline/75 pt-4">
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

                {/* 1B. OPENING POPUP & PASSCODE LOCK */}
                <section
                  aria-labelledby="wrap-gates-heading"
                  data-testid="wrap-gates-card"
                  className="card-paper rounded-3xl border border-hairline p-5 shadow-[var(--shadow-card)] sm:p-6"
                >
                  <div className="flex items-center gap-2">
                    <h2
                      id="wrap-gates-heading"
                      className="font-serif text-2xl font-semibold text-ink"
                    >
                      Opening Popup &amp; Secret Lock
                    </h2>
                    <ContextualHintPopoverButton hintId="wrap-locks" />
                  </div>
                  <p className="mt-0.5 text-xs text-ink-muted sm:text-sm">
                    Pick a cute character companion for the opening question and optionally add a secret passcode.
                  </p>

                  {mediaNotice && (
                    <p
                      role="alert"
                      className="mt-4 rounded-xl border border-crimson/35 bg-rose-soft/50 px-3.5 py-2 text-xs font-medium text-crimson"
                    >
                      {mediaNotice}
                    </p>
                  )}

                  {/* Opening Teaser Popup */}
                  <div className="mt-5 rounded-2xl border border-hairline bg-ivory/80 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-soft text-rose-deep">
                          <MessageCircleHeart className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div>
                          <p className="font-serif text-xl font-semibold text-ink">
                            Opening Teaser Popup{' '}
                            <span className="font-sans text-[11px] font-semibold uppercase tracking-wider text-teal-dark">
                              &middot; Shown 1st
                            </span>
                          </p>
                          <p className="text-xs text-ink-muted">
                            Cute animated character asks &ldquo;Do you want to see it?&rdquo; with a playful pleading &ldquo;No&rdquo; reaction before any lock.
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        role="switch"
                        data-testid="yesno-gate-toggle"
                        aria-checked={yesNoGate.enabled}
                        aria-label="Toggle opening teaser popup"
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
                      <div className="mt-4 space-y-4 border-t border-hairline/75 pt-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <p className="text-xs font-semibold text-ink-muted">
                              Cute Character Companion
                            </p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 rounded-2xl border border-hairline bg-parchment/60 p-1">
                              {MASCOT_OPTIONS.map((opt) => {
                                const active =
                                  (yesNoGate.mascot ?? 'bear') === opt.id &&
                                  !yesNoGate.customGifUrl;
                                return (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    aria-pressed={active}
                                    data-testid={`yesno-mascot-${opt.id}`}
                                    onClick={() =>
                                      onUpdateProject((prev) =>
                                        updateYesNoGateInProject(prev, {
                                          mascot: opt.id,
                                          customGifUrl: undefined,
                                        })
                                      )
                                    }
                                    className={`min-h-[32px] rounded-full px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                                      active
                                        ? 'bg-teal text-ivory'
                                        : 'text-ink-muted hover:text-ink'
                                    }`}
                                  >
                                    {opt.label}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <input
                              ref={gifInputRef}
                              type="file"
                              accept="image/gif,image/webp,image/png,image/jpeg"
                              className="hidden"
                              onChange={(e) => {
                                void handleUploadPopupGif(e.target.files?.[0] ?? null);
                                e.target.value = '';
                              }}
                            />
                            {yesNoGate.customGifUrl ? (
                              <div className="inline-flex items-center gap-2 rounded-xl border border-hairline bg-parchment/55 px-2.5 py-1.5">
                                <img
                                  src={yesNoGate.customGifUrl}
                                  alt="Custom popup GIF preview"
                                  width={32}
                                  height={32}
                                  loading="lazy"
                                  decoding="async"
                                  className="h-8 w-8 rounded-lg object-cover"
                                />
                                <span className="text-[11px] font-semibold text-teal-dark">
                                  Custom GIF active
                                </span>
                                <button
                                  type="button"
                                  aria-label="Remove custom popup GIF"
                                  onClick={() =>
                                    onUpdateProject((prev) =>
                                      updateYesNoGateInProject(prev, {
                                        customGifUrl: undefined,
                                      })
                                    )
                                  }
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted hover:bg-rose-soft hover:text-crimson"
                                >
                                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                data-testid="yesno-upload-gif-btn"
                                onClick={() => gifInputRef.current?.click()}
                                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-hairline bg-ivory px-3 py-1.5 text-xs font-semibold text-ink-muted transition-colors hover:border-teal/60 hover:text-ink whitespace-nowrap"
                              >
                                <ImagePlus className="h-3.5 w-3.5 text-teal" aria-hidden="true" />
                                <span>Upload Custom GIF</span>
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                              Pleading &ldquo;No&rdquo; Reaction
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
                      </div>
                    )}
                  </div>

                  {/* Secret Passcode Lock */}
                  <div className="mt-4 rounded-2xl border border-hairline bg-ivory/80 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold-soft text-gold-deep">
                          <Lock className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div>
                          <p className="font-serif text-xl font-semibold text-ink">
                            Secret Passcode Lock{' '}
                            <span className="font-sans text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                              &middot; Shown 2nd
                            </span>
                          </p>
                          <p className="text-xs text-ink-muted">
                            Require a 4-digit or 6-digit meaningful date after the opening popup.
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
                      <div className="mt-4 space-y-4 border-t border-hairline/75 pt-4">
                        {/* Lock Placement */}
                        <div>
                          <p className="mb-1.5 text-xs font-semibold text-ink-muted">
                            Where the Lock Appears
                          </p>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {(
                              [
                                {
                                  id: 'before_open',
                                  label: 'Before Gift Opens',
                                  desc: 'Unlock right after the opening popup before unwrapping',
                                },
                                {
                                  id: 'mid_gift',
                                  label: 'Mid-Gift Secret Padlock',
                                  desc: 'Show cover & quote first, then unlock with rose-wreath reveal',
                                },
                              ] as Array<{
                                id: LockPlacement;
                                label: string;
                                desc: string;
                              }>
                            ).map((opt) => {
                              const active = lockPlacement === opt.id;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  aria-pressed={active}
                                  data-testid={`lock-placement-${opt.id}`}
                                  onClick={() =>
                                    onUpdateProject((prev) => ({
                                      ...prev,
                                      lock: { ...prev.lock, placement: opt.id },
                                      updatedAt: new Date().toISOString(),
                                    }))
                                  }
                                  className={`flex flex-col items-start rounded-xl border-2 px-3 py-2 text-left transition-colors ${
                                    active
                                      ? 'border-teal bg-teal-soft/45'
                                      : 'border-hairline bg-parchment/40 hover:border-gold/80'
                                  }`}
                                >
                                  <span className="flex w-full items-center justify-between text-xs font-semibold text-ink">
                                    <span>{opt.label}</span>
                                    {active && (
                                      <Check className="h-3.5 w-3.5 text-teal-dark" aria-hidden="true" />
                                    )}
                                  </span>
                                  <span className="mt-0.5 text-[11px] leading-snug text-ink-muted">
                                    {opt.desc}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Lock Visual Style */}
                        <div>
                          <p className="mb-1.5 text-xs font-semibold text-ink-muted">
                            Lock Visual Style
                          </p>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {(
                              [
                                {
                                  id: 'classic',
                                  label: 'Classic Lock',
                                  desc: 'Minimal heirloom stationery card & numeric keypad',
                                },
                                {
                                  id: 'heart_keypad',
                                  label: 'Heart-Photo Keypad Lock',
                                  desc: 'Scalloped heart portrait frame beside 1–9, *, 0, # keypad',
                                },
                              ] as Array<{
                                id: LockVisualStyle;
                                label: string;
                                desc: string;
                              }>
                            ).map((opt) => {
                              const active = lockStyle === opt.id;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  aria-pressed={active}
                                  data-testid={`lock-style-${opt.id}`}
                                  onClick={() =>
                                    onUpdateProject((prev) => ({
                                      ...prev,
                                      lock: { ...prev.lock, style: opt.id },
                                      updatedAt: new Date().toISOString(),
                                    }))
                                  }
                                  className={`flex flex-col items-start rounded-xl border-2 px-3 py-2 text-left transition-colors ${
                                    active
                                      ? 'border-teal bg-teal-soft/45'
                                      : 'border-hairline bg-parchment/40 hover:border-gold/80'
                                  }`}
                                >
                                  <span className="flex w-full items-center justify-between text-xs font-semibold text-ink">
                                    <span>{opt.label}</span>
                                    {active && (
                                      <Check className="h-3.5 w-3.5 text-teal-dark" aria-hidden="true" />
                                    )}
                                  </span>
                                  <span className="mt-0.5 text-[11px] leading-snug text-ink-muted">
                                    {opt.desc}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Portrait Photo Picker for Heart-Photo Keypad Lock */}
                        {lockStyle === 'heart_keypad' && (
                          <div
                            data-testid="heart-lock-photo-picker"
                            className="rounded-xl border border-hairline bg-parchment/45 p-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <p className="text-xs font-semibold text-ink">
                                  Heart Frame Portrait Photo
                                </p>
                                <p className="text-[11px] text-ink-muted">
                                  Pick a gift photo or upload one from your device (stays local until you share).
                                </p>
                              </div>
                              <input
                                ref={lockPhotoInputRef}
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  void handleUploadLockPhoto(e.target.files?.[0] ?? null);
                                  e.target.value = '';
                                }}
                              />
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  data-testid="heart-lock-upload-photo-btn"
                                  onClick={() => lockPhotoInputRef.current?.click()}
                                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-hairline bg-ivory px-3 py-1 text-xs font-semibold text-ink hover:border-teal/60"
                                >
                                  <ImagePlus className="h-3.5 w-3.5 text-teal" aria-hidden="true" />
                                  <span>{project.lock.photoUrl ? 'Change Photo' : 'Upload Photo'}</span>
                                </button>
                                {project.lock.photoUrl && (
                                  <button
                                    type="button"
                                    aria-label="Remove heart lock portrait photo"
                                    onClick={() =>
                                      onUpdateProject((prev) => ({
                                        ...prev,
                                        lock: { ...prev.lock, photoUrl: undefined },
                                        updatedAt: new Date().toISOString(),
                                      }))
                                    }
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-hairline bg-ivory text-ink-muted hover:text-crimson"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                )}
                              </div>
                            </div>

                            {(project.lock.photoUrl || giftPhotoCandidates.length > 0) && (
                              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                                {project.lock.photoUrl && (
                                  <div className="inline-flex items-center gap-2 rounded-full border border-teal/50 bg-ivory py-1 pr-2.5 pl-1">
                                    <img
                                      src={project.lock.photoUrl}
                                      alt="Selected heart frame portrait"
                                      width={28}
                                      height={28}
                                      loading="lazy"
                                      decoding="async"
                                      className="h-7 w-7 rounded-full object-cover"
                                    />
                                    <span className="text-[11px] font-semibold text-teal-dark">
                                      Active portrait
                                    </span>
                                  </div>
                                )}
                                {giftPhotoCandidates.map((cand) => {
                                  const selected = project.lock.photoUrl === cand.url;
                                  return (
                                    <button
                                      key={cand.id}
                                      type="button"
                                      title={`Use "${cand.label}"`}
                                      onClick={() =>
                                        onUpdateProject((prev) => ({
                                          ...prev,
                                          lock: { ...prev.lock, photoUrl: cand.url },
                                          updatedAt: new Date().toISOString(),
                                        }))
                                      }
                                      className={`h-9 w-9 overflow-hidden rounded-full border-2 transition-transform hover:scale-105 ${
                                        selected
                                          ? 'border-teal ring-2 ring-teal/35'
                                          : 'border-ivory shadow-2xs'
                                      }`}
                                    >
                                      <img
                                        src={cand.url}
                                        alt={cand.label}
                                        width={36}
                                        height={36}
                                        loading="lazy"
                                        decoding="async"
                                        className="h-full w-full object-cover"
                                      />
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        )}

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
                              placeholder="The day we met"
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
                </section>
              </div>
            )}

            {/* ==============================================================
                WRAP SCREEN 2 — ATMOSPHERE, INTRO & FINALE
               ============================================================== */}
            {wrapStep === 2 && (
              <div data-testid="wrap-screen-2" className="space-y-6">
                {/* 2A. GIFT BACKGROUND, INTRO CURTAIN, INSTRUMENTAL BGM & MOOD */}
                <section
                  aria-labelledby="wrap-atmosphere-heading"
                  data-testid="wrap-atmosphere-card"
                  className="card-paper rounded-3xl border border-hairline p-5 shadow-[var(--shadow-card)] sm:p-6"
                >
                  <h2
                    id="wrap-atmosphere-heading"
                    className="font-serif text-2xl font-semibold text-ink"
                  >
                    Background, Intro Curtain &amp; Music
                  </h2>
                  <p className="mt-0.5 text-xs text-ink-muted sm:text-sm">
                    Customize the full-screen canvas behind your gift, the parting intro curtain, and instrumental background music.
                  </p>

                  {/* Full-Screen Gift Background Presets */}
                  <div className="mt-5">
                    <div className="mb-2 flex items-baseline justify-between gap-2">
                      <p className="text-xs font-semibold text-ink-muted">
                        Full-Screen Gift Background
                      </p>
                      <span className="text-[11px] font-medium text-teal-dark">
                        {bgPreset.label}
                      </span>
                    </div>
                    <div
                      data-testid="gift-background-selector"
                      className="grid grid-cols-2 gap-2.5 sm:grid-cols-3"
                    >
                      {GIFT_BACKGROUND_PRESETS.map((preset) => {
                        const active = bgPreset.id === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            aria-pressed={active}
                            data-testid={`wrap-bg-${preset.id}`}
                            onClick={() =>
                              onUpdateProject((prev) =>
                                updateBackgroundPresetInProject(prev, preset.id)
                              )
                            }
                            className={`group flex flex-col items-start overflow-hidden rounded-2xl border-2 text-left transition-all ${
                              active
                                ? 'border-teal bg-teal-soft/40 shadow-xs'
                                : 'border-hairline bg-ivory/90 hover:border-gold/80'
                            }`}
                          >
                            <div
                              className="relative h-12 w-full border-b border-hairline/60"
                              style={preset.swatchStyle}
                            >
                              {active && (
                                <span
                                  aria-hidden="true"
                                  className="absolute right-2 top-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-teal text-ivory shadow-xs"
                                >
                                  <Check className="h-3 w-3" strokeWidth={2.5} />
                                </span>
                              )}
                              <span
                                className={`absolute bottom-1.5 left-2 rounded-full px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider ${
                                  preset.isDark
                                    ? 'bg-black/35 text-[#FAF5EB]'
                                    : 'bg-white/75 text-[#233329]'
                                }`}
                              >
                                {preset.isDark ? 'Dark' : 'Light'}
                              </span>
                            </div>
                            <div className="px-3 py-2">
                              <span className="block text-xs font-semibold text-ink">
                                {preset.label}
                              </span>
                              <span className="mt-0.5 block text-[10px] leading-snug text-ink-muted line-clamp-2">
                                {preset.description}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Intro Curtain Effect + 3 Flower Palettes */}
                  <div className="mt-5 border-t border-hairline/75 pt-5">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-ink-muted">
                          Curtain-Part Intro &amp; Celebration Effect
                        </p>
                        <p className="text-[11px] text-ink-subtle">
                          Blooms outward from center, then parts like curtains to reveal the gift.
                        </p>
                      </div>
                      {activeOpeningEffect !== 'none' && (
                        <button
                          type="button"
                          data-testid="preview-curtain-intro-btn"
                          onClick={triggerPreviewCurtain}
                          className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full border border-teal/40 bg-teal-soft/55 px-3 py-1 text-[11px] font-semibold text-teal-dark transition-colors hover:bg-teal hover:text-ivory whitespace-nowrap"
                        >
                          <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                          <span>Preview Curtain</span>
                        </button>
                      )}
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
                            onClick={() => {
                              onUpdateProject((prev) =>
                                updateOpeningEffectInProject(
                                  prev,
                                  effectOpt.id as OpeningEffectId
                                )
                              );
                              if (effectOpt.id !== 'none') {
                                setPreviewCurtainSeed((s) => s + 1);
                                setPreviewCurtainActive(true);
                              } else {
                                setPreviewCurtainActive(false);
                              }
                            }}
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

                    {activeOpeningEffect === 'flowers' && (
                      <div
                        data-testid="flower-curtain-theme-selector"
                        className="mt-3.5 rounded-2xl border border-hairline bg-parchment/55 p-3.5"
                      >
                        <p className="mb-2 text-xs font-semibold text-ink-muted">
                          Flower Curtain Palette
                        </p>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                          {FLOWER_CURTAIN_THEMES.map((theme) => {
                            const active = activeCurtainTheme === theme.id;
                            return (
                              <button
                                key={theme.id}
                                type="button"
                                aria-pressed={active}
                                data-testid={`wrap-curtain-theme-${theme.id}`}
                                onClick={() => {
                                  onUpdateProject((prev) =>
                                    updateFlowerCurtainThemeInProject(prev, theme.id)
                                  );
                                  setPreviewCurtainSeed((s) => s + 1);
                                  setPreviewCurtainActive(true);
                                }}
                                className={`flex flex-col items-start rounded-xl border-2 px-3 py-2 text-left transition-colors ${
                                  active
                                    ? 'border-teal bg-ivory shadow-2xs'
                                    : 'border-hairline bg-ivory/75 hover:border-gold/80'
                                }`}
                              >
                                <div className="flex w-full items-center justify-between gap-1.5">
                                  <span className="inline-flex items-center gap-1" aria-hidden="true">
                                    {theme.swatchColors.map((hex) => (
                                      <span
                                        key={hex}
                                        className="h-3.5 w-3.5 rounded-full border border-white/80 shadow-2xs"
                                        style={{ backgroundColor: hex }}
                                      />
                                    ))}
                                  </span>
                                  {active && (
                                    <Check className="h-3.5 w-3.5 text-teal-dark" aria-hidden="true" />
                                  )}
                                </div>
                                <span className="mt-1.5 text-xs font-semibold text-ink">
                                  {theme.label}
                                </span>
                                <span className="mt-0.5 text-[10px] leading-snug text-ink-muted">
                                  {theme.description}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Instrumental Background Music Picker */}
                  <div className="mt-5 border-t border-hairline/75 pt-5">
                    <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-ink-muted">
                          Instrumental Background Music
                        </p>
                        <p className="text-[11px] text-ink-subtle">
                          Plays softly behind the gift and pauses automatically whenever Spotify or YouTube plays.
                        </p>
                      </div>
                      {activeBgmTrack !== 'none' && (
                        <button
                          type="button"
                          data-testid="wrap-bgm-preview-btn"
                          onClick={toggleBgmPreview}
                          className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                            previewingBgm
                              ? 'border-teal bg-teal text-ivory'
                              : 'border-teal/40 bg-teal-soft/55 text-teal-dark hover:bg-teal hover:text-ivory'
                          }`}
                        >
                          {previewingBgm ? (
                            <>
                              <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                              <span>Stop Preview</span>
                            </>
                          ) : (
                            <>
                              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Preview: {activeBgmMeta.label}</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    <div
                      data-testid="wrap-bgm-selector"
                      className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3"
                    >
                      {AMBIENT_BGM_OPTIONS.map((opt) => {
                        const active = activeBgmTrack === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={active}
                            data-testid={`wrap-bgm-${opt.id}`}
                            onClick={() =>
                              onUpdateProject((prev) =>
                                updateAmbientTrackInProject(
                                  prev,
                                  opt.id as AmbientBgmTrackId
                                )
                              )
                            }
                            className={`flex items-start gap-2.5 rounded-2xl border-2 px-3 py-2.5 text-left transition-colors ${
                              active
                                ? 'border-teal bg-teal-soft/45'
                                : 'border-hairline bg-ivory/85 hover:border-gold/80'
                            }`}
                          >
                            <span
                              className={`mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl ${
                                active
                                  ? 'bg-teal text-ivory'
                                  : 'bg-parchment text-ink-muted'
                              }`}
                            >
                              <BgmTrackIcon icon={opt.icon} className="h-3.5 w-3.5" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-xs font-semibold text-ink">
                                {opt.label}
                              </span>
                              <span className="mt-0.5 block text-[10px] leading-snug text-ink-muted">
                                {opt.description}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Gift Mood / Motion Tempo */}
                  <div className="mt-5 border-t border-hairline/75 pt-5">
                    <p className="mb-2 text-xs font-semibold text-ink-muted">
                      Gift Mood &amp; Motion Rhythm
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
                </section>

                {/* 2B. ORDER, FLOW & ANIMATIONS */}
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
                      Chapter Sequence &amp; Reveal Flow
                    </h2>
                    <p className="mt-0.5 text-xs text-ink-muted sm:text-sm">
                      Arrange the order of your keepsakes and how they unfold once opened.
                    </p>
                  </div>

                  {/* Chapter Sequence */}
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
                          const isLockedUniverse =
                            isMemoryUniversePolaroidsChapter(chapter);
                          const isDragging = !isLockedUniverse && dragIndex === idx;
                          const isDropTarget =
                            !isLockedUniverse &&
                            dragOverIndex === idx &&
                            dragIndex !== null &&
                            dragIndex !== idx;
                          const nextChapter = project.chapters[idx + 1];
                          const prevChapter = project.chapters[idx - 1];
                          const cantMoveDown =
                            idx === project.chapters.length - 1 ||
                            isLockedUniverse ||
                            Boolean(
                              nextChapter &&
                                isMemoryUniversePolaroidsChapter(nextChapter)
                            );
                          const cantMoveUp =
                            idx === 0 ||
                            isLockedUniverse ||
                            Boolean(
                              prevChapter &&
                                isMemoryUniversePolaroidsChapter(prevChapter)
                            );

                          return (
                            <li
                              key={chapter.id}
                              draggable={!isLockedUniverse}
                              data-testid={`flow-order-item-${chapter.type}`}
                              onDragStart={() => {
                                if (!isLockedUniverse) setDragIndex(idx);
                              }}
                              onDragOver={(e) => {
                                if (isLockedUniverse) return;
                                e.preventDefault();
                                if (dragOverIndex !== idx) setDragOverIndex(idx);
                              }}
                              onDrop={(e) => {
                                e.preventDefault();
                                if (
                                  !isLockedUniverse &&
                                  dragIndex !== null &&
                                  dragIndex !== idx
                                ) {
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
                                isLockedUniverse
                                  ? 'border-gold/65 bg-gold-soft/35'
                                  : isDropTarget
                                    ? 'border-teal bg-teal-soft/55'
                                    : isDragging
                                      ? 'border-gold bg-parchment/80 opacity-65'
                                      : 'border-hairline bg-parchment/40'
                              }`}
                            >
                              <div className="flex min-w-0 flex-wrap items-center gap-2">
                                {isLockedUniverse ? (
                                  <Lock
                                    className="h-4 w-4 shrink-0 text-gold-deep"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <GripVertical
                                    className="h-4 w-4 shrink-0 cursor-grab text-ink-subtle/75"
                                    aria-hidden="true"
                                  />
                                )}
                                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-hairline bg-ivory text-xs font-semibold text-teal-dark tabular-nums">
                                  {idx + 1}
                                </span>
                                <span className="truncate text-sm font-semibold text-ink">
                                  <span className="mr-1.5" aria-hidden="true">
                                    {meta.emoji}
                                  </span>
                                  {isLockedUniverse
                                    ? 'Images · 3D Galaxy'
                                    : meta.label}
                                </span>
                                {isLockedUniverse && (
                                  <span
                                    data-testid="flow-order-universe-locked-badge"
                                    className="rounded-full bg-gold/25 px-2.5 py-0.5 text-[10px] font-semibold text-[#684E24]"
                                  >
                                    🔒 Always shown last after all other keepsakes
                                  </span>
                                )}
                              </div>

                              <div className="flex shrink-0 items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={cantMoveUp}
                                  aria-label={`Move ${meta.label} up`}
                                  data-testid={`flow-move-up-${chapter.type}`}
                                  onClick={() =>
                                    onUpdateProject((prev) =>
                                      moveChapterInProject(prev, chapter.id, 'up')
                                    )
                                  }
                                  className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-hairline bg-ivory text-ink-muted transition-colors hover:border-teal/60 hover:text-teal disabled:cursor-not-allowed disabled:opacity-35"
                                >
                                  <ArrowUp className="h-4 w-4" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  disabled={cantMoveDown}
                                  aria-label={`Move ${meta.label} down`}
                                  data-testid={`flow-move-down-${chapter.type}`}
                                  onClick={() =>
                                    onUpdateProject((prev) =>
                                      moveChapterInProject(prev, chapter.id, 'down')
                                    )
                                  }
                                  className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-hairline bg-ivory text-ink-muted transition-colors hover:border-teal/60 hover:text-teal disabled:cursor-not-allowed disabled:opacity-35"
                                >
                                  <ArrowDown className="h-4 w-4" aria-hidden="true" />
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

                  {/* How Chapters Appear */}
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
                      <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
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
                                  updateRevealFlowInProject(prev, {
                                    pacing: option.id,
                                  })
                                )
                              }
                              className={`flex h-full w-full flex-col items-start rounded-2xl border-2 px-3.5 py-2.5 text-left transition-colors ${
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

                {/* 2C. SCRAPBOOK COVER, QUOTE & FINALE CARD THEME */}
                <ScrapbookAndEndingStudioCard
                  project={project}
                  giftPhotoCandidates={giftPhotoCandidates}
                  onUpdateProject={onUpdateProject}
                />
              </div>
            )}

            {/* ==============================================================
                WRAP SCREEN 3 — PREVIEW, QR CODES & SHARE
               ============================================================== */}
            {wrapStep === 3 && (
              <div data-testid="wrap-screen-3" className="space-y-6">
                {/* 3A. READY TO SEND / LIVE PREVIEW & SHARE LINK */}
                <section
                  aria-labelledby="wrap-publish-heading"
                  data-testid="wrap-publish-summary-card"
                  data-tour="studio-publish"
                  className="card-paper rounded-3xl border border-hairline p-5 shadow-[var(--shadow-card)] sm:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-hand text-xl font-medium text-rose-deep">
                        Almost yours to send
                      </p>
                      <h2
                        id="wrap-publish-heading"
                        className="mt-0.5 font-serif text-2xl font-semibold text-ink"
                      >
                        Preview &amp; Create Share Link
                      </h2>
                    </div>
                    <span
                      data-testid="wrap-price-badge"
                      data-feature-count={pricing.featureCount}
                      data-amount-paise={pricing.amountPaise}
                      title={pricing.tierDescription}
                      className={`inline-flex min-h-[34px] shrink-0 items-center rounded-full border px-3.5 py-1 text-xs font-semibold tabular-nums whitespace-nowrap ${
                        pricing.isFreeTrial
                          ? 'border-teal/40 bg-teal-soft/75 text-teal-dark'
                          : 'border-[#D8C39E] bg-[#FAF7F0] text-ink'
                      }`}
                    >
                      {pricing.badgeLabel}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted sm:text-sm">
                    {pricing.tierDescription} Your draft stays private in this browser until you click{' '}
                    <strong>Finalise &amp; Share Link</strong>.
                  </p>

                  {/* Gift Configuration Quick Summary */}
                  <div className="mt-4 grid grid-cols-1 gap-2.5 rounded-2xl border border-hairline bg-parchment/50 p-3.5 text-xs sm:grid-cols-2">
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                        Opening &amp; Gates
                      </span>
                      <p className="mt-0.5 font-semibold text-ink">
                        {openingMeta.shortLabel}
                        {activeGatesSummary ? ` · ${activeGatesSummary}` : ''}
                      </p>
                    </div>
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                        Atmosphere &amp; Music
                      </span>
                      <p className="mt-0.5 font-semibold text-ink">
                        {bgPreset.shortLabel} · {activeBgmMeta.label}
                      </p>
                    </div>
                  </div>

                  {/* Primary Preview & Publish Actions */}
                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      data-testid="step3-test-unwrap-btn"
                      onClick={onTestFullUnwrap}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-hairline bg-ivory px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-rose-deep/70 hover:bg-rose-soft/35"
                    >
                      <Play className="h-4 w-4 fill-rose-deep text-rose-deep" aria-hidden="true" />
                      <span>Test Full Unwrap</span>
                    </button>

                    <button
                      type="button"
                      data-testid="step3-create-share-link-btn"
                      onClick={onOpenShare}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full bg-teal px-6 py-2.5 text-sm font-semibold text-ivory shadow-sm transition-colors hover:bg-teal-dark sm:flex-none"
                    >
                      <Share2 className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {isGiftFinalised(project)
                          ? 'View Share Link'
                          : 'Finalise & Share Link'}
                      </span>
                    </button>
                  </div>

                  {/* Published Share URL + Quick Copy (shown once finalised) */}
                  {isGiftFinalised(project) && (
                    <div
                      data-testid="published-link-bar"
                      className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-teal/35 bg-teal-soft/40 px-3.5 py-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-teal-dark">
                          Live Share Link
                          {formatGiftExpiryDate(project.expiresAt)
                            ? ` · Active until ${formatGiftExpiryDate(project.expiresAt)}`
                            : ''}
                        </p>
                        <p className="truncate font-mono text-xs text-ink">
                          {shareUrl}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          data-testid="step3-copy-link-btn"
                          onClick={handleCopyPublishedUrl}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-full bg-ivory px-3 py-1 text-xs font-semibold text-teal-dark shadow-2xs transition-colors hover:bg-teal hover:text-ivory"
                        >
                          {copiedLink ? (
                            <>
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Copied!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Copy Link</span>
                            </>
                          )}
                        </button>
                        <a
                          href={`/gift/${project.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-teal/35 bg-ivory px-3 py-1 text-xs font-semibold text-teal-dark transition-colors hover:bg-teal hover:text-ivory"
                        >
                          <span>Open</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  )}
                </section>

                {/* 3B. VISUAL PHOTO QR & HEART QR CODE */}
                <VisualQrCodeCard
                  project={project}
                  onUpdateProject={onUpdateProject}
                />
              </div>
            )}

            {/* ==============================================================
                SEQUENTIAL BACK / NEXT FOOTER NAVIGATION
               ============================================================== */}
            <div
              data-testid="wrap-substep-footer"
              className="flex items-center justify-between gap-3 rounded-3xl border border-hairline bg-ivory/95 px-4 py-3.5 shadow-2xs sm:px-5"
            >
              {wrapStep === 1 ? (
                <button
                  type="button"
                  data-testid="wrap-prev-btn"
                  onClick={onBackToStudio}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-hairline bg-ivory px-4 py-2 text-xs font-semibold text-ink-muted transition-colors hover:border-teal/60 hover:text-ink sm:text-sm"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Back to Studio</span>
                </button>
              ) : (
                <button
                  type="button"
                  data-testid="wrap-prev-btn"
                  onClick={() => goToWrapStep((wrapStep - 1) as WrapSubStep)}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-hairline bg-ivory px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-teal/60 hover:text-teal-dark sm:text-sm"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Back</span>
                </button>
              )}

              <span className="text-xs font-medium text-ink-subtle tabular-nums">
                Step {wrapStep} of 3
              </span>

              {wrapStep < 3 ? (
                <button
                  type="button"
                  data-testid="wrap-next-btn"
                  onClick={() => goToWrapStep((wrapStep + 1) as WrapSubStep)}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-teal px-5 py-2 text-xs font-semibold text-ivory shadow-xs transition-colors hover:bg-teal-dark sm:text-sm"
                >
                  <span>Next</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  data-testid="wrap-finish-share-btn"
                  onClick={onOpenShare}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-teal px-5 py-2 text-xs font-semibold text-ivory shadow-xs transition-colors hover:bg-teal-dark sm:text-sm"
                >
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                  <span>Create Share Link</span>
                </button>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN: Sticky Live Stage Preview (shared across all 3 steps) */}
          <aside
            aria-label="Live opening preview"
            className="lg:sticky lg:top-24 lg:col-span-5"
          >
            <div
              data-testid="wrap-live-preview-card"
              data-background-preset={bgPreset.id}
              data-curtain-theme={activeCurtainTheme}
              style={bgPreset.canvasStyle}
              className={`${bgPreset.primaryTextClass} relative flex min-h-[490px] flex-col justify-between overflow-hidden rounded-3xl border p-5 shadow-[var(--shadow-card)] sm:p-6 ${
                darkSurface ? 'border-[#D4B982]/35' : 'border-hairline'
              }`}
            >
              {/* Subtle matching background texture overlay */}
              {bgPreset.overlayKind === 'gingham' && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(90deg, rgba(197,209,198,0.28) 0px, rgba(197,209,198,0.28) 24px, transparent 24px, transparent 48px), repeating-linear-gradient(0deg, rgba(226,186,192,0.22) 0px, rgba(226,186,192,0.22) 24px, transparent 24px, transparent 48px)',
                  }}
                />
              )}
              {bgPreset.overlayKind === 'starlight' && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    backgroundImage:
                      'radial-gradient(1.5px 1.5px at 18% 22%, rgba(250,244,232,0.55) 50%, transparent 100%), radial-gradient(1.2px 1.2px at 78% 18%, rgba(232,201,136,0.55) 50%, transparent 100%), radial-gradient(1.4px 1.4px at 32% 72%, rgba(250,244,232,0.4) 50%, transparent 100%), radial-gradient(1.4px 1.4px at 84% 76%, rgba(232,201,136,0.45) 50%, transparent 100%)',
                  }}
                />
              )}

              <MoodBackdrop mood={project.mood} showAmbientParticles={false} />
              {previewCurtainActive && activeOpeningEffect !== 'none' && (
                <Suspense fallback={null}>
                  <IntroCurtainOverlay
                    key={`stage-curtain-${activeOpeningEffect}-${activeCurtainTheme}-${previewCurtainSeed}`}
                    effect={activeOpeningEffect}
                    curtainTheme={activeCurtainTheme}
                    active={previewCurtainActive}
                    scope="container"
                    onComplete={() => setPreviewCurtainActive(false)}
                  />
                </Suspense>
              )}
              {!previewCurtainActive && activeOpeningEffect !== 'none' && (
                <Suspense fallback={null}>
                  <OpeningCelebrationOverlay
                    key={`stage-preview-effect-${activeOpeningEffect}-${activeCurtainTheme}`}
                    effect={activeOpeningEffect}
                    curtainTheme={activeCurtainTheme}
                    active={!previewCurtainActive}
                    darkMood={darkSurface}
                    density="preview"
                  />
                </Suspense>
              )}

              <div className="relative z-30 flex items-center justify-between gap-3">
                <div>
                  <p
                    className={`text-[11px] font-semibold uppercase tracking-[0.14em] ${bgPreset.accentTextClass}`}
                  >
                    Live Stage Preview
                  </p>
                  <p className={`text-xs font-medium ${bgPreset.secondaryTextClass}`}>
                    {bgPreset.shortLabel} &middot;{' '}
                    {activeOpeningEffect === 'flowers'
                      ? curtainThemeMeta.label
                      : openingEffectMeta.label}
                  </p>
                </div>

                <button
                  type="button"
                  data-testid="wrap-replay-opening-btn"
                  onClick={handleReplayPreview}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold shadow-2xs transition-colors whitespace-nowrap ${bgPreset.controlSurfaceClass}`}
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Replay Opening</span>
                </button>
              </div>

              {/* Active Opening Component Preview */}
              <div className="relative z-10 my-4 flex flex-1 flex-col items-center justify-center">
                {previewCompleted ? (
                  <div
                    data-testid="wrap-preview-completed"
                    className={`w-full max-w-sm rounded-3xl border p-6 text-center shadow-sm ${
                      darkSurface
                        ? 'border-[#D4B982]/40 bg-[#1B1622]/90 text-[#FAF4E8]'
                        : 'card-paper border-hairline'
                    }`}
                  >
                    <p
                      className={`font-hand text-2xl font-medium ${bgPreset.accentTextClass}`}
                    >
                      Unwrapped!
                    </p>
                    <h3
                      className={`mt-1 font-serif text-2xl font-semibold ${bgPreset.primaryTextClass}`}
                    >
                      {displayTeaser}
                    </h3>
                    <p
                      className={`mt-2 text-xs leading-relaxed ${bgPreset.secondaryTextClass}`}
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
                        isDarkTheme={darkSurface}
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
                        isDarkTheme={darkSurface}
                        onComplete={() => setPreviewCompleted(true)}
                      />
                    )}
                    {project.openingVariant === 'vintage_mailer' && (
                      <VintageMailerReveal
                        key={`live-mailer-${previewSeed}`}
                        teaserTitle={displayTeaser}
                        recipientPreview={firstLetter?.recipientName}
                        speedMultiplier={moodConfig.speedMultiplier}
                        isDarkTheme={darkSurface}
                        onComplete={() => setPreviewCompleted(true)}
                      />
                    )}
                    {project.openingVariant === 'embossed_seal' && (
                      <EmbossedSealReveal
                        key={`live-seal-${previewSeed}`}
                        teaserTitle={displayTeaser}
                        recipientPreview={firstLetter?.recipientName}
                        speedMultiplier={moodConfig.speedMultiplier}
                        isDarkTheme={darkSurface}
                        onComplete={() => setPreviewCompleted(true)}
                      />
                    )}
                  </>
                )}
              </div>

              {/* Clean unboxed summary footer */}
              <div
                className={`relative z-10 border-t pt-3 text-center text-xs ${bgPreset.dividerBorderClass} ${bgPreset.secondaryTextClass}`}
              >
                <span>Flow: {activePacingLabel}</span>
                <span aria-hidden="true"> &middot; </span>
                <span>Music: {activeBgmMeta.label}</span>
                <span aria-hidden="true"> &middot; </span>
                <span>Gates: {activeGatesSummary || 'None'}</span>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
