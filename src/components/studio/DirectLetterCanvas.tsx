import { useEffect, useRef, useState } from 'react';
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

interface DirectLetterCanvasProps {
  data: LetterChapterData;
  typewriterReplaySeed: number;
  onChange: (patch: Partial<LetterChapterData>) => void;
  onReplayTypewriter: () => void;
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
    greeting: 'text-2xl sm:text-[1.85rem]',
    body: 'text-base leading-relaxed sm:text-lg',
    signature: 'text-xl sm:text-2xl',
  },
  lg: {
    greeting: 'text-3xl sm:text-[2.2rem]',
    body: 'text-lg leading-relaxed sm:text-xl',
    signature: 'text-2xl sm:text-3xl',
  },
};

const CANVAS_PETALS = [
  { id: 'cp1', left: '8%', delay: 0, duration: 8.2, fill: '#E68FA3', size: 16 },
  { id: 'cp2', left: '24%', delay: 1.5, duration: 9.0, fill: '#F4B8C5', size: 13 },
  { id: 'cp3', left: '52%', delay: 0.6, duration: 7.8, fill: '#C99B53', size: 14 },
  { id: 'cp4', left: '76%', delay: 2.2, duration: 8.5, fill: '#E68FA3', size: 15 },
  { id: 'cp5', left: '91%', delay: 1.1, duration: 9.4, fill: '#F4B8C5', size: 12 },
];

const CANVAS_SPARKLES = [
  { id: 'cs1', left: '12%', top: '16%', delay: 0, duration: 3.4, size: 13 },
  { id: 'cs2', left: '86%', top: '18%', delay: 0.8, duration: 3.9, size: 14 },
  { id: 'cs3', left: '16%', top: '76%', delay: 1.6, duration: 3.5, size: 11 },
  { id: 'cs4', left: '82%', top: '74%', delay: 0.4, duration: 4.1, size: 13 },
  { id: 'cs5', left: '50%', top: '10%', delay: 1.8, duration: 3.7, size: 11 },
  { id: 'cs6', left: '90%', top: '48%', delay: 1.1, duration: 3.8, size: 10 },
];

