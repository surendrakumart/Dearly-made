import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Cloud, Eye, Play } from 'lucide-react';
import {
  createProjectFromScratch,
  loadDraftFromStorage,
  loadGiftByIdFromStorage,
  saveDraftToStorage,
  setActiveDraftFromStorage,
  updateBalloonsChapterInProject,
  updateBouquetChapterInProject,
  updateDrawingChapterInProject,
  updateFinaleChapterInProject,
  updateLetterChapterInProject,
  updateLoveNotesChapterInProject,
  updateMemoryUniverseInProject,
  updateMusicChapterInProject,
  updateOpeningQuoteInProject,
  updatePolaroidsChapterInProject,
  updateScratchCardChapterInProject,
  type GiftProject,
  type LetterChapterData,
  type OpeningQuoteConfig,
  type ScratchCardChapterData,
} from '../utils/giftProject';
import type { BouquetChapterData } from '../utils/bouquet';
import type {
  FinaleChapterData,
  MusicChapterData,
  PolaroidsChapterData,
} from '../utils/chaptersMedia';
import type { DrawingChapterData } from '../utils/drawing';
import type {
  BalloonsChapterData,
  LoveNotesChapterData,
} from '../utils/interactiveSurprises';
import {
  applySelectedItemsToProject,
  buildProjectForStudioEntry,
  canOpenStudio,
  deriveItemsFromProject,
  firstAvailableCanvasTab,
  loadStudioItemsForProject,
  migrateLegacyOpenWhenChapters,
  resolveInitialStudioRoute,
  saveStudioItemsForProject,
  sortSelectedItems,
  toggleStudioItemInDock,
  type CreateStage,
  type DockCanvasTab,
  type SelectableStudioItemId,
} from '../utils/studioPicker';
import { useFlowersManifest } from '../hooks/useFlowersManifest';
import { BrandMark } from '../components/BrandMark';
import { GiftPickerStage } from '../components/studio/GiftPickerStage';
import { DirectLetterCanvas } from '../components/studio/DirectLetterCanvas';
import { BouquetStudioCanvas } from '../components/bouquet/BouquetStudioCanvas';
import { PolaroidsStudioCanvas } from '../components/polaroids/PolaroidsStudioCanvas';
import { MusicStudioCanvas } from '../components/music/MusicStudioCanvas';
import { DrawingStudioCanvas } from '../components/drawing/DrawingStudioCanvas';
import { BalloonsStudioCanvas } from '../components/balloons/BalloonsStudioCanvas';
import { LoveNotesStudioCanvas } from '../components/loveNotes/LoveNotesStudioCanvas';
import { ScratchCardStudioCanvas } from '../components/scratch/ScratchCardStudioCanvas';
import { FinaleStage } from '../components/finale/FinaleStage';
import {
  FloatingStudioDock,
  type OpenPopoverId,
} from '../components/studio/FloatingStudioDock';
import { WrapAndFlowStage } from '../components/studio/WrapAndFlowStage';
import {
  StudioPreviewOverlay,
  StudioShareModal,
} from '../components/studio/StudioOverlays';
import type { GiftSaveSource } from '../lib/giftStorage';

