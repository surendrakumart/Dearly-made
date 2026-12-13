import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { RotateCcw } from 'lucide-react';
import {
  INK_COLORS,
  type LetterChapterData,
  type LetterFontId,
  type PaperStyleId,
  type TextSizeId,
} from '../../utils/giftProject';
import { WaxSealOrnament } from '../BrandMark';

interface LetterPaperPreviewProps {
  data: LetterChapterData;
  chapterIndex?: number;
  showControls?: boolean;
}

const PAPER_CLASS: Record<PaperStyleId, string> = {
  'classic-cream': 'paper-classic-cream rounded-2xl',
  'torn-vintage': 'paper-torn-vintage',
  'burnt-edge': 'paper-burnt-edge rounded-xl',
  'rose-gold': 'paper-rose-gold rounded-2xl',
  'watercolor-wash': 'paper-watercolor-wash rounded-2xl',
  midnight: 'paper-midnight rounded-2xl',
  'kraft-card': 'paper-kraft-card rounded-xl',
};

const FONT_CLASS: Record<LetterFontId, string> = {
  caveat: 'font-hand',
  cormorant: 'font-serif',
  jakarta: 'font-sans',
};

const SIZE_CLASSES: Record<
  TextSizeId,
  { greeting: string; body: string; signature: string }
> = {
  sm: {
    greeting: 'text-xl sm:text-2xl',
    body: 'text-sm leading-relaxed sm:text-[15px]',
    signature: 'text-lg sm:text-xl',
  },
  md: {
    greeting: 'text-2xl sm:text-[1.75rem]',
    body: 'text-base leading-relaxed sm:text-lg',
    signature: 'text-xl sm:text-2xl',
  },
  lg: {
    greeting: 'text-3xl sm:text-[2.1rem]',
    body: 'text-lg leading-relaxed sm:text-xl',
    signature: 'text-2xl sm:text-3xl',
  },
};

const AMBIENT_PETALS = [
  { id: 'p1', left: '10%', delay: 0, duration: 7.5, fill: '#E68FA3', size: 16 },
  { id: 'p2', left: '28%', delay: 1.4, duration: 8.6, fill: '#F4B8C5', size: 13 },
  { id: 'p3', left: '54%', delay: 0.7, duration: 7.2, fill: '#C99B53', size: 14 },
  { id: 'p4', left: '76%', delay: 2.1, duration: 8.1, fill: '#E68FA3', size: 15 },
  { id: 'p5', left: '89%', delay: 1.0, duration: 9.0, fill: '#F4B8C5', size: 12 },
];

const AMBIENT_SPARKLES = [
  { id: 's1', left: '14%', top: '18%', delay: 0, duration: 3.2, size: 12 },
  { id: 's2', left: '84%', top: '20%', delay: 0.9, duration: 3.8, size: 14 },
  { id: 's3', left: '20%', top: '76%', delay: 1.5, duration: 3.4, size: 10 },
  { id: 's4', left: '78%', top: '78%', delay: 0.5, duration: 4.1, size: 13 },
  { id: 's5', left: '52%', top: '12%', delay: 1.9, duration: 3.6, size: 11 },
  { id: 's6', left: '90%', top: '52%', delay: 1.2, duration: 3.9, size: 10 },
];

