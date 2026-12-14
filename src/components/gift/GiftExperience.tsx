import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, Check, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import {
  DEFAULT_YES_NO_GATE,
  getMoodConfig,
  isDarkMood,
  normalizeGiftProject,
  resolveDisplayTeaser,
  resolvePasscodeLength,
  type GiftChapter,
  type GiftProject,
} from '../../utils/giftProject';
import {
  getChapterEntranceMotion,
  getChapterFlowMeta,
  normalizeRevealFlow,
} from '../../utils/revealFlow';
import {
  createAmbientChimeController,
  getAmbientBgmOption,
  type AmbientChimeController,
} from '../../utils/ambientChime';
import { resolveAmbientTrack } from '../../utils/chaptersMedia';
import { audioCoordinator } from '../../utils/audioCoordinator';
import { BrandMark } from '../BrandMark';
import { LetterPaperPreview } from '../letter/LetterPaperPreview';
import { RecipientBouquetChapter } from '../bouquet/RecipientBouquetChapter';
import { RecipientPolaroidsChapter } from '../polaroids/RecipientPolaroidsChapter';
import { RecipientMusicChapter } from '../music/RecipientMusicChapter';
import { RecipientDrawingChapter } from '../drawing/RecipientDrawingChapter';
import { RecipientBalloonsChapter } from '../balloons/RecipientBalloonsChapter';
import { RecipientLoveNotesChapter } from '../loveNotes/RecipientLoveNotesChapter';
import { RecipientScratchCardChapter } from '../scratch/RecipientScratchCardChapter';
import { FinaleStage } from '../finale/FinaleStage';
import { MoodBackdrop } from './MoodBackdrop';
import { OpeningCelebrationOverlay } from './OpeningCelebrationOverlay';
import { PasscodeGate } from './PasscodeGate';
import { PlayfulYesNoGate } from './PlayfulYesNoGate';
import { GiftBox3TapReveal } from './GiftBox3TapReveal';
import { KeepsakeBookReveal } from './KeepsakeBookReveal';
import { KeepsakeBookPages } from './KeepsakeBookPages';
import { KeepsakeCardStack } from './KeepsakeCardStack';
import { VintageMailerReveal } from './VintageMailerReveal';
import { EmbossedSealReveal } from './EmbossedSealReveal';
import { isDemoGiftId } from '../../utils/demoGifts';

interface GiftExperienceProps {
  project: GiftProject;
  mode: 'standalone' | 'preview';
}

type ExperienceStage = 'locked' | 'yesno' | 'opening' | 'revealed';

