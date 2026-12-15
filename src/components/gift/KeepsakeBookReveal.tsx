import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import type { GiftMood } from '../../utils/giftProject';
import { computeBookPageTurnCommit } from '../../utils/revealFlow';

interface KeepsakeBookRevealProps {
  teaserTitle: string;
  recipientPreview?: string;
  firstChapterLabel?: string;
  mood?: GiftMood;
  speedMultiplier?: number;
  isDarkTheme?: boolean;
  onComplete: () => void;
}

export const BOOK_PALETTES: Record<
  GiftMood,
  { cover: string; spine: string; edge: string; accent: string; ribbon: string }
> = {
  sweet: {
    cover: '#B35D71',
    spine: '#914355',
    edge: '#7A3546',
    accent: '#E9C985',
    ribbon: '#C4687D',
  },
  cozy: {
    cover: '#8C6239',
    spine: '#6E4B2A',
    edge: '#56391E',
    accent: '#F1D497',
    ribbon: '#B67748',
  },
  playful: {
    cover: '#2B6F71',
    spine: '#1F5456',
    edge: '#163F41',
    accent: '#E9C985',
    ribbon: '#3B8486',
  },
  dramatic: {
    cover: '#3A2830',
    spine: '#281A20',
    edge: '#1E1318',
    accent: '#E6C278',
    ribbon: '#A63A50',
  },
};

