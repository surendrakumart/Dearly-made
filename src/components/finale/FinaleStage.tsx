import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { RotateCcw } from 'lucide-react';
import { getMoodConfig, type GiftMood } from '../../utils/giftProject';
import type { FinaleChapterData } from '../../utils/chaptersMedia';
import { WaxSealOrnament } from '../BrandMark';

interface FinaleStageProps {
  data: FinaleChapterData;
  mood: GiftMood;
  mode: 'studio' | 'recipient';
  replaySeed?: number;
  onUpdateFinale?: (
    updater: (prev: FinaleChapterData) => FinaleChapterData
  ) => void;
  onReplayGift?: () => void;
}

const DRIFT_PARTICLES = [
  { id: 0, left: 10, delay: 0, dur: 9.2, size: 14 },
  { id: 1, left: 22, delay: 1.4, dur: 10.6, size: 12 },
  { id: 2, left: 36, delay: 0.7, dur: 8.8, size: 16 },
  { id: 3, left: 52, delay: 2.1, dur: 11.2, size: 13 },
  { id: 4, left: 68, delay: 0.4, dur: 9.6, size: 15 },
  { id: 5, left: 82, delay: 1.8, dur: 10.1, size: 12 },
  { id: 6, left: 91, delay: 2.8, dur: 8.9, size: 14 },
];

