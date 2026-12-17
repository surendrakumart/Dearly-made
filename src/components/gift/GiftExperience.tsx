import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { RotateCcw, Volume2, VolumeX, ArrowLeft, Flag } from 'lucide-react';
import {
  DEFAULT_YES_NO_GATE,
  getMoodConfig,
  normalizeGiftProject,
  partitionChaptersWithUniverse,
  resolveDisplayTeaser,
  resolveInitialOpeningStage,
  resolveLetterMode,
  resolvePasscodeLength,
  resolveProjectAmbientTrack,
  resolveStageAfterPopup,
  type GiftChapter,
  type GiftProject,
} from '../../utils/giftProject';
import { normalizeOpenWhenData } from '../../utils/openWhen';
import {
  getGiftBackgroundPreset,
  type GiftBackgroundPreset,
} from '../../utils/giftBackgrounds';
import {
  normalizeFlowerCurtainTheme,
  normalizeOpeningEffect,
} from '../../utils/openingEffects';
import {
  expandChaptersForPagedDisplay,
  getChapterEntranceMotion,
  getChapterFlowMeta,
  normalizeRevealFlow,
} from '../../utils/revealFlow';
import {
  createAmbientChimeController,
  getAmbientBgmOption,
  type AmbientChimeController,
} from '../../utils/ambientChime';
import { audioCoordinator } from '../../utils/audioCoordinator';
import { BrandMark } from '../BrandMark';
import { LetterPaperPreview } from '../letter/LetterPaperPreview';
import { MadeJustForYouHub } from './MadeJustForYouHub';
import { MoodBackdrop } from './MoodBackdrop';
import { PasscodeGate } from './PasscodeGate';
import { PlayfulYesNoGate } from './PlayfulYesNoGate';
import { GiftBox3TapReveal } from './GiftBox3TapReveal';
import { KeepsakeBookReveal } from './KeepsakeBookReveal';
import { KeepsakeBookPages } from './KeepsakeBookPages';
import { KeepsakeCardStack } from './KeepsakeCardStack';
import { VintageMailerReveal } from './VintageMailerReveal';
import { EmbossedSealReveal } from './EmbossedSealReveal';
import {
  ClosingKeepsakeCtaCard,
  TopRightCreatePill,
} from './RecipientCreateCtas';
import { isDemoGiftId } from '../../utils/demoGifts';
import {
  buildStoryChapterScreens,
  normalizeDigicamCoverConfig,
  normalizeGiftEndingConfig,
  normalizeOpeningQuoteConfig,
} from '../../utils/scrapbookStationery';
import { RetroDigicamCoverCard } from '../stationery/RetroDigicamCoverCard';
import { PastelHighlighterQuoteCard } from '../stationery/PastelHighlighterQuoteCard';
import { CutoutScrapbookTitle } from '../stationery/CutoutScrapbookTitle';
import { MidGiftPadlockGate } from './MidGiftPadlockGate';
import { StoryChaptersPager } from './StoryChaptersPager';
import { ErrorBoundary } from '../ErrorBoundary';
import { recordGiftViewOnce } from '../../utils/giftTelemetry';
import { shouldShowPostUnwrapReferralCta } from '../../utils/referralCta';

const RecipientBouquetChapter = lazy(() =>
  import('../bouquet/RecipientBouquetChapter').then((m) => ({
    default: m.RecipientBouquetChapter,
  }))
);
const RecipientPolaroidsChapter = lazy(() =>
  import('../polaroids/RecipientPolaroidsChapter').then((m) => ({
    default: m.RecipientPolaroidsChapter,
  }))
);
const RecipientMusicChapter = lazy(() =>
  import('../music/RecipientMusicChapter').then((m) => ({
    default: m.RecipientMusicChapter,
  }))
);
const RecipientDrawingChapter = lazy(() =>
  import('../drawing/RecipientDrawingChapter').then((m) => ({
    default: m.RecipientDrawingChapter,
  }))
);
const RecipientBalloonsChapter = lazy(() =>
  import('../balloons/RecipientBalloonsChapter').then((m) => ({
    default: m.RecipientBalloonsChapter,
  }))
);
const RecipientLoveNotesChapter = lazy(() =>
  import('../loveNotes/RecipientLoveNotesChapter').then((m) => ({
    default: m.RecipientLoveNotesChapter,
  }))
);
const RecipientScratchCardChapter = lazy(() =>
  import('../scratch/RecipientScratchCardChapter').then((m) => ({
    default: m.RecipientScratchCardChapter,
  }))
);
const RecipientOpenWhenChapter = lazy(() =>
  import('../openWhen/RecipientOpenWhenChapter').then((m) => ({
    default: m.RecipientOpenWhenChapter,
  }))
);
const FinaleStage = lazy(() =>
  import('../finale/FinaleStage').then((m) => ({
    default: m.FinaleStage,
  }))
);
const InteractiveKeepsakeEnding = lazy(() =>
  import('../ending/InteractiveKeepsakeEnding').then((m) => ({
    default: m.InteractiveKeepsakeEnding,
  }))
);
const ReportGiftModal = lazy(() =>
  import('./ReportGiftModal').then((m) => ({
    default: m.ReportGiftModal,
  }))
);
const IntroCurtainOverlay = lazy(() =>
  import('./IntroCurtainOverlay').then((m) => ({
    default: m.IntroCurtainOverlay,
  }))
);
const OpeningCelebrationOverlay = lazy(() =>
  import('./OpeningCelebrationOverlay').then((m) => ({
    default: m.OpeningCelebrationOverlay,
  }))
);
const MemoryUniverseExperience = lazy(() =>
  import('../universe/MemoryUniverseExperience').then((m) => ({
    default: m.MemoryUniverseExperience,
  }))
);

