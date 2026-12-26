import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { RotateCcw, Sparkles } from 'lucide-react';
import {
  BALLOON_PALETTE_CONFIGS,
  normalizeBalloonsData,
  playSoftBalloonPop,
  splitMessageIntoBalloonChunks,
  type BalloonsChapterData,
  type BalloonPaletteTone,
} from '../../utils/interactiveSurprises';

interface RecipientBalloonsChapterProps {
  data: BalloonsChapterData;
  chapterIndex?: number;
  previewMode?: boolean;
  compact?: boolean;
}

const STRING_CURVES = [
  'M28 84 C25 99, 32 112, 27 126',
  'M28 84 C32 98, 23 111, 29 126',
  'M28 84 C24 100, 30 113, 28 126',
  'M28 84 C31 97, 25 112, 27 126',
];

const BURST_VECTORS = [
  { x: -24, y: -22, rot: -35 },
  { x: 22, y: -24, rot: 40 },
  { x: -28, y: 6, rot: -55 },
  { x: 28, y: 4, rot: 52 },
  { x: -12, y: -30, rot: -20 },
  { x: 14, y: 20, rot: 28 },
];

const VERTICAL_OFFSETS = [2, -8, -3, -10, 0, -7, -2, -9];

function WatercolorBalloonSvg({
  tone,
  stringStroke,
  curveIndex,
  gradId,
  compact = false,
}: {
  tone: BalloonPaletteTone;
  stringStroke: string;
  curveIndex: number;
  gradId: string;
  compact?: boolean;
}) {
  const stringPath = STRING_CURVES[curveIndex % STRING_CURVES.length];

  return (
    <svg
      viewBox="0 0 56 130"
      fill="none"
      aria-hidden="true"
      className={`${
        compact ? 'h-16 w-8 sm:h-20 sm:w-10' : 'h-24 w-12 sm:h-28 sm:w-14'
      } overflow-visible drop-shadow-[0_10px_14px_rgba(44,38,39,0.12)]`}
    >
      <defs>
        <radialGradient id={gradId} cx="35%" cy="28%" r="68%">
          <stop offset="0%" stopColor={tone.highlight} stopOpacity="0.96" />
          <stop offset="52%" stopColor={tone.fill} stopOpacity="0.93" />
          <stop offset="100%" stopColor={tone.shade} stopOpacity="0.95" />
        </radialGradient>
      </defs>

      {/* Delicate twine string */}
      <path
        d={stringPath}
        stroke={stringStroke}
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeOpacity="0.82"
      />

      {/* Balloon body (subtle organic teardrop) */}
      <path
        d="M28 6 C43 6, 52 19, 52 35 C52 54, 38 71, 28 77 C18 71, 4 54, 4 35 C4 19, 13 6, 28 6 Z"
        fill={`url(#${gradId})`}
        stroke={tone.shade}
        strokeOpacity="0.35"
        strokeWidth="1"
      />

      {/* Soft translucent specular highlight */}
      <ellipse
        cx="19"
        cy="24"
        rx="4.6"
        ry="9.5"
        transform="rotate(-22 19 24)"
        fill="#FFFDF8"
        fillOpacity="0.54"
      />
      <circle cx="15.5" cy="36.5" r="1.9" fill="#FFFDF8" fillOpacity="0.46" />

      {/* Tied knot at base */}
      <path
        d="M25 77 L31 77 L29.4 82.8 Q28 84 26.6 82.8 Z"
        fill={tone.knot}
      />
    </svg>
  );
}

