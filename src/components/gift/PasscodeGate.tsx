import { useCallback, useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Delete, Heart, Unlock } from 'lucide-react';
import type { PasscodeLength } from '../../utils/giftProject';

interface PasscodeGateProps {
  teaserTitle: string;
  expectedCode: string;
  codeLength: PasscodeLength;
  hint?: string;
  showSkipHelper?: boolean;
  onUnlocked: () => void;
}

const KEYPAD_DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

export function PasscodeGate({
  teaserTitle,
  expectedCode,
  codeLength,
  hint,
  showSkipHelper = false,
  onUnlocked,
}: PasscodeGateProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [entered, setEntered] = useState('');
  const [status, setStatus] = useState<'idle' | 'wrong' | 'unlocking'>('idle');
  const [shakeCount, setShakeCount] = useState(0);

  const normalizedExpected = expectedCode.replace(/\D/g, '');
  const targetLen =
    normalizedExpected.length === 4 || normalizedExpected.length === 6
      ? (normalizedExpected.length as PasscodeLength)
      : codeLength;

  const verifyCode = useCallback(
    (candidate: string) => {
      if (candidate === normalizedExpected) {
        setStatus('unlocking');
        const delay = prefersReducedMotion ? 120 : 520;
        window.setTimeout(() => {
          onUnlocked();
        }, delay);
      } else {
        setStatus('wrong');
        setShakeCount((c) => c + 1);
        window.setTimeout(() => {
          setEntered('');
        }, 420);
      }
    },
    [normalizedExpected, onUnlocked, prefersReducedMotion]
  );

  const handleDigit = useCallback(
    (digit: string) => {
      if (status === 'unlocking') return;
      setStatus('idle');
      setEntered((prev) => {
        if (prev.length >= targetLen) return prev;
        const next = prev + digit;
        if (next.length === targetLen) {
          window.setTimeout(() => verifyCode(next), 90);
        }
        return next;
      });
    },
    [status, targetLen, verifyCode]
  );

  const handleBackspace = useCallback(() => {
    if (status === 'unlocking') return;
    setStatus('idle');
    setEntered((prev) => prev.slice(0, -1));
  }, [status]);

  const handleClear = useCallback(() => {
    if (status === 'unlocking') return;
    setStatus('idle');
    setEntered('');
  }, [status]);

  // Support physical keyboard entry for desktop recipients
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (/^[0-9]$/.test(event.key)) {
        event.preventDefault();
        handleDigit(event.key);
      } else if (event.key === 'Backspace') {
        event.preventDefault();
        handleBackspace();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleDigit, handleBackspace]);

  return (
    <motion.div
      data-testid="passcode-gate"
      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
      animate={
        status === 'unlocking'
          ? { opacity: 0, scale: prefersReducedMotion ? 1 : 0.96 }
          : { opacity: 1, y: 0, scale: 1 }
      }
      transition={{ duration: prefersReducedMotion ? 0.1 : 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="card-paper relative w-full max-w-sm overflow-hidden rounded-3xl border border-hairline px-6 py-8 text-center shadow-[var(--shadow-card)] sm:px-8 sm:py-9"
    >
      {/* Delicate gold/rose top ribbon hairline */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-gold/30 via-rose/75 to-gold/30"
        aria-hidden="true"
      />

      {/* Pulsing pink heart emblem */}
      <motion.div
        className={`mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full border transition-colors ${
          status === 'unlocking'
            ? 'border-teal/40 bg-teal-soft text-teal'
            : 'border-rose/40 bg-rose-soft text-rose'
        }`}
        animate={
          prefersReducedMotion || status === 'unlocking'
            ? { scale: 1 }
            : { scale: [1, 1.09, 1] }
        }
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : { duration: 2.1, repeat: Infinity, ease: 'easeInOut' }
        }
        aria-hidden="true"
      >
        {status === 'unlocking' ? (
          <Unlock className="h-6 w-6" />
        ) : (
          <Heart className="h-6 w-6 fill-rose text-rose" />
        )}
      </motion.div>

      <p className="mt-4 font-hand text-2xl font-medium text-rose-deep">
        A secret note awaits
      </p>
      <h2 className="mt-1 font-serif text-2xl font-semibold tracking-tight text-ink sm:text-[1.75rem]">
        {teaserTitle}
      </h2>

      {hint?.trim() && (
        <p className="mt-2 text-sm text-ink-muted">
          Hint: <span className="font-medium text-ink">{hint.trim()}</span>
        </p>
      )}

      {/* Dot indicators with gentle shake on wrong code */}
      <motion.div
        key={shakeCount}
        className="mt-6 flex items-center justify-center gap-3.5"
        role="status"
        aria-label={`${entered.length} of ${targetLen} digits entered`}
        animate={
          status === 'wrong' && !prefersReducedMotion
            ? { x: [0, -10, 10, -7, 7, -3, 3, 0] }
            : { x: 0 }
        }
        transition={{ duration: 0.4 }}
      >
        {Array.from({ length: targetLen }).map((_, idx) => {
          const filled = idx < entered.length;
          return (
            <span
              key={idx}
              data-testid={`passcode-dot-${idx}`}
              data-filled={filled ? 'true' : 'false'}
              className={`h-3.5 w-3.5 rounded-full border transition-all duration-150 ${
                status === 'unlocking'
                  ? 'scale-110 border-teal bg-teal'
                  : status === 'wrong'
                    ? 'border-crimson bg-crimson/70'
                    : filled
                      ? 'scale-110 border-rose-deep bg-rose'
                      : 'border-gold/65 bg-parchment'
              }`}
            />
          );
        })}
      </motion.div>

      {/* Feedback line */}
      <div className="mt-3 min-h-[20px]" aria-live="polite">
        {status === 'wrong' && (
          <p className="text-xs font-medium text-crimson" role="alert">
            Not quite right &mdash; try again.
          </p>
        )}
        {status === 'unlocking' && (
          <p className="text-xs font-medium text-teal">
            Unlocked with love...
          </p>
        )}
      </div>

      {/* Minimal Stationery Numeric Keypad */}
      <div
        className="mx-auto mt-4 grid max-w-[264px] grid-cols-3 gap-2.5"
        role="group"
        aria-label="Passcode numeric keypad"
      >
        {KEYPAD_DIGITS.map((digit) => (
          <button
            key={digit}
            type="button"
            onClick={() => handleDigit(digit)}
            className="flex min-h-[52px] items-center justify-center rounded-2xl border border-hairline bg-ivory font-serif text-2xl font-semibold text-ink shadow-2xs transition-all duration-150 hover:border-gold/80 hover:bg-parchment active:scale-95 tabular-nums"
          >
            {digit}
          </button>
        ))}

        <button
          type="button"
          onClick={handleClear}
          className="flex min-h-[52px] items-center justify-center rounded-2xl border border-hairline/70 bg-parchment/70 text-xs font-semibold text-ink-muted transition-colors hover:border-gold/70 hover:text-ink active:scale-95"
        >
          Clear
        </button>

        <button
          type="button"
          onClick={() => handleDigit('0')}
          className="flex min-h-[52px] items-center justify-center rounded-2xl border border-hairline bg-ivory font-serif text-2xl font-semibold text-ink shadow-2xs transition-all duration-150 hover:border-gold/80 hover:bg-parchment active:scale-95 tabular-nums"
        >
          0
        </button>

        <button
          type="button"
          onClick={handleBackspace}
          aria-label="Delete last digit"
          className="flex min-h-[52px] items-center justify-center rounded-2xl border border-hairline/70 bg-parchment/70 text-ink-muted transition-colors hover:border-gold/70 hover:text-ink active:scale-95"
        >
          <Delete className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Studio Preview quick-skip helper */}
      {showSkipHelper && (
        <div className="mt-5 border-t border-hairline/70 pt-3">
          <button
            type="button"
            onClick={onUnlocked}
            className="inline-flex min-h-[40px] items-center justify-center text-xs font-semibold text-teal underline underline-offset-4 hover:text-teal-dark"
          >
            Skip lock
          </button>
        </div>
      )}
    </motion.div>
  );
}