export function LetterPaperPreview({
  data,
  chapterIndex,
  showControls = true,
}: LetterPaperPreviewProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [replaySeed, setReplaySeed] = useState(0);
  const [visibleChars, setVisibleChars] = useState(data.message.length);

  const inkHex =
    INK_COLORS.find((color) => color.id === data.inkColor)?.hex ?? '#2C2627';
  const isDarkPaper = data.paperStyle === 'midnight';
  const sizes = SIZE_CLASSES[data.textSize];
  const fontClass = FONT_CLASS[data.font];

  useEffect(() => {
    if (!data.typewriter || prefersReducedMotion) {
      setVisibleChars(data.message.length);
      return;
    }

    setVisibleChars(0);
    const total = data.message.length;
    if (total === 0) return;

    const intervalMs = total > 240 ? 18 : 28;
    const timer = window.setInterval(() => {
      setVisibleChars((prev) => {
        if (prev >= total) {
          window.clearInterval(timer);
          return total;
        }
        return prev + 1;
      });
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [data.typewriter, data.message, replaySeed, prefersReducedMotion]);

  const renderedMessage = data.typewriter
    ? data.message.slice(0, visibleChars)
    : data.message;
  const isTyping =
    data.typewriter && !prefersReducedMotion && visibleChars < data.message.length;

  const isTorn = data.paperStyle === 'torn-vintage';
  const sealTone =
    data.paperStyle === 'midnight'
      ? 'gold'
      : data.paperStyle === 'watercolor-wash'
        ? 'teal'
        : 'rose';

  const paperInner = (
    <div
      className={`relative min-h-[340px] px-7 py-10 sm:px-11 sm:py-12 ${PAPER_CLASS[data.paperStyle]}`}
      style={{ color: inkHex }}
      data-paper-style={data.paperStyle}
    >
      {/* Top chapter header & tiny wax seal */}
      <div className="mb-6 flex items-center justify-between gap-3">
        <span
          className="text-xs font-medium tracking-wide opacity-65"
          style={{ color: inkHex }}
        >
          {typeof chapterIndex === 'number'
            ? `Chapter 0${chapterIndex + 1} · Letter`
            : 'Dearly Made Stationery'}
        </span>
        <WaxSealOrnament tone={sealTone} size="sm" />
      </div>

      {/* Recipient greeting */}
      <p className={`${fontClass} ${sizes.greeting} font-semibold`}>
        {data.recipientName.trim() ? `${data.recipientName.trim()},` : 'Dearest,'}
      </p>

      {/* Letter body */}
      <div
        className={`mt-5 min-h-[140px] whitespace-pre-wrap ${fontClass} ${sizes.body}`}
      >
        {renderedMessage || (
          <span className="italic opacity-50">
            Begin writing your heartfelt note here...
          </span>
        )}
        {isTyping && (
          <span
            className="ml-0.5 inline-block h-[1em] w-[2px] animate-pulse align-middle"
            style={{ backgroundColor: inkHex }}
            aria-hidden="true"
          />
        )}
      </div>

      {/* Signature */}
      <div
        className="mt-8 border-t pt-5"
        style={{
          borderColor: isDarkPaper
            ? 'rgba(201, 155, 83, 0.3)'
            : 'rgba(44, 38, 39, 0.14)',
        }}
      >
        <p className={`font-hand ${sizes.signature} font-semibold`}>
          {data.signature.trim() || 'Made with love'}
        </p>
      </div>
    </div>
  );

  return (
    <div
      className={`relative overflow-hidden rounded-3xl border p-4 sm:p-7 ${
        isDarkPaper
          ? 'border-gold/30 bg-[#0F1524]'
          : 'border-hairline bg-parchment-deep/55'
      }`}
      data-testid="letter-paper-preview"
    >
      {/* Animated or Static Ambient Background */}
      {data.background === 'petals' && (
        <div
          className="pointer-events-none absolute inset-0 overflow-hidden"
          aria-hidden="true"
        >
          {AMBIENT_PETALS.map((petal) => (
            <motion.div
              key={petal.id}
              className="absolute -top-6"
              style={{ left: petal.left }}
              initial={{ y: -20, opacity: 0, rotate: -15 }}
              animate={
                prefersReducedMotion
                  ? { y: 40, opacity: 0.45, rotate: 0 }
                  : {
                      y: ['-5%', '115%'],
                      x: [0, 16, -12, 6],
                      rotate: [-18, 22, -10],
                      opacity: [0, 0.72, 0.65, 0],
                    }
              }
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : {
                      duration: petal.duration,
                      delay: petal.delay,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }
              }
            >
              <svg
                width={petal.size}
                height={petal.size + 4}
                viewBox="0 0 20 24"
                fill="none"
              >
                <path
                  d="M10.5 1.5C14.8 3.6 18 9 17.2 15C16.4 19.8 12.6 22.4 8.6 21.6C4.4 20.8 2 16.5 3 11.4C3.9 6.6 7.4 3.5 10.5 1.5Z"
                  fill={petal.fill}
                />
              </svg>
            </motion.div>
          ))}
        </div>
      )}

      {data.background === 'sparkles' && (
        <div
          className="pointer-events-none absolute inset-0 overflow-hidden"
          aria-hidden="true"
        >
          {AMBIENT_SPARKLES.map((sparkle) => (
            <motion.div
              key={sparkle.id}
              className="absolute"
              style={{ left: sparkle.left, top: sparkle.top }}
              animate={
                prefersReducedMotion
                  ? { opacity: 0.55, scale: 1 }
                  : {
                      opacity: [0.15, 0.9, 0.15],
                      scale: [0.7, 1.15, 0.7],
                      rotate: [0, 18, 0],
                    }
              }
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : {
                      duration: sparkle.duration,
                      delay: sparkle.delay,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }
              }
            >
              <svg
                width={sparkle.size}
                height={sparkle.size}
                viewBox="0 0 16 16"
                fill="none"
              >
                <path
                  d="M8 0L9.7 6.3L16 8L9.7 9.7L8 16L6.3 9.7L0 8L6.3 6.3L8 0Z"
                  fill={isDarkPaper ? '#E8C987' : '#C99B53'}
                />
              </svg>
            </motion.div>
          ))}
        </div>
      )}

      {/* Optional Replay typewriter button */}
      {showControls && data.typewriter && (
        <div className="relative z-10 mb-3 flex items-center justify-end">
          <button
            type="button"
            onClick={() => setReplaySeed((s) => s + 1)}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              isDarkPaper
                ? 'border-gold/40 bg-[#1B253B] text-ivory hover:border-gold'
                : 'border-hairline bg-ivory text-ink hover:border-gold/80'
            }`}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Replay Typewriter</span>
          </button>
        </div>
      )}

      {/* Paper Sheet */}
      <div className={`relative z-10 ${isTorn ? 'paper-torn-vintage-wrap' : ''}`}>
        {paperInner}
      </div>
    </div>
  );
}
