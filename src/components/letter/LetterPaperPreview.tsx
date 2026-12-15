import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { FastForward, RotateCcw } from 'lucide-react';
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
  viewportFit?: boolean;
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
  viewportFit = false,
}: LetterPaperPreviewProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [replaySeed, setReplaySeed] = useState(0);
  const [inView, setInView] = useState(!data.ruledPaperTypewriter);
  const [skippedToFull, setSkippedToFull] = useState(false);

  const rawMessage = typeof data.message === 'string' ? data.message : '';
  const isRuledTypewriter = Boolean(data.ruledPaperTypewriter);
  const isTypewriterActive = isRuledTypewriter || Boolean(data.typewriter);
  const [visibleChars, setVisibleChars] = useState(
    isTypewriterActive && !prefersReducedMotion ? 0 : rawMessage.length
  );

  // Trigger ruled-paper typewriter as the sheet scrolls into view
  useEffect(() => {
    if (!isRuledTypewriter) {
      setInView(true);
      return;
    }
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [isRuledTypewriter, replaySeed]);

  const inkHex = isRuledTypewriter
    ? '#2C2627'
    : INK_COLORS.find((color) => color.id === data.inkColor)?.hex ?? '#2C2627';
  const isDarkPaper = !isRuledTypewriter && data.paperStyle === 'midnight';
  const sizes = SIZE_CLASSES[data.textSize] ?? SIZE_CLASSES.md;
  const fontClass = FONT_CLASS[data.font] ?? 'font-serif';

  useEffect(() => {
    if (!isTypewriterActive || prefersReducedMotion || skippedToFull) {
      setVisibleChars(rawMessage.length);
      return;
    }
    if (isRuledTypewriter && !inView) {
      setVisibleChars(0);
      return;
    }

    setVisibleChars(0);
    const total = rawMessage.length;
    if (total === 0) return;

    const intervalMs = total > 240 ? 18 : 26;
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
  }, [
    isTypewriterActive,
    isRuledTypewriter,
    inView,
    skippedToFull,
    rawMessage,
    replaySeed,
    prefersReducedMotion,
  ]);

  const renderedMessage =
    isTypewriterActive && !skippedToFull
      ? rawMessage.slice(0, visibleChars)
      : rawMessage;
  const isTyping =
    isTypewriterActive &&
    !prefersReducedMotion &&
    !skippedToFull &&
    visibleChars < rawMessage.length;

  const isTorn = !isRuledTypewriter && data.paperStyle === 'torn-vintage';
  const sealTone =
    isDarkPaper
      ? 'gold'
      : data.paperStyle === 'watercolor-wash' && !isRuledTypewriter
        ? 'teal'
        : 'rose';

  const linePitchPx = viewportFit ? 26 : 32;
  const ruledPaperStyle = isRuledTypewriter
    ? {
        color: '#2C2627',
        backgroundColor: '#FCF8EE',
        backgroundImage: `repeating-linear-gradient(to bottom, transparent 0px, transparent ${linePitchPx - 1}px, rgba(169, 193, 211, 0.42) ${linePitchPx - 1}px, rgba(169, 193, 211, 0.42) ${linePitchPx}px)`,
        backgroundPosition: viewportFit ? '0 16px' : '0 24px',
        boxShadow:
          '0 18px 36px -18px rgba(44, 38, 39, 0.25), inset 0 0 0 1px rgba(216, 195, 158, 0.55)',
      }
    : { color: inkHex };

  const paperInner = (
    <div
      className={`relative ${viewportFit ? '' : 'min-h-[340px]'} ${
        isRuledTypewriter
          ? viewportFit
            ? 'rounded-2xl py-4 pl-10 pr-4 sm:py-5 sm:pl-12 sm:pr-6'
            : 'rounded-2xl py-10 pl-14 pr-6 sm:py-12 sm:pl-16 sm:pr-10'
          : viewportFit
            ? `px-4 py-4 sm:px-6 sm:py-5 ${PAPER_CLASS[data.paperStyle]}`
            : `px-7 py-10 sm:px-11 sm:py-12 ${PAPER_CLASS[data.paperStyle]}`
      }`}
      style={ruledPaperStyle}
      data-paper-style={isRuledTypewriter ? 'ruled-notebook' : data.paperStyle}
      data-ruled-typewriter={isRuledTypewriter ? 'true' : 'false'}
    >
      {/* Warm crimson-rose vertical notebook margin rule */}
      {isRuledTypewriter && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 w-[1.5px] ${
            viewportFit ? 'left-7 sm:left-9' : 'left-9 sm:left-11'
          }`}
          style={{ backgroundColor: 'rgba(198, 108, 122, 0.42)' }}
        />
      )}

      {/* Top chapter header, Show Full Letter skip button & tiny wax seal */}
      <div
        className={`${
          viewportFit ? 'mb-2.5' : 'mb-6'
        } flex flex-wrap items-center justify-between gap-2`}
      >
        <span
          className="text-xs font-medium tracking-wide opacity-65"
          style={{ color: inkHex }}
        >
          {typeof chapterIndex === 'number'
            ? `Chapter 0${chapterIndex + 1} · Letter`
            : isRuledTypewriter
              ? 'Notebook Letter'
              : 'Dearly Made Stationery'}
        </span>

        <div className="flex items-center gap-2">
          {isTyping && (
            <button
              type="button"
              data-testid="letter-show-full-btn"
              onClick={() => {
                setSkippedToFull(true);
                setVisibleChars(data.message.length);
              }}
              className={`inline-flex min-h-[32px] items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                isDarkPaper
                  ? 'border-gold/45 bg-[#1B253B]/90 text-ivory hover:border-gold'
                  : 'border-[#D8C39E] bg-[#FAF7F0]/95 text-[#2C2627] hover:bg-[#F3ECE0]'
              }`}
            >
              <FastForward className="h-3 w-3" aria-hidden="true" />
              <span>Show Full Letter</span>
            </button>
          )}
          <WaxSealOrnament tone={sealTone} size="sm" />
        </div>
      </div>

      {/* Recipient greeting */}
      <p
        className={`${fontClass} ${
          viewportFit
            ? 'text-[clamp(1.05rem,2.6vh,1.4rem)]'
            : sizes.greeting
        } font-semibold`}
        style={isRuledTypewriter ? { lineHeight: `${linePitchPx}px` } : undefined}
      >
        {data.recipientName.trim() ? `${data.recipientName.trim()},` : 'Dearest,'}
      </p>

      {/* Letter body */}
      <div
        className={`${
          viewportFit ? 'mt-2.5 min-h-0' : 'mt-5 min-h-[140px]'
        } whitespace-pre-wrap ${fontClass} ${
          viewportFit
            ? 'text-[clamp(0.85rem,2.2vh,1.05rem)] leading-[1.45]'
            : isRuledTypewriter
              ? 'text-base sm:text-lg'
              : sizes.body
        }`}
        style={isRuledTypewriter ? { lineHeight: `${linePitchPx}px` } : undefined}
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
        className={`${viewportFit ? 'mt-3 border-t pt-2.5' : 'mt-8 border-t pt-5'}`}
        style={{
          borderColor: isDarkPaper
            ? 'rgba(201, 155, 83, 0.3)'
            : 'rgba(44, 38, 39, 0.14)',
        }}
      >
        <p
          className={`font-hand ${
            viewportFit ? 'text-[clamp(1rem,2.5vh,1.35rem)]' : sizes.signature
          } font-semibold`}
        >
          {data.signature.trim() || 'Made with love'}
        </p>
      </div>
    </div>
  );

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden rounded-3xl border ${
        viewportFit ? 'p-2.5 sm:p-4' : 'p-4 sm:p-7'
      } ${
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
      {showControls && isTypewriterActive && (
        <div
          className={`relative z-10 flex items-center justify-end ${
            viewportFit ? 'mb-2' : 'mb-3'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              setSkippedToFull(false);
              setInView(true);
              setReplaySeed((s) => s + 1);
            }}
            className={`inline-flex items-center gap-1.5 rounded-full border text-xs font-semibold transition-colors ${
              viewportFit ? 'min-h-[30px] px-2.5 py-1 text-[11px]' : 'min-h-[38px] px-3.5 py-1.5'
            } ${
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
