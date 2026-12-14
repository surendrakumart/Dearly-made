import { useState } from 'react';
import { motion, useAnimationControls, useReducedMotion } from 'framer-motion';
import { Heart, Mail } from 'lucide-react';
import { DEFAULT_YES_NO_GATE } from '../../utils/giftProject';

interface PlayfulYesNoGateProps {
  teaserTitle: string;
  question: string;
  noReaction: string;
  onAccept: () => void;
}

export const NO_CLICK_VIBRATION_PATTERN = [90, 40, 90, 40, 140];

export function PlayfulYesNoGate({
  teaserTitle,
  question,
  noReaction,
  onAccept,
}: PlayfulYesNoGateProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [noClicks, setNoClicks] = useState(0);
  const cardControls = useAnimationControls();

  const displayQuestion = question.trim() || DEFAULT_YES_NO_GATE.question;
  const displayNoReaction = noReaction.trim() || DEFAULT_YES_NO_GATE.noReaction;

  const handleNoClick = () => {
    setNoClicks((c) => c + 1);

    // Playful haptic vibration on supported devices (safe no-op elsewhere)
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

    // Crisp horizontal shake/wobble on the popup card
    if (!prefersReducedMotion) {
      void cardControls.start({
        x: [0, -11, 11, -8, 8, -4, 4, 0],
        rotate: [0, -1.2, 1.2, -0.8, 0.8, 0],
        transition: { duration: 0.42, ease: 'easeInOut' },
      });
    }
  };

  return (
    <motion.div
      data-testid="playful-yesno-gate"
      data-shake-count={noClicks}
      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
      transition={{
        duration: prefersReducedMotion ? 0 : 0.32,
        ease: [0.16, 1, 0.3, 1],
      }}
      className="w-full max-w-md"
    >
      <motion.div
        data-testid="playful-yesno-card"
        animate={cardControls}
        className="card-paper relative w-full overflow-hidden rounded-3xl border border-hairline px-6 py-8 text-center shadow-[var(--shadow-card)] sm:px-8 sm:py-10"
      >
        {/* Subtle top ribbon hairline */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-gold/30 via-rose/75 to-gold/30"
          aria-hidden="true"
        />

        {/* Subtle animated heart + envelope emblem */}
        <motion.div
          className="relative mx-auto inline-flex h-16 w-16 items-center justify-center rounded-full border border-rose/35 bg-rose-soft/75 text-rose-deep"
          animate={
            prefersReducedMotion
              ? { scale: 1 }
              : { scale: [1, 1.07, 1], rotate: [0, -2, 2, 0] }
          }
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { duration: 2.8, repeat: Infinity, ease: 'easeInOut' }
          }
          aria-hidden="true"
        >
          <Mail className="h-7 w-7 text-rose-deep" />
          <Heart className="absolute -right-0.5 -top-0.5 h-5 w-5 fill-rose text-rose-deep" />
        </motion.div>

        <p className="mt-4 font-hand text-xl font-medium text-rose-deep">
          {teaserTitle}
        </p>

        <h2
          data-testid="yesno-gate-question"
          className="mt-1.5 font-serif text-2xl font-semibold leading-snug text-ink sm:text-[1.85rem]"
        >
          {displayQuestion}
        </h2>

        {/* Cheeky "No" response area */}
        <div className="mt-3 min-h-[26px]" aria-live="polite">
          {noClicks > 0 && (
            <motion.p
              key={noClicks}
              data-testid="yesno-no-reaction"
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 4 }}
              animate={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { opacity: 1, y: 0, x: [0, -6, 6, -4, 4, 0] }
              }
              transition={{ duration: prefersReducedMotion ? 0 : 0.36 }}
              className="text-sm font-medium text-rose-deep"
            >
              {displayNoReaction}
            </motion.p>
          )}
        </div>

        {/* Action buttons */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            data-testid="yesno-yes-btn"
            onClick={onAccept}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-teal px-7 py-2.5 text-sm font-semibold text-ivory shadow-sm transition-all hover:bg-teal-dark active:scale-[0.98]"
          >
            <span>Yes, show me!</span>
          </button>

          <motion.button
            type="button"
            data-testid="yesno-no-btn"
            onClick={handleNoClick}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
            className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-hairline bg-ivory px-6 py-2.5 text-sm font-semibold text-ink-muted transition-colors hover:border-rose/70 hover:text-ink"
          >
            No
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
}
