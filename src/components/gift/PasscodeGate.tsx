import { useCallback, useEffect, useId, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Delete, Heart, Unlock } from 'lucide-react';
import type { LockVisualStyle, PasscodeLength } from '../../utils/giftProject';
import { verifyGiftPasscode } from '../../utils/giftBusinessRules';

interface PasscodeGateProps {
  teaserTitle: string;
  expectedCode: string;
  codeLength: PasscodeLength;
  hint?: string;
  style?: LockVisualStyle;
  photoUrl?: string;
  isDarkSurface?: boolean;
  showSkipHelper?: boolean;
  onUnlocked: () => void;
}

const KEYPAD_DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
const WRONG_CODE_VIBRATION = [80, 40, 110];

function ScallopedHeartPhotoFrame({
  photoUrl,
  status,
  reducedMotion,
}: {
  photoUrl?: string;
  status: 'idle' | 'wrong' | 'unlocking';
  reducedMotion: boolean;
}) {
  const uid = useId().replace(/:/g, '');
  const clipId = `heart-photo-clip-${uid}`;
  const gradId = `heart-bezel-grad-${uid}`;
  const hasPhoto = Boolean(photoUrl && photoUrl.trim().length > 0);

  // Scalloped antique-gold rosette ring around a classic plump keepsake heart
  const heartPath =
    'M120 206 C115 202, 34 152, 30 92 C28 56, 56 32, 87 35 C103 37, 114 47, 120 58 C126 47, 137 37, 153 35 C184 32, 212 56, 210 92 C206 152, 125 202, 120 206 Z';

  return (
    <motion.div
      data-testid="heart-photo-frame"
      animate={
        reducedMotion
          ? undefined
          : status === 'unlocking'
            ? { scale: [1, 1.05, 1] }
            : status === 'wrong'
              ? { rotate: [0, -3, 3, -2, 2, 0] }
              : { scale: [1, 1.015, 1] }
      }
      transition={
        status === 'idle'
          ? { duration: 3.4, repeat: Infinity, ease: 'easeInOut' }
          : { duration: 0.42 }
      }
      className="relative mx-auto flex h-[214px] w-[214px] shrink-0 items-center justify-center sm:h-[234px] sm:w-[234px]"
    >
      <svg
        viewBox="0 0 240 236"
        className="h-full w-full overflow-visible drop-shadow-[0_14px_24px_rgba(35,51,41,0.16)]"
        aria-label={hasPhoto ? 'Framed keepsake heart portrait' : 'Keepsake heart crest'}
        role="img"
      >
        <defs>
          <clipPath id={clipId}>
            <path d={heartPath} />
          </clipPath>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#EAD6AE" />
            <stop offset="50%" stopColor="#C9A86A" />
            <stop offset="100%" stopColor="#A68247" />
          </linearGradient>
        </defs>

        {/* Outer scalloped ivory lace border */}
        <path
          d={heartPath}
          transform="translate(120 118) scale(1.11) translate(-120 -118)"
          fill="#FAF7F0"
          stroke={
            status === 'unlocking'
              ? '#2D8A56'
              : status === 'wrong'
                ? '#C83232'
                : '#D8C39E'
          }
          strokeWidth="6"
          strokeDasharray="1 11"
          strokeLinecap="round"
        />

        {/* Middle antique-gold heart bezel */}
        <path
          d={heartPath}
          transform="translate(120 118) scale(1.055) translate(-120 -118)"
          fill={`url(#${gradId})`}
          opacity="0.92"
        />

        {/* Inner ivory mat */}
        <path
          d={heartPath}
          transform="translate(120 118) scale(1.02) translate(-120 -118)"
          fill="#FAF7F0"
        />

        {/* Clipped photo or heirloom botanical crest */}
        <g clipPath={`url(#${clipId})`}>
          <rect x="0" y="0" width="240" height="236" fill="#F3E9E7" />
          {hasPhoto ? (
            <image
              href={photoUrl}
              x="24"
              y="26"
              width="192"
              height="186"
              preserveAspectRatio="xMidYMid slice"
            />
          ) : (
            <g>
              <rect x="0" y="0" width="240" height="236" fill="#F7EFEA" />
              <circle cx="120" cy="112" r="56" fill="#EEDCE0" opacity="0.7" />
              <path
                d="M120 152 C117 150, 76 124, 74 94 C73 76, 87 64, 102 66 C111 67, 117 72, 120 79 C123 72, 129 67, 138 66 C153 64, 167 76, 166 94 C164 124, 123 150, 120 152 Z"
                fill="#C57D89"
                opacity="0.28"
              />
              <path
                d="M90 132 C102 120, 112 108, 120 92 C128 108, 138 120, 150 132"
                stroke="#233329"
                strokeWidth="1.6"
                strokeLinecap="round"
                fill="none"
                opacity="0.5"
              />
              <circle cx="120" cy="112" r="24" fill="#FAF7F0" stroke="#D8C39E" strokeWidth="1.5" />
              <text
                x="120"
                y="120"
                textAnchor="middle"
                fill="#233329"
                fontFamily="Georgia, serif"
                fontSize="24"
                fontStyle="italic"
              >
                D
              </text>
            </g>
          )}
        </g>

        {/* Crisp inner antique-gold hairline over photo edge */}
        <path
          d={heartPath}
          fill="none"
          stroke={
            status === 'unlocking'
              ? '#2D8A56'
              : status === 'wrong'
                ? '#C83232'
                : '#C9A86A'
          }
          strokeWidth="2.2"
        />

        {/* Delicate botanical sage sprigs at bottom point */}
        <g opacity="0.82" aria-hidden="true">
          <path
            d="M119 208 C108 214, 96 214, 86 207 C97 204, 109 204, 119 208 Z"
            fill="#6E8A74"
          />
          <path
            d="M121 208 C132 214, 144 214, 154 207 C143 204, 131 204, 121 208 Z"
            fill="#6E8A74"
          />
          <circle cx="120" cy="208" r="4.2" fill="#C9A86A" stroke="#FAF7F0" strokeWidth="1.3" />
        </g>
      </svg>
    </motion.div>
  );
}

