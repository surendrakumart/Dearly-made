import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Delete, Heart, Lock, Unlock } from 'lucide-react';
import {
  resolvePasscodeLength,
  sanitizePasscodeInput,
  type GiftLock,
} from '../../utils/giftProject';

interface MidGiftPadlockGateProps {
  lock: GiftLock;
  isDark?: boolean;
  onUnlocked: () => void;
}

const KEYPAD_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['clear', '0', 'back'],
] as const;

export function MidGiftPadlockGate({
  lock,
  isDark = false,
  onUnlocked,
}: MidGiftPadlockGateProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const codeLength = resolvePasscodeLength(lock);
  const expectedCode = sanitizePasscodeInput(lock.code, codeLength);

  const [entry, setEntry] = useState('');
  const [wrongPulse, setWrongPulse] = useState(false);
  const [phase, setPhase] = useState<'locked' | 'unlocking'>('locked');
  const unlockTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (unlockTimerRef.current !== null) {
        window.clearTimeout(unlockTimerRef.current);
      }
    };
  }, []);

  const triggerUnlockBeat = () => {
    setPhase('unlocking');
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate([14, 30, 18]);
      } catch {
        // Ignore vibrate restrictions
      }
    }
    const beatMs = prefersReducedMotion ? 260 : 1050;
    unlockTimerRef.current = window.setTimeout(() => {
      onUnlocked();
    }, beatMs);
  };

  const handleDigit = (digit: string) => {
    if (phase !== 'locked') return;
    setWrongPulse(false);
    const next = sanitizePasscodeInput(entry + digit, codeLength);
    setEntry(next);

    if (next.length === codeLength) {
      if (next === expectedCode || expectedCode.length === 0) {
        triggerUnlockBeat();
      } else {
        setWrongPulse(true);
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          try {
            navigator.vibrate(25);
          } catch {
            // Ignore vibrate restrictions
          }
        }
        window.setTimeout(() => {
          setEntry('');
        }, 420);
      }
    }
  };

  const handleBackspace = () => {
    if (phase !== 'locked') return;
    setWrongPulse(false);
    setEntry((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    if (phase !== 'locked') return;
    setWrongPulse(false);
    setEntry('');
  };

  if (phase === 'unlocking') {
    return (
      <div
        data-testid="mid-gift-unlocking-wreath"
        className={`mx-auto flex w-full max-w-md flex-col items-center justify-center rounded-[2rem] border px-6 py-12 text-center ${
          isDark
            ? 'border-[#D8C39E]/35 bg-[#171B2A]/90 text-[#FAF7F0] shadow-[0_24px_50px_-20px_rgba(0,0,0,0.65)] backdrop-blur-md'
            : 'border-[#D8C39E]/80 bg-[#FAF7F0] text-[#2C2627] shadow-[0_20px_44px_-20px_rgba(44,38,39,0.22)]'
        }`}
      >
        <div className="relative flex h-28 w-28 items-center justify-center">
          {/* Spinning botanical rose-wreath SVG */}
          <motion.svg
            viewBox="0 0 120 120"
            className="h-28 w-28"
            animate={prefersReducedMotion ? undefined : { rotate: 360 }}
            transition={{ duration: 2.6, repeat: Infinity, ease: 'linear' }}
            aria-hidden="true"
          >
            <circle
              cx="60"
              cy="60"
              r="46"
              fill="none"
              stroke={isDark ? 'rgba(216,195,158,0.45)' : 'rgba(136,162,141,0.55)'}
              strokeWidth="2"
              strokeDasharray="6 5"
            />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg, idx) => (
              <g key={deg} transform={`rotate(${deg} 60 60)`}>
                {/* Botanical leaf */}
                <path
                  d="M60 10 C67 13 68 20 60 23 C52 20 53 13 60 10 Z"
                  fill={idx % 2 === 0 ? '#7D9B84' : '#A9BEA8'}
                />
                {/* Rose blossom bud on alternating points */}
                {idx % 2 === 0 && (
                  <g transform="translate(60 14)">
                    <circle r="5.2" fill="#D98A9C" />
                    <circle r="2.8" fill="#F2BDC9" />
                  </g>
                )}
              </g>
            ))}
          </motion.svg>

          <div
            className={`absolute flex h-12 w-12 items-center justify-center rounded-full border ${
              isDark
                ? 'border-[#D8C39E]/45 bg-[#23293E] text-[#E6CFA5]'
                : 'border-[#D8C39E] bg-white text-[#2C3B31]'
            }`}
          >
            <Unlock className="h-5 w-5" aria-hidden="true" />
          </div>
        </div>

        <p
          className={`mt-5 font-mono text-xs font-semibold uppercase tracking-[0.26em] ${
            isDark ? 'text-[#E8D2AA]' : 'text-[#2C3B31]'
          }`}
        >
          UNLOCKING...
        </p>
        <p
          className={`mt-1.5 text-xs ${
            isDark ? 'text-white/65' : 'text-[#6E625B]'
          }`}
        >
          Opening the private pages kept inside
        </p>
      </div>
    );
  }

  return (
    <section
      data-testid="mid-gift-padlock-gate"
      aria-label="Mid-gift secret padlock"
      className={`mx-auto w-full max-w-md rounded-[2rem] border px-6 py-8 text-center sm:px-8 ${
        isDark
          ? 'border-[#D8C39E]/35 bg-[#171B2A]/90 text-[#FAF7F0] shadow-[0_24px_50px_-20px_rgba(0,0,0,0.65)] backdrop-blur-md'
          : 'border-[#D8C39E]/80 bg-[#FAF7F0] text-[#2C2627] shadow-[0_20px_44px_-20px_rgba(44,38,39,0.22)]'
      }`}
    >
      {/* Illustrated Heart Padlock Emblem */}
      <div className="mx-auto flex flex-col items-center">
        <div className="relative flex h-20 w-20 items-center justify-center">
          <svg viewBox="0 0 84 84" className="h-20 w-20" aria-hidden="true">
            {/* Padlock brass shackle */}
            <path
              d="M27 36 V24 C27 14 57 14 57 24 V36"
              fill="none"
              stroke="#C99B53"
              strokeWidth="5"
              strokeLinecap="round"
            />
            {/* Heart padlock body */}
            <path
              d="M42 74 C42 74 14 56 14 37 C14 27 22 21 31 23 C36.5 24.3 40 28 42 31.5 C44 28 47.5 24.3 53 23 C62 21 70 27 70 37 C70 56 42 74 42 74 Z"
              fill="#B94B63"
              stroke="#E6C994"
              strokeWidth="2.4"
            />
            {/* Keyhole */}
            <circle cx="42" cy="43" r="4.2" fill="#FAF7F0" />
            <path d="M40.3 46.5 L43.7 46.5 L44.8 55 H39.2 Z" fill="#FAF7F0" />
          </svg>
        </div>

        <p
          className={`mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] ${
            isDark ? 'text-[#E3CFA9]' : 'text-[#8C7B65]'
          }`}
        >
          <Lock className="h-3 w-3" aria-hidden="true" />
          <span>Private Keepsakes Ahead</span>
        </p>

        <h3 className="mt-1.5 font-serif text-2xl font-semibold">
          Unlock the rest of your gift
        </h3>

        {lock.hint.trim() && (
          <p
            className={`mt-1.5 text-xs ${
              isDark ? 'text-white/70' : 'text-[#6E625B]'
            }`}
          >
            Hint: <span className="font-semibold">{lock.hint.trim()}</span>
          </p>
        )}
      </div>

      {/* Passkey Dot Indicators */}
      <motion.div
        animate={wrongPulse ? { x: [-6, 6, -4, 4, 0] } : { x: 0 }}
        transition={{ duration: 0.3 }}
        className="mt-5 flex items-center justify-center gap-3"
        aria-live="polite"
      >
        {Array.from({ length: codeLength }).map((_, idx) => {
          const filled = idx < entry.length;
          return (
            <span
              key={idx}
              className={`flex h-9 w-9 items-center justify-center rounded-xl border text-sm font-bold transition-all ${
                wrongPulse
                  ? 'border-[#D9536F] bg-[#D9536F]/15 text-[#D9536F]'
                  : filled
                    ? isDark
                      ? 'border-[#E6CFA5] bg-[#E6CFA5]/20 text-[#FAF7F0]'
                      : 'border-[#2C3B31] bg-[#2C3B31] text-[#FAF7F0]'
                    : isDark
                      ? 'border-white/20 bg-white/5 text-white/40'
                      : 'border-[#D8C39E] bg-white text-[#9A8F86]'
              }`}
            >
              {filled ? (
                <Heart className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              ) : (
                '·'
              )}
            </span>
          );
        })}
      </motion.div>

      {wrongPulse && (
        <p className="mt-2 text-xs font-medium text-[#D9536F]">
          Not quite that code — try again
        </p>
      )}

      {/* Compact Numeric Keypad */}
      <div className="mx-auto mt-6 grid max-w-[260px] grid-cols-3 gap-2.5">
        {KEYPAD_ROWS.flat().map((key) => {
          if (key === 'clear') {
            return (
              <button
                key="clear"
                type="button"
                onClick={handleClear}
                aria-label="Clear passkey"
                className={`min-h-[46px] rounded-xl border text-xs font-semibold transition-colors ${
                  isDark
                    ? 'border-white/15 bg-white/5 text-white/75 hover:bg-white/10'
                    : 'border-[#D8C39E]/75 bg-white/80 text-[#6E625B] hover:bg-[#F3ECE0]'
                }`}
              >
                Clear
              </button>
            );
          }
          if (key === 'back') {
            return (
              <button
                key="back"
                type="button"
                onClick={handleBackspace}
                aria-label="Delete last digit"
                className={`inline-flex min-h-[46px] items-center justify-center rounded-xl border transition-colors ${
                  isDark
                    ? 'border-white/15 bg-white/5 text-white/75 hover:bg-white/10'
                    : 'border-[#D8C39E]/75 bg-white/80 text-[#6E625B] hover:bg-[#F3ECE0]'
                }`}
              >
                <Delete className="h-4 w-4" aria-hidden="true" />
              </button>
            );
          }

          return (
            <button
              key={key}
              type="button"
              data-testid={`mid-lock-key-${key}`}
              onClick={() => handleDigit(key)}
              className={`min-h-[46px] rounded-xl border font-serif text-xl font-semibold transition-transform active:scale-95 ${
                isDark
                  ? 'border-white/20 bg-white/10 text-[#FAF7F0] hover:bg-white/20'
                  : 'border-[#D8C39E]/80 bg-white text-[#2C2627] shadow-2xs hover:border-[#2C3B31]/40 hover:bg-[#F7F1E5]'
              }`}
            >
              {key}
            </button>
          );
        })}
      </div>
    </section>
  );
}