export function RecipientBalloonsChapter({
  data,
  chapterIndex = 0,
  previewMode = false,
  compact = false,
}: RecipientBalloonsChapterProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const normalized = normalizeBalloonsData(data);
  const palette = BALLOON_PALETTE_CONFIGS[normalized.palette];

  const chunks = useMemo(
    () => splitMessageIntoBalloonChunks(normalized.hiddenMessage),
    [normalized.hiddenMessage]
  );

  const [poppedSet, setPoppedSet] = useState<number[]>([]);
  const [recentBurstIdx, setRecentBurstIdx] = useState<number | null>(null);
  const burstTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (burstTimerRef.current !== null) {
        window.clearTimeout(burstTimerRef.current);
      }
    };
  }, []);

  const validPoppedIndices = poppedSet.filter((idx) => idx < chunks.length);
  const allPopped = chunks.length > 0 && validPoppedIndices.length === chunks.length;

  const handlePopBalloon = (idx: number) => {
    if (validPoppedIndices.includes(idx)) return;
    playSoftBalloonPop();

    if (burstTimerRef.current !== null) {
      window.clearTimeout(burstTimerRef.current);
    }

    setRecentBurstIdx(idx);
    setPoppedSet((prev) => (prev.includes(idx) ? prev : [...prev, idx]));
    burstTimerRef.current = window.setTimeout(() => {
      setRecentBurstIdx((curr) => (curr === idx ? null : curr));
    }, 520);
  };

  const handleReset = () => {
    if (burstTimerRef.current !== null) {
      window.clearTimeout(burstTimerRef.current);
      burstTimerRef.current = null;
    }
    setPoppedSet([]);
    setRecentBurstIdx(null);
  };

  const compactGridCols =
    chunks.length <= 4
      ? 'grid-cols-2 sm:grid-cols-4'
      : chunks.length <= 9
        ? 'grid-cols-3'
        : 'grid-cols-4';
  const compactSlotHeight = chunks.length > 6 ? 'h-16' : 'h-20';

  return (
    <section
      data-testid="recipient-balloons-chapter"
      data-chapter-index={chapterIndex}
      className={`card-paper relative overflow-hidden rounded-3xl border border-hairline ${
        compact
          ? 'px-3 py-3.5 sm:px-5 sm:py-4'
          : `px-4 pt-6 sm:px-7 sm:pt-7 ${previewMode ? 'pb-6' : 'pb-10'}`
      }`}
    >

      {/* Subtle parchment top wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-28 opacity-45"
        style={{
          background:
            'radial-gradient(ellipse at 50% 0%, rgba(230,143,163,0.16) 0%, rgba(250,244,232,0) 75%)',
        }}
      />

      <div className="relative z-10 text-center">
        <p className={`font-hand text-rose-deep ${compact ? 'text-lg' : 'text-xl'}`}>
          A little secret waiting in the air
        </p>
        <h2
          className={`mt-0.5 font-serif font-semibold text-ink ${
            compact ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'
          }`}
        >
          {normalized.heading}
        </h2>
        <p className="mt-1 text-xs font-medium text-ink-subtle tabular-nums">
          {allPopped
            ? 'Every secret revealed'
            : `${validPoppedIndices.length} of ${chunks.length} popped · Tap each balloon`}
        </p>
      </div>

      {/* Floating Watercolor Balloons Stage — each hidden note sits directly behind its balloon */}
      <div
        data-testid="balloons-stage"
        className={
          compact
            ? `relative z-10 mt-2.5 grid ${compactGridCols} items-center justify-items-center gap-1.5 px-0.5 py-1`
            : 'relative z-10 mt-4 flex min-h-[144px] flex-wrap items-center justify-center gap-2 px-1 py-1.5 sm:gap-3'
        }
      >
        {chunks.map((chunk, idx) => {
          const isPopped = validPoppedIndices.includes(idx);
          const isBursting = recentBurstIdx === idx;
          const tone = palette.tones[idx % palette.tones.length];
          const baseOffset = compact
            ? VERTICAL_OFFSETS[idx % VERTICAL_OFFSETS.length] * 0.25
            : VERTICAL_OFFSETS[idx % VERTICAL_OFFSETS.length];
          const gradId = `balloon-grad-${chapterIndex}-${normalized.palette}-${idx}`;

          return (
            <div
              key={`${idx}-${chunk}`}
              data-testid={`balloon-slot-container-${idx}`}
              className={
                compact
                  ? `relative flex ${compactSlotHeight} w-full items-center justify-center`
                  : 'relative flex h-24 w-[84px] items-center justify-center sm:h-28 sm:w-[98px]'
              }
              style={{ transform: `translateY(${baseOffset}px)` }}
            >
              {/* Layer 1: Hidden message note revealed immediately in place */}
              <AnimatePresence>
                {isPopped && (
                  <motion.div
                    key={`revealed-note-${idx}`}
                    data-testid={`balloon-word-slot-${idx}`}
                    initial={
                      prefersReducedMotion
                        ? { opacity: 1, scale: 1 }
                        : { opacity: 0.45, scale: 1.12 }
                    }
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.85 }}
                    transition={{
                      duration: prefersReducedMotion ? 0 : 0.24,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className={`pointer-events-auto absolute inset-0 z-10 m-auto flex h-fit max-h-[96px] min-h-[50px] w-full items-center justify-center rounded-2xl border px-2 py-1.5 text-center transition-colors ${
                      allPopped
                        ? 'border-gold/75 bg-gradient-to-b from-[#FFFDF7] to-[#FCF3DF] shadow-[0_10px_22px_rgba(196,164,104,0.22)]'
                        : 'border-[#D8C39E] bg-[#FAF7F0] shadow-[0_8px_18px_rgba(35,51,41,0.1)]'
                    }`}
                  >
                    <span className="break-words font-serif text-xs font-semibold leading-snug text-ink sm:text-sm">
                      {chunk}
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Layer 2: Tiny watercolor confetti burst radiating from exact balloon center */}
              <AnimatePresence>
                {isBursting && !prefersReducedMotion && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
                  >
                    {BURST_VECTORS.map((vec, vIdx) => (
                      <motion.span
                        key={vIdx}
                        initial={{ opacity: 0.95, scale: 0.5, x: 0, y: 0, rotate: 0 }}
                        animate={{
                          opacity: 0,
                          scale: 1,
                          x: vec.x,
                          y: vec.y,
                          rotate: vec.rot,
                        }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute h-2 w-2 rounded-full"
                        style={{
                          backgroundColor:
                            palette.confettiColors[
                              (idx + vIdx) % palette.confettiColors.length
                            ],
                        }}
                      />
                    ))}
                  </div>
                )}
              </AnimatePresence>

              {/* Layer 3: Interactive floating watercolor balloon layered directly over the note */}
              <AnimatePresence>
                {!isPopped && (
                  <button
                    type="button"
                    data-testid={`balloon-item-${idx}`}
                    aria-label={`Pop balloon ${idx + 1} of ${chunks.length}`}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      handlePopBalloon(idx);
                    }}
                    className={`group absolute inset-0 z-20 m-auto flex cursor-pointer items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-teal ${
                      compact ? 'h-18 w-10 sm:h-20 sm:w-12' : 'h-28 w-14 sm:h-32 sm:w-16'
                    }`}
                  >
                    <motion.div
                      initial={
                        prefersReducedMotion ? { opacity: 1 } : { scale: 0.92, opacity: 0 }
                      }
                      animate={
                        prefersReducedMotion
                          ? { opacity: 1, scale: 1 }
                          : {
                              opacity: 1,
                              scale: 1,
                              y: [0, idx % 2 === 0 ? -6 : -4.5, 0],
                              rotate: [
                                idx % 2 === 0 ? -1.4 : 1.4,
                                idx % 2 === 0 ? 1.4 : -1.4,
                                idx % 2 === 0 ? -1.4 : 1.4,
                              ],
                            }
                      }
                      exit={
                        prefersReducedMotion
                          ? { opacity: 0 }
                          : {
                              scale: [1, 1.24, 0],
                              opacity: [1, 0.95, 0],
                              transition: { duration: 0.22, ease: 'easeOut' },
                            }
                      }
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : {
                              y: {
                                duration: 3.1 + (idx % 3) * 0.45,
                                repeat: Infinity,
                                ease: 'easeInOut',
                                delay: idx * 0.18,
                              },
                              rotate: {
                                duration: 3.8 + (idx % 2) * 0.6,
                                repeat: Infinity,
                                ease: 'easeInOut',
                                delay: idx * 0.14,
                              },
                            }
                      }
                      whileHover={
                        prefersReducedMotion ? undefined : { scale: 1.07, y: -5 }
                      }
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
                      className="flex items-center justify-center"
                    >
                      <WatercolorBalloonSvg
                        tone={tone}
                        stringStroke={palette.stringStroke}
                        curveIndex={idx}
                        gradId={gradId}
                        compact={compact}
                      />
                    </motion.div>
                  </button>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

      {/* Bonus Handwritten Closing Note revealed once ALL balloons are popped */}
      <AnimatePresence>
        {allPopped && normalized.closingNote?.trim() && (
          <motion.div
            data-testid="balloons-closing-note"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.45 }}
            className={`relative z-10 flex flex-col items-center rounded-2xl border border-gold/55 bg-gradient-to-b from-[#FFFDF7] to-[#FCF3DF] text-center shadow-[0_8px_22px_rgba(196,164,104,0.14)] ${
              compact ? 'mt-2.5 px-3 py-2' : 'mt-5 px-4 py-3.5'
            }`}
          >
            <div className="inline-flex items-center gap-1.5 text-rose-deep">
              <Sparkles className="h-3.5 w-3.5 text-gold-deep" aria-hidden="true" />
              <p className={`font-hand font-medium text-ink ${compact ? 'text-lg' : 'text-2xl'}`}>
                {normalized.closingNote}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Subtle Reset control once at least one balloon is popped */}
      {validPoppedIndices.length > 0 && (
        <div className={`relative z-10 flex justify-center ${compact ? 'mt-2' : 'mt-3'}`}>
          <button
            type="button"
            data-testid="balloons-reset-btn"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              handleReset();
            }}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-hairline bg-ivory px-3.5 py-1 text-xs font-semibold text-ink-muted transition-colors hover:border-teal/60 hover:text-teal"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>Inflate Again</span>
          </button>
        </div>
      )}
    </section>
  );
}