export function CreatePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const templateParam = searchParams.get('template');
  const presetParam = searchParams.get('preset');
  const draftParam = searchParams.get('draft');
  const demoParam = searchParams.get('demo');

  const initialResolution = resolveInitialStudioRoute(
    templateParam,
    presetParam,
    draftParam,
    demoParam
  );
  const initialRawDraftFromParam = draftParam
    ? loadGiftByIdFromStorage(draftParam)
    : null;
  const initialDraftFromParam = initialRawDraftFromParam
    ? migrateLegacyOpenWhenChapters(initialRawDraftFromParam)
    : null;
  const initialSavedDraft = initialDraftFromParam ?? loadDraftFromStorage();
  const initialDraftItems = initialDraftFromParam
    ? loadStudioItemsForProject(initialDraftFromParam.id) ??
      deriveItemsFromProject(initialDraftFromParam)
    : initialResolution.items;

  const [stage, setStage] = useState<CreateStage>(() =>
    initialResolution.initialStage
  );

  const [project, setProject] = useState<GiftProject>(() =>
    initialDraftFromParam
      ? initialDraftFromParam
      : buildProjectForStudioEntry(
          initialResolution,
          initialSavedDraft,
          presetParam
        )
  );

  const [selectedItems, setSelectedItems] = useState<SelectableStudioItemId[]>(() =>
    initialResolution.skipPicker ? initialDraftItems : []
  );

  const [activeCanvasTab, setActiveCanvasTab] = useState<DockCanvasTab>(() =>
    initialDraftFromParam
      ? firstAvailableCanvasTab(initialDraftItems)
      : initialResolution.initialCanvasTab
  );
  const [openPopover, setOpenPopover] = useState<OpenPopoverId>(null);
  const [typewriterReplaySeed, setTypewriterReplaySeed] = useState(0);
  const [selectedStemUid, setSelectedStemUid] = useState<string | null>(null);
  const [lastAddedTick, setLastAddedTick] = useState(0);
  const [previewOverlayMode, setPreviewOverlayMode] = useState<
    'unwrap' | 'fullscreen' | null
  >(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [isAdjustingPhoto, setIsAdjustingPhoto] = useState(false);
  const [saveSource, setSaveSource] = useState<GiftSaveSource>('local');
  const [saveStatusText, setSaveStatusText] = useState<string>('Saved Locally');

  const handlePhotoAdjustingChange = useCallback((adjusting: boolean) => {
    setIsAdjustingPhoto(adjusting);
    if (adjusting) {
      setOpenPopover(null);
    }
  }, []);

  const { manifest: flowersManifest, loading: flowersLoading } =
    useFlowersManifest();

  // React to URL ?template=, ?preset=, ?draft=, or ?demo= changes when navigating to /create
  useEffect(() => {
    const resolved = resolveInitialStudioRoute(
      templateParam,
      presetParam,
      draftParam,
      demoParam
    );
    if (!resolved.skipPicker) return;

    if (resolved.draftId) {
      const rawDraft = loadGiftByIdFromStorage(resolved.draftId);
      if (rawDraft) {
        const targetDraft = migrateLegacyOpenWhenChapters(rawDraft);
        setActiveDraftFromStorage(targetDraft.id);
        const restoredItems =
          loadStudioItemsForProject(targetDraft.id) ??
          deriveItemsFromProject(targetDraft);
        setProject(targetDraft);
        setSelectedItems(restoredItems);
        setActiveCanvasTab(firstAvailableCanvasTab(restoredItems));
        setOpenPopover(null);
        setStage('studio');
        return;
      }
    }

    const saved = loadDraftFromStorage();
    const nextProject = buildProjectForStudioEntry(resolved, saved, presetParam);
    setProject(nextProject);
    setSelectedItems(resolved.items);
    setActiveCanvasTab(resolved.initialCanvasTab);
    setOpenPopover(null);
    setStage(resolved.initialStage);
  }, [templateParam, presetParam, draftParam, demoParam]);

  // Autosave draft & selected studio dock items strictly to localStorage.
  // Cloud media upload & Supabase persistence happen only when clicking
  // "Create Share Link" or "Download Visual QR PNG".
  useEffect(() => {
    if (stage !== 'studio' && stage !== 'wrap_flow') return;
    saveDraftToStorage(project);
    saveStudioItemsForProject(project.id, selectedItems);
  }, [project, selectedItems, stage]);

  const handleTogglePickerItem = (itemId: SelectableStudioItemId) => {
    setSelectedItems((prev) =>
      prev.includes(itemId)
        ? prev.filter((id) => id !== itemId)
        : sortSelectedItems([...prev, itemId])
    );
  };

  const handleOpenStudioFromPicker = () => {
    if (!canOpenStudio(selectedItems)) return;
    const ordered = sortSelectedItems(selectedItems);
    const freshOrUpdated = applySelectedItemsToProject(
      loadDraftFromStorage() ?? createProjectFromScratch(),
      ordered
    );
    setProject(freshOrUpdated);
    setSelectedItems(ordered);
    setActiveCanvasTab(firstAvailableCanvasTab(ordered));
    setOpenPopover(null);
    setStage('studio');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleResumeSavedDraft = () => {
    const saved = loadDraftFromStorage();
    if (!saved) return;
    const migrated = migrateLegacyOpenWhenChapters(saved);
    const restoredItems =
      loadStudioItemsForProject(migrated.id) ?? deriveItemsFromProject(migrated);
    const synced = applySelectedItemsToProject(migrated, restoredItems);
    setProject(synced);
    setSelectedItems(restoredItems);
    setActiveCanvasTab(firstAvailableCanvasTab(restoredItems));
    setOpenPopover(null);
    setStage('studio');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleReopenPicker = () => {
    setOpenPopover(null);
    setSelectedStemUid(null);
    setIsAdjustingPhoto(false);
    setPreviewOverlayMode(null);
    setShareOpen(false);
    setStage('picker');
    if (templateParam || presetParam || draftParam || demoParam) {
      setSearchParams({}, { replace: true });
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleGoToWrapStage = () => {
    setOpenPopover(null);
    setSelectedStemUid(null);
    setIsAdjustingPhoto(false);
    setPreviewOverlayMode(null);
    setStage('wrap_flow');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleBackToStudioFromWrap = () => {
    setOpenPopover(null);
    setPreviewOverlayMode(null);
    setStage('studio');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleSelectDockTab = (tabId: DockCanvasTab) => {
    if (tabId !== 'bouquet') {
      setSelectedStemUid(null);
    }
    // Doodles, Balloons, Little Notes, and Scratch Card edit directly on canvas without a floating popover
    if (
      tabId === 'drawing' ||
      tabId === 'balloons' ||
      tabId === 'love_notes' ||
      tabId === 'scratch_card'
    ) {
      setActiveCanvasTab(tabId);
      setOpenPopover(null);
      return;
    }
    if (activeCanvasTab !== tabId) {
      setActiveCanvasTab(tabId);
      // Finale edits directly on canvas, so keep popover closed on initial focus
      setOpenPopover(tabId === 'finale' ? null : tabId);
    } else {
      setOpenPopover((prev) => (prev === tabId ? null : tabId));
    }
  };

  const handleToggleStudioItem = (itemId: SelectableStudioItemId) => {
    const result = toggleStudioItemInDock(selectedItems, itemId, activeCanvasTab);
    setSelectedItems(result.items);
    setActiveCanvasTab(result.nextCanvasTab);
    setProject((prev) => applySelectedItemsToProject(prev, result.items));
  };

  const letterChapter = project.chapters.find((ch) => ch.type === 'letter') ?? null;
  const bouquetChapter = project.chapters.find((ch) => ch.type === 'bouquet') ?? null;
  const polaroidsChapter = project.chapters.find((ch) => ch.type === 'polaroids') ?? null;
  const musicChapter = project.chapters.find((ch) => ch.type === 'spotify_songs') ?? null;
  const drawingChapter = project.chapters.find((ch) => ch.type === 'drawing') ?? null;
  const balloonsChapter = project.chapters.find((ch) => ch.type === 'balloons') ?? null;
  const loveNotesChapter = project.chapters.find((ch) => ch.type === 'love_notes') ?? null;
  const scratchCardChapter =
    project.chapters.find((ch) => ch.type === 'scratch_card') ?? null;
  const finaleChapter = project.chapters.find((ch) => ch.type === 'finale') ?? null;

  const handleUpdateLetter = (patch: Partial<LetterChapterData>) => {
    if (!letterChapter) return;
    setProject((prev) => updateLetterChapterInProject(prev, letterChapter.id, patch));
  };

  const handleUpdateBouquet = (
    updater: (prev: BouquetChapterData) => BouquetChapterData
  ) => {
    if (!bouquetChapter) return;
    setProject((prev) =>
      updateBouquetChapterInProject(prev, bouquetChapter.id, updater)
    );
  };

  const handleUpdatePolaroids = (
    updater: (prev: PolaroidsChapterData) => PolaroidsChapterData
  ) => {
    if (!polaroidsChapter) return;
    setProject((prev) =>
      updatePolaroidsChapterInProject(prev, polaroidsChapter.id, updater)
    );
  };

  const handleUpdateMusic = (
    updater: (prev: MusicChapterData) => MusicChapterData
  ) => {
    if (!musicChapter) return;
    setProject((prev) => {
      const updated = updateMusicChapterInProject(prev, musicChapter.id, updater);
      const nextMusic = updated.chapters.find(
        (ch) => ch.id === musicChapter.id && ch.type === 'spotify_songs'
      );
      if (nextMusic && nextMusic.type === 'spotify_songs') {
        return {
          ...updated,
          ambientTrack: nextMusic.data.ambientTrack,
        };
      }
      return updated;
    });
  };

  const drawingChapterId = drawingChapter?.id ?? null;
  const handleUpdateDrawing = useCallback(
    (updater: (prev: DrawingChapterData) => DrawingChapterData) => {
      if (!drawingChapterId) return;
      setProject((prev) =>
        updateDrawingChapterInProject(prev, drawingChapterId, updater)
      );
    },
    [drawingChapterId]
  );

  const handleUpdateBalloons = (
    updater: (prev: BalloonsChapterData) => BalloonsChapterData
  ) => {
    if (!balloonsChapter) return;
    setProject((prev) =>
      updateBalloonsChapterInProject(prev, balloonsChapter.id, updater)
    );
  };

  const handleUpdateLoveNotes = (
    updater: (prev: LoveNotesChapterData) => LoveNotesChapterData
  ) => {
    if (!loveNotesChapter) return;
    setProject((prev) =>
      updateLoveNotesChapterInProject(prev, loveNotesChapter.id, updater)
    );
  };

  const handleUpdateScratchCard = (
    updater: (prev: ScratchCardChapterData) => ScratchCardChapterData
  ) => {
    if (!scratchCardChapter) return;
    setProject((prev) =>
      updateScratchCardChapterInProject(prev, scratchCardChapter.id, updater)
    );
  };

  const handleUpdateFinale = (
    updater: (prev: FinaleChapterData) => FinaleChapterData
  ) => {
    if (!finaleChapter) return;
    setProject((prev) =>
      updateFinaleChapterInProject(prev, finaleChapter.id, updater)
    );
  };

  // === STAGE 1: PRE-STUDIO GIFT PICKER ===
  if (stage === 'picker') {
    return (
      <GiftPickerStage
        selectedItems={selectedItems}
        onToggleItem={handleTogglePickerItem}
        onOpenStudio={handleOpenStudioFromPicker}
        hasExistingDraft={Boolean(initialSavedDraft)}
        onResumeDraft={handleResumeSavedDraft}
      />
    );
  }

  // === STAGE 3: WRAP, FLOW & GATES ===
  if (stage === 'wrap_flow') {
    return (
      <>
        <WrapAndFlowStage
          project={project}
          onUpdateProject={setProject}
          onBackToStudio={handleBackToStudioFromWrap}
          onTestFullUnwrap={() => setPreviewOverlayMode('unwrap')}
          onOpenShare={() => setShareOpen(true)}
        />

        <StudioPreviewOverlay
          open={previewOverlayMode !== null}
          mode={previewOverlayMode ?? 'unwrap'}
          project={project}
          onClose={() => setPreviewOverlayMode(null)}
        />

        <StudioShareModal
          open={shareOpen}
          project={project}
          onUpdateProject={setProject}
          onSaveStatusChange={(source, text) => {
            setSaveSource(source);
            setSaveStatusText(text);
          }}
          onClose={() => setShareOpen(false)}
        />
      </>
    );
  }

  // === STAGE 2: ADAPTIVE CREATE STUDIO A (CANVAS-FIRST) ===
  return (
    <div
      data-testid="adaptive-studio-stage"
      className="paper-texture flex min-h-screen flex-col text-ink"
    >
      {/* Slim Studio Top Bar */}
      <header className="sticky top-0 z-30 border-b border-hairline bg-ivory">
        <div className="mx-auto flex h-15 max-w-7xl items-center justify-between gap-2 px-3 sm:h-16 sm:gap-4 sm:px-6">
          {/* Left: Back, Envelope Emblem, Inline-Editable Gift Title, Saved ✓ */}
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
            <Link
              to="/"
              aria-label="Back to Home"
              className="inline-flex min-h-[40px] items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-semibold text-ink-muted transition-colors hover:bg-parchment hover:text-ink whitespace-nowrap shrink-0 sm:px-3 sm:text-sm"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Back</span>
            </Link>

            <Link
              to="/"
              aria-label="Dearly Made Home"
              className="hidden shrink-0 items-center sm:inline-flex"
            >
              <BrandMark className="h-6 w-8" />
            </Link>

            <input
              type="text"
              aria-label="Gift Title"
              value={project.title}
              onChange={(e) =>
                setProject((prev) => ({
                  ...prev,
                  title: e.target.value,
                  updatedAt: new Date().toISOString(),
                }))
              }
              placeholder="Untitled Gift"
              className="min-w-0 max-w-[155px] flex-1 truncate rounded-lg border border-transparent bg-transparent px-2 py-1 font-serif text-lg font-semibold text-ink transition-colors hover:border-hairline hover:bg-parchment/50 focus:border-teal focus:bg-ivory focus:outline-none sm:max-w-xs sm:text-xl"
            />

            <span
              data-testid="studio-saved-indicator"
              data-save-source={saveSource}
              title={saveStatusText}
              className="hidden items-center gap-1 text-xs font-medium text-ink-subtle whitespace-nowrap shrink-0 md:inline-flex"
            >
              {saveSource === 'cloud' ? (
                <>
                  <Cloud className="h-3.5 w-3.5 text-teal" aria-hidden="true" />
                  <span>Saved to Cloud</span>
                </>
              ) : (
                <>
                  <span>Saved Locally</span>
                  <Check className="h-3.5 w-3.5 text-teal" aria-hidden="true" />
                </>
              )}
            </span>
          </div>

          {/* Right: Preview + Next: Wrap & Style -> */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setOpenPopover(null);
                setPreviewOverlayMode('fullscreen');
              }}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-hairline bg-ivory px-3 py-2 text-xs font-semibold text-ink transition-colors hover:border-gold/80 hover:bg-parchment whitespace-nowrap shrink-0 sm:px-4 sm:text-sm"
            >
              <Eye className="h-4 w-4 text-ink-muted" aria-hidden="true" />
              <span>Preview</span>
            </button>

            <button
              type="button"
              data-testid="next-wrap-style-btn"
              onClick={handleGoToWrapStage}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full bg-teal px-3.5 py-2 text-xs font-semibold text-ivory shadow-xs transition-colors hover:bg-teal-dark whitespace-nowrap shrink-0 sm:px-5 sm:text-sm"
            >
              <span className="hidden sm:inline">Next: Wrap &amp; Style</span>
              <span className="sm:hidden">Wrap &amp; Style</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Full-Bleed Muted Sage Linen Studio Canvas */}
      <div className="relative flex flex-1 flex-col overflow-x-hidden pb-28 pt-4 sm:pb-32 sm:pt-6">
        {/* Floating Top-Right Play Unwrap ▶ Button */}
        <div className="mx-auto flex w-full max-w-6xl justify-end px-4 sm:px-6">
          <button
            type="button"
            onClick={() => {
              setOpenPopover(null);
              setPreviewOverlayMode('unwrap');
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-rose/55 bg-ivory/95 px-4 py-2 text-xs font-semibold text-ink shadow-sm transition-all hover:border-rose-deep hover:bg-rose-soft/60 whitespace-nowrap"
          >
            <Play className="h-3.5 w-3.5 fill-rose-deep text-rose-deep" aria-hidden="true" />
            <span>Play Unwrap</span>
          </button>
        </div>

        {/* Center Stage: Adaptive Active Chapter Canvas */}
        {activeCanvasTab === 'letter' && letterChapter ? (
          <DirectLetterCanvas
            data={letterChapter.data}
            typewriterReplaySeed={typewriterReplaySeed}
            onChange={handleUpdateLetter}
            onReplayTypewriter={() => setTypewriterReplaySeed((s) => s + 1)}
            openingQuote={project.openingQuote}
            onChangeOpeningQuote={(patch: Partial<OpeningQuoteConfig>) =>
              setProject((prev) => updateOpeningQuoteInProject(prev, patch))
            }
          />
        ) : activeCanvasTab === 'bouquet' && bouquetChapter ? (
          <BouquetStudioCanvas
            data={bouquetChapter.data}
            manifest={flowersManifest}
            selectedStemUid={selectedStemUid}
            lastAddedTick={lastAddedTick}
            onSelectStemUid={setSelectedStemUid}
            onUpdateBouquet={handleUpdateBouquet}
            onOpenFlowersPicker={() => setOpenPopover('bouquet')}
          />
        ) : activeCanvasTab === 'polaroids' && polaroidsChapter ? (
          <PolaroidsStudioCanvas
            data={polaroidsChapter.data}
            memoryUniverse={project.memoryUniverse}
            onUpdateMemoryUniverse={(updater) =>
              setProject((prev) => updateMemoryUniverseInProject(prev, updater))
            }
            onUpdatePolaroids={handleUpdatePolaroids}
            onOpenPolaroidsPicker={() => setOpenPopover('polaroids')}
            onAdjustingChange={handlePhotoAdjustingChange}
          />
        ) : activeCanvasTab === 'music' && musicChapter ? (
          <MusicStudioCanvas
            data={musicChapter.data}
            mood={project.mood}
            onUpdateMusic={handleUpdateMusic}
            onOpenMusicPicker={() => setOpenPopover('music')}
          />
        ) : activeCanvasTab === 'drawing' && drawingChapter ? (
          <DrawingStudioCanvas
            data={drawingChapter.data}
            onUpdateDrawing={handleUpdateDrawing}
          />
        ) : activeCanvasTab === 'balloons' && balloonsChapter ? (
          <BalloonsStudioCanvas
            data={balloonsChapter.data}
            onUpdateBalloons={handleUpdateBalloons}
          />
        ) : activeCanvasTab === 'love_notes' && loveNotesChapter ? (
          <LoveNotesStudioCanvas
            data={loveNotesChapter.data}
            onUpdateLoveNotes={handleUpdateLoveNotes}
          />
        ) : activeCanvasTab === 'scratch_card' && scratchCardChapter ? (
          <ScratchCardStudioCanvas
            data={scratchCardChapter.data}
            onUpdateScratchCard={handleUpdateScratchCard}
          />
        ) : activeCanvasTab === 'finale' && finaleChapter ? (
          <div className="mx-auto w-full max-w-5xl px-4 py-3 sm:px-6">
            <FinaleStage
              data={finaleChapter.data}
              mood={project.mood}
              mode="studio"
              onUpdateFinale={handleUpdateFinale}
            />
          </div>
        ) : null}
      </div>

      {/* Adaptive Floating Bottom Pill Dock — Content Tabs + '+' Only (yields space during photo adjust) */}
      {!isAdjustingPhoto && (
        <FloatingStudioDock
          project={project}
          selectedItems={selectedItems}
          activeCanvasTab={activeCanvasTab}
          openPopover={openPopover}
          activeLetterData={letterChapter?.data ?? null}
          activeBouquetData={bouquetChapter?.data ?? null}
          activePolaroidsData={polaroidsChapter?.data ?? null}
          activeMusicData={musicChapter?.data ?? null}
          activeFinaleData={finaleChapter?.data ?? null}
          flowersManifest={flowersManifest}
          flowersLoading={flowersLoading}
          selectedStemUid={selectedStemUid}
          onSelectStemUid={setSelectedStemUid}
          onSelectDockTab={handleSelectDockTab}
          onToggleAddPopover={() =>
            setOpenPopover((prev) => (prev === 'add' ? null : 'add'))
          }
          onClosePopover={() => setOpenPopover(null)}
          onUpdateLetter={handleUpdateLetter}
          onUpdateBouquet={handleUpdateBouquet}
          onUpdatePolaroids={handleUpdatePolaroids}
          onUpdateMusic={handleUpdateMusic}
          onUpdateFinale={handleUpdateFinale}
          onStemAdded={() => setLastAddedTick((t) => t + 1)}
          onReplayTypewriter={() => setTypewriterReplaySeed((s) => s + 1)}
          onToggleStudioItem={handleToggleStudioItem}
          onReopenPicker={handleReopenPicker}
          onGoToWrapStage={handleGoToWrapStage}
        />
      )}

      {/* In-Studio Play Unwrap & Full-Screen Recipient Preview Overlay */}
      <StudioPreviewOverlay
        open={previewOverlayMode !== null}
        mode={previewOverlayMode ?? 'fullscreen'}
        project={project}
        onClose={() => setPreviewOverlayMode(null)}
      />

      {/* Share Modal with Copyable /gift/:id Link */}
      <StudioShareModal
        open={shareOpen}
        project={project}
        onUpdateProject={setProject}
        onSaveStatusChange={(source, text) => {
          setSaveSource(source);
          setSaveStatusText(text);
        }}
        onClose={() => setShareOpen(false)}
      />
    </div>
  );
}
