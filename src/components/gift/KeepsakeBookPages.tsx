import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { isDarkMood, type GiftChapter, type GiftMood } from '../../utils/giftProject';
import { computeBookPageTurnCommit, getChapterFlowMeta } from '../../utils/revealFlow';
import { BOOK_PALETTES } from './KeepsakeBookReveal';

interface KeepsakeBookPagesProps {
  chapters: GiftChapter[];
  mood: GiftMood;
  activePageIndex: number;
  onChangePage: (nextIndex: number) => void;
  renderChapter: (chapter: GiftChapter, index: number) => ReactNode;
  finaleCtaLabel?: string;
  onFinishChapters?: () => void;
}

type TurnDirection = 'next' | 'prev' | null;

export function KeepsakeBookPages({
  chapters,
  mood,
  activePageIndex,
  onChangePage,
  renderChapter,
  finaleCtaLabel = 'Continue to Final Surprise →',
  onFinishChapters,
}: KeepsakeBookPagesProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const palette = BOOK_PALETTES[mood] ?? BOOK_PALETTES.sweet;
  const dark = isDarkMood(mood);

  const safeIndex = Math.max(0, Math.min(activePageIndex, Math.max(0, chapters.length - 1)));
  const hasPrev = safeIndex > 0;
  const hasNext = safeIndex < chapters.length - 1;

  const [dragDir, setDragDir] = useState<TurnDirection>(null);
  const [turnProgress, setTurnProgress] = useState(0);
  const [committingDir, setCommittingDir] = useState<TurnDirection>(null);

  const startPosRef = useRef<{ x: number; y: number; fromCorner: boolean } | null>(null);
  const isHorizontalLockedRef = useRef(false);
  const pointerIdRef = useRef<number | null>(null);
  const commitTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (commitTimerRef.current !== null) {
        window.clearTimeout(commitTimerRef.current);
      }
    };
  }, []);

  const clearDragState = () => {
    startPosRef.current = null;
    isHorizontalLockedRef.current = false;
    pointerIdRef.current = null;
    setDragDir(null);
    setTurnProgress(0);
  };

  const commitTurn = (dir: 'next' | 'prev') => {
    if (committingDir) return;
    if (dir === 'next' && !hasNext) {
      clearDragState();
      return;
    }
    if (dir === 'prev' && !hasPrev) {
      clearDragState();
      return;
    }

    const targetIndex = dir === 'next' ? safeIndex + 1 : safeIndex - 1;
    startPosRef.current = null;
    isHorizontalLockedRef.current = false;
    pointerIdRef.current = null;

    if (prefersReducedMotion) {
      setDragDir(null);
      setTurnProgress(0);
      onChangePage(targetIndex);
      return;
    }

    setDragDir(dir);
    setCommittingDir(dir);
    setTurnProgress(1);

    if (commitTimerRef.current !== null) {
      window.clearTimeout(commitTimerRef.current);
    }
    commitTimerRef.current = window.setTimeout(() => {
      onChangePage(targetIndex);
      setCommittingDir(null);
      setDragDir(null);
      setTurnProgress(0);
    }, 340);
  };

  const isInteractiveTarget = (target: EventTarget | null): boolean => {
    if (!(target instanceof HTMLElement)) return false;
    return Boolean(
      target.closest(
        'button, a, input, textarea, select, iframe, [data-interactive-chapter="true"]'
      )
    );
  };

  const handleBookPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (committingDir || chapters.length <= 1) return;
    if (isInteractiveTarget(event.target)) return;
    startPosRef.current = { x: event.clientX, y: event.clientY, fromCorner: false };
    isHorizontalLockedRef.current = false;
    pointerIdRef.current = event.pointerId;
  };

  const handleCornerPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    if (committingDir || !hasNext) return;
    event.stopPropagation();
    startPosRef.current = { x: event.clientX, y: event.clientY, fromCorner: true };
    isHorizontalLockedRef.current = true;
    pointerIdRef.current = event.pointerId;
    setDragDir('next');
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMoveCommon = (clientX: number, clientY: number) => {
    if (committingDir || !startPosRef.current) return;
    const dx = clientX - startPosRef.current.x;
    const dy = clientY - startPosRef.current.y;

    if (!isHorizontalLockedRef.current) {
      // Allow vertical scrolling freely; only engage horizontal page-turn drag when clearly horizontal
      if (Math.abs(dy) > 14 && Math.abs(dy) >= Math.abs(dx)) {
        startPosRef.current = null;
        return;
      }
      if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        isHorizontalLockedRef.current = true;
      } else {
        return;
      }
    }

    if (dx < 0 && hasNext) {
      setDragDir('next');
      setTurnProgress(Math.max(0, Math.min(1, -dx / 210)));
    } else if (dx > 0 && hasPrev && !startPosRef.current.fromCorner) {
      setDragDir('prev');
      setTurnProgress(Math.max(0, Math.min(1, dx / 210)));
    }
  };

  const handlePointerUpCommon = () => {
    if (committingDir || !startPosRef.current) return;
    const fromCorner = startPosRef.current.fromCorner;
    const currentDir = dragDir;
    const currentProgress = turnProgress;

    if (fromCorner && currentProgress < 0.08) {
      // Simple tap on curled bottom-right corner turns cleanly forward
      commitTurn('next');
      return;
    }

    if (currentDir && computeBookPageTurnCommit(currentProgress, 0.28)) {
      commitTurn(currentDir);
    } else {
      clearDragState();
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      commitTurn('next');
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      commitTurn('prev');
    }
  };

  const activeChapter = chapters[safeIndex];
  const nextChapter = hasNext ? chapters[safeIndex + 1] : null;
  const prevChapter = hasPrev ? chapters[safeIndex - 1] : null;
  const activeMeta = activeChapter ? getChapterFlowMeta(activeChapter) : null;

  // Base layer underneath the turnable page: always pre-mounted at z-1 (zero blank flash, zero stacking!)
  const underneathChapter =
    dragDir === 'prev' && prevChapter
      ? { chapter: prevChapter, index: safeIndex - 1 }
      : nextChapter
        ? { chapter: nextChapter, index: safeIndex + 1 }
        : null;

  // Active turning page rotates around the left spine (-176deg forward; subtle lift when peeling prev)
  const activeRotateY =
    dragDir === 'next' ? -turnProgress * 176 : 0;

  // Incoming previous page swings from -176deg back to 0deg when turning backward
  const incomingPrevRotateY =
    dragDir === 'prev' ? -176 * (1 - turnProgress) : -176;

  return (
    <div
      data-testid="keepsake-book-pages"
      data-page-index={safeIndex}
      data-page-count={chapters.length}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-label={`Keepsake Book page ${safeIndex + 1} of ${chapters.length}. Swipe or drag the curled corner to turn pages.`}
      className="mx-auto flex w-full flex-col items-center focus:outline-none"
    >
      {/* Strict Fixed-Height Cloth-Bound Open Book Frame */}
      <div
        className="relative mx-auto w-[min(94vw,520px)] rounded-[22px] p-2.5 shadow-[0_26px_54px_-18px_rgba(24,18,20,0.34)] sm:p-3"
        style={{
          backgroundColor: palette.cover,
          backgroundImage:
            'radial-gradient(rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(140deg, rgba(255,255,255,0.08) 0%, transparent 45%)',
          backgroundSize: '4px 4px, 100% 100%',
          perspective: 1800,
        }}
      >
        {/* Gold foil inner perimeter line on linen cover */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-1.5 rounded-[17px] border"
          style={{ borderColor: `${palette.accent}55` }}
        />

        {/* Trailing satin ribbon bookmark */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-7 left-[44%] z-0 h-9 w-3.5 shadow-xs"
          style={{
            backgroundColor: palette.ribbon,
            clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 76%, 0 100%)',
          }}
        />

        {/* Fixed-Height Page Well (74dvh, capped at calc(100dvh - 130px)) — Zero Internal Scroll */}
        <div
          data-testid="keepsake-book-page-well"
          onPointerDown={handleBookPointerDown}
          onPointerMove={(e) => handlePointerMoveCommon(e.clientX, e.clientY)}
          onPointerUp={handlePointerUpCommon}
          onPointerCancel={clearDragState}
          className="relative h-[74dvh] max-h-[calc(100dvh-130px)] w-full overflow-hidden rounded-[14px] border border-[#E5D7BF] bg-[#FFFDF8] shadow-[inset_10px_0_20px_-10px_rgba(44,38,39,0.2)]"
          style={{
            transformStyle: 'preserve-3d',
            touchAction: 'pan-y',
          }}
        >
          {/* Thin stacked paper edge strips on the right edge */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-1.5 right-0 z-30 w-1.5"
            style={{
              backgroundImage:
                'repeating-linear-gradient(90deg, rgba(44,38,39,0.09) 0px, rgba(44,38,39,0.09) 1px, #F6ECDA 1px, #F6ECDA 3px)',
            }}
          />

          {/* Stitched left spine crease + tap-to-go-back hit strip */}
          {hasPrev ? (
            <button
              type="button"
              data-testid="keepsake-book-prev-spine"
              aria-label="Turn back to previous page"
              onClick={() => commitTurn('prev')}
              className="group absolute inset-y-0 left-0 z-30 w-8 cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-teal"
              style={{
                background:
                  'linear-gradient(90deg, rgba(44,38,39,0.14) 0%, rgba(44,38,39,0.04) 45%, transparent 100%)',
              }}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-1.5 top-1/2 -translate-y-1/2 rounded-full bg-ivory/85 px-1.5 py-1 text-[10px] font-semibold text-ink-muted opacity-0 shadow-2xs transition-opacity group-hover:opacity-100"
              >
                ‹
              </span>
            </button>
          ) : (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 z-30 w-5"
              style={{
                background:
                  'linear-gradient(90deg, rgba(44,38,39,0.12) 0%, transparent 100%)',
              }}
            />
          )}

          {/* === LAYER 1 (z-1): STATIONARY PRE-MOUNTED UNDERNEATH PAGE === */}
          {underneathChapter && (
            <div
              aria-hidden={dragDir === null}
              className="absolute inset-0 z-[1] flex flex-col bg-[#FFFDF8]"
            >
              <div className="flex shrink-0 items-center justify-between border-b border-hairline/65 px-5 py-2.5 text-[11px] font-medium text-ink-subtle">
                <span className="font-hand text-base text-rose-deep">
                  {getChapterFlowMeta(underneathChapter.chapter).label}
                </span>
                <span className="tabular-nums">
                  Page {underneathChapter.index + 1} of {chapters.length}
                </span>
              </div>
              <div className="min-h-0 flex-1 overflow-hidden px-3 py-2 sm:px-4 sm:py-3">
                <div className="flex h-full flex-col justify-center">
                  {renderChapter(underneathChapter.chapter, underneathChapter.index)}
                </div>
              </div>
              {/* Realistic soft shadow cast by the turning top page */}
              {dragDir === 'next' && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-ink transition-opacity duration-75"
                  style={{ opacity: Math.max(0, (1 - turnProgress) * 0.24) }}
                />
              )}
            </div>
          )}

          {/* === LAYER 2 (z-2): ACTIVE TURNABLE PAGE === */}
          {activeChapter && (
            <motion.div
              key={activeChapter.id}
              data-testid={`revealed-chapter-${activeChapter.type}`}
              data-chapter-index={safeIndex}
              animate={{ rotateY: activeRotateY }}
              transition={
                committingDir === 'next'
                  ? { type: 'spring', stiffness: 170, damping: 24 }
                  : { duration: 0.04 }
              }
              style={{
                transformOrigin: 'left center',
                transformStyle: 'preserve-3d',
                backfaceVisibility: 'hidden',
              }}
              className="absolute inset-0 z-[2] flex flex-col bg-[#FFFDF8] shadow-[4px_0_18px_rgba(44,38,39,0.12)]"
            >
              {/* Subtle top page folio */}
              <div className="flex shrink-0 items-center justify-between border-b border-hairline/70 px-5 py-2.5 text-[11px] font-medium text-ink-subtle">
                <span className="font-hand text-base text-rose-deep">
                  {activeMeta?.label ?? 'Keepsake'}
                </span>
                <span className="tabular-nums">
                  Page {safeIndex + 1} of {chapters.length}
                </span>
              </div>

              {/* Zero-scroll inner page viewport */}
              <div className="min-h-0 flex-1 overflow-hidden px-3 py-2 sm:px-4 sm:py-3">
                <div className="flex h-full flex-col justify-center">
                  {renderChapter(activeChapter, safeIndex)}
                </div>
              </div>

              {/* Dynamic fold highlight sheen while dragging forward */}
              {dragDir === 'next' && turnProgress > 0.02 && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background: `linear-gradient(90deg, rgba(255,253,248,${(
                      turnProgress * 0.16
                    ).toFixed(2)}) 0%, transparent 40%, rgba(44,38,39,${(
                      Math.sin(turnProgress * Math.PI) * 0.14
                    ).toFixed(2)}) 100%)`,
                  }}
                />
              )}

              {/* Back face of active page (visible as it turns past 90°) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-l-[14px] border border-[#E5D7BF] bg-[#F5ECDD]"
                style={{
                  backfaceVisibility: 'hidden',
                  transform: 'rotateY(180deg)',
                  backgroundImage:
                    'linear-gradient(270deg, rgba(44,38,39,0.08) 0%, transparent 25%)',
                }}
              />
            </motion.div>
          )}

          {/* === LAYER 3 (z-20): INCOMING PREVIOUS PAGE SWINGING BACK WHEN SWIPING RIGHT === */}
          {dragDir === 'prev' && prevChapter && (
            <motion.div
              aria-hidden="true"
              animate={{ rotateY: incomingPrevRotateY }}
              transition={
                committingDir === 'prev'
                  ? { type: 'spring', stiffness: 170, damping: 24 }
                  : { duration: 0.04 }
              }
              style={{
                transformOrigin: 'left center',
                transformStyle: 'preserve-3d',
                backfaceVisibility: 'hidden',
              }}
              className="pointer-events-none absolute inset-0 z-20 flex flex-col bg-[#FFFDF8] shadow-[8px_0_24px_rgba(44,38,39,0.2)]"
            >
              <div className="flex shrink-0 items-center justify-between border-b border-hairline/70 px-5 py-2.5 text-[11px] font-medium text-ink-subtle">
                <span className="font-hand text-base text-rose-deep">
                  {getChapterFlowMeta(prevChapter).label}
                </span>
                <span className="tabular-nums">
                  Page {safeIndex} of {chapters.length}
                </span>
              </div>
              <div className="min-h-0 flex-1 overflow-hidden px-3 py-2 sm:px-4 sm:py-3">
                <div className="flex h-full flex-col justify-center">
                  {renderChapter(prevChapter, safeIndex - 1)}
                </div>
              </div>
            </motion.div>
          )}

          {/* Dedicated Curled Bottom-Right Page Corner Cue (Cleanly INSIDE bottom-right corner) */}
          {hasNext && (
            <button
              type="button"
              data-testid="keepsake-book-next-corner"
              aria-label="Turn to next page"
              onPointerDown={handleCornerPointerDown}
              onPointerMove={(e) => {
                e.stopPropagation();
                handlePointerMoveCommon(e.clientX, e.clientY);
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                handlePointerUpCommon();
              }}
              onPointerCancel={(e) => {
                e.stopPropagation();
                clearDragState();
              }}
              onClick={(e) => {
                e.stopPropagation();
                if (!committingDir && !isHorizontalLockedRef.current) {
                  commitTurn('next');
                }
              }}
              style={{ touchAction: 'none' }}
              className="group absolute bottom-2 right-2.5 z-30 h-14 w-14 cursor-grab overflow-hidden rounded-br-lg active:cursor-grabbing focus:outline-none focus-visible:ring-2 focus-visible:ring-teal"
            >
              {/* Soft shadow triangle underneath lifted corner */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 right-0 h-11 w-11 transition-transform duration-200 group-hover:scale-110"
                style={{
                  background:
                    'linear-gradient(135deg, transparent 48%, rgba(44,38,39,0.16) 50%, rgba(236,224,202,0.96) 55%, #FFFDF8 100%)',
                  boxShadow: '-3px -3px 8px rgba(44,38,39,0.12)',
                }}
              />
              {/* Turned paper ear */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 right-0 h-8 w-8 rounded-tl-md border-l border-t border-[#DFD1B9] bg-[#F7EEDB] shadow-[-2px_-2px_6px_rgba(44,38,39,0.12)] transition-transform duration-200 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5"
                style={{
                  clipPath: 'polygon(0 0, 100% 0, 0 100%)',
                }}
              />
              <span className="sr-only">Turn page</span>
            </button>
          )}
        </div>
      </div>

      {/* Subtle tactile hint + tiny page dots (NO Previous/Next buttons) */}
      <div className="mt-8 flex flex-col items-center gap-2 text-center">
        <div
          aria-hidden="true"
          className="flex items-center justify-center gap-1.5"
        >
          {chapters.map((ch, idx) => (
            <span
              key={ch.id}
              className={`h-1.5 rounded-full transition-all duration-200 ${
                idx === safeIndex
                  ? dark
                    ? 'w-5 bg-[#E6C987]'
                    : 'w-5 bg-teal'
                  : dark
                    ? 'w-1.5 bg-[#E6C987]/35'
                    : 'w-1.5 bg-hairline'
              }`}
            />
          ))}
        </div>
        <p
          className={`text-xs font-medium ${
            dark ? 'text-[#E8DFCE]/80' : 'text-ink-subtle'
          }`}
        >
          {hasNext
            ? 'Drag or tap the curled corner to turn page'
            : hasPrev
              ? 'Final page · Swipe right or tap spine to turn back'
              : 'Keepsake Volume'}
        </p>

        {!hasNext && onFinishChapters && (
          <button
            type="button"
            data-testid="keepsake-book-finish-btn"
            onClick={onFinishChapters}
            className={`mt-1 inline-flex min-h-[44px] items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold shadow-md transition-transform hover:scale-[1.02] active:scale-[0.98] ${
              dark
                ? 'bg-[#E6C987] text-[#1A1A28] hover:bg-[#F1D89F]'
                : 'bg-[#233329] text-[#FAF7F0] hover:bg-[#19261E]'
            }`}
          >
            <span>{finaleCtaLabel}</span>
          </button>
        )}
      </div>
    </div>
  );
}
