import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Highlighter, MailOpen, RotateCcw, Sparkles } from 'lucide-react';
import {
  INK_COLORS,
  resolveLetterMode,
  type LetterChapterData,
  type LetterFontId,
  type OpeningQuoteConfig,
  type PaperStyleId,
  type TextSizeId,
} from '../../utils/giftProject';
import { normalizeOpenWhenData } from '../../utils/openWhen';
import { WaxSealOrnament } from '../BrandMark';
import { OpenWhenStudioCanvas } from '../openWhen/OpenWhenStudioCanvas';
import { PastelHighlighterQuoteCard } from '../stationery/PastelHighlighterQuoteCard';
import { AdvancedOptionsAccordion } from './AdvancedOptionsAccordion';

interface DirectLetterCanvasProps {
  data: LetterChapterData;
  typewriterReplaySeed: number;
  onChange: (patch: Partial<LetterChapterData>) => void;
  onReplayTypewriter: () => void;
  openingQuote?: OpeningQuoteConfig;
  onChangeOpeningQuote?: (patch: Partial<OpeningQuoteConfig>) => void;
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
  openingQuote,
  onChangeOpeningQuote,
}: DirectLetterCanvasProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const quoteInputRef = useRef<HTMLTextAreaElement | null>(null);
  const [isPlayingTypewriter, setIsPlayingTypewriter] = useState(false);
  const [visibleChars, setVisibleChars] = useState(data.message.length);

  const letterMode = resolveLetterMode(data);
  const isOpenWhenMode = letterMode === 'open_when';
  const isRuledTypewriter = letterMode === 'typewriter';
  const isTypewriterEnabled =
    !isOpenWhenMode && (isRuledTypewriter || Boolean(data.typewriter));
  const inkHex = isRuledTypewriter
    ? '#2C2627'
    : INK_COLORS.find((color) => color.id === data.inkColor)?.hex ?? '#2C2627';
  const isDarkPaper = !isRuledTypewriter && data.paperStyle === 'midnight';
  const isTorn = !isRuledTypewriter && data.paperStyle === 'torn-vintage';
  const fontClass = FONT_CLASS[data.font];
  const sizes = SIZE_CLASSES[data.textSize];

  const sealTone =
    isDarkPaper
      ? 'gold'
      : data.paperStyle === 'watercolor-wash' && !isRuledTypewriter
        ? 'teal'
        : 'rose';

  // Auto-grow textarea height smoothly to match content without clunky inner scrollbars
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(168, el.scrollHeight)}px`;
  }, [data.message, data.font, data.textSize, isPlayingTypewriter, isRuledTypewriter]);

  // Run typewriter animation only when explicitly triggered via Replay or toggling Typewriter ON
  useEffect(() => {
    if (typewriterReplaySeed === 0 || !isTypewriterEnabled || prefersReducedMotion) {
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
  }, [typewriterReplaySeed, isTypewriterEnabled, prefersReducedMotion]);

  const stopTypewriterAndFocus = () => {
    setIsPlayingTypewriter(false);
    setVisibleChars(data.message.length);
    window.requestAnimationFrame(() => {
      textareaRef.current?.focus();
    });
  };

  const handleInsertHighlightSyntax = () => {
    if (!openingQuote || !onChangeOpeningQuote) return;
    const el = quoteInputRef.current;
    const current = openingQuote.text;
    if (el && typeof el.selectionStart === 'number' && typeof el.selectionEnd === 'number') {
      const start = el.selectionStart;
      const end = el.selectionEnd;
      if (end > start) {
        const selected = current.slice(start, end);
        const next = `${current.slice(0, start)}==${selected}==${current.slice(end)}`;
        onChangeOpeningQuote({ text: next });
        return;
      }
    }
    const separator = current.trim().length > 0 && !current.endsWith(' ') ? ' ' : '';
    onChangeOpeningQuote({ text: `${current}${separator}==favorite moment==` });
  };

  const ruledPaperStyle = isRuledTypewriter
    ? {
        color: '#2C2627',
        backgroundColor: '#FCF8EE',
        backgroundImage:
          'repeating-linear-gradient(to bottom, transparent 0px, transparent 31px, rgba(169, 193, 211, 0.42) 31px, rgba(169, 193, 211, 0.42) 32px)',
        backgroundPosition: '0 24px',
        boxShadow:
          '0 18px 36px -18px rgba(44, 38, 39, 0.25), inset 0 0 0 1px rgba(216, 195, 158, 0.55)',
      }
    : { color: inkHex };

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

      {/* Centered Styled Letter Paper Card or Embedded Open When Envelope Library */}
      <div className={`relative z-10 w-full ${isOpenWhenMode ? 'max-w-5xl' : 'max-w-2xl'}`}>
        {/* Letter Mode Switcher: Classic Letter | Typewriter on Ruled Paper | Open When... Envelopes */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5 px-1">
          <div
            role="radiogroup"
            aria-label="Letter mode"
            className="inline-flex flex-wrap gap-1 rounded-xl border border-[#D8C39E]/75 bg-[#FAF7F0] p-1 shadow-xs"
          >
            <button
              type="button"
              role="radio"
              aria-checked={letterMode === 'classic'}
              data-testid="letter-mode-static"
              onClick={() =>
                onChange({ letterMode: 'classic', ruledPaperTypewriter: false })
              }
              className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                letterMode === 'classic'
                  ? 'bg-[#2C3B31] text-[#FAF7F0] shadow-xs'
                  : 'text-[#5C534E] hover:text-[#2C2627]'
              }`}
            >
              Classic Letter
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={letterMode === 'typewriter'}
              data-testid="letter-mode-ruled-typewriter"
              onClick={() => {
                onChange({
                  letterMode: 'typewriter',
                  ruledPaperTypewriter: true,
                  typewriter: true,
                });
                onReplayTypewriter();
              }}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                letterMode === 'typewriter'
                  ? 'bg-[#2C3B31] text-[#FAF7F0] shadow-xs'
                  : 'text-[#5C534E] hover:text-[#2C2627]'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Typewriter on Ruled Paper</span>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={letterMode === 'open_when'}
              data-testid="letter-mode-open-when"
              onClick={() =>
                onChange({
                  letterMode: 'open_when',
                  ruledPaperTypewriter: false,
                  openWhen: normalizeOpenWhenData(data.openWhen),
                })
              }
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                letterMode === 'open_when'
                  ? 'bg-[#2C3B31] text-[#FAF7F0] shadow-xs'
                  : 'text-[#5C534E] hover:text-[#2C2627]'
              }`}
            >
              <MailOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Open When… Envelopes</span>
            </button>
          </div>

          {isTypewriterEnabled && (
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

        {isOpenWhenMode ? (
          <OpenWhenStudioCanvas
            embedded
            data={normalizeOpenWhenData(data.openWhen)}
            onChange={(updater) =>
              onChange({
                letterMode: 'open_when',
                openWhen: normalizeOpenWhenData(
                  updater(normalizeOpenWhenData(data.openWhen))
                ),
              })
            }
          />
        ) : (
          <>
        <div className={isTorn ? 'paper-torn-vintage-wrap' : ''}>
          <div
            data-testid="live-letter-paper"
            data-paper-style={isRuledTypewriter ? 'ruled-notebook' : data.paperStyle}
            data-letter-font={data.font}
            data-letter-background={data.background}
            style={ruledPaperStyle}
            className={`relative min-h-[400px] transition-all duration-200 sm:min-h-[450px] ${
              isRuledTypewriter
                ? 'rounded-2xl py-9 pl-14 pr-6 sm:py-12 sm:pl-16 sm:pr-10'
                : `px-6 py-9 sm:px-12 sm:py-12 ${PAPER_CLASS[data.paperStyle]}`
            }`}
          >
            {/* Crimson-rose vertical margin line on Ruled Paper */}
            {isRuledTypewriter && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-9 w-[1.5px] sm:left-11"
                style={{ backgroundColor: 'rgba(198, 108, 122, 0.42)' }}
              />
            )}

            {/* Top stationery mark + tiny wax seal */}
            <div className="mb-6 flex items-center justify-between gap-3">
              <span
                className="text-xs font-medium tracking-wide opacity-60"
                style={{ color: inkHex }}
              >
                {isRuledTypewriter
                  ? 'Ruled Notebook · Progressive Typewriter'
                  : 'Dearly Made Stationery'}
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
              style={{
                color: inkHex,
                ...(isRuledTypewriter ? { lineHeight: '32px' } : {}),
              }}
              className={`w-full rounded-lg bg-transparent px-1.5 py-1 font-semibold transition-colors placeholder:opacity-45 hover:bg-current/[0.04] focus:bg-current/[0.05] focus:outline-none ${fontClass} ${sizes.greeting}`}
            />

            {/* Direct Editable Letter Body (or live typewriter playback) */}
            <div className="mt-4">
              {isPlayingTypewriter ? (
                <button
                  type="button"
                  onClick={stopTypewriterAndFocus}
                  aria-label="Stop typewriter playback and edit letter message"
                  style={{
                    color: inkHex,
                    ...(isRuledTypewriter ? { lineHeight: '32px' } : {}),
                  }}
                  className={`block min-h-[168px] w-full cursor-text rounded-lg px-1.5 py-1 text-left whitespace-pre-wrap ${fontClass} ${
                    isRuledTypewriter ? 'text-base sm:text-lg' : sizes.body
                  }`}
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
                  style={{
                    color: inkHex,
                    ...(isRuledTypewriter ? { lineHeight: '32px' } : {}),
                  }}
                  className={`min-h-[168px] w-full resize-none rounded-lg bg-transparent px-1.5 py-1 transition-colors placeholder:opacity-45 hover:bg-current/[0.04] focus:bg-current/[0.05] focus:outline-none ${fontClass} ${
                    isRuledTypewriter ? 'text-base sm:text-lg' : sizes.body
                  }`}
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

        {/* Optional Opening Pastel Highlighter Quote Card tucked inside Advanced options */}
        {openingQuote && onChangeOpeningQuote && (
          <div className="mt-6">
            <AdvancedOptionsAccordion
              testId="letter-canvas-advanced-options"
              label="Advanced options"
              summary={
                openingQuote.enabled
                  ? 'Highlighter quote on'
                  : 'Opening highlighter quote'
              }
              defaultOpen={openingQuote.enabled}
            >
              <div data-testid="opening-quote-editor">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Highlighter className="h-4 w-4 text-[#7D6644]" aria-hidden="true" />
                    <div>
                      <h3 className="font-serif text-base font-semibold text-[#2C2627]">
                        Opening Pastel Highlighter Quote
                      </h3>
                      <p className="text-xs text-[#6E625B]">
                        Wrap words in <code className="rounded bg-[#EFE8DA] px-1 py-0.5 text-[11px]">==word==</code> for pastel marker strokes.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={openingQuote.enabled}
                    data-testid="toggle-opening-quote"
                    onClick={() => onChangeOpeningQuote({ enabled: !openingQuote.enabled })}
                    className={`min-h-[34px] rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                      openingQuote.enabled
                        ? 'border-[#2C3B31] bg-[#2C3B31] text-[#FAF7F0]'
                        : 'border-[#D8C39E] bg-white text-[#5C534E] hover:border-[#2C3B31]/50'
                    }`}
                  >
                    {openingQuote.enabled ? 'Enabled' : 'Add Quote Card'}
                  </button>
                </div>

                {openingQuote.enabled && (
                  <div className="mt-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label
                        htmlFor="opening-quote-textarea"
                        className="text-xs font-semibold text-[#5C534E]"
                      >
                        Opening Quote Text
                      </label>
                      <button
                        type="button"
                        onClick={handleInsertHighlightSyntax}
                        className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-[#D8C39E] bg-[#F4EEE2] px-2.5 text-[11px] font-semibold text-[#2C2627] transition-colors hover:bg-[#EAE0CE]"
                      >
                        <Highlighter className="h-3 w-3 text-[#8E6C3B]" aria-hidden="true" />
                        <span>Wrap / Insert ==highlight==</span>
                      </button>
                    </div>

                    <textarea
                      id="opening-quote-textarea"
                      ref={quoteInputRef}
                      rows={2}
                      value={openingQuote.text}
                      onChange={(e) => onChangeOpeningQuote({ text: e.target.value })}
                      placeholder="You are my favorite ==smile==, my ==peace==, and my ==home==."
                      className="w-full rounded-xl border border-[#D8C39E]/80 bg-white px-3.5 py-2.5 text-sm text-[#2C2627] placeholder:text-[#9A8F86] focus:border-[#2C3B31] focus:outline-none"
                    />

                    <div className="pt-1">
                      <PastelHighlighterQuoteCard text={openingQuote.text} compact />
                    </div>
                  </div>
                )}
              </div>
            </AdvancedOptionsAccordion>
          </div>
        )}
          </>
        )}
      </div>
    </div>
  );
}

