import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Music2,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { GiftProject } from '../../utils/giftProject';
import {
  buildGalaxyStarNodes,
  getNebulaPalette,
  normalizeMemoryUniverseConfig,
} from '../../utils/memoryUniverse';
import {
  DEFAULT_GIFT_ENDING,
  normalizeGiftEndingConfig,
} from '../../utils/scrapbookStationery';
import { YouTubeKeepsakePlayer } from '../music/YouTubeKeepsakePlayer';
import { SpotifyVinylSleeveCard } from '../music/SpotifyVinylSleeveCard';
import { InteractiveKeepsakeEnding } from '../ending/InteractiveKeepsakeEnding';
import {
  ClosingKeepsakeCtaCard,
  TopRightCreatePill,
} from '../gift/RecipientCreateCtas';
import { ConstellationHoldUnlock } from './ConstellationHoldUnlock';
import { StarGalaxyCanvas } from './StarGalaxyCanvas';

interface MemoryUniverseExperienceProps {
  project: GiftProject;
  mode: 'standalone' | 'preview';
  ambientEnabled?: boolean;
  isAmbientPlaying?: boolean;
  onStartAmbient?: () => void;
  onToggleAmbient?: () => void;
  onReplayAll?: () => void;
  startAtHeart?: boolean;
  onContinueToFinale?: () => void;
  onBackToChapters?: () => void;
}

type UniverseStage = 'constellation' | 'heart' | 'galaxy' | 'finale';