export function GiftExperience({ project: rawProject, mode }: GiftExperienceProps) {
  const project = normalizeGiftProject(rawProject);
  const prefersReducedMotion = Boolean(useReducedMotion());
  const moodConfig = getMoodConfig(project.mood);
  const revealFlow = normalizeRevealFlow(project.revealFlow);

  const sanitizedLockCode = project.lock.code.replace(/\D/g, '');
  const hasPasscode = Boolean(project.lock.enabled && sanitizedLockCode.length > 0);
  const codeLength = resolvePasscodeLength(project.lock);

  const yesNoGate = {
    ...DEFAULT_YES_NO_GATE,
    ...project.yesNoGate,
  };
  const hasYesNoGate = Boolean(yesNoGate.enabled);

  const resolveInitialStage = (): ExperienceStage => {
    if (hasPasscode) return 'locked';
    if (hasYesNoGate) return 'yesno';
    return 'opening';
  };

  const [stage, setStage] = useState<ExperienceStage>(resolveInitialStage);
  const [replaySeed, setReplaySeed] = useState(0);
  // Active index for Keepsake Book & Keepsake Stack
  const [activePageIndex, setActivePageIndex] = useState(0);
  // Wrapped Keepsake Table (gift_box_hub) state
  const [hubActiveIndex, setHubActiveIndex] = useState<number | null>(null);
  const [hubOpenedIndices, setHubOpenedIndices] = useState<number[]>([]);

  // Invisible background soundscape (persists across book page turns, stack swipes & hub parcels)
  const musicChapter = project.chapters.find(
    (ch) => ch.type === 'spotify_songs'
  )?.data;
  const ambientTrack = resolveAmbientTrack(musicChapter);
  const ambientEnabled = ambientTrack !== 'none';
  const ambientOption = getAmbientBgmOption(ambientTrack);

  const rootChimeRef = useRef<AmbientChimeController | null>(null);
  const [isChimePlaying, setIsChimePlaying] = useState(false);

  const stopAllAudio = () => {
    rootChimeRef.current?.fadeOutAndStop();
    audioCoordinator.pauseAllSpotify();
    setIsChimePlaying(false);
  };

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
    return () => {
      rootChimeRef.current?.stop();
      audioCoordinator.pauseAllSpotify();
    };
  }, []);

  const startAmbientBgm = () => {
    if (!ambientEnabled) return;
    if (!rootChimeRef.current) {
      rootChimeRef.current = createAmbientChimeController();
    }
    audioCoordinator.notifyBgmStarted();
    rootChimeRef.current.start(project.mood, ambientTrack);
    setIsChimePlaying(true);
  };

  const handleGiftRevealed = () => {
    setStage('revealed');
    if (ambientEnabled) {
      startAmbientBgm();
    }
  };

  const handleToggleChime = () => {
    if (!ambientEnabled) return;
    if (isChimePlaying) {
      rootChimeRef.current?.fadeOutAndStop();
      setIsChimePlaying(false);
    } else {
      startAmbientBgm();
    }
  };

  // Keep stage in sync if creator toggles gates or changes opening variant/id in Studio Preview
  useEffect(() => {
    stopAllAudio();
    setStage(
      hasPasscode ? 'locked' : hasYesNoGate ? 'yesno' : 'opening'
    );
    setActivePageIndex(0);
    setHubActiveIndex(null);
    setHubOpenedIndices([]);
    setReplaySeed((s) => s + 1);
  }, [hasPasscode, hasYesNoGate, project.id, project.openingVariant, project.openingMode]);

  // Reset reveal counters whenever pacing changes or experience replays
  useEffect(() => {
    setActivePageIndex(0);
    setHubActiveIndex(null);
    setHubOpenedIndices([]);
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
    setActivePageIndex(0);
    setHubActiveIndex(null);
    setHubOpenedIndices([]);
    setStage(hasPasscode ? 'locked' : hasYesNoGate ? 'yesno' : 'opening');
  };

  const darkMood = isDarkMood(project.mood);
  const displayTeaser = resolveDisplayTeaser(project);
  const firstLetter = project.chapters.find((ch) => ch.type === 'letter')?.data;
  const firstChapterLabel = project.chapters[0]
    ? getChapterFlowMeta(project.chapters[0]).label
    : 'Your Keepsake';

  const isKeepsakeBook = project.openingVariant === 'keepsake_book';
  const isKeepsakeStack =
    !isKeepsakeBook &&
    revealFlow.pacing === 'keepsake_stack' &&
    project.chapters.length > 1;
  const isGiftBoxHub =
    !isKeepsakeBook &&
    revealFlow.pacing === 'gift_box_hub' &&
    project.chapters.length > 1;

  const renderChapterBody = (chapter: GiftChapter, idx: number) => {
    switch (chapter.type) {
      case 'letter':
        return (
          <LetterPaperPreview
            data={chapter.data}
            chapterIndex={idx}
            showControls
          />
        );
      case 'bouquet':
        return (
          <RecipientBouquetChapter data={chapter.data} chapterIndex={idx} />
        );
      case 'polaroids':
        return (
          <RecipientPolaroidsChapter data={chapter.data} chapterIndex={idx} />
        );
      case 'spotify_songs':
        return (
          <RecipientMusicChapter
            data={chapter.data}
            mood={project.mood}
            chapterIndex={idx}
          />
        );
      case 'drawing':
        return (
          <RecipientDrawingChapter data={chapter.data} chapterIndex={idx} />
        );
      case 'balloons':
        return (
          <RecipientBalloonsChapter data={chapter.data} chapterIndex={idx} />
        );
      case 'love_notes':
        return (
          <RecipientLoveNotesChapter data={chapter.data} chapterIndex={idx} />
        );
      case 'scratch_card':
        return (
          <RecipientScratchCardChapter data={chapter.data} chapterIndex={idx} />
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

  const isStandaloneDemo = mode === 'standalone' && isDemoGiftId(project.id);

  return (
    <div
      className={`${
        darkMood ? 'bg-[#121A2F] text-[#FAF4E8]' : 'paper-texture'
      } relative flex flex-col items-center justify-between overflow-hidden ${
        mode === 'standalone'
          ? 'min-h-[calc(100vh-12rem)] px-4 pt-5 pb-12 sm:px-6 sm:pt-10 sm:pb-16'
          : `min-h-[580px] rounded-3xl border px-4 pt-8 pb-8 sm:px-8 sm:pt-10 sm:pb-10 ${
              darkMood ? 'border-[#E8C988]/20' : 'border-hairline'
            }`
      }`}
      data-testid="gift-experience"
      data-stage={stage}
      data-variant={project.openingVariant}
      data-mood={project.mood}
      data-theme={darkMood ? 'dark' : 'light'}
      data-pacing={revealFlow.pacing}
      data-transition={revealFlow.transition}
      data-opening-effect={project.openingEffect}
    >
      {/* Soft mood-reactive ambient glow (without crude flat SVG particles) */}
      <MoodBackdrop mood={project.mood} showAmbientParticles={false} />

      {/* Photorealistic Gift-Opening Celebration Effects (Flowers / Sparkles / Butterflies / None) */}
      <OpeningCelebrationOverlay
        key={`celebration-${project.openingEffect ?? 'flowers'}-${replaySeed}`}
        effect={project.openingEffect}
        active={stage === 'revealed'}
        darkMood={darkMood}
        density="full"
      />

      {/* Non-overlapping Live Demo Action Bar (in-flow at top, never covers opening or bouquet on mobile) */}
      {isStandaloneDemo && (
        <div
          data-testid="demo-cta-bar"
          className={`relative z-20 mb-5 flex w-full max-w-2xl items-center justify-between gap-3 rounded-full border px-3.5 py-1.5 backdrop-blur-sm ${
            darkMood
              ? 'border-[#E8C988]/25 bg-[#1B2642]/80 text-[#FAF4E8]'
              : 'border-hairline/90 bg-ivory/85 text-ink shadow-[0_6px_18px_rgba(44,38,39,0.06)]'
          }`}
        >
          <span
            className={`pl-1.5 text-[11px] font-medium tracking-wide ${
              darkMood ? 'text-[#E8C988]/90' : 'text-ink-muted'
            }`}
          >
            Interactive Demo
          </span>
          <Link
            to={`/create?demo=${encodeURIComponent(project.id)}`}
            data-testid="demo-make-like-this-btn"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-teal px-4 py-1.5 text-xs font-semibold text-ivory shadow-xs transition-colors hover:bg-teal-dark whitespace-nowrap"
          >
            <span>Make One Like This &rarr;</span>
          </Link>
        </div>
      )}

      {/* Top header shown when chapters are revealed */}
      <div className="relative z-10 w-full max-w-2xl">
        {stage === 'revealed' && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p
                className={`font-hand text-xl ${
                  darkMood ? 'text-[#E8C988]' : 'text-rose-deep'
                }`}
              >
                {project.occasion} &middot; {moodConfig.label}
              </p>
              <h1
                className={`font-serif text-3xl font-semibold sm:text-4xl ${
                  darkMood ? 'text-[#FAF4E8]' : 'text-ink'
                }`}
              >
                {displayTeaser}
              </h1>
            </div>
            <button
              type="button"
              onClick={handleReplay}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold shadow-xs transition-colors whitespace-nowrap ${
                darkMood
                  ? 'border-[#E8C988]/30 bg-[#1B2642]/85 text-[#FAF4E8] hover:border-[#E8C988]/70 hover:bg-[#243256]'
                  : 'border-hairline bg-ivory text-ink hover:border-gold/80 hover:bg-parchment'
              }`}
            >
              <RotateCcw
                className={`h-3.5 w-3.5 ${darkMood ? 'text-[#E8C988]' : 'text-teal'}`}
                aria-hidden="true"
              />
              <span>Replay</span>
            </button>
          </div>
        )}
      </div>

      {/* Main Pre-Gates -> Opening -> Revealed Experience */}
      <div className="relative z-10 flex w-full max-w-2xl flex-1 flex-col items-center justify-center">
        <AnimatePresence mode="wait">
          {stage === 'locked' && (
            <PasscodeGate
              key={`lock-${replaySeed}`}
              teaserTitle={displayTeaser}
              expectedCode={sanitizedLockCode}
              codeLength={codeLength}
              hint={project.lock.hint}
              showSkipHelper={mode === 'preview'}
              onUnlocked={() => setStage(hasYesNoGate ? 'yesno' : 'opening')}
            />
          )}

          {stage === 'yesno' && (
            <PlayfulYesNoGate
              key={`yesno-${replaySeed}`}
              teaserTitle={displayTeaser}
              question={yesNoGate.question}
              noReaction={yesNoGate.noReaction}
              onAccept={() => setStage('opening')}
            />
          )}

          {stage === 'opening' && project.openingVariant === 'gift_box_3tap' && (
            <GiftBox3TapReveal
              key={`box3tap-${replaySeed}`}
              teaserTitle={displayTeaser}
              recipientPreview={firstLetter?.recipientName}
              config={project.keepsakeBox}
              isDarkTheme={darkMood}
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
              speedMultiplier={moodConfig.speedMultiplier}
              onComplete={handleGiftRevealed}
            />
          )}

          {stage === 'opening' && project.openingVariant === 'vintage_mailer' && (
            <VintageMailerReveal
              key={`mailer-${replaySeed}`}
              teaserTitle={displayTeaser}
              recipientPreview={firstLetter?.recipientName}
              isDarkTheme={darkMood}
              speedMultiplier={moodConfig.speedMultiplier}
              onComplete={handleGiftRevealed}
            />
          )}

          {stage === 'opening' && project.openingVariant === 'embossed_seal' && (
            <EmbossedSealReveal
              key={`seal-${replaySeed}`}
              teaserTitle={displayTeaser}
              recipientPreview={firstLetter?.recipientName}
              isDarkTheme={darkMood}
              speedMultiplier={moodConfig.speedMultiplier}
              onComplete={handleGiftRevealed}
            />
          )}

          {stage === 'revealed' && (
            <div
              key={`chapters-${replaySeed}`}
              className="w-full"
              style={{ perspective: 1100 }}
              data-testid="revealed-chapters"
            >
              {project.chapters.length === 0 ? (
                <div className="card-paper rounded-3xl border border-hairline p-8 text-center">
                  <p className="font-serif text-2xl text-ink">
                    This envelope is empty for now
                  </p>
                  <p className="mt-2 text-sm text-ink-muted">
                    Add a letter chapter in the studio to fill this keepsake.
                  </p>
                </div>
              ) : isKeepsakeBook ? (
                /* === TRUE 3D DRAG-TO-TURN KEEPSAKE BOOK (NO PAGINATION BUTTONS) === */
                <KeepsakeBookPages
                  chapters={project.chapters}
                  mood={project.mood}
                  activePageIndex={activePageIndex}
                  onChangePage={setActivePageIndex}
                  renderChapter={renderChapterBody}
                />
              ) : isKeepsakeStack ? (
                /* === LAYERED KEEPSAKE STACK: SWIPE CARD ASIDE OR TAP PEEKING CORNER === */
                <KeepsakeCardStack
                  chapters={project.chapters}
                  mood={project.mood}
                  activeIndex={activePageIndex}
                  onChangeIndex={setActivePageIndex}
                  renderChapter={renderChapterBody}
                />
              ) : isGiftBoxHub ? (
                /* === WRAPPED KEEPSAKE TABLE: MINI WRAPPED PARCELS WITH HANDWRITTEN TAGS === */
                <div data-testid="gift-box-hub" className="space-y-6">
                  {hubActiveIndex === null ? (
                    <div className="space-y-5 text-center">
                      <div>
                        <p
                          className={`font-hand text-2xl ${
                            darkMood ? 'text-[#E8C988]' : 'text-rose-deep'
                          }`}
                        >
                          Wrapped keepsakes on the table
                        </p>
                        <p
                          className={`mt-0.5 text-xs tabular-nums ${
                            darkMood ? 'text-[#CBD5E1]/80' : 'text-ink-muted'
                          }`}
                        >
                          {hubOpenedIndices.length} of {project.chapters.length} opened
                        </p>
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {project.chapters.map((chapter, idx) => {
                          const meta = getChapterFlowMeta(chapter);
                          const isOpened = hubOpenedIndices.includes(idx);

                          return (
                            <motion.button
                              key={chapter.id}
                              type="button"
                              data-testid={`hub-box-${chapter.type}`}
                              onClick={() => {
                                setHubActiveIndex(idx);
                                setHubOpenedIndices((prev) =>
                                  prev.includes(idx) ? prev : [...prev, idx]
                                );
                              }}
                              whileHover={prefersReducedMotion ? undefined : { y: -3, rotate: idx % 2 === 0 ? -0.6 : 0.6 }}
                              whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
                              className={`relative flex flex-col items-center overflow-hidden rounded-2xl border px-5 py-6 text-center transition-colors shadow-[0_12px_26px_rgba(44,38,39,0.08)] ${
                                isOpened
                                  ? 'border-teal/55 bg-[#F4F8F6]'
                                  : 'border-[#D9C7AB] bg-[#FBF4E6] hover:border-gold'
                              }`}
                            >
                              {/* Horizontal twine / ribbon band */}
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-x-0 top-7 h-2.5 opacity-60"
                                style={{
                                  background: isOpened
                                    ? 'linear-gradient(90deg, rgba(43,111,113,0.18), rgba(43,111,113,0.34), rgba(43,111,113,0.18))'
                                    : 'linear-gradient(90deg, rgba(216,111,135,0.22), rgba(216,111,135,0.45), rgba(216,111,135,0.22))',
                                }}
                              />

                              {/* Tiny wax-seal check or wax crest */}
                              <span
                                aria-hidden="true"
                                className={`relative z-10 mb-3 inline-flex h-10 w-10 items-center justify-center rounded-full border shadow-xs ${
                                  isOpened
                                    ? 'border-teal/50 bg-teal text-ivory'
                                    : 'border-[#B64860]/50 bg-[#A63A50] text-[#F4D99A]'
                                }`}
                              >
                                {isOpened ? (
                                  <Check className="h-4 w-4" strokeWidth={2.5} />
                                ) : (
                                  <span className="text-sm">{meta.emoji}</span>
                                )}
                              </span>

                              {/* Handwritten gift tag */}
                              <span className="rounded-md border border-[#DFD1B9] bg-ivory px-3 py-1 shadow-2xs">
                                <span className="block font-hand text-2xl font-semibold leading-none text-ink">
                                  {meta.parcelTag}
                                </span>
                              </span>

                              <p className="mt-2.5 font-serif text-base font-semibold text-ink">
                                {meta.label}
                              </p>
                              <span
                                className={`mt-1 text-[11px] font-medium ${
                                  isOpened ? 'text-teal-dark' : 'text-ink-subtle'
                                }`}
                              >
                                {isOpened ? 'Opened · View again' : 'Tap parcel to unwrap'}
                              </span>
                            </motion.button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div data-testid="hub-active-chapter" className="space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          data-testid="hub-back-btn"
                          onClick={() => setHubActiveIndex(null)}
                          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-hairline bg-ivory px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-teal/60 hover:text-teal whitespace-nowrap"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Back to table</span>
                        </button>

                        <span className="text-xs font-medium text-ink-muted tabular-nums">
                          {hubOpenedIndices.length} of {project.chapters.length} opened
                        </span>
                      </div>

                      {(() => {
                        const activeChapter =
                          project.chapters[
                            Math.min(hubActiveIndex, project.chapters.length - 1)
                          ];
                        const motionSpec = getChapterEntranceMotion(
                          revealFlow.transition,
                          {
                            reducedMotion: prefersReducedMotion,
                            index: 0,
                            pacing: revealFlow.pacing,
                            speedMultiplier: moodConfig.speedMultiplier,
                          }
                        );
                        return (
                          <motion.div
                            key={activeChapter.id}
                            data-testid={`revealed-chapter-${activeChapter.type}`}
                            data-chapter-index={hubActiveIndex}
                            initial={motionSpec.initial}
                            animate={motionSpec.animate}
                            transition={motionSpec.transition}
                          >
                            {renderChapterBody(activeChapter, hubActiveIndex)}
                          </motion.div>
                        );
                      })()}
                    </div>
                  )}
                </div>
              ) : (
                /* === CRAFT TABLE SCROLL === */
                <div data-testid="scroll-story-view" className="space-y-10">
                  {project.chapters.map((chapter, idx) => {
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
                        {renderChapterBody(chapter, idx)}
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </AnimatePresence>
      </div>

      {/* Small "Made with Dearly Made" footer + Replay control */}
      <div
        className={`relative z-10 mt-10 flex w-full max-w-2xl flex-wrap items-center justify-between gap-3 border-t pt-5 text-xs ${
          darkMood
            ? 'border-[#FAF4E8]/15 text-[#CBD5E1]/80'
            : 'border-hairline/80 text-ink-subtle'
        }`}
      >
        <Link
          to="/"
          className={`inline-flex min-h-[38px] items-center gap-2 font-medium transition-colors ${
            darkMood
              ? 'text-[#E2E8F0] hover:text-[#E8C988]'
              : 'text-ink-muted hover:text-teal'
          }`}
        >
          <BrandMark className="h-5 w-6" />
          <span>Made with Dearly Made</span>
        </Link>

        <button
          type="button"
          onClick={handleReplay}
          className={`inline-flex min-h-[38px] items-center gap-1.5 font-semibold transition-colors ${
            darkMood
              ? 'text-[#E8C988] hover:text-[#FAF4E8]'
              : 'text-teal hover:text-teal-dark'
          }`}
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Replay Unwrap</span>
        </button>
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
          className={`fixed bottom-4 right-4 z-50 inline-flex h-10 w-10 items-center justify-center rounded-full border shadow-[0_8px_20px_rgba(25,39,30,0.18)] backdrop-blur-md transition-colors sm:bottom-5 sm:right-5 ${
            darkMood
              ? isChimePlaying
                ? 'border-[#E8C988]/55 bg-[#1B2642]/90 text-[#E8C988] hover:bg-[#243256]'
                : 'border-[#FAF4E8]/20 bg-[#1B2642]/80 text-[#CBD5E1]/75 hover:text-[#FAF4E8]'
              : isChimePlaying
                ? 'border-[#233329]/35 bg-[#FAF7F0]/95 text-[#233329] hover:border-[#233329]'
                : 'border-[#D8C39E] bg-[#FAF7F0]/90 text-ink-muted hover:text-ink'
          }`}
        >
          {isChimePlaying ? (
            <Volume2 className="h-4 w-4" aria-hidden="true" />
          ) : (
            <VolumeX className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      )}
    </div>
  );
}
