import { useEffect, useRef, useState } from 'react';
import { motion, useAnimationControls, useReducedMotion } from 'framer-motion';
import { ArrowRight, RotateCcw } from 'lucide-react';
import {
  DEFAULT_YES_NO_GATE,
  type PopupMascotKind,
} from '../../utils/giftProject';
import {
  CuteKeepsakeMascot,
  type MascotExpression,
} from './CuteKeepsakeMascot';

interface PlayfulYesNoGateProps {
  teaserTitle: string;
  question: string;
  noReaction: string;
  mascot?: PopupMascotKind;
  customGifUrl?: string;
  isDarkSurface?: boolean;
  onAccept: () => void;
}

export const NO_CLICK_VIBRATION_PATTERN = [90, 40, 90, 40, 140];
export const EXCITED_BEAT_MS = 900;

const PLEADING_LINES_FALLBACK = [
  'Pretty please? Just one tiny peek inside!',
  "My little paws are tired from wrapping this… won't you open it?",
];

export function PlayfulYesNoGate({
  teaserTitle,
  question,
  noReaction,
  mascot = 'bear',
  customGifUrl,
  isDarkSurface = false,
  onAccept,
}: PlayfulYesNoGateProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [phase, setPhase] = useState<'ask' | 'no_plea' | 'excited'>('ask');
  const [noClicks, setNoClicks] = useState(0);
  const cardControls = useAnimationControls();
  const acceptTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (acceptTimerRef.current !== null) {
        window.clearTimeout(acceptTimerRef.current);
      }
    };
  }, []);

  const displayQuestion = question.trim() || DEFAULT_YES_NO_GATE.question;
  const firstNoLine = noReaction.trim() || DEFAULT_YES_NO_GATE.noReaction;
  const pleadingCycle = [firstNoLine, ...PLEADING_LINES_FALLBACK];
  const currentPleaMessage =
    pleadingCycle[Math.max(0, noClicks - 1) % pleadingCycle.length];

  const mascotExpression: MascotExpression =
    phase === 'excited'
      ? 'excited'
      : phase === 'no_plea'
        ? 'pleading'
        : 'ask';

  const triggerHapticAndShake = () => {
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.vibrate === 'function'
    ) {
      try {
        navigator.vibrate(NO_CLICK_VIBRATION_PATTERN);
      } catch {
        // Ignore blocked or unsupported vibration calls
      }
    }

    if (!prefersReducedMotion) {
      void cardControls.start({
        x: [0, -12, 12, -9, 9, -4, 4, 0],
        rotate: [0, -1.4, 1.4, -0.9, 0.9, 0],
        transition: { duration: 0.44, ease: 'easeInOut' },
      });
    }
  };

  const handleNoClick = () => {
    if (phase === 'excited') return;
    setNoClicks((c) => c + 1);
    setPhase('no_plea');
    triggerHapticAndShake();
  };

  const handleYesClick = () => {
    if (phase === 'excited') return;
    setPhase('excited');
    const delay = prefersReducedMotion ? 220 : EXCITED_BEAT_MS;
    acceptTimerRef.current = window.setTimeout(() => {
      onAccept();
    }, delay);
  };

  return (
    <motion.div
      data-testid="playful-yesno-gate"
      data-popup-phase={phase}
      data-shake-count={noClicks}
      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 14, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
      transition={{
        duration: prefersReducedMotion ? 0 : 0.34,
        ease: [0.16, 1, 0.3, 1],
      }}
      className="w-full max-w-md"
    >
      <motion.div
        data-testid="playful-yesno-card"
        animate={cardControls}
        className={`relative w-full overflow-hidden rounded-3xl border px-6 py-8 text-center sm:px-8 sm:py-9 ${
          isDarkSurface
            ? 'border-[#D8C39E]/45 bg-[#FAF7F0] text-[#233329] shadow-[0_28px_64px_rgba(0,0,0,0.42)]'
            : 'card-paper border-[#D8C39E] text-[#233329] shadow-[var(--shadow-card)]'
        }`}
      >
        {/* Subtle top antique-gold & rose ribbon hairline */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#D8C39E]/40 via-[#C57D89]/80 to-[#D8C39E]/40"
          aria-hidden="true"
        />

        {/* Cute Expressive Animated Character (or Creator Custom GIF) */}
        <CuteKeepsakeMascot
          mascot={mascot}
          expression={mascotExpression}
          customGifUrl={customGifUrl}
        />

        {phase === 'ask' && (
          <div data-testid="yesno-ask-view" className="mt-3">
            <p className="font-hand text-xl font-medium text-[#9A4E5E]">
              {teaserTitle}
            </p>
            <h2
              data-testid="yesno-gate-question"
              className="mt-1.5 font-serif text-2xl font-semibold leading-snug text-[#233329] text-balance sm:text-[1.85rem]"
            >
              {displayQuestion}
            </h2>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                data-testid="yesno-yes-btn"
                onClick={handleYesClick}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#233329] px-7 py-2.5 text-sm font-semibold text-[#FAF7F0] shadow-sm transition-all hover:bg-[#19271F] active:scale-[0.98] whitespace-nowrap"
              >
                <span>Yes, open it</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <motion.button
                type="button"
                data-testid="yesno-no-btn"
                onClick={handleNoClick}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
                className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-[#D8C39E] bg-[#FAF7F0] px-6 py-2.5 text-sm font-semibold text-[#5A675F] transition-colors hover:border-[#C57D89] hover:text-[#233329] whitespace-nowrap"
              >
                No
              </motion.button>
            </div>
          </div>
        )}

        {phase === 'no_plea' && (
          <motion.div
            key={`plea-${noClicks}`}
            data-testid="yesno-no-screen"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.25 }}
            className="mt-3"
          >
            <p className="font-hand text-xl font-medium text-[#9A4E5E]">
              Oh no, don&rsquo;t leave it wrapped!
            </p>
            <h2
              data-testid="yesno-no-reaction"
              className="mt-1.5 font-serif text-2xl font-semibold leading-snug text-[#233329] text-balance sm:text-[1.75rem]"
            >
              {currentPleaMessage}
            </h2>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                data-testid="yesno-okay-fine-btn"
                onClick={handleYesClick}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#233329] px-7 py-2.5 text-sm font-semibold text-[#FAF7F0] shadow-sm transition-all hover:bg-[#19271F] active:scale-[0.98] whitespace-nowrap"
              >
                <span>Okay, fine</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                data-testid="yesno-try-again-btn"
                onClick={() => setPhase('ask')}
                className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-full border border-[#D8C39E] bg-[#FAF7F0] px-5 py-2.5 text-sm font-semibold text-[#233329] transition-colors hover:border-[#233329]/55 hover:bg-[#F3EDE0] whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Try Again</span>
              </button>
            </div>

            <button
              type="button"
              data-testid="yesno-still-no-btn"
              onClick={handleNoClick}
              className="mt-3 inline-flex min-h-[36px] items-center justify-center px-3 text-xs font-medium text-[#6B766F] underline decoration-[#D8C39E] underline-offset-4 transition-colors hover:text-[#9A4E5E]"
            >
              Still no
            </button>
          </motion.div>
        )}

        {phase === 'excited' && (
          <motion.div
            data-testid="yesno-excited-view"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.24 }}
            className="mt-3 pb-2"
          >
            <p className="font-hand text-2xl font-medium text-[#9A4E5E]">
              Yay!
            </p>
            <h2 className="mt-1 font-serif text-2xl font-semibold text-[#233329] sm:text-[1.8rem]">
              Opening your keepsake...
            </h2>
          </motion.div>
        )}
      </motion.div>
    </motion.div>
  );
}
