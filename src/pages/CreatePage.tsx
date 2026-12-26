import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Cloud,
  CopyPlus,
  Eye,
  Loader2,
  Lock,
  Play,
  RefreshCw,
} from 'lucide-react';
import {
  cloneGiftAsNewDraft,
  createProjectFromScratch,
  formatGiftExpiryDate,
  isGiftExpired,
  isGiftFinalised,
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
import { scheduleWrapAssetPreload } from '../utils/preloadAssets';
import { BrandMark } from '../components/BrandMark';
import {
  GiftPickerStage,
  type PickerPresentationSettings,
} from '../components/studio/GiftPickerStage';
import { DEFAULT_GIFT_BACKGROUND } from '../utils/giftBackgrounds';
import { DEFAULT_OPENING_EFFECT } from '../utils/openingEffects';
import {
  mapPublishResultToSaveState,
  resolveStudioSaveStatusMeta,
  type StudioSaveState,
} from '../utils/studioSaveStatus';
import {
  clearDraftRecoverySnapshot,
  loadDraftRecoverySnapshot,
  markDraftRecoveryHandledInSession,
  saveDraftRecoverySnapshot,
  shouldPromptDraftRecovery,
  type DraftRecoverySnapshot,
} from '../utils/draftRecovery';
import { DraftRecoveryBanner } from '../components/studio/DraftRecoveryBanner';
import { DirectLetterCanvas } from '../components/studio/DirectLetterCanvas';
import {
  FloatingStudioDock,
  type OpenPopoverId,
} from '../components/studio/FloatingStudioDock';

const BouquetStudioCanvas = lazy(() =>
  import('../components/bouquet/BouquetStudioCanvas').then((m) => ({
    default: m.BouquetStudioCanvas,
  }))
);
const PolaroidsStudioCanvas = lazy(() =>
  import('../components/polaroids/PolaroidsStudioCanvas').then((m) => ({
    default: m.PolaroidsStudioCanvas,
  }))
);
const MusicStudioCanvas = lazy(() =>
  import('../components/music/MusicStudioCanvas').then((m) => ({
    default: m.MusicStudioCanvas,
  }))
);
const DrawingStudioCanvas = lazy(() =>
  import('../components/drawing/DrawingStudioCanvas').then((m) => ({
    default: m.DrawingStudioCanvas,
  }))
);
const BalloonsStudioCanvas = lazy(() =>
  import('../components/balloons/BalloonsStudioCanvas').then((m) => ({
    default: m.BalloonsStudioCanvas,
  }))
);
const LoveNotesStudioCanvas = lazy(() =>
  import('../components/loveNotes/LoveNotesStudioCanvas').then((m) => ({
    default: m.LoveNotesStudioCanvas,
  }))
);
const ScratchCardStudioCanvas = lazy(() =>
  import('../components/scratch/ScratchCardStudioCanvas').then((m) => ({
    default: m.ScratchCardStudioCanvas,
  }))
);
const FinaleStage = lazy(() =>
  import('../components/finale/FinaleStage').then((m) => ({
    default: m.FinaleStage,
  }))
);
const WrapAndFlowStage = lazy(() =>
  import('../components/studio/WrapAndFlowStage').then((m) => ({
    default: m.WrapAndFlowStage,
  }))
);
const StudioPreviewOverlay = lazy(() =>
  import('../components/studio/StudioOverlays').then((m) => ({
    default: m.StudioPreviewOverlay,
  }))
);
const StudioShareModal = lazy(() =>
  import('../components/studio/StudioOverlays').then((m) => ({
    default: m.StudioShareModal,
  }))
);

function StudioChunkFallback() {
  return (
    <div className="flex min-h-[260px] w-full items-center justify-center px-4 py-12">
      <div className="flex items-center gap-2.5 rounded-full border border-[#D8C39E]/85 bg-[#FAF7F0] px-5 py-2.5 text-xs font-medium text-ink shadow-xs">
        <Loader2 className="h-4 w-4 animate-spin text-teal" aria-hidden="true" />
        <span>Preparing your studio table&hellip;</span>
      </div>
    </div>
  );
}
import type { GiftSaveErrorCode, GiftSaveSource } from '../lib/giftStorage';
import { useAuth } from '../lib/auth';
import { isSupabaseConfigured } from '../lib/supabase';
import { fetchUserBillingSummary } from '../lib/payments';
import {
  calculateGiftPricing,
  type PremiumPassSummary,
} from '../utils/giftPricing';
import { useOnboarding } from '../components/onboarding/OnboardingContext';
import {
  ContextualHintBanner,
  ContextualHintPopoverButton,
} from '../components/onboarding/ContextualHint';

export function CreatePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const templateParam = searchParams.get('template');
  const presetParam = searchParams.get('preset');
  const draftParam = searchParams.get('draft');
  const demoParam = searchParams.get('demo');
  const checkoutParam = searchParams.get('checkout');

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
    checkoutParam === '1' &&
    initialDraftFromParam &&
    !isGiftFinalised(initialDraftFromParam)
      ? 'wrap_flow'
      : initialResolution.initialStage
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
  const [pickerPresentation, setPickerPresentation] =
    useState<PickerPresentationSettings>(() => ({
      openingVariant: initialSavedDraft?.openingVariant ?? 'gift_box_3tap',
      backgroundPreset:
        initialSavedDraft?.backgroundPreset ?? DEFAULT_GIFT_BACKGROUND,
      openingEffect: initialSavedDraft?.openingEffect ?? DEFAULT_OPENING_EFFECT,
    }));
  const { user, isAnonymous } = useAuth();
  const { registerCreateTourBridge } = useOnboarding();
  const [freeGiftUsed, setFreeGiftUsed] = useState(false);
  const [premiumPass, setPremiumPass] = useState<PremiumPassSummary | null>(null);
  const [requestedWrapStep, setRequestedWrapStep] = useState<{
    step: 1 | 2 | 3;
    seq: number;
  } | null>(null);
  const [shareOpen, setShareOpen] = useState(
    () =>
      checkoutParam === '1' &&
      Boolean(initialDraftFromParam) &&
      !isGiftFinalised(initialDraftFromParam!)
  );
  const [isAdjustingPhoto, setIsAdjustingPhoto] = useState(false);
  const [saveSource, setSaveSource] = useState<GiftSaveSource>('local');
  const [saveStatusText, setSaveStatusText] = useState<string>('Saved locally');
  const [saveState, setSaveState] = useState<StudioSaveState>(() =>
    isGiftFinalised(project) ? 'published_to_cloud' : 'saved_locally'
  );
  const [saveErrorDetail, setSaveErrorDetail] = useState<string | null>(null);
  const saveSettleTimerRef = useRef<number | null>(null);
  const [recoverySnapshot, setRecoverySnapshot] =
    useState<DraftRecoverySnapshot | null>(() => {
      const snap = loadDraftRecoverySnapshot();
      const hasExplicitRouteIntent = Boolean(
        templateParam || presetParam || draftParam || demoParam
      );
      return shouldPromptDraftRecovery(snap, { hasExplicitRouteIntent })
        ? snap
        : null;
    });

  const handlePhotoAdjustingChange = useCallback((adjusting: boolean) => {
    setIsAdjustingPhoto(adjusting);
    if (adjusting) {
      setOpenPopover(null);
    }
  }, []);

  const ensureTourStudioReady = useCallback(() => {
    setSelectedItems((prev) => {
      if (canOpenStudio(prev)) return prev;
      const defaultItems: SelectableStudioItemId[] = ['letter', 'bouquet', 'wrap'];
      setProject((proj) => applySelectedItemsToProject(proj, defaultItems));
      setActiveCanvasTab('letter');
      return defaultItems;
    });
  }, []);

  useEffect(() => {
    registerCreateTourBridge({
      prepareView: (view) => {
        setOpenPopover(null);
        setPreviewOverlayMode(null);
        setShareOpen(false);
        if (view === 'picker') {
          setStage('picker');
        } else if (view === 'studio') {
          ensureTourStudioReady();
          setStage('studio');
        } else if (view === 'wrap_step_3') {
          ensureTourStudioReady();
          setRequestedWrapStep({ step: 3, seq: Date.now() });
          setStage('wrap_flow');
        }
      },
    });
    return () => registerCreateTourBridge(null);
  }, [registerCreateTourBridge, ensureTourStudioReady]);

  // Scope wrap asset preloading strictly to /create mount
  useEffect(() => scheduleWrapAssetPreload(), []);

  // Load account free-gift eligibility & Adorelet Premium balance for live Studio & Wrap pricing badges
  useEffect(() => {
    let cancelled = false;
    void fetchUserBillingSummary(user?.id ?? null, { isAnonymous }).then((summary) => {
      if (!cancelled) {
        setFreeGiftUsed(summary.freeGiftUsed);
        setPremiumPass(summary.premiumPass);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [user?.id, isAnonymous]);

  // Load /flowers/manifest.json only when the Bouquet editor or Bouquet dock popover is opened
  const shouldLoadBouquetManifest =
    stage === 'studio' &&
    (activeCanvasTab === 'bouquet' || openPopover === 'bouquet');

  const { manifest: flowersManifest, loading: flowersLoading } =
    useFlowersManifest(shouldLoadBouquetManifest);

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
        if (checkoutParam === '1' && !isGiftFinalised(targetDraft)) {
          setStage('wrap_flow');
          setShareOpen(true);
        } else {
          setStage('studio');
        }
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
  }, [templateParam, presetParam, draftParam, demoParam, checkoutParam]);

  const isReadOnlyFinalised = isGiftFinalised(project);
  const finalisedExpiryLabel = formatGiftExpiryDate(project.expiresAt);
  const isFinalisedExpired = isGiftExpired(project);

  const handleDuplicateAsEditableDraft = () => {
    const editableCopy = cloneGiftAsNewDraft(project);
    saveDraftToStorage(editableCopy);
    saveStudioItemsForProject(editableCopy.id, selectedItems);
    setActiveDraftFromStorage(editableCopy.id);
    setProject(editableCopy);
    setSaveSource('local');
    setSaveState('saved_locally');
    setSaveErrorDetail(null);
    setSaveStatusText('Saved locally');
    setSearchParams({ draft: editableCopy.id }, { replace: true });
  };

  const persistLocalDraftNow = useCallback(
    (targetProject: GiftProject, targetItems: SelectableStudioItemId[]) => {
      if (saveSettleTimerRef.current !== null) {
        window.clearTimeout(saveSettleTimerRef.current);
        saveSettleTimerRef.current = null;
      }

      if (isGiftFinalised(targetProject)) {
        try {
          saveDraftToStorage(targetProject);
          saveStudioItemsForProject(targetProject.id, targetItems);
          clearDraftRecoverySnapshot();
        } catch {
          // Finalised gifts stay marked as published unless a cloud publish explicitly fails
        }
        setSaveState('published_to_cloud');
        setSaveErrorDetail(null);
        return;
      }

      setSaveState('saving_locally');
      setSaveErrorDetail(null);
      try {
        saveDraftToStorage(targetProject, undefined, { throwOnError: true });
        saveStudioItemsForProject(targetProject.id, targetItems);
        saveDraftRecoverySnapshot(targetProject, targetItems);
        setSaveSource('local');
        setSaveStatusText('Saved locally');
        saveSettleTimerRef.current = window.setTimeout(() => {
          setSaveState('saved_locally');
          saveSettleTimerRef.current = null;
        }, 260);
      } catch (err) {
        setSaveState('save_failed');
        setSaveErrorDetail(
          err instanceof Error
            ? err.message
            : 'Browser storage could not save your draft.'
        );
      }
    },
    []
  );

  // Autosave draft & selected studio dock items strictly to localStorage.
  // Cloud media upload & Supabase persistence happen only when clicking
  // "Finalise & Share Link" or "Download Visual QR PNG".
  useEffect(() => {
    if (stage !== 'studio' && stage !== 'wrap_flow') return;
    persistLocalDraftNow(project, selectedItems);
    return () => {
      if (saveSettleTimerRef.current !== null) {
        window.clearTimeout(saveSettleTimerRef.current);
        saveSettleTimerRef.current = null;
      }
    };
  }, [project, selectedItems, stage, persistLocalDraftNow]);

  const handlePublishStatusChange = useCallback(
    (
      source: GiftSaveSource,
      text: string,
      errorCode?: GiftSaveErrorCode
    ) => {
      setSaveSource(source);
      setSaveStatusText(text);
      const nextState = mapPublishResultToSaveState(source, errorCode);
      setSaveState(nextState);
      setSaveErrorDetail(nextState === 'save_failed' ? text : null);
    },
    []
  );

  const handleRetrySave = () => {
    if (saveSource === 'cloud' || isGiftFinalised(project)) {
      setShareOpen(true);
      return;
    }
    persistLocalDraftNow(project, selectedItems);
  };

  const handleTogglePickerItem = (itemId: SelectableStudioItemId) => {
    setSelectedItems((prev) =>
      prev.includes(itemId)
        ? prev.filter((id) => id !== itemId)
        : sortSelectedItems([...prev, itemId])
    );
  };

  const handleOpenStudioFromPicker = () => {
    if (!canOpenStudio(selectedItems)) return;
    const ordered = sortSelectedItems([...selectedItems, 'wrap']);
    const baseProject = applySelectedItemsToProject(
      loadDraftFromStorage() ?? createProjectFromScratch(),
      ordered
    );
    const freshOrUpdated: GiftProject = {
      ...baseProject,
      openingVariant: pickerPresentation.openingVariant,
      backgroundPreset: pickerPresentation.backgroundPreset,
      openingEffect: pickerPresentation.openingEffect,
      updatedAt: new Date().toISOString(),
    };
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

  const handleResumeRecoverySnapshot = () => {
    if (!recoverySnapshot) return;
    const restoredProject = migrateLegacyOpenWhenChapters(recoverySnapshot.project);
    const restoredItems =
      recoverySnapshot.selectedItems && recoverySnapshot.selectedItems.length > 0
        ? recoverySnapshot.selectedItems
        : deriveItemsFromProject(restoredProject);
    markDraftRecoveryHandledInSession(restoredProject.id);
    setProject(restoredProject);
    setSelectedItems(restoredItems);
    setActiveCanvasTab(firstAvailableCanvasTab(restoredItems));
    setOpenPopover(null);
    setRecoverySnapshot(null);
    setStage('studio');
  };

  const handleDiscardRecoverySnapshot = () => {
    if (recoverySnapshot) {
      markDraftRecoveryHandledInSession(recoverySnapshot.projectId);
    }
    clearDraftRecoverySnapshot();
    setRecoverySnapshot(null);
    setSelectedItems([]);
    setProject(createProjectFromScratch());
  };

  const handleDismissRecoverySnapshot = () => {
    if (recoverySnapshot) {
      markDraftRecoveryHandledInSession(recoverySnapshot.projectId);
    }
    setRecoverySnapshot(null);
  };

  // === STAGE 1: PRE-STUDIO GIFT PICKER ===
  if (stage === 'picker') {
    return (
      <div className="paper-texture min-h-screen">
        {recoverySnapshot && (
          <DraftRecoveryBanner
            snapshot={recoverySnapshot}
            onResume={handleResumeRecoverySnapshot}
            onDiscard={handleDiscardRecoverySnapshot}
            onDismiss={handleDismissRecoverySnapshot}
          />
        )}
        <GiftPickerStage
          selectedItems={selectedItems}
          presentation={pickerPresentation}
          onToggleItem={handleTogglePickerItem}
          onChangePresentation={(patch) =>
            setPickerPresentation((prev) => ({ ...prev, ...patch }))
          }
          onOpenStudio={handleOpenStudioFromPicker}
          hasExistingDraft={Boolean(initialSavedDraft)}
          onResumeDraft={handleResumeSavedDraft}
        />
      </div>
    );
  }

  const finalisedBanner = isReadOnlyFinalised ? (
    <div
      data-testid="studio-finalised-banner"
      className="border-b border-[#D8C39E] bg-[#FAF7F0] px-4 py-2.5 text-ink"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2.5 text-xs">
        <div className="flex items-center gap-2">
          <Lock className="h-3.5 w-3.5 shrink-0 text-teal" aria-hidden="true" />
          <span>
            <strong className="font-semibold">
              {isFinalisedExpired
                ? 'This keepsake has expired and is read-only.'
                : 'This keepsake is finalised and read-only.'}
            </strong>{' '}
            {finalisedExpiryLabel && !isFinalisedExpired
              ? `Live until ${finalisedExpiryLabel}. `
              : ''}
            Duplicate it to edit a fresh draft without changing the sealed link.
          </span>
        </div>
        <button
          type="button"
          data-testid="studio-duplicate-draft-btn"
          onClick={handleDuplicateAsEditableDraft}
          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-teal px-3.5 py-1 text-xs font-semibold text-ivory transition-colors hover:bg-teal-dark whitespace-nowrap"
        >
          <CopyPlus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Duplicate as Editable Draft</span>
        </button>
      </div>
    </div>
  ) : null;

  const supabaseConfigured = isSupabaseConfigured();
  const isSignedInAccount = Boolean(user && !isAnonymous);
  const emailVerified = isSignedInAccount
    ? Boolean(user?.email_confirmed_at)
    : !supabaseConfigured;
  const effectiveFreeGiftUsed = supabaseConfigured
    ? !isSignedInAccount || !emailVerified || freeGiftUsed
    : freeGiftUsed;
  const activePremiumPass =
    supabaseConfigured && isSignedInAccount ? premiumPass : null;
  const hasActivePremiumPass = Boolean(
    activePremiumPass?.active && activePremiumPass.giftsRemaining > 0
  );

  const pricing = calculateGiftPricing(project, {
    freeGiftUsed: effectiveFreeGiftUsed,
    hasActivePremiumPass,
    premiumGiftsRemaining: activePremiumPass?.giftsRemaining,
  });

  // === STAGE 3: WRAP, FLOW & GATES ===
  if (stage === 'wrap_flow') {
    return (
      <>
        {finalisedBanner}
        <Suspense fallback={<StudioChunkFallback />}>
          <WrapAndFlowStage
            project={project}
            freeGiftUsed={effectiveFreeGiftUsed}
            premiumPass={activePremiumPass}
            requestedWrapStep={requestedWrapStep}
            onUpdateProject={setProject}
            onBackToStudio={handleBackToStudioFromWrap}
            onTestFullUnwrap={() => setPreviewOverlayMode('unwrap')}
            onOpenShare={() => setShareOpen(true)}
          />
        </Suspense>

        {previewOverlayMode !== null && (
          <Suspense fallback={null}>
            <StudioPreviewOverlay
              open={true}
              mode={previewOverlayMode}
              project={project}
              onClose={() => setPreviewOverlayMode(null)}
            />
          </Suspense>
        )}

        {shareOpen && (
          <Suspense fallback={null}>
            <StudioShareModal
              open={true}
              project={project}
              freeGiftUsed={effectiveFreeGiftUsed}
              emailVerified={emailVerified}
              premiumPass={activePremiumPass}
              onFreeGiftUsedChange={() => setFreeGiftUsed(true)}
              onPremiumPassChange={setPremiumPass}
              onUpdateProject={setProject}
              onSaveStatusChange={handlePublishStatusChange}
              onClose={() => setShareOpen(false)}
            />
          </Suspense>
        )}
      </>
    );
  }

  const saveStatusMeta = resolveStudioSaveStatusMeta(
    isReadOnlyFinalised && saveState !== 'save_failed'
      ? 'published_to_cloud'
      : saveState,
    saveErrorDetail ?? saveStatusText
  );

  // === STAGE 2: ADAPTIVE CREATE STUDIO A (CANVAS-FIRST) ===
  return (
    <div
      data-testid="adaptive-studio-stage"
      className="paper-texture flex min-h-screen flex-col text-ink"
    >
      {/* Slim Studio Top Bar */}
      <header className="sticky top-0 z-30 border-b border-hairline bg-ivory">
        <div className="mx-auto flex h-15 max-w-7xl items-center justify-between gap-2 px-3 sm:h-16 sm:gap-4 sm:px-6">
          {/* Left: Back, Envelope Emblem, Inline-Editable Gift Title (sm+), Live Save Status */}
          <div className="flex min-w-0 flex-1 items-center gap-1 overflow-hidden sm:gap-3">
            <Link
              to="/"
              aria-label="Back to Home"
              className="inline-flex min-h-[40px] min-w-[36px] items-center justify-center gap-1 rounded-full px-1.5 py-2 text-xs font-semibold text-ink-muted transition-colors hover:bg-parchment hover:text-ink whitespace-nowrap shrink-0 sm:min-h-[44px] sm:min-w-[44px] sm:px-3.5 sm:text-sm"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Back</span>
            </Link>

            <Link
              to="/"
              aria-label="Adorelet Home"
              className="hidden shrink-0 items-center sm:inline-flex"
            >
              <BrandMark className="h-6 w-8" />
            </Link>

            <input
              type="text"
              aria-label="Gift Title"
              value={project.title}
              readOnly={isReadOnlyFinalised}
              onChange={(e) => {
                if (isReadOnlyFinalised) return;
                setProject((prev) => ({
                  ...prev,
                  title: e.target.value,
                  updatedAt: new Date().toISOString(),
                }));
              }}
              placeholder="Untitled Gift"
              className="hidden min-w-0 flex-1 truncate rounded-lg border border-transparent bg-transparent px-2 py-1 font-serif text-lg font-semibold text-ink transition-colors hover:border-hairline hover:bg-parchment/50 focus:border-teal focus:bg-ivory focus:outline-none read-only:cursor-default sm:block sm:max-w-[200px] md:max-w-xs sm:text-xl"
            />

            {saveStatusMeta.canRetry ? (
              <button
                type="button"
                data-testid="studio-saved-indicator"
                data-save-source={saveSource}
                data-save-state={saveStatusMeta.state}
                title={saveStatusMeta.title}
                onClick={handleRetrySave}
                className="inline-flex min-h-[30px] shrink-0 items-center gap-1 rounded-full border border-rose-deep/45 bg-rose-soft/85 px-2 py-1 text-[10px] font-semibold text-crimson-deep transition-colors hover:bg-rose-soft whitespace-nowrap sm:min-h-[32px] sm:gap-1.5 sm:px-3 sm:text-xs"
              >
                <AlertCircle className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">{saveStatusMeta.label}</span>
                <span className="sm:hidden">Retry</span>
                <RefreshCw className="h-3 w-3 shrink-0" aria-hidden="true" />
              </button>
            ) : (
              <span
                role="status"
                aria-live="polite"
                data-testid="studio-saved-indicator"
                data-save-source={saveSource}
                data-save-state={saveStatusMeta.state}
                title={saveStatusMeta.title}
                className={`inline-flex min-h-[28px] shrink-0 items-center gap-1 rounded-full border px-2 py-1 text-[10px] font-semibold whitespace-nowrap sm:min-h-[30px] sm:gap-1.5 sm:px-3 sm:text-xs ${
                  saveStatusMeta.tone === 'cloud'
                    ? 'border-teal/35 bg-teal-soft/65 text-teal-dark'
                    : 'border-[#D8C39E]/80 bg-parchment/85 text-ink-muted'
                }`}
              >
                {saveStatusMeta.state === 'saving_locally' ? (
                  <Loader2 className="h-3 w-3 shrink-0 animate-spin text-teal sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                ) : saveStatusMeta.state === 'published_to_cloud' ? (
                  <Cloud className="h-3 w-3 shrink-0 text-teal sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                ) : (
                  <Check className="h-3 w-3 shrink-0 text-teal sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">{saveStatusMeta.label}</span>
                <span className="sm:hidden">
                  {saveStatusMeta.state === 'saving_locally'
                    ? 'Saving…'
                    : saveStatusMeta.state === 'published_to_cloud'
                      ? 'Published'
                      : 'Saved'}
                </span>
              </span>
            )}

            <div
              data-tour="studio-feature-limit"
              className="inline-flex shrink-0 items-center gap-1"
            >
              <span
                data-testid="studio-price-badge"
                data-feature-count={pricing.featureCount}
                data-amount-paise={pricing.amountPaise}
                title={pricing.tierDescription}
                className={`inline-flex min-h-[28px] min-w-0 truncate items-center rounded-full border px-2 py-1 text-[10px] font-semibold whitespace-nowrap tabular-nums sm:min-h-[30px] sm:shrink-0 sm:px-3 sm:text-xs ${
                  pricing.isFreeTrial
                    ? 'border-teal/40 bg-teal-soft/75 text-teal-dark'
                    : 'border-[#D8C39E] bg-[#FAF7F0] text-ink'
                }`}
              >
                {pricing.badgeLabel}
              </span>
              <span className="hidden sm:inline-flex">
                <ContextualHintPopoverButton hintId="studio-feature-limit" />
              </span>
            </div>
          </div>

          {/* Right: Preview + Next: Wrap & Style -> */}
          <div className="flex items-center gap-1.5 shrink-0 sm:gap-2">
            <button
              type="button"
              aria-label="Preview keepsake"
              data-tour="studio-preview"
              onClick={() => {
                setOpenPopover(null);
                setPreviewOverlayMode('fullscreen');
              }}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-full border border-hairline bg-ivory px-2.5 py-2 text-xs font-semibold text-ink transition-colors hover:border-gold/80 hover:bg-parchment whitespace-nowrap shrink-0 sm:px-4 sm:text-sm"
            >
              <Eye className="h-4 w-4 text-ink-muted" aria-hidden="true" />
              <span className="hidden sm:inline">Preview</span>
            </button>

            <button
              type="button"
              data-testid="next-wrap-style-btn"
              data-tour="studio-wrap"
              onClick={handleGoToWrapStage}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-teal px-3.5 py-2 text-xs font-semibold text-ivory shadow-xs transition-colors hover:bg-teal-dark whitespace-nowrap shrink-0 sm:px-5 sm:text-sm"
            >
              <span className="hidden sm:inline">Next: Wrap &amp; Style</span>
              <span className="sm:hidden">Wrap</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>
      {finalisedBanner}

      {/* Full-Bleed Muted Sage Linen Studio Canvas */}
      <div className="relative flex flex-1 flex-col overflow-x-hidden pb-[calc(7.5rem+env(safe-area-inset-bottom))] pt-4 sm:pb-32 sm:pt-6">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <ContextualHintBanner
            hintId="studio-chapters"
            className="mb-3 max-w-xl"
          />
        </div>

        {/* Floating Top-Right Play Unwrap ▶ Button */}
        <div className="mx-auto flex w-full max-w-6xl justify-end px-4 sm:px-6">
          <button
            type="button"
            onClick={() => {
              setOpenPopover(null);
              setPreviewOverlayMode('unwrap');
            }}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-rose/55 bg-ivory/95 px-4 py-2 text-xs font-semibold text-ink shadow-sm transition-all hover:border-rose-deep hover:bg-rose-soft/60 whitespace-nowrap"
          >
            <Play className="h-3.5 w-3.5 fill-rose-deep text-rose-deep" aria-hidden="true" />
            <span>Play Unwrap</span>
          </button>
        </div>

        {/* Center Stage: Adaptive Active Chapter Canvas */}
        <div data-tour="studio-customize" className="w-full">
        <Suspense fallback={<StudioChunkFallback />}>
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
        </Suspense>
        </div>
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
      {previewOverlayMode !== null && (
        <Suspense fallback={null}>
          <StudioPreviewOverlay
            open={true}
            mode={previewOverlayMode}
            project={project}
            onClose={() => setPreviewOverlayMode(null)}
          />
        </Suspense>
      )}

      {/* Share Modal with Copyable /gift/:id Link */}
      {shareOpen && (
        <Suspense fallback={null}>
          <StudioShareModal
            open={true}
            project={project}
            freeGiftUsed={effectiveFreeGiftUsed}
            emailVerified={emailVerified}
            premiumPass={activePremiumPass}
            onFreeGiftUsedChange={() => setFreeGiftUsed(true)}
            onPremiumPassChange={setPremiumPass}
            onUpdateProject={setProject}
            onSaveStatusChange={handlePublishStatusChange}
            onClose={() => setShareOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );
}
