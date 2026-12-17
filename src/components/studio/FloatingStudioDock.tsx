import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Camera,
  Check,
  Flower2,
  Heart,
  Layers,
  Loader2,
  Mail,
  Music2,
  Pencil,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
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
  type GiftProject,
  type LetterChapterData,
  type PaperStyleId,
} from '../../utils/giftProject';
import { normalizeOpenWhenData } from '../../utils/openWhen';
import {
  STUDIO_PICKER_ITEMS,
  canOpenStudio,
  getContentDockTabs,
  type DockCanvasTab,
  type SelectableStudioItemId,
} from '../../utils/studioPicker';
import type {
  BouquetChapterData,
  FlowersManifest,
} from '../../utils/bouquet';
import {
  MAX_POLAROIDS,
  addPolaroidPhoto,
  type FinaleChapterData,
  type MusicChapterData,
  type PolaroidsChapterData,
} from '../../utils/chaptersMedia';
import {
  prepareLocalAudioMedia,
  prepareLocalImageMedia,
} from '../../lib/mediaUpload';
import { BouquetDockPopover } from '../bouquet/BouquetDockPopover';
import { PolaroidsDockPopover } from '../polaroids/PolaroidsDockPopover';
import { MusicDockPopover } from '../music/MusicDockPopover';
import { AdvancedOptionsAccordion } from './AdvancedOptionsAccordion';

export type OpenPopoverId = DockCanvasTab | 'add' | null;

interface FloatingStudioDockProps {
  project: GiftProject;
  selectedItems: SelectableStudioItemId[];
  activeCanvasTab: DockCanvasTab;
  openPopover: OpenPopoverId;
  activeLetterData: LetterChapterData | null;
  activeBouquetData: BouquetChapterData | null;
  activePolaroidsData: PolaroidsChapterData | null;
  activeMusicData: MusicChapterData | null;
  activeFinaleData: FinaleChapterData | null;
  flowersManifest: FlowersManifest | null;
  flowersLoading: boolean;
  selectedStemUid: string | null;
  onSelectStemUid: (uid: string | null) => void;
  onSelectDockTab: (tab: DockCanvasTab) => void;
  onToggleAddPopover: () => void;
  onClosePopover: () => void;
  onUpdateLetter: (patch: Partial<LetterChapterData>) => void;
  onUpdateBouquet: (updater: (prev: BouquetChapterData) => BouquetChapterData) => void;
  onUpdatePolaroids: (
    updater: (prev: PolaroidsChapterData) => PolaroidsChapterData
  ) => void;
  onUpdateMusic: (updater: (prev: MusicChapterData) => MusicChapterData) => void;
  onUpdateFinale: (updater: (prev: FinaleChapterData) => FinaleChapterData) => void;
  onStemAdded: () => void;
  onReplayTypewriter: () => void;
  onToggleStudioItem: (itemId: SelectableStudioItemId) => void;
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
  { label: string; icon: typeof Mail }
> = {
  letter: { label: 'Letter', icon: Mail },
  bouquet: { label: 'Bouquet', icon: Flower2 },
  polaroids: { label: 'Polaroids', icon: Camera },
  music: { label: 'Music', icon: Music2 },
  drawing: { label: 'Doodles', icon: Pencil },
  balloons: { label: 'Balloons', icon: Heart },
  love_notes: { label: 'Little Notes', icon: StickyNote },
  scratch_card: { label: 'Scratch Card', icon: Layers },
  finale: { label: 'Finale', icon: Sparkles },
};

export function FloatingStudioDock({
  project,
  selectedItems,
  activeCanvasTab,
  openPopover,
  activeLetterData,
  activeBouquetData,
  activePolaroidsData,
  activeMusicData,
  activeFinaleData,
  flowersManifest,
  flowersLoading,
  selectedStemUid,
  onSelectStemUid,
  onSelectDockTab,
  onToggleAddPopover,
  onClosePopover,
  onUpdateLetter,
  onUpdateBouquet,
  onUpdatePolaroids,
  onUpdateMusic,
  onUpdateFinale,
  onStemAdded,
  onReplayTypewriter,
  onToggleStudioItem,
  onReopenPicker,
  onGoToWrapStage,
}: FloatingStudioDockProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const dockRootRef = useRef<HTMLDivElement | null>(null);
  const tabsScrollRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  // Persistent Studio-level upload state so file <input> elements never unmount mid-dialog
  const [polaroidUploading, setPolaroidUploading] = useState(false);
  const [polaroidStatusNotice, setPolaroidStatusNotice] = useState<string | null>(null);
  const [polaroidError, setPolaroidError] = useState<string | null>(null);

  const [musicAudioUploading, setMusicAudioUploading] = useState(false);
  const [musicStatusNotice, setMusicStatusNotice] = useState<string | null>(null);
  const [musicAudioError, setMusicAudioError] = useState<string | null>(null);

  const updateScrollFades = () => {
    const el = tabsScrollRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    setCanScrollLeft(el.scrollLeft > 6);
    setCanScrollRight(maxScroll - el.scrollLeft > 6);
  };

  useEffect(() => {
    updateScrollFades();
    const el = tabsScrollRef.current;
    if (!el) return;
    const onResize = () => updateScrollFades();
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
    };
  }, [selectedItems.length, activeCanvasTab]);