export function PasscodeGate({
  teaserTitle,
  expectedCode,
  codeLength,
  hint,
  style = 'classic',
  photoUrl,
  isDarkSurface = false,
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
      const check = verifyGiftPasscode(candidate, normalizedExpected, targetLen);
      if (check.unlocked) {
        setStatus('unlocking');
        const delay = prefersReducedMotion ? 160 : 560;
        window.setTimeout(() => {
          onUnlocked();
        }, delay);
      } else {
        setStatus('wrong');
        setShakeCount((c) => c + 1);
        if (
          typeof navigator !== 'undefined' &&
          typeof navigator.vibrate === 'function'
        ) {
          try {
            navigator.vibrate(WRONG_CODE_VIBRATION);
          } catch {
            // Ignore blocked vibration
          }
        }
        window.setTimeout(() => {
          setEntered('');
        }, 480);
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
      } else if (event.key === 'Escape') {
        event.preventDefault();
        handleClear();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleDigit, handleBackspace, handleClear]);

  const cardSurfaceClass = isDarkSurface
    ? 'border-[#D8C39E]/45 bg-[#FAF7F0] text-[#233329] shadow-[0_28px_64px_rgba(0,0,0,0.44)]'
    : 'card-paper border-[#D8C39E] text-[#233329] shadow-[var(--shadow-card)]';

  const renderDotRow = () => (
    <motion.div
      key={shakeCount}
      data-testid="passcode-dots-row"
      data-status={status}
      className="mt-4 flex items-center justify-center gap-3"
      role="status"
      aria-label={`${entered.length} of ${targetLen} digits entered`}
      animate={
        status === 'wrong' && !prefersReducedMotion
          ? { x: [0, -11, 11, -8, 8, -3, 3, 0] }
          : { x: 0 }
      }
      transition={{ duration: 0.42 }}
    >
      {Array.from({ length: targetLen }).map((_, idx) => {
        const filled = idx < entered.length;
        return (
          <span
            key={idx}
            data-testid={`passcode-dot-${idx}`}
            data-filled={filled ? 'true' : 'false'}
            data-dot-state={
              status === 'unlocking'
                ? 'success'
                : status === 'wrong'
                  ? 'error'
                  : filled
                    ? 'filled'
                    : 'empty'
            }
            className={`h-3.5 w-3.5 rounded-full border transition-all duration-150 ${
              status === 'unlocking'
                ? 'scale-115 border-[#2D8A56] bg-[#2D8A56] shadow-[0_0_10px_rgba(45,138,86,0.45)]'
                : status === 'wrong'
                  ? 'scale-105 border-[#C83232] bg-[#C83232] shadow-[0_0_10px_rgba(200,50,50,0.38)]'
                  : filled
                    ? 'scale-110 border-[#233329] bg-[#233329]'
                    : 'border-[#C9B38C] bg-[#F4EFE4]'
            }`}
          />
        );
      })}
    </motion.div>
  );

  const renderStatusLine = () => (
    <div className="mt-2.5 min-h-[20px]" aria-live="polite">
      {status === 'wrong' && (
        <p
          data-testid="passcode-error-msg"
          className="text-xs font-semibold text-[#C83232]"
          role="alert"
        >
          Not quite right &mdash; try again.
        </p>
      )}
      {status === 'unlocking' && (
        <p
          data-testid="passcode-success-msg"
          className="text-xs font-semibold text-[#2D8A56]"
        >
          Unlocked with love...
        </p>
      )}
    </div>
  );

  if (style === 'heart_keypad') {
    return (
      <motion.div
        data-testid="passcode-gate"
        data-lock-style="heart_keypad"
        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
        animate={
          status === 'unlocking'
            ? { opacity: 0, scale: prefersReducedMotion ? 1 : 0.96 }
            : { opacity: 1, y: 0, scale: 1 }
        }
        transition={{
          duration: prefersReducedMotion ? 0.1 : 0.36,
          ease: [0.16, 1, 0.3, 1],
        }}
        className={`relative w-full max-w-[600px] overflow-hidden rounded-3xl border px-5 py-7 sm:px-8 sm:py-8 ${cardSurfaceClass}`}
      >
        {/* Top antique-gold & blush ribbon hairline */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#D8C39E]/35 via-[#C57D89]/80 to-[#D8C39E]/35"
          aria-hidden="true"
        />

        <div className="grid grid-cols-1 items-center gap-6 sm:grid-cols-12 sm:gap-7">
          {/* Left: Scalloped Heart Photo Portrait */}
          <div className="flex flex-col items-center text-center sm:col-span-5">
            <ScallopedHeartPhotoFrame
              photoUrl={photoUrl}
              status={status}
              reducedMotion={prefersReducedMotion}
            />
            <p className="mt-2 font-hand text-xl font-medium text-[#9A4E5E]">
              Enter our secret code
            </p>
            <h2 className="mt-0.5 font-serif text-xl font-semibold leading-snug text-[#233329] sm:text-2xl">
              {teaserTitle}
            </h2>
            {hint?.trim() && (
              <p className="mt-1.5 text-xs text-[#5B6860]">
                Hint:{' '}
                <span className="font-semibold text-[#233329]">
                  {hint.trim()}
                </span>
              </p>
            )}
          </div>

          {/* Right: Dots + Telephone 1-9, *, 0, # Keypad */}
          <div className="flex flex-col items-center text-center sm:col-span-7">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6B766F]">
              {status === 'unlocking' ? (
                <Unlock className="h-3.5 w-3.5 text-[#2D8A56]" aria-hidden="true" />
              ) : (
                <Heart className="h-3.5 w-3.5 fill-[#C57D89] text-[#C57D89]" aria-hidden="true" />
              )}
              <span>{targetLen}-Digit Passcode</span>
            </div>

            {renderDotRow()}
            {renderStatusLine()}

            <div
              className="mx-auto mt-2 grid w-full max-w-[258px] grid-cols-3 gap-2.5"
              role="group"
              aria-label="Heart photo telephone keypad"
            >
              {KEYPAD_DIGITS.map((digit) => (
                <button
                  key={digit}
                  type="button"
                  data-testid={`keypad-key-${digit}`}
                  onClick={() => handleDigit(digit)}
                  className="flex min-h-[52px] items-center justify-center rounded-2xl border border-[#D8C39E] bg-[#FFFDF8] font-serif text-2xl font-semibold text-[#233329] shadow-2xs transition-all duration-150 hover:border-[#C57D89] hover:bg-[#FAF1EE] active:scale-95 tabular-nums"
                >
                  {digit}
                </button>
              ))}

              <button
                type="button"
                data-testid="keypad-key-star"
                onClick={handleClear}
                aria-label="Clear passcode (*)"
                title="Clear all digits"
                className="flex min-h-[52px] flex-col items-center justify-center rounded-2xl border border-[#DFD1B9] bg-[#F4EFE4] text-[#5B6860] transition-colors hover:border-[#C57D89] hover:text-[#233329] active:scale-95"
              >
                <span className="font-serif text-xl font-semibold leading-none">*</span>
                <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-wider">
                  Clear
                </span>
              </button>

              <button
                type="button"
                data-testid="keypad-key-0"
                onClick={() => handleDigit('0')}
                className="flex min-h-[52px] items-center justify-center rounded-2xl border border-[#D8C39E] bg-[#FFFDF8] font-serif text-2xl font-semibold text-[#233329] shadow-2xs transition-all duration-150 hover:border-[#C57D89] hover:bg-[#FAF1EE] active:scale-95 tabular-nums"
              >
                0
              </button>

              <button
                type="button"
                data-testid="keypad-key-hash"
                onClick={handleBackspace}
                aria-label="Delete last digit (#)"
                title="Delete last digit"
                className="flex min-h-[52px] flex-col items-center justify-center rounded-2xl border border-[#DFD1B9] bg-[#F4EFE4] text-[#5B6860] transition-colors hover:border-[#C57D89] hover:text-[#233329] active:scale-95"
              >
                <span className="font-serif text-lg font-semibold leading-none">#</span>
                <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-wider">
                  Del
                </span>
              </button>
            </div>

            {showSkipHelper && (
              <div className="mt-4 w-full border-t border-[#E5DAC6] pt-3">
                <button
                  type="button"
                  data-testid="passcode-skip-btn"
                  onClick={onUnlocked}
                  className="inline-flex min-h-[38px] items-center justify-center text-xs font-semibold text-[#233329] underline decoration-[#D8C39E] underline-offset-4 hover:text-[#9A4E5E]"
                >
                  Skip lock
                </button>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    );
  }

  // Classic Stationery Lock
  return (
    <motion.div
      data-testid="passcode-gate"
      data-lock-style="classic"
      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
      animate={
        status === 'unlocking'
          ? { opacity: 0, scale: prefersReducedMotion ? 1 : 0.96 }
          : { opacity: 1, y: 0, scale: 1 }
      }
      transition={{ duration: prefersReducedMotion ? 0.1 : 0.35, ease: [0.16, 1, 0.3, 1] }}
      className={`relative w-full max-w-sm overflow-hidden rounded-3xl border px-6 py-8 text-center sm:px-8 sm:py-9 ${cardSurfaceClass}`}
    >
      {/* Delicate gold/rose top ribbon hairline */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#D8C39E]/35 via-[#C57D89]/80 to-[#D8C39E]/35"
        aria-hidden="true"
      />

      {/* Pulsing heart emblem */}
      <motion.div
        className={`mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full border transition-colors ${
          status === 'unlocking'
            ? 'border-[#2D8A56]/40 bg-[#E6F4EC] text-[#2D8A56]'
            : status === 'wrong'
              ? 'border-[#C83232]/40 bg-[#FCEAEA] text-[#C83232]'
              : 'border-[#C57D89]/40 bg-[#F7E8EB] text-[#C57D89]'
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
          <Heart className="h-6 w-6 fill-current" />
        )}
      </motion.div>

      <p className="mt-4 font-hand text-2xl font-medium text-[#9A4E5E]">
        A secret note awaits
      </p>
      <h2 className="mt-1 font-serif text-2xl font-semibold tracking-tight text-[#233329] sm:text-[1.75rem]">
        {teaserTitle}
      </h2>

      {hint?.trim() && (
        <p className="mt-2 text-sm text-[#5B6860]">
          Hint: <span className="font-medium text-[#233329]">{hint.trim()}</span>
        </p>
      )}

      {renderDotRow()}
      {renderStatusLine()}

      {/* Minimal Stationery Numeric Keypad */}
      <div
        className="mx-auto mt-3 grid max-w-[264px] grid-cols-3 gap-2.5"
        role="group"
        aria-label="Passcode numeric keypad"
      >
        {KEYPAD_DIGITS.map((digit) => (
          <button
            key={digit}
            type="button"
            data-testid={`keypad-key-${digit}`}
            onClick={() => handleDigit(digit)}
            className="flex min-h-[52px] items-center justify-center rounded-2xl border border-[#D8C39E] bg-[#FFFDF8] font-serif text-2xl font-semibold text-[#233329] shadow-2xs transition-all duration-150 hover:border-[#C57D89] hover:bg-[#FAF1EE] active:scale-95 tabular-nums"
          >
            {digit}
          </button>
        ))}

        <button
          type="button"
          data-testid="keypad-key-clear"
          onClick={handleClear}
          className="flex min-h-[52px] items-center justify-center rounded-2xl border border-[#DFD1B9] bg-[#F4EFE4] text-xs font-semibold text-[#5B6860] transition-colors hover:border-[#C57D89] hover:text-[#233329] active:scale-95"
        >
          Clear
        </button>

        <button
          type="button"
          data-testid="keypad-key-0"
          onClick={() => handleDigit('0')}
          className="flex min-h-[52px] items-center justify-center rounded-2xl border border-[#D8C39E] bg-[#FFFDF8] font-serif text-2xl font-semibold text-[#233329] shadow-2xs transition-all duration-150 hover:border-[#C57D89] hover:bg-[#FAF1EE] active:scale-95 tabular-nums"
        >
          0
        </button>

        <button
          type="button"
          data-testid="keypad-key-delete"
          onClick={handleBackspace}
          aria-label="Delete last digit"
          className="flex min-h-[52px] items-center justify-center rounded-2xl border border-[#DFD1B9] bg-[#F4EFE4] text-[#5B6860] transition-colors hover:border-[#C57D89] hover:text-[#233329] active:scale-95"
        >
          <Delete className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Studio Preview quick-skip helper */}
      {showSkipHelper && (
        <div className="mt-5 border-t border-[#E5DAC6] pt-3">
          <button
            type="button"
            data-testid="passcode-skip-btn"
            onClick={onUnlocked}
            className="inline-flex min-h-[40px] items-center justify-center text-xs font-semibold text-[#233329] underline decoration-[#D8C39E] underline-offset-4 hover:text-[#9A4E5E]"
          >
            Skip lock
          </button>
        </div>
      )}
    </motion.div>
  );
}