export function FinaleStage({
  data,
  mood,
  mode,
  replaySeed = 0,
  onUpdateFinale,
  onReplayGift,
}: FinaleStageProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const moodConfig = getMoodConfig(mood);
  const [localReplay, setLocalReplay] = useState(0);
  const [studioPreviewing, setStudioPreviewing] = useState(false);

  const lineText = data.closingLine || 'I love you, to the moon and back.';
  const shouldAnimateType =
    !prefersReducedMotion &&
    data.typewriter &&
    (mode === 'recipient' || studioPreviewing);

  const [typedCount, setTypedCount] = useState(() =>
    shouldAnimateType ? 0 : lineText.length
  );

  useEffect(() => {
    if (!shouldAnimateType) {
      setTypedCount(lineText.length);
      return;
    }

    setTypedCount(0);
    let idx = 0;
    const stepMs = Math.round(46 * moodConfig.speedMultiplier);
    const id = window.setInterval(() => {
      idx += 1;
      setTypedCount(idx);
      if (idx >= lineText.length) {
        window.clearInterval(id);
        if (mode === 'studio') {
          setStudioPreviewing(false);
        }
      }
    }, stepMs);

    return () => window.clearInterval(id);
  }, [
    shouldAnimateType,
    lineText,
    moodConfig.speedMultiplier,
    replaySeed,
    localReplay,
    mode,
  ]);

  const visibleTyped = shouldAnimateType
    ? lineText.slice(0, typedCount)
    : lineText;

  return (
    <section
      data-testid={mode === 'studio' ? 'finale-studio-canvas' : 'recipient-finale-chapter'}
      data-mood={mood}
      className={`relative flex w-full flex-col items-center justify-center overflow-hidden rounded-[2rem] border border-hairline px-6 py-16 text-center shadow-sm sm:px-10 sm:py-24 ${
        mode === 'studio' ? 'mx-auto my-2 min-h-[460px] max-w-4xl' : 'min-h-[420px]'
      }`}
      style={{
        background:
          mood === 'dramatic'
            ? 'linear-gradient(165deg, #2B2427 0%, #3E2B33 55%, #262127 100%)'
            : mood === 'playful'
              ? 'linear-gradient(165deg, #FFFDF8 0%, #FCEEF2 52%, #E9F2EC 100%)'
              : 'linear-gradient(165deg, #FFFDF8 0%, #FAF0E6 48%, #FCEEF2 100%)',
      }}
    >
      {/* Drifting Petals / Floating Hearts / Soft Stars matching Gift Mood */}
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden"
        aria-hidden="true"
      >
        {DRIFT_PARTICLES.map((p) => (
          <motion.span
            key={p.id}
            initial={
              prefersReducedMotion
                ? { top: `${18 + ((p.id * 11) % 62)}%`, opacity: 0.45 }
                : { top: '-8%', opacity: 0 }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 0.45 }
                : {
                    top: ['0%', '108%'],
                    x: [0, p.id % 2 === 0 ? 18 : -18, 0],
                    rotate: [0, p.id % 2 === 0 ? 28 : -28, 0],
                    opacity: [0, 0.78, 0.78, 0],
                  }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : {
                    duration: p.dur * moodConfig.speedMultiplier,
                    delay: p.delay,
                    repeat: Infinity,
                    ease: 'linear',
                  }
            }
            style={{ left: `${p.left}%` }}
            className="absolute"
          >
            {moodConfig.particleType === 'hearts' ? (
              <svg
                width={p.size}
                height={p.size}
                viewBox="0 0 20 20"
                fill="#E68FA3"
                opacity="0.72"
              >
                <path d="M10 17.2C10 17.2 2.4 12.4 2.4 7.3C2.4 4.8 4.4 2.8 6.8 2.8C8.3 2.8 9.4 3.6 10 4.8C10.6 3.6 11.7 2.8 13.2 2.8C15.6 2.8 17.6 4.8 17.6 7.3C17.6 12.4 10 17.2 10 17.2Z" />
              </svg>
            ) : moodConfig.particleType === 'sparkles' ? (
              <svg
                width={p.size}
                height={p.size}
                viewBox="0 0 20 20"
                fill="#E8C987"
                opacity="0.82"
              >
                <path d="M10 1L12.1 7.9L19 10L12.1 12.1L10 19L7.9 12.1L1 10L7.9 7.9L10 1Z" />
              </svg>
            ) : (
              <svg
                width={p.size}
                height={p.size}
                viewBox="0 0 20 20"
                fill="#E68FA3"
                opacity="0.62"
              >
                <ellipse cx="10" cy="10" rx="5.5" ry="9" transform="rotate(24 10 10)" />
              </svg>
            )}
          </motion.span>
        ))}
      </div>

      {/* Centered Finale Content */}
      <div className="relative z-10 mx-auto flex max-w-2xl flex-col items-center">
        <WaxSealOrnament tone={mood === 'dramatic' ? 'gold' : 'rose'} size="sm" />

        <p
          className={`mt-4 text-[11px] font-semibold uppercase tracking-[0.26em] ${
            mood === 'dramatic' ? 'text-[#E8C987]/85' : 'text-ink-subtle'
          }`}
        >
          Finale &middot; {moodConfig.label}
        </p>

        {/* Direct inline editable closing line in Studio, live-typed display in Recipient */}
        {mode === 'studio' && !studioPreviewing && onUpdateFinale ? (
          <div className="mt-4 w-full space-y-3">
            <textarea
              rows={2}
              aria-label="Finale closing line"
              data-testid="finale-closing-line-input"
              value={data.closingLine}
              onChange={(e) =>
                onUpdateFinale((prev) => ({ ...prev, closingLine: e.target.value }))
              }
              placeholder="I love you, to the moon and back."
              className={`w-full resize-none rounded-2xl border border-transparent bg-transparent px-3 py-2 text-center font-serif text-3xl font-semibold leading-tight focus:border-teal/55 focus:outline-none sm:text-5xl ${
                mood === 'dramatic'
                  ? 'text-[#FFFDF8] placeholder:text-[#FFFDF8]/45 focus:bg-white/5'
                  : 'text-ink placeholder:text-ink-subtle/50 focus:bg-ivory/65'
              }`}
            />
            <textarea
              rows={2}
              aria-label="Finale gentle sub-line"
              value={data.subLine}
              onChange={(e) =>
                onUpdateFinale((prev) => ({ ...prev, subLine: e.target.value }))
              }
              placeholder="Keep this close whenever you need a smile."
              className={`w-full resize-none rounded-xl border border-transparent bg-transparent px-3 py-1 text-center font-hand text-2xl leading-snug focus:border-teal/50 focus:outline-none ${
                mood === 'dramatic'
                  ? 'text-[#E8C987] placeholder:text-[#E8C987]/45 focus:bg-white/5'
                  : 'text-rose-deep placeholder:text-rose-deep/50 focus:bg-ivory/65'
              }`}
            />
          </div>
        ) : (
          <div className="mt-4">
            <h2
              data-testid="finale-closing-line-display"
              className={`font-serif text-3xl font-semibold leading-tight sm:text-5xl ${
                mood === 'dramatic' ? 'text-[#FFFDF8]' : 'text-ink'
              }`}
            >
              {visibleTyped}
              {shouldAnimateType && typedCount < lineText.length && (
                <span
                  aria-hidden="true"
                  className="ml-0.5 inline-block h-[0.9em] w-[2px] animate-pulse bg-current align-middle"
                />
              )}
            </h2>
            {data.subLine.trim() && (
              <p
                className={`mt-4 font-hand text-2xl sm:text-3xl ${
                  mood === 'dramatic' ? 'text-[#E8C987]' : 'text-rose-deep'
                }`}
              >
                {data.subLine}
              </p>
            )}
          </div>
        )}

        {/* Action Pill: Preview Typewriter (Studio) or Replay Gift (Recipient) */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
          {mode === 'studio' ? (
            <button
              type="button"
              onClick={() => {
                setStudioPreviewing(true);
                setLocalReplay((s) => s + 1);
              }}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
                mood === 'dramatic'
                  ? 'border-[#E8C987]/45 bg-white/10 text-[#FFFDF8] hover:bg-white/15'
                  : 'border-hairline bg-ivory text-ink hover:border-teal/70'
              }`}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Preview Live Typing</span>
            </button>
          ) : (
            onReplayGift && (
              <button
                type="button"
                onClick={onReplayGift}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border px-5 py-2.5 text-xs font-semibold shadow-xs transition-colors ${
                  mood === 'dramatic'
                    ? 'border-[#E8C987]/55 bg-white/10 text-[#FFFDF8] hover:bg-white/20'
                    : 'border-hairline bg-ivory text-ink hover:border-gold/80 hover:bg-parchment'
                }`}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Replay From Start</span>
              </button>
            )
          )}
        </div>
      </div>
    </section>
  );
}