interface GiftExperienceProps {
  project: GiftProject;
  mode: 'standalone' | 'preview';
}

type ExperienceStage = 'yesno' | 'locked' | 'opening' | 'revealed';

function GiftBackgroundTextureOverlay({
  preset,
}: {
  preset: GiftBackgroundPreset;
}) {
  if (preset.overlayKind === 'starlight') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
        style={{
          backgroundImage:
            'radial-gradient(1.5px 1.5px at 14% 18%, rgba(250,244,232,0.55) 50%, transparent 100%), radial-gradient(1.2px 1.2px at 78% 14%, rgba(232,201,136,0.55) 50%, transparent 100%), radial-gradient(1.6px 1.6px at 32% 44%, rgba(250,244,232,0.38) 50%, transparent 100%), radial-gradient(1.2px 1.2px at 88% 52%, rgba(232,201,136,0.45) 50%, transparent 100%), radial-gradient(1.4px 1.4px at 22% 78%, rgba(250,244,232,0.4) 50%, transparent 100%), radial-gradient(1.5px 1.5px at 66% 84%, rgba(232,201,136,0.45) 50%, transparent 100%)',
        }}
      />
    );
  }

  if (preset.overlayKind === 'gingham') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'repeating-linear-gradient(90deg, rgba(197,209,198,0.28) 0px, rgba(197,209,198,0.28) 26px, transparent 26px, transparent 52px), repeating-linear-gradient(0deg, rgba(226,186,192,0.22) 0px, rgba(226,186,192,0.22) 26px, transparent 26px, transparent 52px)',
        }}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 opacity-[0.04]"
      style={{
        backgroundImage:
          'radial-gradient(rgba(35, 51, 41, 0.7) 0.6px, transparent 0.6px)',
        backgroundSize: '18px 18px',
      }}
    />
  );
}