  const handlePolaroidFilesChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const fileList = event.target.files;
    if (!fileList || fileList.length === 0) return;

    const remaining = Math.max(
      0,
      MAX_POLAROIDS - (activePolaroidsData?.photos.length ?? 0)
    );
    const files = Array.from(fileList).slice(0, remaining);
    if (files.length === 0) {
      event.target.value = '';
      return;
    }

    setPolaroidError(null);
    setPolaroidUploading(true);
    try {
      for (const file of files) {
        const result = await prepareLocalImageMedia(file);
        onUpdatePolaroids((prev) =>
          addPolaroidPhoto(prev, result.url, {
            uploadMode: result.mode,
          })
        );
      }
      setPolaroidStatusNotice(null);
    } catch (err) {
      setPolaroidError(
        err instanceof Error ? err.message : 'Could not process that photo.'
      );
    } finally {
      setPolaroidUploading(false);
      event.target.value = '';
    }
  };

  const handleLocketFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setPolaroidError(null);
    setPolaroidUploading(true);
    try {
      const result = await prepareLocalImageMedia(file);
      onUpdatePolaroids((prev) => ({
        ...prev,
        locket: {
          ...prev.locket,
          enabled: true,
          photoUrl: result.url,
        },
      }));
      setPolaroidStatusNotice(null);
    } catch (err) {
      setPolaroidError(
        err instanceof Error ? err.message : 'Could not load locket photo.'
      );
    } finally {
      setPolaroidUploading(false);
      event.target.value = '';
    }
  };

  const handleMusicAudioFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setMusicAudioError(null);
    setMusicAudioUploading(true);
    try {
      const result = await prepareLocalAudioMedia(file);
      onUpdateMusic((prev) => ({
        ...prev,
        voiceNote: {
          audioUrl: result.url,
          label: prev.voiceNote?.label || 'Listen before you read ♥',
          source: 'uploaded',
          uploadMode: result.mode,
        },
      }));
      setMusicStatusNotice(null);
    } catch (err) {
      setMusicAudioError(
        err instanceof Error ? err.message : 'Could not add audio file.'
      );
    } finally {
      setMusicAudioUploading(false);
      event.target.value = '';
    }
  };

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

  // Stage 2 bottom dock ONLY contains content studio tabs + the '+' button
  const visibleDockTabs = getContentDockTabs(selectedItems);

  const popoverAriaLabel =
    openPopover === 'add'
      ? 'Add or remove gift content'
      : openPopover
        ? `${DOCK_META[openPopover].label} settings`
        : 'Studio settings';

  return (
    <div
      ref={dockRootRef}
      className="fixed inset-x-0 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-40 flex flex-col items-center px-3 pointer-events-none sm:bottom-5 sm:px-4"
    >
      {/* Non-blocking upload indicator if popover closed while compressing/uploading */}
      {!openPopover && (polaroidUploading || musicAudioUploading) && (
        <div
          role="status"
          className="pointer-events-auto mb-2 inline-flex items-center gap-2 rounded-full border border-teal/35 bg-ivory px-3.5 py-1.5 text-xs font-semibold text-teal-dark shadow-md"
        >
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          <span>Adding media...</span>
        </div>
      )}

      {/* Compact Floating Popover (Desktop: above pill; Mobile: compact bottom sheet above pill) */}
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
            className={`pointer-events-auto mb-3 max-h-[calc(100dvh-11rem)] w-full overflow-y-auto rounded-3xl border border-hairline bg-ivory p-4 shadow-2xl sm:max-h-[66vh] sm:p-5 ${
              openPopover === 'bouquet' ? 'max-w-2xl' : 'max-w-lg'
            }`}
          >
            {/* BOUQUET POPOVER */}
            {openPopover === 'bouquet' && activeBouquetData && (
              <BouquetDockPopover
                data={activeBouquetData}
                manifest={flowersManifest}
                loading={flowersLoading}
                selectedStemUid={selectedStemUid}
                onSelectStemUid={onSelectStemUid}
                onUpdateBouquet={onUpdateBouquet}
                onStemAdded={onStemAdded}
                onClose={onClosePopover}
              />
            )}

            {/* POLAROIDS POPOVER */}
            {openPopover === 'polaroids' && activePolaroidsData && (
              <PolaroidsDockPopover
                data={activePolaroidsData}
                uploading={polaroidUploading}
                statusNotice={polaroidStatusNotice}
                errorMsg={polaroidError}
                onPolaroidFilesChange={handlePolaroidFilesChange}
                onLocketFileChange={handleLocketFileChange}
                onUpdatePolaroids={onUpdatePolaroids}
                onClose={onClosePopover}
              />
            )}

            {/* MUSIC & VOICE POPOVER */}
            {openPopover === 'music' && activeMusicData && (
              <MusicDockPopover
                data={activeMusicData}
                mood={project.mood}
                uploadingAudio={musicAudioUploading}
                statusNotice={musicStatusNotice}
                uploadError={musicAudioError}
                onAudioFileChange={handleMusicAudioFileChange}
                onUploadingAudioChange={setMusicAudioUploading}
                onStatusNoticeChange={setMusicStatusNotice}
                onUploadErrorChange={setMusicAudioError}
                onUpdateMusic={onUpdateMusic}
                onClose={onClosePopover}
              />
            )}

            {/* FINALE POPOVER */}
            {openPopover === 'finale' && activeFinaleData && (
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-serif text-lg font-semibold text-ink">
                    Finale Options
                  </p>
                  <button
                    type="button"
                    onClick={onClosePopover}
                    aria-label="Close Finale settings"
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-muted hover:bg-parchment hover:text-ink"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-3 pt-1">
                  <div>
                    <p className="text-xs font-semibold text-ink">
                      Live-Typed Closing Line
                    </p>
                    <p className="text-[11px] text-ink-muted">
                      Type the closing message smoothly when revealed
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={activeFinaleData.typewriter}
                    onClick={() =>
                      onUpdateFinale((prev) => ({
                        ...prev,
                        typewriter: !prev.typewriter,
                      }))
                    }
                    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                      activeFinaleData.typewriter ? 'bg-teal' : 'bg-hairline'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`inline-block h-5 w-5 transform rounded-full bg-ivory shadow-xs transition-transform ${
                        activeFinaleData.typewriter ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-hairline/75 pt-3">
                  <p className="text-[11px] text-ink-muted">
                    Want to tune drifting petals &amp; mood?
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onClosePopover();
                      onGoToWrapStage();
                    }}
                    className="text-xs font-semibold text-teal hover:text-teal-dark whitespace-nowrap"
                  >
                    Next: Wrap &amp; Style &rarr;
                  </button>
                </div>
              </div>
            )}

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
            {openPopover === 'add' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-serif text-lg font-semibold text-ink">
                    Add or Remove Items
                  </p>
                  <button
                    type="button"
                    onClick={onClosePopover}
                    aria-label="Close Add or Remove Items popover"
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-muted hover:bg-parchment hover:text-ink"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {STUDIO_PICKER_ITEMS.filter(
                    (item) => item.selectable && item.isContent
                  ).map((item) => {
                    const id = item.id as SelectableStudioItemId;
                    const active = selectedItems.includes(id);
                    const wouldEmptyContent =
                      active && !canOpenStudio(selectedItems.filter((x) => x !== id));

                    return (
                      <button
                        key={id}
                        type="button"
                        disabled={wouldEmptyContent}
                        aria-pressed={active}
                        onClick={() => onToggleStudioItem(id)}
                        className={`flex min-h-[48px] items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-65 ${
                          active
                            ? 'border-teal bg-teal-soft/50 text-ink'
                            : 'border-hairline bg-parchment/40 text-ink hover:border-gold/80'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-ink">{item.title}</p>
                          <p className="truncate text-[11px] text-ink-muted">
                            {wouldEmptyContent ? 'Keep at least 1 gift item' : item.description}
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

                <div className="flex justify-end border-t border-hairline/75 pt-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      onClosePopover();
                      onReopenPicker();
                    }}
                    className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-teal hover:text-teal-dark"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Change Items / New Gift</span>
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Adaptive Floating Bottom Pill Toolbar — Scrollable Tabs with Edge Fades + Pinned "+ Add" */}
      <nav
        aria-label="Gift studio toolbar"
        data-testid="floating-studio-dock"
        data-tour="studio-chapters"
        className="pointer-events-auto flex max-w-full items-center rounded-full border border-[#D8C39E] bg-[#FAF7F0]/98 p-1.5 shadow-xl"
      >
        <div className="relative min-w-0 flex-1 overflow-hidden rounded-full">
          {/* Left horizontal overflow fade indicator */}
          <span
            aria-hidden="true"
            data-testid="dock-fade-left"
            className={`pointer-events-none absolute inset-y-0 left-0 z-10 w-8 bg-gradient-to-r from-[#FAF7F0] via-[#FAF7F0]/85 to-transparent transition-opacity duration-150 ${
              canScrollLeft ? 'opacity-100' : 'opacity-0'
            }`}
          />

          <div
            ref={tabsScrollRef}
            onScroll={updateScrollFades}
            data-testid="dock-tabs-scroller"
            className="flex items-center gap-1 overflow-x-auto scroll-smooth [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {visibleDockTabs.map((tabId) => {
              const meta = DOCK_META[tabId];
              const Icon = meta.icon;
              const isActiveCanvas = activeCanvasTab === tabId;
              const isPopoverOpen = openPopover === tabId;
              const highlighted = isPopoverOpen || isActiveCanvas;

              return (
                <button
                  key={tabId}
                  type="button"
                  data-testid={`dock-tab-${tabId}`}
                  data-active={isActiveCanvas ? 'true' : 'false'}
                  aria-pressed={highlighted}
                  aria-expanded={isPopoverOpen}
                  onClick={() => onSelectDockTab(tabId)}
                  className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap shrink-0 sm:px-4 sm:text-sm ${
                    isActiveCanvas
                      ? `bg-[#233529] text-[#FAF7F0] shadow-sm ${
                          isPopoverOpen ? 'ring-2 ring-[#C4A468]/80 ring-offset-1 ring-offset-[#FAF7F0]' : ''
                        }`
                      : 'text-ink-muted hover:bg-parchment hover:text-ink'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{meta.label}</span>
                </button>
              );
            })}
          </div>

          {/* Right horizontal overflow fade indicator */}
          <span
            aria-hidden="true"
            data-testid="dock-fade-right"
            className={`pointer-events-none absolute inset-y-0 right-0 z-10 w-8 bg-gradient-to-l from-[#FAF7F0] via-[#FAF7F0]/85 to-transparent transition-opacity duration-150 ${
              canScrollRight ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </div>

        {/* Pinned Divider + Always-Accessible "+ Add" Button */}
        <span className="mx-1.5 h-6 w-px shrink-0 bg-[#D8C39E]/80" aria-hidden="true" />

        <button
          type="button"
          data-testid="dock-tab-add"
          aria-label="Add or remove gift items"
          aria-expanded={openPopover === 'add'}
          onClick={onToggleAddPopover}
          className={`inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap sm:px-4 ${
            openPopover === 'add'
              ? 'bg-[#233529] text-[#FAF7F0] shadow-xs'
              : 'border border-[#D8C39E]/85 bg-parchment/90 text-ink hover:border-teal/60 hover:bg-gold-soft/60'
          }`}
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Add</span>
        </button>
      </nav>
    </div>
  );
}