export function KeepsakeBookReveal({
  teaserTitle,
  recipientPreview,
  firstChapterLabel = 'Page 1 Inside',
  mood = 'sweet',
  speedMultiplier = 1,
  isDarkTheme,
  onComplete,
}: KeepsakeBookRevealProps) {
  const darkSurface = isDarkTheme ?? mood === 'dramatic';
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [opened, setOpened] = useState(false);
  const [dragProgress, setDragProgress] = useState(0);
  const startXRef = useRef<number | null>(null);
  const didSwipeRef = useRef(false);
  const timerRef = useRef<number | null>(null);

  const palette = BOOK_PALETTES[mood] ?? BOOK_PALETTES.sweet;

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const triggerOpen = () => {
    if (opened) return;
    setOpened(true);
    setDragProgress(1);
    if (prefersReducedMotion) {
      onComplete();
      return;
    }
    timerRef.current = window.setTimeout(() => {
      onComplete();
    }, Math.round(760 * speedMultiplier));
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (opened) return;
    startXRef.current = event.clientX;
    didSwipeRef.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (opened || startXRef.current === null) return;
    const dx = event.clientX - startXRef.current;
    if (Math.abs(dx) > 6) {
      didSwipeRef.current = true;
    }
    const progress = Math.max(0, Math.min(1, -dx / 150));
    setDragProgress(progress);
  };

  const handlePointerUp = () => {
    if (opened) return;
    startXRef.current = null;
    if (!didSwipeRef.current || computeBookPageTurnCommit(dragProgress, 0.3)) {
      triggerOpen();
    } else {
      setDragProgress(0);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowLeft') {
      event.preventDefault();
      triggerOpen();
    }
  };

  const displayName = recipientPreview?.trim()
    ? `For ${recipientPreview.trim()}`
    : 'A Keepsake Volume';

  const currentRotateY = opened ? -175 : -dragProgress * 175;

  return (
    <div
      data-testid="reveal-keepsake-book"
      className="flex w-full max-w-md flex-col items-center py-4 text-center"
    >
      <p
        className={`font-hand text-2xl font-medium ${
          darkSurface ? 'text-[#E6C987]' : 'text-rose-deep'
        }`}
      >
        Bound in cloth &amp; gold foil
      </p>
      <h2
        className={`mt-1 font-serif text-2xl font-semibold sm:text-3xl ${
          darkSurface ? 'text-[#FAF4E8]' : 'text-ink'
        }`}
      >
        {teaserTitle}
      </h2>

      {/* True 3D Perspective Book Stage (perspective 1800px) */}
      <div
        className="relative mt-6 flex w-[min(82vw,380px)] items-center justify-center pb-5 pt-2"
        style={{ perspective: 1800 }}
      >
        {/* Ground contact shadow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3 left-1/2 h-7 w-[78%] -translate-x-1/2 rounded-full bg-ink/18 blur-md"
        />

        {/* Trailing satin ribbon bookmark hanging from bottom */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-[44%] z-0 h-11 w-3.5 rounded-b-xs shadow-xs"
          style={{
            backgroundColor: palette.ribbon,
            clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 78%, 0 100%)',
          }}
        />

        {/* Interactive Cloth-Bound Cover */}
        <div
          role="button"
          tabIndex={0}
          aria-label="Drag cover left or tap corner to open the keepsake book"
          data-testid="keepsake-book-cover"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onClick={() => {
            if (!didSwipeRef.current && !opened) {
              triggerOpen();
            }
          }}
          onPointerCancel={() => {
            startXRef.current = null;
            if (!opened) setDragProgress(0);
          }}
          onKeyDown={handleKeyDown}
          style={{ touchAction: 'none', transformStyle: 'preserve-3d' }}
          className="relative w-[min(78vw,310px)] aspect-[248/322] cursor-grab select-none active:cursor-grabbing focus:outline-none focus-visible:ring-2 focus-visible:ring-teal"
        >
          {/* Back hardcover base */}
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-r-xl rounded-l-sm shadow-[0_22px_42px_rgba(44,38,39,0.22)]"
            style={{ backgroundColor: palette.edge }}
          />

          {/* Stacked cream page block peeking underneath + Page 1 preview */}
          <div
            aria-hidden="true"
            className="absolute inset-y-2 left-2.5 right-0.5 overflow-hidden rounded-r-lg border-r-[5px] border-[#E5D7BF] bg-[#FFFDF8] shadow-inner"
            style={{
              backgroundImage:
                'linear-gradient(90deg, rgba(44,38,39,0.12) 0%, rgba(44,38,39,0.03) 7%, transparent 16%), repeating-linear-gradient(90deg, rgba(44,38,39,0.025) 0px, rgba(44,38,39,0.025) 1px, transparent 1px, transparent 3px)',
            }}
          >
            {/* Dynamic cast shadow from swinging cover */}
            <div
              className="pointer-events-none absolute inset-0 bg-ink transition-opacity duration-75"
              style={{ opacity: Math.max(0, (1 - dragProgress) * 0.24) }}
            />
            <div className="flex h-full flex-col items-center justify-center px-6 text-center">
              <p className="font-hand text-xl text-rose-deep">Page 1</p>
              <p className="mt-1 font-serif text-lg font-semibold text-ink">
                {firstChapterLabel}
              </p>
              <span aria-hidden="true" className="mt-3 h-px w-12 bg-gold/60" />
              <p className="mt-2 text-[11px] text-ink-subtle">{displayName}</p>
            </div>
          </div>

          {/* Swinging 3D Cloth Front Cover (0deg -> -175deg) */}
          <motion.div
            style={{
              transformOrigin: 'left center',
              transformStyle: 'preserve-3d',
              backgroundColor: palette.cover,
              backgroundImage:
                'radial-gradient(rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(125deg, rgba(255,255,255,0.08) 0%, transparent 45%)',
              backgroundSize: '4px 4px, 100% 100%',
            }}
            animate={{ rotateY: currentRotateY }}
            transition={
              opened
                ? { type: 'spring', stiffness: 150, damping: 22 }
                : { duration: 0.04 }
            }
            className="absolute inset-0 flex rounded-r-xl rounded-l-sm shadow-[0_14px_28px_rgba(44,38,39,0.24)]"
          >
            {/* Front Face */}
            <div
              className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-r-xl rounded-l-sm p-5"
              style={{ backfaceVisibility: 'hidden' }}
            >
              {/* Stitched vertical spine crease */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-5 border-r border-black/20 shadow-[inset_-2px_0_4px_rgba(255,255,255,0.12)]"
                style={{
                  backgroundColor: palette.spine,
                  backgroundImage:
                    'repeating-linear-gradient(180deg, transparent 0px, transparent 7px, rgba(255,255,255,0.18) 7px, rgba(255,255,255,0.18) 9px)',
                }}
              />

              {/* Gold foil inset border frame */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-4 left-7 right-3.5 rounded-md border"
                style={{ borderColor: `${palette.accent}66` }}
              />

              <div className="relative z-10 pl-4 pt-3 text-center">
                <p
                  className="text-[10px] font-semibold uppercase tracking-[0.22em]"
                  style={{ color: palette.accent }}
                >
                  Dearly Made
                </p>
              </div>

              <div className="relative z-10 pl-4 text-center">
                <p
                  className="font-hand text-2xl font-semibold leading-tight"
                  style={{ color: palette.accent }}
                >
                  {displayName}
                </p>
                <p
                  className="mt-2 line-clamp-3 font-serif text-lg font-semibold leading-snug"
                  style={{ color: '#FFF8EC' }}
                >
                  {teaserTitle}
                </p>
              </div>

              <div className="relative z-10 flex items-center justify-center gap-2 pb-2 pl-4">
                <span
                  aria-hidden="true"
                  className="h-px w-6"
                  style={{ backgroundColor: `${palette.accent}88` }}
                />
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rotate-45 border"
                  style={{ borderColor: palette.accent }}
                />
                <span
                  aria-hidden="true"
                  className="h-px w-6"
                  style={{ backgroundColor: `${palette.accent}88` }}
                />
              </div>

              {/* Subtle gold corner peel hint on bottom-right of cover */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 right-0 h-7 w-7 opacity-85"
                style={{
                  background: `linear-gradient(135deg, transparent 50%, ${palette.accent}44 50%, ${palette.spine} 100%)`,
                }}
              />
            </div>

            {/* Inner marble endpaper visible as cover swings open */}
            <div
              aria-hidden="true"
              className="absolute inset-0 rounded-l-xl rounded-r-sm border border-[#E5D7BF] bg-[#F5EBDC]"
              style={{
                backfaceVisibility: 'hidden',
                transform: 'rotateY(180deg)',
              }}
            />
          </motion.div>
        </div>
      </div>

      <p
        className={`mt-4 text-xs font-semibold tracking-wide ${
          darkSurface ? 'text-[#E8DFCE]/85' : 'text-ink-muted'
        }`}
      >
        {opened
          ? 'Opening keepsake volume...'
          : 'Drag cover left (or tap) to open Page 1'}
      </p>
    </div>
  );
}