export function GiftExperience({
  project: rawProject,
  mode,
}: GiftExperienceProps) {
  const project = normalizeGiftProject(rawProject);
  const prefersReducedMotion = Boolean(useReducedMotion());
  const moodConfig = getMoodConfig(project.mood);
  const bgPreset = getGiftBackgroundPreset(
    project.backgroundPreset,
    project.mood
  );
  const darkSurface = bgPreset.isDark;
  const revealFlow = normalizeRevealFlow(project.revealFlow);
  const activeOpeningEffect = normalizeOpeningEffect(project.openingEffect);
  const activeCurtainTheme = normalizeFlowerCurtainTheme(project.curtainTheme);

  const sanitizedLockCode = project.lock.code.replace(/\D/g, '');
  const hasPasscode = Boolean(
    project.lock.enabled && sanitizedLockCode.length > 0
  );
  const isMidGiftLock = hasPasscode && project.lock.placement === 'mid_gift';
  const hasPreOpenPasscode = hasPasscode && !isMidGiftLock;
  const codeLength = resolvePasscodeLength(project.lock);

  const yesNoGate = {
    ...DEFAULT_YES_NO_GATE,
    ...project.yesNoGate,
  };
  const hasYesNoGate = Boolean(yesNoGate.enabled);

  // Strict opening order: Cute Popup FIRST -> Pre-Open Passcode Lock SECOND -> Opening Vessel THIRD
  const initialStage: ExperienceStage = resolveInitialOpeningStage({
    hasPopup: hasYesNoGate,
    hasPasscode: hasPreOpenPasscode,
  });

  const [stage, setStage] = useState<ExperienceStage>(initialStage);
  const [curtainActive, setCurtainActive] = useState<boolean>(
    () => initialStage === 'opening' && activeOpeningEffect !== 'none'
  );
  const [curtainRunId, setCurtainRunId] = useState(0);
  const [replaySeed, setReplaySeed] = useState(0);
  const [midGiftUnlocked, setMidGiftUnlocked] = useState(false);
  // Active index for Keepsake Book & Keepsake Stack
  const [activePageIndex, setActivePageIndex] = useState(0);
  // Wrapped Keepsake Table (gift_box_hub) state
  const [hubActiveIndex, setHubActiveIndex] = useState<number | null>(null);
  const [hubOpenedIndices, setHubOpenedIndices] = useState<number[]>([]);
  // Explicit keepsake progression: keepsake chapters -> (optional) Memory Universe -> Finale
  const [revealedSubstage, setRevealedSubstage] = useState<'chapters' | 'universe' | 'finale'>('chapters');
  const [reportModalOpen, setReportModalOpen] = useState(false);

  // Invisible instrumental background music (persists across book page turns, stack swipes & hub parcels)
  const ambientTrack = resolveProjectAmbientTrack(project);
  const ambientEnabled = ambientTrack !== 'none';
  const ambientOption = getAmbientBgmOption(ambientTrack);

  const rootChimeRef = useRef<AmbientChimeController | null>(null);
  const [isChimePlaying, setIsChimePlaying] = useState(false);

  const stopAllAudio = useCallback(() => {
    rootChimeRef.current?.fadeOutAndStop();
    audioCoordinator.pauseAllSpotify();
    audioCoordinator.pauseAllYouTube();
    setIsChimePlaying(false);
  }, []);

  const enterOpeningWithCurtain = useCallback(() => {
    setStage('opening');
    if (activeOpeningEffect !== 'none') {
      setCurtainRunId((id) => id + 1);
      setCurtainActive(true);
    } else {
      setCurtainActive(false);
    }
  }, [activeOpeningEffect]);

  // Register BGM controller with global audioCoordinator so any Spotify play immediately fades out & pauses BGM
  useEffect(() => {
    const unregister = audioCoordinator.registerBgm({
      pause: () => {
        rootChimeRef.current?.fadeOutAndStop();
        setIsChimePlaying(false);
      },
    });
    return () => {
      unregister();
    };
  }, []);

  useEffect(() => {
    if (!ambientEnabled && rootChimeRef.current) {
      rootChimeRef.current.fadeOutAndStop();
      setIsChimePlaying(false);
    }
  }, [ambientEnabled]);

  useEffect(() => {
    audioCoordinator.setAudioMuted(false);
    return () => {
      rootChimeRef.current?.stop();
      audioCoordinator.pauseAllSpotify();
      audioCoordinator.pauseAllYouTube();
      audioCoordinator.setAudioMuted(false);
    };
  }, []);

  const startAmbientBgm = () => {
    if (!ambientEnabled) return;
    if (!rootChimeRef.current) {
      rootChimeRef.current = createAmbientChimeController();
    }
    audioCoordinator.setAudioMuted(false);
    audioCoordinator.notifyBgmStarted();
    rootChimeRef.current.start(project.mood, ambientTrack);
    setIsChimePlaying(true);
  };

  const handleGiftRevealed = () => {
    setStage('revealed');
    if (mode === 'standalone') {
      void recordGiftViewOnce(project.id);
    }
    if (ambientEnabled) {
      startAmbientBgm();
    }
  };

  const handleToggleChime = () => {
    if (!ambientEnabled) return;
    if (isChimePlaying) {
      rootChimeRef.current?.fadeOutAndStop();
      audioCoordinator.setAudioMuted(true);
      setIsChimePlaying(false);
    } else {
      startAmbientBgm();
    }
  };

  // Keep stage in sync if creator toggles gates or changes opening variant/id in Studio Preview
  const prevSyncKeyRef = useRef(
    `${hasPreOpenPasscode}-${isMidGiftLock}-${hasYesNoGate}-${project.id}-${project.openingVariant}-${project.openingMode}`
  );
  useEffect(() => {
    const nextKey = `${hasPreOpenPasscode}-${isMidGiftLock}-${hasYesNoGate}-${project.id}-${project.openingVariant}-${project.openingMode}`;
    if (prevSyncKeyRef.current === nextKey) return;
    prevSyncKeyRef.current = nextKey;

    stopAllAudio();
    const nextStage: ExperienceStage = hasYesNoGate
      ? 'yesno'
      : hasPreOpenPasscode
        ? 'locked'
        : 'opening';
    setStage(nextStage);
    if (nextStage === 'opening' && activeOpeningEffect !== 'none') {
      setCurtainRunId((id) => id + 1);
      setCurtainActive(true);
    } else {
      setCurtainActive(false);
    }
    setMidGiftUnlocked(false);
    setActivePageIndex(0);
    setHubActiveIndex(null);
    setHubOpenedIndices([]);
    setRevealedSubstage('chapters');
    setReplaySeed((s) => s + 1);
  }, [
    activeOpeningEffect,
    hasPreOpenPasscode,
    hasYesNoGate,
    isMidGiftLock,
    project.id,
    project.openingMode,
    project.openingVariant,
    stopAllAudio,
  ]);

  // Reset reveal counters whenever pacing changes or experience replays
  useEffect(() => {
    setActivePageIndex(0);
    setHubActiveIndex(null);
    setHubOpenedIndices([]);
    setMidGiftUnlocked(false);
    setRevealedSubstage('chapters');
  }, [revealFlow.pacing, replaySeed]);

  // Sync browser tab title to teaserTitle when viewing standalone /gift/:id
  useEffect(() => {
    if (mode !== 'standalone') return;
    const previousTitle = document.title;
    const nextTitle =
      project.teaserTitle.trim() || project.title.trim() || 'Dearly Made';
    document.title = nextTitle;
    return () => {
      document.title = previousTitle;
    };
  }, [mode, project.teaserTitle, project.title]);

  const handleReplay = () => {
    stopAllAudio();
    setReplaySeed((s) => s + 1);
    setMidGiftUnlocked(false);
    setActivePageIndex(0);
    setHubActiveIndex(null);
    setHubOpenedIndices([]);
    setRevealedSubstage('chapters');
    const nextInitial = resolveInitialOpeningStage({
      hasPopup: hasYesNoGate,
      hasPasscode: hasPreOpenPasscode,
    });
    setStage(nextInitial);
    if (nextInitial === 'opening' && activeOpeningEffect !== 'none') {
      setCurtainRunId((id) => id + 1);
      setCurtainActive(true);
    } else {
      setCurtainActive(false);
    }
  };

  const displayTeaser = resolveDisplayTeaser(project);
  const firstLetter = project.chapters.find((ch) => ch.type === 'letter')?.data;
  const firstChapterLabel = project.chapters[0]
    ? getChapterFlowMeta(project.chapters[0]).label
    : 'Your Keepsake';

  const digicamCover = normalizeDigicamCoverConfig(project.digicamCover);
  const openingQuote = normalizeOpeningQuoteConfig(project.openingQuote);
  const endingConfig = normalizeGiftEndingConfig(project.ending);

  const fallbackCoverPhoto = (() => {
    for (const ch of project.chapters) {
      if (ch.type === 'polaroids') {
        const found = ch.data.photos.find((p) => Boolean(p.imageUrl?.trim()));
        if (found) return found.imageUrl;
      }
    }
    return '';
  })();

  const hasMusicChapter = project.chapters.some(
    (ch) => ch.type === 'spotify_songs'
  );
  const hasSongTarget = hasMusicChapter || ambientEnabled;

  const handlePlayOurSong = () => {
    if (ambientEnabled && !isChimePlaying) {
      startAmbientBgm();
    }
    const musicEl = document.getElementById('gift-music-chapter');
    if (musicEl) {
      musicEl.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'center',
      });
    }
  };

  const { regularChapters, finaleChapters, universeChapter } =
    partitionChaptersWithUniverse(project.chapters);
  const pagedChapters = expandChaptersForPagedDisplay(regularChapters, 420);

  const isKeepsakeBook = project.openingVariant === 'keepsake_book';
  const isStoryChapters =
    !isKeepsakeBook && revealFlow.pacing === 'story_chapters';
  const isKeepsakeStack =
    !isKeepsakeBook &&
    revealFlow.pacing === 'keepsake_stack' &&
    pagedChapters.length >= 1;
  const isGiftBoxHub =
    !isKeepsakeBook &&
    revealFlow.pacing === 'gift_box_hub' &&
    regularChapters.length >= 1;

  const showMidGiftPadlock = isMidGiftLock && !midGiftUnlocked;
  const showPostUnwrapReferral = shouldShowPostUnwrapReferralCta({
    mode,
    stage,
    isMidGiftLocked: showMidGiftPadlock,
  });
  const hasFinaleContent =
    endingConfig.enabled || finaleChapters.length > 0 || mode === 'standalone';
  const effectiveSubstage: 'chapters' | 'universe' | 'finale' =
    revealedSubstage === 'chapters' && regularChapters.length === 0
      ? universeChapter
        ? 'universe'
        : hasFinaleContent
          ? 'finale'
          : 'chapters'
      : revealedSubstage;

  const afterChaptersTarget: 'universe' | 'finale' = universeChapter
    ? 'universe'
    : 'finale';
  const afterChaptersLabel = universeChapter
    ? 'Enter Memory Universe →'
    : 'Continue to Final Surprise →';
  const canAdvanceAfterChapters = Boolean(universeChapter || hasFinaleContent);

  const storyScreens = isStoryChapters
    ? buildStoryChapterScreens({
        chapters: regularChapters,
        digicamCover: project.digicamCover,
        openingQuote: project.openingQuote,
        ending: { ...endingConfig, enabled: false },
      })
    : [];

  const renderChapterContent = (
    chapter: GiftChapter,
    idx: number,
    compact = false
  ) => {
    switch (chapter.type) {
      case 'letter':
        if (resolveLetterMode(chapter.data) === 'open_when') {
          return (
            <RecipientOpenWhenChapter
              data={normalizeOpenWhenData(chapter.data.openWhen)}
              isDark={darkSurface}
              compact={compact}
            />
          );
        }
        return (
          <LetterPaperPreview
            data={chapter.data}
            chapterIndex={idx}
            showControls
            viewportFit={compact}
          />
        );
      case 'bouquet':
        return (
          <RecipientBouquetChapter
            data={chapter.data}
            chapterIndex={idx}
            compact={compact}
          />
        );
      case 'polaroids':
        return (
          <RecipientPolaroidsChapter
            data={chapter.data}
            chapterIndex={idx}
            compact={compact}
          />
        );
      case 'spotify_songs':
        return (
          <div id="gift-music-chapter">
            <RecipientMusicChapter
              data={chapter.data}
              mood={project.mood}
              chapterIndex={idx}
              compact={compact}
            />
          </div>
        );
      case 'drawing':
        return (
          <RecipientDrawingChapter
            data={chapter.data}
            chapterIndex={idx}
            compact={compact}
          />
        );
      case 'balloons':
        return (
          <RecipientBalloonsChapter
            data={chapter.data}
            chapterIndex={idx}
            compact={compact}
          />
        );
      case 'love_notes':
        return (
          <RecipientLoveNotesChapter
            data={chapter.data}
            chapterIndex={idx}
            compact={compact}
          />
        );
      case 'scratch_card':
        return (
          <RecipientScratchCardChapter
            data={chapter.data}
            chapterIndex={idx}
            compact={compact}
          />
        );
      case 'open_when':
        return (
          <RecipientOpenWhenChapter
            data={chapter.data}
            isDark={darkSurface}
            compact={compact}
          />
        );
      case 'finale':
        return (
          <FinaleStage
            data={chapter.data}
            mood={project.mood}
            mode="recipient"
            replaySeed={replaySeed}
            onReplayGift={handleReplay}
          />
        );
    }
  };

  const renderChapterBody = (
    chapter: GiftChapter,
    idx: number,
    compact = false
  ) => (
    <ErrorBoundary
      variant="chapter"
      scopeName={`chapter_${chapter.type}`}
      giftSlug={project.id}
      resetKey={`${chapter.id}-${replaySeed}`}
    >
      <Suspense fallback={null}>
        {renderChapterContent(chapter, idx, compact)}
      </Suspense>
    </ErrorBoundary>
  );

  const isStandaloneDemo = mode === 'standalone' && isDemoGiftId(project.id);

  // When Memory Universe (3D Galaxy on Images) is unlocked as the final non-finale chapter
  if (
    stage === 'revealed' &&
    !showMidGiftPadlock &&
    effectiveSubstage === 'universe' &&
    universeChapter
  ) {
    return (
      <ErrorBoundary
        variant="chapter"
        scopeName="chapter_memory_universe"
        giftSlug={project.id}
        resetKey={`universe-${replaySeed}`}
      >
        <Suspense
          fallback={
            <div className="flex min-h-dvh w-full items-center justify-center bg-[#060916] px-4 text-center text-[#FAF7F0]">
              <p className="font-hand text-2xl text-[#E8C988]">
                Entering Memory Universe&hellip;
              </p>
            </div>
          }
        >
          <MemoryUniverseExperience
            key={`memory-universe-${replaySeed}`}
            project={project}
            mode={mode}
            startAtHeart
            ambientEnabled={ambientEnabled}
            isAmbientPlaying={isChimePlaying}
            onStartAmbient={startAmbientBgm}
            onToggleAmbient={handleToggleChime}
            onReplayAll={handleReplay}
            onBackToChapters={
              regularChapters.length > 0
                ? () => setRevealedSubstage('chapters')
                : undefined
            }
            onContinueToFinale={
              hasFinaleContent ? () => setRevealedSubstage('finale') : undefined
            }
          />
        </Suspense>
      </ErrorBoundary>
    );
  }

  return (
    <>
      {/* Dedicated fixed full-viewport gift background layer — fills 100% edge-to-edge on every stage */}
      <div
        aria-hidden="true"
        data-testid="gift-fixed-backdrop"
        style={{
          ...bgPreset.canvasStyle,
          position: 'fixed',
          inset: 0,
          width: '100vw',
          height: '100dvh',
          zIndex: 0,
          pointerEvents: 'none',
        }}
      >
        <GiftBackgroundTextureOverlay preset={bgPreset} />
        <MoodBackdrop mood={project.mood} showAmbientParticles={false} />
      </div>

      {/* Center-Bloom -> Curtain-Part Intro right after popup/lock clears (loaded lazily only when triggered) */}
      {curtainActive && activeOpeningEffect !== 'none' && (
        <Suspense fallback={null}>
          <IntroCurtainOverlay
            key={`intro-curtain-${activeOpeningEffect}-${activeCurtainTheme}-${curtainRunId}`}
            effect={activeOpeningEffect}
            curtainTheme={activeCurtainTheme}
            active={curtainActive}
            scope="viewport"
            onComplete={() => setCurtainActive(false)}
          />
        </Suspense>
      )}

      {/* Ambient Photorealistic Celebration Layer once gift is revealed (loaded lazily only when active) */}
      {stage === 'revealed' && activeOpeningEffect !== 'none' && (
        <Suspense fallback={null}>
          <OpeningCelebrationOverlay
            key={`celebration-${activeOpeningEffect}-${activeCurtainTheme}-${replaySeed}`}
            effect={activeOpeningEffect}
            curtainTheme={activeCurtainTheme}
            active={stage === 'revealed'}
            darkMood={darkSurface}
            density="full"
            scope="viewport"
          />
        </Suspense>
      )}

      <div
        style={{
          position: 'relative',
          zIndex: 10,
          minHeight: '100dvh',
          width: '100%',
          background: 'transparent',
        }}
        className={`${bgPreset.primaryTextClass} flex flex-col items-center justify-between ${
          mode === 'standalone'
            ? 'px-4 pt-16 pb-12 sm:px-6 sm:pt-16 sm:pb-16'
            : 'px-4 pt-8 pb-12 sm:px-6 sm:pt-10 sm:pb-16'
        }`}
        data-testid="gift-experience"
        data-stage={stage}
        data-variant={project.openingVariant}
        data-mood={project.mood}
        data-theme={darkSurface ? 'dark' : 'light'}
        data-background-preset={bgPreset.id}
        data-curtain-theme={activeCurtainTheme}
        data-pacing={revealFlow.pacing}
        data-transition={revealFlow.transition}
        data-opening-effect={activeOpeningEffect}
      >

      {/* Style 2: Top-Right Corner Wax-Seal Pill (ONLY after unwrapping completes on /gift/:slug) */}
      {showPostUnwrapReferral && <TopRightCreatePill />}

      {/* Non-overlapping Live Demo Action Bar */}
      {isStandaloneDemo && (
        <div
          data-testid="demo-cta-bar"
          className={`relative z-20 mb-5 flex w-full max-w-2xl items-center justify-between gap-3 rounded-full border px-3.5 py-1.5 backdrop-blur-sm ${bgPreset.controlSurfaceClass}`}
        >
          <span
            className={`pl-1.5 text-[11px] font-medium tracking-wide ${bgPreset.secondaryTextClass}`}
          >
            Interactive Demo
          </span>
          <Link
            to={`/create?demo=${encodeURIComponent(project.id)}`}
            data-testid="demo-make-like-this-btn"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[#233329] px-4 py-1.5 text-xs font-semibold text-[#FAF7F0] shadow-xs transition-colors hover:bg-[#19271F] whitespace-nowrap"
          >
            <span>Make One Like This &rarr;</span>
          </Link>
        </div>
      )}

      {/* Top header shown when chapters are revealed */}
      <div className="relative z-10 w-full max-w-2xl">
        {stage === 'revealed' && (
          <div
            className={`flex flex-wrap items-center justify-between gap-3 ${
              effectiveSubstage === 'chapters' && (isKeepsakeBook || isKeepsakeStack)
                ? 'mb-3'
                : 'mb-6'
            }`}
          >
            <div>
              <p className={`font-hand text-xl ${bgPreset.accentTextClass}`}>
                {project.occasion} &middot; {moodConfig.label}
              </p>
              {!digicamCover.showCutoutTitle && (
                <h1
                  className={`font-serif text-2xl font-semibold sm:text-4xl ${bgPreset.primaryTextClass}`}
                >
                  {displayTeaser}
                </h1>
              )}
            </div>
            <button
              type="button"
              onClick={handleReplay}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold shadow-xs transition-colors whitespace-nowrap ${bgPreset.controlSurfaceClass}`}
            >
              <RotateCcw
                className={`h-3.5 w-3.5 ${bgPreset.accentTextClass}`}
                aria-hidden="true"
              />
              <span>Replay</span>
            </button>
          </div>
        )}
      </div>

      {/* Main Pre-Gates (Popup FIRST -> Lock SECOND) -> Opening -> Revealed Experience */}
      <div className="relative z-10 flex w-full max-w-2xl flex-1 flex-col items-center justify-center">
        <AnimatePresence mode="wait">
          {stage === 'yesno' && (
            <PlayfulYesNoGate
              key={`yesno-${replaySeed}`}
              teaserTitle={displayTeaser}
              question={yesNoGate.question}
              noReaction={yesNoGate.noReaction}
              mascot={yesNoGate.mascot}
              customGifUrl={yesNoGate.customGifUrl}
              isDarkSurface={darkSurface}
              onAccept={() => {
                const next = resolveStageAfterPopup(hasPreOpenPasscode);
                if (next === 'locked') {
                  setStage('locked');
                } else {
                  enterOpeningWithCurtain();
                }
              }}
            />
          )}

          {stage === 'locked' && (
            <PasscodeGate
              key={`lock-${replaySeed}`}
              teaserTitle={displayTeaser}
              expectedCode={sanitizedLockCode}
              codeLength={codeLength}
              hint={project.lock.hint}
              style={project.lock.style}
              photoUrl={project.lock.photoUrl}
              isDarkSurface={darkSurface}
              showSkipHelper={mode === 'preview'}
              onUnlocked={enterOpeningWithCurtain}
            />
          )}

          {stage === 'opening' && project.openingVariant === 'gift_box_3tap' && (
            <GiftBox3TapReveal
              key={`box3tap-${replaySeed}`}
              teaserTitle={displayTeaser}
              recipientPreview={firstLetter?.recipientName}
              config={project.keepsakeBox}
              isDarkTheme={darkSurface}
              speedMultiplier={moodConfig.speedMultiplier}
              onComplete={handleGiftRevealed}
            />
          )}

          {stage === 'opening' && project.openingVariant === 'keepsake_book' && (
            <KeepsakeBookReveal
              key={`book-${replaySeed}`}
              teaserTitle={displayTeaser}
              recipientPreview={firstLetter?.recipientName}
              firstChapterLabel={firstChapterLabel}
              mood={project.mood}
              isDarkTheme={darkSurface}
              speedMultiplier={moodConfig.speedMultiplier}
              onComplete={handleGiftRevealed}
            />
          )}

          {stage === 'opening' && project.openingVariant === 'vintage_mailer' && (
            <VintageMailerReveal
              key={`mailer-${replaySeed}`}
              teaserTitle={displayTeaser}
              recipientPreview={firstLetter?.recipientName}
              isDarkTheme={darkSurface}
              speedMultiplier={moodConfig.speedMultiplier}
              onComplete={handleGiftRevealed}
            />
          )}

          {stage === 'opening' && project.openingVariant === 'embossed_seal' && (
            <EmbossedSealReveal
              key={`seal-${replaySeed}`}
              teaserTitle={displayTeaser}
              recipientPreview={firstLetter?.recipientName}
              isDarkTheme={darkSurface}
              speedMultiplier={moodConfig.speedMultiplier}
              onComplete={handleGiftRevealed}
            />
          )}

          {stage === 'revealed' && (
            <div
              key={`chapters-${replaySeed}`}
              className="w-full"
              style={isKeepsakeBook ? { perspective: 1100 } : undefined}
              data-testid="revealed-chapters"
            >
              {/* Optional Opening Retro Digicam Cover & Pastel Highlighter Quote Card */}
              {effectiveSubstage === 'chapters' && !isStoryChapters && (digicamCover.enabled || digicamCover.showCutoutTitle || (openingQuote.enabled && openingQuote.text.trim())) && (
                <div className="mb-6 space-y-5">
                  {digicamCover.enabled ? (
                    <RetroDigicamCoverCard
                      config={digicamCover}
                      title={displayTeaser}
                      fallbackPhotoUrl={fallbackCoverPhoto}
                      isDark={darkSurface}
                      onPlayOurSong={handlePlayOurSong}
                      hasSongTarget={hasSongTarget}
                    />
                  ) : (
                    digicamCover.showCutoutTitle &&
                    displayTeaser.trim() && (
                      <CutoutScrapbookTitle
                        title={displayTeaser}
                        isDark={darkSurface}
                        size="md"
                      />
                    )
                  )}

                  {openingQuote.enabled && openingQuote.text.trim() && (
                    <PastelHighlighterQuoteCard
                      text={openingQuote.text}
                      isDark={darkSurface}
                    />
                  )}
                </div>
              )}

              {/* Optional Mid-Gift Secret Padlock Gate guarding private keepsakes */}
              {showMidGiftPadlock ? (
                <div className="my-4">
                  <MidGiftPadlockGate
                    lock={project.lock}
                    isDark={darkSurface}
                    onUnlocked={() => setMidGiftUnlocked(true)}
                  />
                </div>
              ) : effectiveSubstage === 'finale' ? (
                /* === FINALE STAGE (ONLY SHOWN AFTER ALL KEEPSAKES COMPLETE) === */
                <div data-testid="gift-finale-substage" className="space-y-8">
                  {(regularChapters.length > 0 || Boolean(universeChapter)) && (
                    <div className="flex justify-start">
                      <button
                        type="button"
                        data-testid="finale-back-to-keepsakes-btn"
                        onClick={() =>
                          setRevealedSubstage(universeChapter ? 'universe' : 'chapters')
                        }
                        className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold shadow-xs transition-colors ${bgPreset.controlSurfaceClass}`}
                      >
                        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {universeChapter ? 'Back to Memory Universe' : 'Back to Keepsakes'}
                        </span>
                      </button>
                    </div>
                  )}

                  {finaleChapters.map((chapter, idx) => (
                    <div key={chapter.id} data-testid="revealed-chapter-finale">
                      {renderChapterBody(chapter, idx, false)}
                    </div>
                  ))}

                  {endingConfig.enabled && (
                    <Suspense fallback={null}>
                      <InteractiveKeepsakeEnding
                        config={endingConfig}
                        createdAt={project.createdAt}
                        fallbackAvatarUrl={fallbackCoverPhoto}
                        fallbackSenderName={firstLetter?.signature}
                        fallbackRecipientName={firstLetter?.recipientName}
                        surfaceMode={darkSurface ? 'dark' : 'light'}
                        onReplay={handleReplay}
                      />
                    </Suspense>
                  )}

                  {/* Style 4: Closing Deckled-Edge Keepsake Card (ONLY on /gift/:slug, strictly on Finale) */}
                  {mode === 'standalone' && (
                    <ClosingKeepsakeCtaCard isDarkSurface={darkSurface} />
                  )}
                </div>
              ) : (
                <>
                  {regularChapters.length === 0 ? (
                    <div className="card-paper rounded-3xl border border-hairline p-8 text-center">
                      <p className="font-serif text-2xl text-ink">
                        This envelope is empty for now
                      </p>
                      <p className="mt-2 text-sm text-ink-muted">
                        Add a letter chapter in the studio to fill this keepsake.
                      </p>
                    </div>
                  ) : isStoryChapters ? (
                    /* === STORY CHAPTERS (Next >> / <- Back) === */
                    <StoryChaptersPager
                      screens={storyScreens}
                      isDark={darkSurface}
                      finalStepLabel={afterChaptersLabel}
                      onFinishStory={
                        canAdvanceAfterChapters
                          ? () => setRevealedSubstage(afterChaptersTarget)
                          : undefined
                      }
                      renderScreen={(screen) => {
                        if (screen.kind === 'cover') {
                          return (
                            <div className="space-y-6">
                              {digicamCover.enabled ? (
                                <RetroDigicamCoverCard
                                  config={digicamCover}
                                  title={displayTeaser}
                                  fallbackPhotoUrl={fallbackCoverPhoto}
                                  isDark={darkSurface}
                                  onPlayOurSong={handlePlayOurSong}
                                  hasSongTarget={hasSongTarget}
                                />
                              ) : (
                                <CutoutScrapbookTitle
                                  title={displayTeaser}
                                  isDark={darkSurface}
                                  size="md"
                                />
                              )}
                              {openingQuote.enabled &&
                                openingQuote.text.trim() && (
                                  <PastelHighlighterQuoteCard
                                    text={openingQuote.text}
                                    isDark={darkSurface}
                                  />
                                )}
                            </div>
                          );
                        }
                        return (
                          <div className="space-y-8">
                            {screen.chapters.map((chapter) => {
                              const origIdx = regularChapters.findIndex(
                                (c) => c.id === chapter.id
                              );
                              return (
                                <div
                                  key={chapter.id}
                                  data-testid={`revealed-chapter-${chapter.type}`}
                                >
                                  {renderChapterBody(
                                    chapter,
                                    origIdx >= 0 ? origIdx : 0,
                                    false
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        );
                      }}
                    />
                  ) : isKeepsakeBook ? (
                    /* === TRUE 3D DRAG-TO-TURN KEEPSAKE BOOK (Zero-scroll 74dvh) === */
                    <KeepsakeBookPages
                      chapters={pagedChapters}
                      mood={project.mood}
                      activePageIndex={activePageIndex}
                      onChangePage={setActivePageIndex}
                      finaleCtaLabel={afterChaptersLabel}
                      onFinishChapters={
                        canAdvanceAfterChapters
                          ? () => setRevealedSubstage(afterChaptersTarget)
                          : undefined
                      }
                      renderChapter={(ch, idx) => renderChapterBody(ch, idx, true)}
                    />
                  ) : isKeepsakeStack ? (
                    /* === LAYERED KEEPSAKE STACK (Zero-scroll 74dvh) === */
                    <KeepsakeCardStack
                      chapters={pagedChapters}
                      mood={project.mood}
                      activeIndex={activePageIndex}
                      onChangeIndex={setActivePageIndex}
                      finaleCtaLabel={afterChaptersLabel}
                      onFinishChapters={
                        canAdvanceAfterChapters
                          ? () => setRevealedSubstage(afterChaptersTarget)
                          : undefined
                      }
                      renderChapter={(ch, idx) => renderChapterBody(ch, idx, true)}
                    />
                  ) : isGiftBoxHub ? (
                    /* === INTERACTIVE "MADE JUST FOR YOU" GIFT-BOX HUB === */
                    <MadeJustForYouHub
                      chapters={regularChapters}
                      bgPreset={bgPreset}
                      revealFlow={revealFlow}
                      speedMultiplier={moodConfig.speedMultiplier}
                      prefersReducedMotion={prefersReducedMotion}
                      activeIndex={hubActiveIndex}
                      openedIndices={hubOpenedIndices}
                      onSelectChapter={(idx) => {
                        setHubActiveIndex(idx);
                        setHubOpenedIndices((prev) =>
                          prev.includes(idx) ? prev : [...prev, idx]
                        );
                      }}
                      onBackToHub={() => setHubActiveIndex(null)}
                      continueLabel={afterChaptersLabel}
                      onContinueToFinale={
                        canAdvanceAfterChapters
                          ? () => setRevealedSubstage(afterChaptersTarget)
                          : undefined
                      }
                      renderChapter={(ch, idx) => renderChapterBody(ch, idx, false)}
                    />
                  ) : (
                    /* === CRAFT TABLE SCROLL === */
                    <div data-testid="scroll-story-view" className="space-y-10">
                      {regularChapters.map((chapter, idx) => {
                        const motionSpec = getChapterEntranceMotion(
                          revealFlow.transition,
                          {
                            reducedMotion: prefersReducedMotion,
                            index: idx,
                            pacing: revealFlow.pacing,
                            speedMultiplier: moodConfig.speedMultiplier,
                          }
                        );

                        const useWhileInView =
                          revealFlow.pacing === 'scroll_story' && idx > 0;

                        return (
                          <motion.div
                            key={chapter.id}
                            data-testid={`revealed-chapter-${chapter.type}`}
                            data-chapter-index={idx}
                            style={{ transformOrigin: 'top center' }}
                            initial={motionSpec.initial}
                            {...(useWhileInView
                              ? {
                                  whileInView: motionSpec.animate,
                                  viewport: { once: true, amount: 0.14 },
                                }
                              : { animate: motionSpec.animate })}
                            transition={motionSpec.transition}
                            className="scroll-mt-24"
                          >
                            {renderChapterBody(chapter, idx, false)}
                          </motion.div>
                        );
                      })}

                      {canAdvanceAfterChapters && (
                        <div className="pt-4 text-center">
                          <button
                            type="button"
                            data-testid="scroll-continue-finale-btn"
                            onClick={() => setRevealedSubstage(afterChaptersTarget)}
                            className={`inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full px-7 py-2.5 text-sm font-semibold shadow-md transition-transform hover:scale-[1.02] active:scale-[0.98] ${
                              darkSurface
                                ? 'bg-[#E6C987] text-[#1A1A28] hover:bg-[#F1D89F]'
                                : 'bg-[#233329] text-[#FAF7F0] hover:bg-[#19261E]'
                            }`}
                          >
                            <span>{afterChaptersLabel}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </AnimatePresence>
      </div>

      {/* Post-unwrap referral CTA (strictly after unwrapping completes) + Replay + Report */}
      <div
        className={`relative z-10 mt-10 flex w-full max-w-2xl flex-wrap items-center justify-between gap-3 border-t pt-5 text-xs ${bgPreset.dividerBorderClass} ${bgPreset.secondaryTextClass}`}
      >
        {showPostUnwrapReferral ? (
          <Link
            to="/"
            data-testid="post-unwrap-referral-cta"
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 py-1.5 font-medium transition-all hover:opacity-90 ${bgPreset.controlSurfaceClass} ${bgPreset.primaryTextClass}`}
          >
            <BrandMark className="h-4 w-5 shrink-0" />
            <span>Loved this? Make a gift for someone special &rarr;</span>
          </Link>
        ) : (
          <div className="inline-flex min-h-[44px] items-center gap-2 font-medium opacity-75">
            <BrandMark className="h-5 w-6" />
            <span>Dearly Made</span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          {mode === 'standalone' && (
            <button
              type="button"
              data-testid="gift-report-btn"
              onClick={() => setReportModalOpen(true)}
              aria-label="Report this keepsake"
              className={`inline-flex min-h-[44px] items-center gap-1.5 px-2 font-medium opacity-75 transition-opacity hover:opacity-100 ${bgPreset.secondaryTextClass}`}
            >
              <Flag className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Report</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleReplay}
            className={`inline-flex min-h-[44px] items-center gap-1.5 font-semibold transition-colors hover:opacity-80 ${bgPreset.accentTextClass}`}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Replay Unwrap</span>
          </button>
        </div>
      </div>

      {/* Tiny, unobtrusive corner mute/unmute icon for invisible ambient BGM */}
      {stage === 'revealed' && ambientEnabled && (
        <button
          type="button"
          data-testid="ambient-bgm-mute-toggle"
          data-playing={isChimePlaying ? 'true' : 'false'}
          data-ambient-track={ambientTrack}
          aria-pressed={isChimePlaying}
          aria-label={
            isChimePlaying
              ? `Mute ${ambientOption.label}`
              : `Unmute ${ambientOption.label}`
          }
          title={
            isChimePlaying
              ? `${ambientOption.label} playing — tap to mute`
              : `${ambientOption.label} muted — tap to play`
          }
          onPointerDown={(e) => e.stopPropagation()}
          onClick={handleToggleChime}
          className={`fixed right-4 bottom-4 z-50 inline-flex h-11 w-11 items-center justify-center rounded-full border shadow-[0_8px_20px_rgba(25,39,30,0.18)] backdrop-blur-md transition-colors sm:right-5 sm:bottom-5 ${bgPreset.controlSurfaceClass}`}
        >
          {isChimePlaying ? (
            <Volume2 className="h-4 w-4" aria-hidden="true" />
          ) : (
            <VolumeX className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      )}

      {mode === 'standalone' && reportModalOpen && (
        <Suspense fallback={null}>
          <ReportGiftModal
            open={reportModalOpen}
            giftSlug={project.id}
            onClose={() => setReportModalOpen(false)}
          />
        </Suspense>
      )}
      </div>
    </>
  );
}
