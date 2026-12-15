import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { isDarkMood, type GiftChapter, type GiftMood } from '../../utils/giftProject';
import { getChapterFlowMeta } from '../../utils/revealFlow';

interface KeepsakeCardStackProps {
  chapters: GiftChapter[];
  mood?: GiftMood;
  activeIndex: number;
  onChangeIndex: (nextIndex: number) => void;
  renderChapter: (chapter: GiftChapter, index: number) => ReactNode;
  finaleCtaLabel?: string;
  onFinishChapters?: () => void;
}

const COMMIT_THRESHOLD_PX = 90;

export function KeepsakeCardStack({
  chapters,
  mood = 'sweet',
  activeIndex,
  onChangeIndex,
  renderChapter,
  finaleCtaLabel = 'Continue to Final Surprise →',
  onFinishChapters,
}: KeepsakeCardStackProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const dark = isDarkMood(mood);
  const safeIndex = Math.max(0, Math.min(activeIndex, Math.max(0, chapters.length - 1)));
  const hasPrev = safeIndex > 0;
  const hasNext = safeIndex < chapters.length - 1;

  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [exitDirection, setExitDirection] = useState<-1 | 1>(-1);

  const startPosRef = useRef<{ x: number; y: number } | null>(null);
  const horizontalLockedRef = useRef(false);

  useEffect(() => {
    setDragX(0);
    setIsDragging(false);
  }, [safeIndex]);

  const stepTo = (target: number, dir: -1 | 1) => {
    const clamped = Math.max(0, Math.min(chapters.length - 1, target));
    if (clamped === safeIndex) return;
    setExitDirection(dir);
    setDragX(0);
    setIsDragging(false);
    onChangeIndex(clamped);
  };

  const isInteractiveTarget = (target: EventTarget | null): boolean => {
    if (!(target instanceof HTMLElement)) return false;
    return Boolean(
      target.closest(
        'button, a, input, textarea, select, iframe, [data-interactive-chapter="true"]'
      )
    );
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (chapters.length <= 1) return;
    if (isInteractiveTarget(event.target)) return;
    startPosRef.current = { x: event.clientX, y: event.clientY };
    horizontalLockedRef.current = false;
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!startPosRef.current) return;
    const dx = event.clientX - startPosRef.current.x;
    const dy = event.clientY - startPosRef.current.y;

    if (!horizontalLockedRef.current) {
      if (Math.abs(dy) > 14 && Math.abs(dy) >= Math.abs(dx)) {
        startPosRef.current = null;
        return;
      }
      if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.35) {
        horizontalLockedRef.current = true;
        setIsDragging(true);
      } else {
        return;
      }
    }

    // Apply soft resistance if trying to drag past bounds
    if (dx < 0 && !hasNext) {
      setDragX(dx * 0.22);
    } else if (dx > 0 && !hasPrev) {
      setDragX(dx * 0.22);
    } else {
      setDragX(dx);
    }
  };

  const handlePointerUp = () => {
    if (!startPosRef.current) return;
    const finalDx = dragX;
    startPosRef.current = null;
    horizontalLockedRef.current = false;
    setIsDragging(false);

    if (finalDx <= -COMMIT_THRESHOLD_PX && hasNext) {
      stepTo(safeIndex + 1, -1);
    } else if (finalDx >= COMMIT_THRESHOLD_PX && hasPrev) {
      stepTo(safeIndex - 1, 1);
    } else {
      setDragX(0);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight' || event.key === ' ') {
      if (hasNext) {
        event.preventDefault();
        stepTo(safeIndex + 1, -1);
      }
    } else if (event.key === 'ArrowLeft') {
      if (hasPrev) {
        event.preventDefault();
        stepTo(safeIndex - 1, 1);
      }
    }
  };

  const activeChapter = chapters[safeIndex];
  const nextOne = hasNext ? chapters[safeIndex + 1] : null;
  const nextTwo = safeIndex + 2 < chapters.length ? chapters[safeIndex + 2] : null;
  const activeMeta = activeChapter ? getChapterFlowMeta(activeChapter) : null;

  // Progress 0..1 while swiping so the centered card underneath smoothly scales up toward 1
  const swipeRatio = Math.min(1, Math.abs(dragX) / 140);

  return (
    <div
      data-testid="keepsake-card-stack"
      data-active-index={safeIndex}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-label={`Keepsake card ${safeIndex + 1} of ${chapters.length}. Swipe horizontally to cycle cards.`}
      className="mx-auto flex w-full flex-col items-center focus:outline-none"
    >
      {/* Centered Full-Screen-Fit Stack Arena (min(94vw, 520px) × 74dvh) */}
      <div className="relative mx-auto h-[74dvh] max-h-[calc(100dvh-130px)] w-[min(94vw,520px)]">
        {/* Peeking Card #2 Underneath — Centered at x: 0 */}
        {nextTwo && (
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 z-[1] rounded-[24px] border shadow-[0_12px_28px_rgba(24,18,20,0.12)] transition-transform duration-200 ${
              dark
                ? 'border-[#D4B982]/25 bg-[#1C2640]'
                : 'border-[#DFD1B9] bg-[#F5ECDB]'
            }`}
            style={{
              transform: `translate3d(0px, ${20 - swipeRatio * 10}px, 0) scale(${(
                0.92 +
                swipeRatio * 0.04
              ).toFixed(3)}) rotate(${(1.5 - swipeRatio * 0.4).toFixed(2)}deg)`,
            }}
          />
        )}

        {/* Peeking Card #1 Directly Underneath — Centered at x: 0, scales smoothly up on swipe */}
        {nextOne && (
          <button
            type="button"
            data-testid="keepsake-stack-next-peek"
            aria-label={`Reveal next keepsake: ${getChapterFlowMeta(nextOne).label}`}
            onClick={() => stepTo(safeIndex + 1, -1)}
            className={`absolute inset-0 z-[2] flex flex-col justify-end rounded-[24px] border p-4 text-center shadow-[0_14px_32px_rgba(24,18,20,0.14)] transition-transform duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal ${
              dark
                ? 'border-[#D4B982]/35 bg-[#202B47] text-[#E6C987]'
                : 'border-[#E2D4BC] bg-[#FAF2E3] text-ink-subtle'
            }`}
            style={{
              transform: `translate3d(0px, ${10 - swipeRatio * 10}px, 0) scale(${(
                0.96 +
                swipeRatio * 0.04
              ).toFixed(3)}) rotate(${(-1.8 + swipeRatio * 1.8).toFixed(2)}deg)`,
            }}
          >
            <span className="pointer-events-none text-[11px] font-medium opacity-75">
              Next: {getChapterFlowMeta(nextOne).label}
            </span>
          </button>
        )}

        {/* Active Centered Card — Exact Uniform Dimensions */}
        <AnimatePresence mode="popLayout" initial={false}>
          {activeChapter && (
            <motion.div
              key={activeChapter.id}
              data-testid={`revealed-chapter-${activeChapter.type}`}
              data-chapter-index={safeIndex}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { scale: 0.96, y: 10, opacity: 0.85, x: 0, rotate: 0 }
              }
              animate={{
                x: dragX,
                y: 0,
                scale: 1,
                opacity: 1,
                rotate: isDragging ? dragX * 0.03 : 0,
              }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : {
                      x: exitDirection * 460,
                      rotate: exitDirection * 12,
                      opacity: 0,
                      transition: { duration: 0.28, ease: 'easeIn' },
                    }
              }
              transition={
                isDragging
                  ? { duration: 0.02 }
                  : { type: 'spring', stiffness: 260, damping: 24 }
              }
              style={{ touchAction: 'pan-y' }}
              className={`absolute inset-0 z-10 flex cursor-grab flex-col overflow-hidden rounded-[24px] border shadow-[0_22px_48px_-14px_rgba(20,16,22,0.24)] active:cursor-grabbing ${
                dark
                  ? 'border-[#D4B982]/40 bg-[#1A243E]'
                  : 'border-[#E6D9C3] bg-[#FFFDF8]'
              }`}
            >
              {/* Subtle card header */}
              <div
                className={`flex shrink-0 items-center justify-between border-b px-5 py-3 text-xs ${
                  dark
                    ? 'border-[#D4B982]/20 text-[#E8DFCE]/80'
                    : 'border-hairline/75 text-ink-subtle'
                }`}
              >
                <span
                  className={`font-hand text-lg ${
                    dark ? 'text-[#E6C987]' : 'text-rose-deep'
                  }`}
                >
                  {activeMeta?.label ?? 'Keepsake'}
                </span>
                <span className="font-medium tabular-nums">
                  {safeIndex + 1} / {chapters.length}
                </span>
              </div>

              {/* Zero-scroll inner content area */}
              <div className="min-h-0 flex-1 overflow-hidden px-3 py-2 sm:px-4 sm:py-3">
                <div className="flex h-full flex-col justify-center">
                  {renderChapter(activeChapter, safeIndex)}
                </div>
              </div>

              {/* Subtle bottom swipe cue inside card */}
              <div
                className={`flex shrink-0 items-center justify-between border-t px-4 py-2 text-[11px] ${
                  dark
                    ? 'border-[#D4B982]/15 bg-[#151E34]/60 text-[#E8DFCE]/75'
                    : 'border-hairline/60 bg-parchment/40 text-ink-subtle'
                }`}
              >
                <button
                  type="button"
                  disabled={!hasPrev}
                  data-testid="keepsake-stack-prev-cue"
                  onClick={() => stepTo(safeIndex - 1, 1)}
                  className="min-h-[28px] px-1.5 font-medium transition-opacity disabled:opacity-25"
                >
                  {hasPrev ? '← Previous card' : ''}
                </button>
                <button
                  type="button"
                  disabled={!hasNext && !onFinishChapters}
                  data-testid="keepsake-stack-next-cue"
                  onClick={() => {
                    if (hasNext) {
                      stepTo(safeIndex + 1, -1);
                    } else if (onFinishChapters) {
                      onFinishChapters();
                    }
                  }}
                  className="min-h-[28px] px-1.5 font-semibold transition-opacity disabled:opacity-30"
                >
                  {hasNext
                    ? 'Swipe or tap for next →'
                    : onFinishChapters
                      ? finaleCtaLabel
                      : 'Last keepsake ♥'}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Stack Progress Dots */}
      <div className="mt-7 flex flex-col items-center gap-2 text-center">
        <div className="flex items-center justify-center gap-1.5">
          {chapters.map((ch, idx) => (
            <button
              key={ch.id}
              type="button"
              aria-label={`Jump to card ${idx + 1}: ${getChapterFlowMeta(ch).label}`}
              onClick={() => stepTo(idx, idx > safeIndex ? -1 : 1)}
              className={`h-2 rounded-full transition-all duration-200 ${
                idx === safeIndex
                  ? dark
                    ? 'w-5 bg-[#E6C987]'
                    : 'w-5 bg-teal'
                  : dark
                    ? 'w-2 bg-[#E6C987]/35 hover:bg-[#E6C987]/60'
                    : 'w-2 bg-hairline hover:bg-gold/70'
              }`}
            />
          ))}
        </div>
        <p
          className={`text-xs font-medium ${
            dark ? 'text-[#E8DFCE]/80' : 'text-ink-subtle'
          }`}
        >
          {chapters.length > 1
            ? 'Swipe left or right to browse keepsakes'
            : 'Your keepsake card'}
        </p>

        {!hasNext && onFinishChapters && (
          <button
            type="button"
            data-testid="keepsake-stack-finish-btn"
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