export function DirectLetterCanvas({
  data,
  typewriterReplaySeed,
  onChange,
  onReplayTypewriter,
}: DirectLetterCanvasProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [isPlayingTypewriter, setIsPlayingTypewriter] = useState(false);
  const [visibleChars, setVisibleChars] = useState(data.message.length);

  const inkHex =
    INK_COLORS.find((color) => color.id === data.inkColor)?.hex ?? '#2C2627';
  const isDarkPaper = data.paperStyle === 'midnight';
  const isTorn = data.paperStyle === 'torn-vintage';
  const fontClass = FONT_CLASS[data.font];
  const sizes = SIZE_CLASSES[data.textSize];

  const sealTone =
    data.paperStyle === 'midnight'
      ? 'gold'
      : data.paperStyle === 'watercolor-wash'
        ? 'teal'
        : 'rose';

  // Auto-grow textarea height smoothly to match content without clunky inner scrollbars
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(168, el.scrollHeight)}px`;
  }, [data.message, data.font, data.textSize, isPlayingTypewriter]);

  // Run typewriter animation only when explicitly triggered via Replay or toggling Typewriter ON
  useEffect(() => {
    if (typewriterReplaySeed === 0 || !data.typewriter || prefersReducedMotion) {
      setIsPlayingTypewriter(false);
      setVisibleChars(data.message.length);
      return;
    }

    const total = data.message.length;
    if (total === 0) {
      setIsPlayingTypewriter(false);
      return;
    }

    setIsPlayingTypewriter(true);
    setVisibleChars(0);

    const intervalMs = total > 240 ? 16 : 26;
    const timer = window.setInterval(() => {
      setVisibleChars((prev) => {
        if (prev >= total) {
          window.clearInterval(timer);
          setIsPlayingTypewriter(false);
          return total;
        }
        return prev + 1;
      });
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [typewriterReplaySeed, data.typewriter, prefersReducedMotion]);

  const stopTypewriterAndFocus = () => {
    setIsPlayingTypewriter(false);
    setVisibleChars(data.message.length);
    window.requestAnimationFrame(() => {
      textareaRef.current?.focus();
    });
  };

  return (
    <div
      className="relative flex w-full flex-1 flex-col items-center justify-center px-3 py-6 sm:px-6 sm:py-10"
      data-testid="direct-letter-canvas"
    >
      {/* Ambient Animated Background inside the Studio Canvas */}
      {data.background === 'petals' && (
        <div
          className="pointer-events-none absolute inset-0 overflow-hidden"
          aria-hidden="true"
        >
          {CANVAS_PETALS.map((petal) => (
            <motion.div
              key={petal.id}
              className="absolute -top-6"
              style={{ left: petal.left }}
              initial={{ y: -20, opacity: 0, rotate: -14 }}
              animate={
                prefersReducedMotion
                  ? { y: 48, opacity: 0.4, rotate: 0 }
                  : {
                      y: ['-5%', '112%'],
                      x: [0, 18, -14, 8],
                      rotate: [-16, 22, -8],
                      opacity: [0, 0.68, 0.6, 0],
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
              <svg width={petal.size} height={petal.size + 4} viewBox="0 0 20 24" fill="none">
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
          {CANVAS_SPARKLES.map((sparkle) => (
            <motion.div
              key={sparkle.id}
              className="absolute"
              style={{ left: sparkle.left, top: sparkle.top }}
              animate={
                prefersReducedMotion
                  ? { opacity: 0.55, scale: 1 }
                  : {
                      opacity: [0.15, 0.88, 0.15],
                      scale: [0.75, 1.15, 0.75],
                      rotate: [0, 16, 0],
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
              <svg width={sparkle.size} height={sparkle.size} viewBox="0 0 16 16" fill="none">
                <path
                  d="M8 0L9.7 6.3L16 8L9.7 9.7L8 16L6.3 9.7L0 8L6.3 6.3L8 0Z"
                  fill={isDarkPaper ? '#E8C987' : '#C99B53'}
                />
              </svg>
            </motion.div>
          ))}
        </div>
      )}

      {/* Centered Styled Letter Paper Card (Direct Click-to-Type Editing) */}
      <div className="relative z-10 w-full max-w-2xl">
        <div className="mb-3 flex items-center justify-between gap-3 px-1">
          <p className="text-xs font-medium text-ink-subtle">
            Click anywhere on the stationery to write directly
          </p>

          {data.typewriter && (
            <button
              type="button"
              onClick={onReplayTypewriter}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-hairline bg-ivory px-3 py-1 text-xs font-semibold text-ink shadow-xs transition-colors hover:border-gold/80 hover:bg-parchment whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5 text-teal" aria-hidden="true" />
              <span>Replay Typewriter</span>
            </button>
          )}
        </div>

        <div className={isTorn ? 'paper-torn-vintage-wrap' : ''}>
          <div
            data-testid="live-letter-paper"
            data-paper-style={data.paperStyle}
            data-letter-font={data.font}
            data-letter-background={data.background}
            style={{ color: inkHex }}
            className={`relative min-h-[400px] px-6 py-9 transition-all duration-200 sm:min-h-[450px] sm:px-12 sm:py-12 ${
              PAPER_CLASS[data.paperStyle]
            }`}
          >
            {/* Top stationery mark + tiny wax seal */}
            <div className="mb-6 flex items-center justify-between gap-3">
              <span
                className="text-xs font-medium tracking-wide opacity-60"
                style={{ color: inkHex }}
              >
                Dearly Made Stationery
              </span>
              <WaxSealOrnament tone={sealTone} size="sm" />
            </div>

            {/* Direct Editable Recipient Greeting */}
            <input
              type="text"
              aria-label="Recipient greeting"
              value={data.recipientName}
              onChange={(e) => onChange({ recipientName: e.target.value })}
              placeholder="My Dearest,"
              style={{ color: inkHex }}
              className={`w-full rounded-lg bg-transparent px-1.5 py-1 font-semibold transition-colors placeholder:opacity-45 hover:bg-current/[0.04] focus:bg-current/[0.05] focus:outline-none ${fontClass} ${sizes.greeting}`}
            />

            {/* Direct Editable Letter Body (or live typewriter playback) */}
            <div className="mt-4">
              {isPlayingTypewriter ? (
                <button
                  type="button"
                  onClick={stopTypewriterAndFocus}
                  aria-label="Stop typewriter playback and edit letter message"
                  style={{ color: inkHex }}
                  className={`block min-h-[168px] w-full cursor-text rounded-lg px-1.5 py-1 text-left whitespace-pre-wrap ${fontClass} ${sizes.body}`}
                >
                  {data.message.slice(0, visibleChars)}
                  <span
                    className="ml-0.5 inline-block h-[1em] w-[2px] animate-pulse align-middle"
                    style={{ backgroundColor: inkHex }}
                    aria-hidden="true"
                  />
                </button>
              ) : (
                <textarea
                  ref={textareaRef}
                  aria-label="Letter message"
                  value={data.message}
                  onChange={(e) => onChange({ message: e.target.value })}
                  placeholder="Write your heartfelt note right onto the paper..."
                  rows={6}
                  style={{ color: inkHex }}
                  className={`min-h-[168px] w-full resize-none rounded-lg bg-transparent px-1.5 py-1 transition-colors placeholder:opacity-45 hover:bg-current/[0.04] focus:bg-current/[0.05] focus:outline-none ${fontClass} ${sizes.body}`}
                />
              )}
            </div>

            {/* Direct Editable Signature */}
            <div
              className="mt-7 border-t pt-4"
              style={{
                borderColor: isDarkPaper
                  ? 'rgba(201, 155, 83, 0.32)'
                  : 'rgba(44, 38, 39, 0.14)',
              }}
            >
              <input
                type="text"
                aria-label="Letter signature"
                value={data.signature}
                onChange={(e) => onChange({ signature: e.target.value })}
                placeholder="With love, ..."
                style={{ color: inkHex }}
                className={`w-full rounded-lg bg-transparent px-1.5 py-1 font-hand font-semibold transition-colors placeholder:opacity-45 hover:bg-current/[0.04] focus:bg-current/[0.05] focus:outline-none ${sizes.signature}`}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
