import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type TouchEvent,
} from 'react';
import { motion, useReducedMotion } from 'framer-motion';

interface EmbossedSealRevealProps {
  teaserTitle: string;
  recipientPreview?: string;
  speedMultiplier?: number;
  isDarkTheme?: boolean;
  onComplete: () => void;
}

const HOLD_DURATION_MS = 1200;

export function EmbossedSealReveal({
  teaserTitle,
  recipientPreview,
  speedMultiplier = 1,
  isDarkTheme = false,
  onComplete,
}: EmbossedSealRevealProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const [cracked, setCracked] = useState(false);
  const [releasedEarly, setReleasedEarly] = useState(false);

  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const activeHoldRef = useRef(false);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const triggerBreak = () => {
    if (cracked) return;
    activeHoldRef.current = false;
    setCracked(true);
    setHolding(false);
    setReleasedEarly(false);
    setProgress(1);
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (prefersReducedMotion) {
      onComplete();
      return;
    }
    timerRef.current = window.setTimeout(() => {
      onComplete();
    }, Math.round(740 * speedMultiplier));
  };

  const beginHold = () => {
    if (cracked || activeHoldRef.current) return;
    if (prefersReducedMotion) {
      triggerBreak();
      return;
    }

    activeHoldRef.current = true;
    setHolding(true);
    setReleasedEarly(false);
    startTimeRef.current = performance.now();

    const step = (now: number) => {
      if (!activeHoldRef.current || startTimeRef.current === null) return;
      const elapsed = now - startTimeRef.current;
      const ratio = Math.min(1, elapsed / HOLD_DURATION_MS);
      setProgress(ratio);
      if (ratio >= 1) {
        triggerBreak();
      } else {
        rafRef.current = window.requestAnimationFrame(step);
      }
    };

    rafRef.current = window.requestAnimationFrame(step);
  };

  const cancelHold = () => {
    if (cracked || !activeHoldRef.current) return;
    activeHoldRef.current = false;
    setHolding(false);
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (progress > 0.08 && progress < 1) {
      setReleasedEarly(true);
    }
    setProgress(0);
    startTimeRef.current = null;
  };

  const handlePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.preventDefault();
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Ignore if pointer capture isn't supported
    }
    beginHold();
  };

  const handleTouchStart = (event: TouchEvent<HTMLButtonElement>) => {
    event.preventDefault();
    beginHold();
  };

  const handleTouchEnd = (event: TouchEvent<HTMLButtonElement>) => {
    event.preventDefault();
    cancelHold();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      triggerBreak();
    }
  };

  const displayRecipient = recipientPreview?.trim()
    ? `For ${recipientPreview.trim()}`
    : 'Private Correspondence';

  const ringRadius = 40;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCircumference * (1 - progress);

  return (
    <div
      data-testid="reveal-embossed-seal"
      className="flex w-full max-w-md flex-col items-center py-4 text-center"
    >
      <p
        className={`font-hand text-2xl font-medium ${
          isDarkTheme ? 'text-[#E6C987]' : 'text-rose-deep'
        }`}
      >
        {isDarkTheme ? 'Midnight starlight & crimson wax' : 'Deckled cotton & embossed wax'}
      </p>
      <h2
        className={`mt-1 font-serif text-2xl font-semibold sm:text-3xl ${
          isDarkTheme ? 'text-[#FAF4E8]' : 'text-ink'
        }`}
      >
        {teaserTitle}
      </h2>

      {/* Luxury Gold-Edge Cotton Stationery Envelope */}
      <div
        className="relative mt-8 w-[min(82vw,380px)] select-none"
        style={{
          perspective: 1400,
          WebkitUserSelect: 'none',
          WebkitTouchCallout: 'none',
        }}
      >
        {/* Ground Contact Shadow */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -bottom-3 left-1/2 h-7 w-[86%] -translate-x-1/2 rounded-full blur-md ${
            isDarkTheme ? 'bg-black/45' : 'bg-ink/16'
          }`}
        />

        <div
          className="relative w-full aspect-[336/232] overflow-hidden rounded-2xl border border-[#D4B475]/85 shadow-[0_22px_48px_-16px_rgba(44,38,39,0.28)]"
          style={{
            backgroundColor: isDarkTheme ? '#1C2640' : '#FCF7EC',
            backgroundImage: isDarkTheme
              ? 'radial-gradient(ellipse at 24% 16%, rgba(230,201,135,0.14) 0%, transparent 55%), linear-gradient(180deg, #212D4B 0%, #161F36 100%)'
              : 'radial-gradient(ellipse at 25% 18%, rgba(255,255,255,0.8) 0%, transparent 52%), repeating-linear-gradient(0deg, rgba(164,132,84,0.03) 0px, rgba(164,132,84,0.03) 1px, transparent 1px, transparent 5px)',
          }}
        >
          {/* Thin brushed gold-foil inset border */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-2 rounded-xl border border-[#C99B53]/50"
          />

          {/* Cream Letter rising gently when wax breaks */}
          <motion.div
            aria-hidden="true"
            animate={cracked ? { y: -48, opacity: 1 } : { y: 12, opacity: 0.92 }}
            transition={{ type: 'spring', stiffness: 150, damping: 18, delay: 0.14 }}
            className="pointer-events-none absolute inset-x-7 top-9 h-32 rounded-xl border border-[#E5D7BF] bg-[#FFFDF8] p-4 shadow-sm"
          >
            <p className="font-hand text-lg text-rose-deep">{displayRecipient}</p>
            <span className="mt-2 block h-1.5 w-3/4 rounded-full bg-hairline/80" />
            <span className="mt-1.5 block h-1.5 w-1/2 rounded-full bg-hairline/60" />
          </motion.div>

          {/* Lower envelope pocket triangles */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[142px]"
            style={{
              background: isDarkTheme
                ? 'linear-gradient(180deg, #1E2945 0%, #151E34 100%)'
                : 'linear-gradient(180deg, #F8F0DF 0%, #EFE2CA 100%)',
              clipPath: 'polygon(0 0, 50% 42%, 100% 0, 100% 100%, 0 100%)',
              boxShadow: 'inset 0 2px 6px rgba(44,38,39,0.08)',
            }}
          />

          {/* Animated Top Flap unfolding in 3D when wax breaks */}
          <motion.div
            aria-hidden="true"
            style={{ transformOrigin: 'top center' }}
            animate={cracked ? { rotateX: 168, opacity: 0.85 } : { rotateX: 0, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 145, damping: 18 }}
            className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[136px]"
          >
            <div
              className="h-full w-full"
              style={{
                background: isDarkTheme
                  ? 'linear-gradient(180deg, #243152 0%, #1B2540 100%)'
                  : 'linear-gradient(180deg, #FFFDF7 0%, #F4E8D2 100%)',
                clipPath: 'polygon(0 0, 100% 0, 50% 94%)',
                filter: 'drop-shadow(0 6px 10px rgba(44,38,39,0.16))',
              }}
            />
            {/* Gold foil edge line tracing the V-flap */}
            <svg
              viewBox="0 0 336 136"
              className="pointer-events-none absolute inset-0 h-full w-full"
              preserveAspectRatio="none"
            >
              <path
                d="M6,2 L168,125 L330,2"
                fill="none"
                stroke="#C99B53"
                strokeWidth="1.5"
                strokeOpacity="0.72"
              />
            </svg>
          </motion.div>

          {/* Bottom recipient address calligraphy */}
          <div className="pointer-events-none absolute inset-x-0 bottom-4 z-10 text-center">
            <p
              className={`font-hand text-2xl font-medium ${
                isDarkTheme ? 'text-[#F3DFB2]' : 'text-ink'
              }`}
            >
              {displayRecipient}
            </p>
          </div>

          {/* Interactive Sculpted Crimson Wax Seal + Golden Hold Progress Halo (Mobile-safe) */}
          <div className="absolute left-1/2 top-[53%] z-20 -translate-x-1/2 -translate-y-1/2">
            <button
              type="button"
              data-testid="embossed-wax-seal-btn"
              aria-label="Press and hold the wax seal for 1.2 seconds to break it open"
              onPointerDown={handlePointerDown}
              onPointerUp={cancelHold}
              onPointerCancel={cancelHold}
              onPointerLeave={(e) => {
                if (e.pointerType === 'mouse') cancelHold();
              }}
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              onTouchCancel={handleTouchEnd}
              onContextMenu={(e) => e.preventDefault()}
              onKeyDown={handleKeyDown}
              style={{
                touchAction: 'none',
                userSelect: 'none',
                WebkitUserSelect: 'none',
                WebkitTouchCallout: 'none',
              }}
              className="relative flex h-24 w-24 cursor-pointer select-none items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-teal"
            >
              {/* Golden Hold-Progress Halo */}
              <svg
                viewBox="0 0 92 92"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
              >
                <circle
                  cx="46"
                  cy="46"
                  r={ringRadius}
                  fill="none"
                  stroke="#D4B982"
                  strokeOpacity={holding || progress > 0 ? 0.28 : 0.16}
                  strokeWidth="3.5"
                />
                <circle
                  cx="46"
                  cy="46"
                  r={ringRadius}
                  fill="none"
                  stroke="#E5C072"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringDashOffset}
                  style={{
                    filter: holding ? 'drop-shadow(0 0 6px rgba(229,192,114,0.75))' : 'none',
                  }}
                />
              </svg>

              {/* Two-piece cracking sculpted crimson wax seal */}
              <motion.span
                aria-hidden="true"
                animate={
                  cracked
                    ? { scale: 1.12, opacity: 0 }
                    : holding
                      ? { scale: 0.94 }
                      : { scale: 1 }
                }
                transition={{ duration: cracked ? 0.35 : 0.12 }}
                className="pointer-events-none relative flex h-[68px] w-[68px] items-center justify-center rounded-full"
                style={{
                  background:
                    'radial-gradient(circle at 32% 28%, #C84E64 0%, #9E2C41 56%, #6F1B2B 100%)',
                  boxShadow:
                    '0 8px 18px rgba(72,18,28,0.42), inset 0 2px 3px rgba(255,222,226,0.34), inset 0 -3px 6px rgba(64,12,22,0.55)',
                }}
              >
                {/* Raised wax rim */}
                <span className="pointer-events-none absolute inset-[6px] rounded-full border border-[#E5A7B1]/35 shadow-[inset_0_1px_4px_rgba(48,10,18,0.5)]" />
                {/* Embossed floral heart monogram */}
                <svg
                  viewBox="0 0 36 36"
                  className="pointer-events-none h-7 w-7 text-[#F5D9A6] drop-shadow-[0_1px_1px_rgba(52,12,20,0.65)]"
                  fill="currentColor"
                >
                  <path d="M18 29.2l-1.4-1.3C10.5 22.4 7 19.2 7 14.9 7 11.6 9.6 9 12.9 9c1.9 0 3.7.9 5.1 2.4C19.4 9.9 21.2 9 23.1 9 26.4 9 29 11.6 29 14.9c0 4.3-3.5 7.5-9.6 13L18 29.2z" />
                </svg>
              </motion.span>

              {/* Subtle wax crack shards on break */}
              {cracked && (
                <>
                  <motion.span
                    aria-hidden="true"
                    initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
                    animate={{ x: -24, y: -12, rotate: -26, opacity: 0 }}
                    transition={{ duration: 0.45 }}
                    className="pointer-events-none absolute h-7 w-7 rounded-l-full bg-[#9E2C41]"
                  />
                  <motion.span
                    aria-hidden="true"
                    initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
                    animate={{ x: 24, y: 12, rotate: 28, opacity: 0 }}
                    transition={{ duration: 0.45 }}
                    className="pointer-events-none absolute h-7 w-7 rounded-r-full bg-[#872235]"
                  />
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Hold feedback copy */}
      <p
        className={`mt-5 text-xs font-semibold tracking-wide ${
          isDarkTheme ? 'text-[#E8DFCE]/85' : 'text-ink-muted'
        }`}
      >
        {cracked
          ? 'Wax seal broken — opening letter...'
          : holding
            ? `Holding seal... ${Math.round(progress * 100)}%`
            : releasedEarly
              ? 'Keep holding the wax seal until the gold ring fills'
              : 'Press & hold the wax seal to break it open'}
      </p>
    </div>
  );
}