export function MemoryUniverseExperience({
  project,
  mode,
  ambientEnabled = false,
  isAmbientPlaying = false,
  onStartAmbient,
  onToggleAmbient,
  onReplayAll,
  startAtHeart = false,
  onContinueToFinale,
  onBackToChapters,
}: MemoryUniverseExperienceProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const config = useMemo(
    () => normalizeMemoryUniverseConfig(project.memoryUniverse),
    [project.memoryUniverse]
  );
  const palette = useMemo(
    () => getNebulaPalette(config.paletteId),
    [config.paletteId]
  );
  const nodes = useMemo(() => buildGalaxyStarNodes(project), [project]);

  const musicChapter = useMemo(
    () => project.chapters.find((ch) => ch.type === 'spotify_songs')?.data,
    [project.chapters]
  );
  const firstSpotify = musicChapter?.tracks?.[0] ?? null;
  const youtubeTrack = musicChapter?.youtubeTrack ?? null;
  const hasAttachableMusic = Boolean(firstSpotify || youtubeTrack);

  const [stage, setStage] = useState<UniverseStage>(
    startAtHeart ? 'heart' : 'constellation'
  );
  const [activeNodeId, setActiveNodeId] = useState<string | null>(null);
  const [visitedIds, setVisitedIds] = useState<Set<string>>(() => new Set());
  const [musicOpen, setMusicOpen] = useState(false);

  const activeIndex = activeNodeId
    ? nodes.findIndex((n) => n.id === activeNodeId)
    : -1;
  const activeNode = activeIndex >= 0 ? nodes[activeIndex] : null;

  const openNode = (nodeId: string) => {
    setActiveNodeId(nodeId);
    setVisitedIds((prev) => {
      if (prev.has(nodeId)) return prev;
      const next = new Set(prev);
      next.add(nodeId);
      return next;
    });
  };

  const handleStartJourney = () => {
    setStage('galaxy');
    if (nodes.length > 0) {
      // Let the user admire the swirling galaxy for a heartbeat, or click any orb/tour immediately
      setActiveNodeId(null);
    }
  };

  const handleSelectByOffset = (delta: number) => {
    if (nodes.length === 0) return;
    const base = activeIndex >= 0 ? activeIndex : 0;
    const nextIdx = (base + delta + nodes.length) % nodes.length;
    openNode(nodes[nextIdx].id);
  };

  // Close memory card on Escape
  useEffect(() => {
    if (!activeNodeId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveNodeId(null);
      if (e.key === 'ArrowRight') handleSelectByOffset(1);
      if (e.key === 'ArrowLeft') handleSelectByOffset(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const allExplored = nodes.length > 0 && visitedIds.size >= nodes.length;

  const cosmicEndingConfig = useMemo(() => {
    const base = normalizeGiftEndingConfig(project.ending);
    return {
      ...DEFAULT_GIFT_ENDING,
      ...base,
      enabled: true,
      senderName: base.senderName.trim() || config.senderName,
      recipientName: base.recipientName.trim() || config.recipientName,
      signOff: base.signOff.trim() || 'Written in the stars',
    };
  }, [project.ending, config.senderName, config.recipientName]);

  const fallbackAvatarUrl = useMemo(() => {
    const firstPhoto = nodes.find((n) => n.kind === 'photo' && n.imageUrl);
    return firstPhoto?.imageUrl || project.digicamCover?.photoUrl || '';
  }, [nodes, project.digicamCover?.photoUrl]);

  const handleReplayUniverse = () => {
    setVisitedIds(new Set());
    setActiveNodeId(null);
    setMusicOpen(false);
    setStage(startAtHeart ? 'heart' : 'constellation');
    onReplayAll?.();
  };

  return (
    <>
      <div
        aria-hidden="true"
        data-testid="universe-fixed-backdrop"
        style={{
          position: 'fixed',
          inset: 0,
          width: '100vw',
          height: '100dvh',
          zIndex: 0,
          pointerEvents: 'none',
          backgroundColor: palette.bgBottom,
        }}
      />

      <div
        data-testid="memory-universe-experience"
        data-universe-stage={stage}
        data-nebula-palette={palette.id}
        style={{
          position: 'relative',
          zIndex: 10,
          minHeight: '100dvh',
          width: '100%',
          background: 'transparent',
        }}
        className="w-full overflow-x-clip text-[#FAF7F0]"
      >
        {/* Style 2 Top-Right Corner Pill (ONLY after unlock on /gift/:slug, NEVER on /preview) */}
        {mode === 'standalone' && stage !== 'constellation' && <TopRightCreatePill />}

      {/* STAGE 1: Press & Hold Constellation Heart Unlock */}
      {stage === 'constellation' && (
        <ConstellationHoldUnlock
          teaser={config.cosmicTeaser}
          palette={palette}
          onUnlocked={() => {
            setStage('heart');
            onStartAmbient?.();
          }}
        />
      )}

      {/* STAGE 2 & 3: Unified Silky 60fps 3D Canvas (Heart -> Orbiting Spiral Galaxy) */}
      {(stage === 'heart' || stage === 'galaxy' || stage === 'finale') && (
        <StarGalaxyCanvas
          mode={stage === 'heart' ? 'heart' : 'galaxy'}
          palette={palette}
          nodes={nodes}
          visitedIds={visitedIds}
          activeNodeId={stage === 'galaxy' ? activeNodeId : null}
          onSelectNode={(id) => {
            if (stage === 'galaxy') openNode(id);
          }}
          onHeartTap={handleStartJourney}
        />
      )}

      {/* STAGE 2 OVERLAY: Glowing Stardust Names + Tap Heart / "✦ Start the Journey" */}
      {stage === 'heart' && (
        <div
          data-testid="universe-stage-heart"
          onClick={handleStartJourney}
          className="pointer-events-auto relative z-10 flex min-h-screen w-full cursor-pointer flex-col items-center justify-between px-6 pb-12 pt-16 text-center"
        >
          {onBackToChapters && (
            <button
              type="button"
              data-testid="universe-back-to-chapters-btn"
              onClick={(e) => {
                e.stopPropagation();
                onBackToChapters();
              }}
              className="fixed left-4 top-4 z-30 inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/20 bg-[#100B1C]/75 px-3.5 py-1.5 text-xs font-semibold text-[#FAF7F0] backdrop-blur-md transition-colors hover:bg-white/20"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Keepsakes</span>
            </button>
          )}
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.7 }}
            className="mt-4"
          >
            <p
              className="font-mono text-[11px] uppercase tracking-[0.28em]"
              style={{ color: palette.accentHex }}
            >
              Our Memory Universe
            </p>
            <h1
              className="mt-2 font-serif text-4xl font-semibold tracking-wide text-[#FAF7F0] sm:text-6xl"
              style={{
                textShadow: `0 0 28px ${palette.heartPrimary}AA, 0 0 54px ${palette.nebulaCore}66`,
              }}
            >
              {config.senderName} <span style={{ color: palette.accentHex }}>&amp;</span>{' '}
              {config.recipientName}
            </h1>
          </motion.div>

          <motion.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.7, delay: 0.3 }}
            className="pointer-events-auto flex flex-col items-center gap-3"
          >
            <p className="font-serif text-base italic text-white/80">
              Tap the heart or Start the Journey
            </p>
            <button
              type="button"
              data-testid="universe-start-journey-btn"
              onClick={(e) => {
                e.stopPropagation();
                handleStartJourney();
              }}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-white/25 bg-white/12 px-7 py-2.5 text-sm font-semibold text-[#FAF7F0] shadow-[0_12px_36px_-10px_rgba(0,0,0,0.65)] backdrop-blur-md transition-all hover:scale-105 hover:bg-white/20 active:scale-95"
              style={{
                boxShadow: `0 0 26px ${palette.heartPrimary}44`,
              }}
            >
              <span style={{ color: palette.accentHex }} aria-hidden="true">
                ✦
              </span>
              <span>Start the Journey</span>
            </button>
          </motion.div>
        </div>
      )}

      {/* STAGE 3 OVERLAY: Orbiting 3D Spiral Galaxy HUD + Frosted Glass Memory Cards */}
      {stage === 'galaxy' && (
        <div
          data-testid="universe-stage-galaxy"
          className="pointer-events-none relative z-10 flex min-h-screen w-full flex-col justify-between px-4 pb-6 pt-5 sm:px-6"
        >
          {/* Top-Left Explored Counter Pill + optional Back to Keepsakes button (clear of Top-Right Corner Pill) */}
          <div className="flex flex-wrap items-center gap-2 pr-36 sm:pr-44">
            {onBackToChapters && (
              <button
                type="button"
                data-testid="universe-back-to-chapters-btn"
                onClick={onBackToChapters}
                className="pointer-events-auto inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-white/20 bg-[#100B1C]/65 px-3.5 py-1.5 text-xs font-semibold text-[#FAF7F0] shadow-lg backdrop-blur-md transition-colors hover:bg-white/18"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Keepsakes</span>
              </button>
            )}
            <div
              data-testid="universe-explored-hud"
              className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-white/20 bg-[#100B1C]/65 px-4 py-2 text-xs font-semibold text-[#FAF7F0] shadow-lg backdrop-blur-md"
            >
              <Sparkles
                className="h-3.5 w-3.5"
                style={{ color: palette.haloHex }}
                aria-hidden="true"
              />
              <span>
                Explored {visitedIds.size} / {nodes.length}
              </span>
            </div>
          </div>

          {/* Center Frosted Glass Memory Card Modal */}
          <div className="my-auto flex w-full items-center justify-center py-6">
            <AnimatePresence mode="wait">
              {activeNode && (
                <motion.article
                  key={activeNode.id}
                  data-testid="universe-memory-card"
                  initial={
                    prefersReducedMotion
                      ? { opacity: 1 }
                      : { opacity: 0, scale: 0.92, y: 14 }
                  }
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, scale: 0.94, y: 10 }
                  }
                  transition={{ duration: prefersReducedMotion ? 0 : 0.28 }}
                  style={{ backdropFilter: 'blur(16px)' }}
                  className="pointer-events-auto relative w-full max-w-md overflow-hidden rounded-[1.75rem] border border-white/22 bg-[#120D20]/76 p-5 text-left text-[#FAF7F0] shadow-[0_26px_64px_-18px_rgba(0,0,0,0.85)] sm:p-6"
                >
                  {/* Top meta + Close */}
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.16em]"
                      style={{ color: palette.accentHex }}
                    >
                      {`Photo ${activeNode.indexInKind + 1} of ${activeNode.totalInKind}`}
                    </span>

                    <button
                      type="button"
                      data-testid="universe-card-close"
                      onClick={() => setActiveNodeId(null)}
                      aria-label="Back to Galaxy"
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-white/18 bg-white/10 px-3 py-1 text-[11px] font-semibold text-white/90 transition-colors hover:bg-white/20"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Back to Galaxy</span>
                    </button>
                  </div>

                  {/* Card Body: Photo Memory */}
                  <div>
                    <div className="aspect-[4/3] max-h-[320px] w-full overflow-hidden rounded-2xl border border-white/15 bg-black/40">
                      <img
                        src={activeNode.imageUrl}
                        alt={activeNode.caption || 'Memory star photo'}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    {activeNode.dateLabel && (
                      <p
                        className="mt-3 font-mono text-[11px] uppercase tracking-[0.18em]"
                        style={{ color: palette.accentHex }}
                      >
                        {activeNode.dateLabel}
                      </p>
                    )}
                    <p className="mt-1.5 font-serif text-xl leading-snug text-[#FAF7F0]">
                      {activeNode.caption}
                    </p>
                  </div>

                  {/* Tour Controls: ← Prev | X / Total | Next → */}
                  <div className="mt-5 flex items-center justify-between gap-2 border-t border-white/12 pt-4">
                    <button
                      type="button"
                      data-testid="universe-card-prev"
                      onClick={() => handleSelectByOffset(-1)}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-[#FAF7F0] transition-colors hover:bg-white/20"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Prev</span>
                    </button>

                    <span className="font-mono text-xs text-white/70">
                      {activeIndex + 1} / {nodes.length}
                    </span>

                    <button
                      type="button"
                      data-testid="universe-card-next"
                      onClick={() => handleSelectByOffset(1)}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-[#FAF7F0] transition-colors hover:bg-white/20"
                    >
                      <span>Next</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </motion.article>
              )}
            </AnimatePresence>
          </div>

          {/* Bottom HUD Dock: Accessible Star Tour Chips + Music Toggle + ✦ Final Surprise */}
          <div className="pointer-events-auto flex flex-col gap-3">
            {/* Compact horizontal star selector so keyboard/screen-reader & touch users can jump to any star */}
            {!activeNode && nodes.length > 0 && (
              <div className="mx-auto flex max-w-full items-center gap-1.5 overflow-x-auto rounded-full border border-white/14 bg-[#0D0918]/65 px-2.5 py-1.5 backdrop-blur-md [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                <span className="px-2 text-[11px] font-medium text-white/60 whitespace-nowrap">
                  Drag to orbit or tap a star:
                </span>
                {nodes.map((node, idx) => {
                  const visited = visitedIds.has(node.id);
                  return (
                    <button
                      key={node.id}
                      type="button"
                      data-testid={`universe-star-chip-${idx}`}
                      onClick={() => openNode(node.id)}
                      className={`inline-flex min-h-[30px] shrink-0 items-center gap-1.5 rounded-full border px-3 py-0.5 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                        visited
                          ? 'border-[#F6D68E]/65 bg-[#F6D68E]/18 text-[#FFF7E2]'
                          : 'border-white/18 bg-white/8 text-white/85 hover:bg-white/18'
                      }`}
                    >
                      <span aria-hidden="true">◎</span>
                      <span>
                        {node.dateLabel || `Photo ${node.indexInKind + 1}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Expandable Inline Music Drawer (Spotify / YouTube obeying global audioCoordinator) */}
            {musicOpen && hasAttachableMusic && (
              <div
                data-testid="universe-music-drawer"
                style={{ backdropFilter: 'blur(16px)' }}
                className="max-w-md rounded-2xl border border-white/20 bg-[#120D20]/86 p-3.5 shadow-2xl"
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3C59B]">
                    Galaxy Soundtrack
                  </span>
                  <button
                    type="button"
                    onClick={() => setMusicOpen(false)}
                    aria-label="Close soundtrack drawer"
                    className="rounded-full p-1 text-white/70 hover:bg-white/10 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                {youtubeTrack ? (
                  <YouTubeKeepsakePlayer track={youtubeTrack} />
                ) : firstSpotify ? (
                  <SpotifyVinylSleeveCard track={firstSpotify} index={0} />
                ) : null}
              </div>
            )}

            {/* Bottom Row: Music Note Pill (Left) + Final Surprise (Center/Right) + Ambient Mute */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {hasAttachableMusic && (
                  <button
                    type="button"
                    data-testid="universe-music-pill"
                    onClick={() => setMusicOpen((v) => !v)}
                    aria-expanded={musicOpen}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-white/22 bg-[#100B1C]/75 px-4 py-2 text-xs font-semibold text-[#FAF7F0] backdrop-blur-md transition-colors hover:bg-white/18"
                  >
                    <Music2
                      className="h-3.5 w-3.5"
                      style={{ color: palette.accentHex }}
                      aria-hidden="true"
                    />
                    <span>{musicOpen ? 'Hide Song' : 'Our Song'}</span>
                  </button>
                )}

                {ambientEnabled && onToggleAmbient && (
                  <button
                    type="button"
                    data-testid="universe-ambient-toggle"
                    onClick={onToggleAmbient}
                    aria-label={isAmbientPlaying ? 'Mute ambient sound' : 'Play ambient sound'}
                    className="inline-flex h-[42px] w-[42px] items-center justify-center rounded-full border border-white/22 bg-[#100B1C]/75 text-[#FAF7F0] backdrop-blur-md transition-colors hover:bg-white/18"
                  >
                    {isAmbientPlaying ? (
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <VolumeX className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                )}
              </div>

              <button
                type="button"
                data-testid="universe-final-surprise-btn"
                onClick={() => {
                  setActiveNodeId(null);
                  if (onContinueToFinale) {
                    onContinueToFinale();
                  } else {
                    setStage('finale');
                  }
                }}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border px-5 py-2 text-xs font-semibold shadow-lg backdrop-blur-md transition-all hover:scale-105 ${
                  allExplored
                    ? 'animate-pulse border-[#F6D68E] bg-gradient-to-r from-[#E68FA3] to-[#F3CFA0] text-[#1A1020]'
                    : 'border-white/25 bg-[#120D20]/80 text-[#FAF7F0] hover:bg-white/20'
                }`}
              >
                <span aria-hidden="true">✦</span>
                <span>
                  {onContinueToFinale ? 'Continue to Final Surprise →' : 'Final Surprise'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STAGE 4: Cosmic Finale + Keepsake Stamp + Style 4 Closing "Create Your Own" Card */}
      {stage === 'finale' && (
        <div
          data-testid="universe-stage-finale"
          className="relative z-20 flex min-h-screen w-full flex-col items-center justify-center px-4 pb-16 pt-20 sm:px-6"
        >
          <div className="mb-4 flex w-full max-w-xl items-center justify-start">
            <button
              type="button"
              onClick={() => setStage('galaxy')}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-white/20 bg-[#120D20]/70 px-4 py-1 text-xs font-semibold text-white/85 backdrop-blur-md hover:bg-white/18"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to Galaxy</span>
            </button>
          </div>

          <InteractiveKeepsakeEnding
            config={cosmicEndingConfig}
            createdAt={project.createdAt}
            fallbackAvatarUrl={fallbackAvatarUrl}
            fallbackSenderName={config.senderName}
            fallbackRecipientName={config.recipientName}
            surfaceMode="cosmic"
            replayLabel="Replay Journey"
            onReplay={handleReplayUniverse}
          />

          {/* Style 4 Closing Keepsake Card ONLY on shared /gift/:slug */}
          {mode === 'standalone' && (
            <div className="mt-10 w-full max-w-2xl">
              <ClosingKeepsakeCtaCard isDarkSurface />
            </div>
          )}
        </div>
      )}
      </div>
    </>
  );
}
