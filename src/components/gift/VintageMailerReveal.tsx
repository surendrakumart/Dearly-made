import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Scissors } from 'lucide-react';
import {
  MAILER_TEAR_DETACH_THRESHOLD,
  computeMailerTearResult,
  generateJaggedTearPath,
  generateJaggedTearPoints,
} from '../../utils/revealFlow';

interface VintageMailerRevealProps {
  teaserTitle: string;
  recipientPreview?: string;
  speedMultiplier?: number;
  isDarkTheme?: boolean;
  onComplete: () => void;
}

export function VintageMailerReveal({
  teaserTitle,
  recipientPreview,
  speedMultiplier = 1,
  isDarkTheme = false,
  onComplete,
}: VintageMailerRevealProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const filterId = useId().replace(/:/g, '');
  const [tearProgress, setTearProgress] = useState(0);
  const [phase, setPhase] = useState<'sealed' | 'falling' | 'sliding'>('sealed');
  const [stoppedEarly, setStoppedEarly] = useState(false);

  const stripRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const startXRef = useRef(0);
  const startProgressRef = useRef(0);
  const didDragRef = useRef(false);
  const slideTimerRef = useRef<number | null>(null);
  const completeTimerRef = useRef<number | null>(null);

  const jaggedPath = useMemo(() => generateJaggedTearPath(320, 44, 26), []);
  const jaggedPoints = useMemo(() => generateJaggedTearPoints(320, 44, 26), []);
  // Polygon for torn sleeve top edge (from jagged seam down to bottom)
  const tornFiberPolygon = useMemo(() => {
    const pts = jaggedPoints.map((p) => `${p.x},${p.y}`).join(' ');
    return `${pts} 320,56 0,56`;
  }, [jaggedPoints]);
  // Polygon for bottom jagged tooth edge of the upper strip itself
  const stripShapePath = useMemo(() => {
    const rev = [...jaggedPoints]
      .reverse()
      .map((p) => `L${p.x} ${p.y}`)
      .join(' ');
    return `M0 0 L320 0 ${rev} Z`;
  }, [jaggedPoints]);

  useEffect(() => {
    return () => {
      if (slideTimerRef.current !== null) window.clearTimeout(slideTimerRef.current);
      if (completeTimerRef.current !== null) window.clearTimeout(completeTimerRef.current);
    };
  }, []);

  const triggerDetachAndGravityFall = () => {
    if (phase !== 'sealed') return;
    setStoppedEarly(false);
    setTearProgress(1);

    if (prefersReducedMotion) {
      setPhase('sliding');
      onComplete();
      return;
    }

    // Step 1: Tear strip detaches and falls downward off screen with gravity
    setPhase('falling');
    const fallDuration = Math.round(540 * speedMultiplier);
    const totalDuration = Math.round(1260 * speedMultiplier);

    slideTimerRef.current = window.setTimeout(() => {
      // Step 2: ONLY after torn strip falls away does inner keepsake slide upward
      setPhase('sliding');
    }, fallDuration);

    completeTimerRef.current = window.setTimeout(() => {
      onComplete();
    }, totalDuration);
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (phase !== 'sealed') return;
    draggingRef.current = true;
    didDragRef.current = false;
    startXRef.current = event.clientX;
    startProgressRef.current = tearProgress;
    setStoppedEarly(false);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || phase !== 'sealed' || !stripRef.current) return;
    const rect = stripRef.current.getBoundingClientRect();
    const width = Math.max(140, rect.width);
    const deltaX = event.clientX - startXRef.current;

    if (Math.abs(deltaX) > 4) {
      didDragRef.current = true;
    }

    // Track pointer progress across the strip, preserving partial progress so user can continue tearing
    const pointerPosProgress = (event.clientX - rect.left) / (width * 0.96);
    const relativeProgress = startProgressRef.current + deltaX / (width * 0.92);
    const nextProgress = Math.max(
      startProgressRef.current,
      Math.min(1, Math.max(pointerPosProgress, relativeProgress))
    );

    setTearProgress(nextProgress);

    if (computeMailerTearResult(nextProgress) === 'detached') {
      draggingRef.current = false;
      triggerDetachAndGravityFall();
    }
  };

  const handlePointerUp = () => {
    if (!draggingRef.current || phase !== 'sealed') return;
    draggingRef.current = false;

    if (computeMailerTearResult(tearProgress) === 'detached') {
      triggerDetachAndGravityFall();
      return;
    }

    // Strict 100% tear requirement: stopping partway (or merely tapping) NEVER opens the mailer
    setStoppedEarly(true);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (phase !== 'sealed') return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      triggerDetachAndGravityFall();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      const next = Math.min(1, tearProgress + 0.34);
      setTearProgress(next);
      if (next >= MAILER_TEAR_DETACH_THRESHOLD) {
        triggerDetachAndGravityFall();
      } else {
        setStoppedEarly(true);
      }
    }
  };

  const isDetached = phase !== 'sealed';
  const tearPct = Math.round(tearProgress * 100);

  return (
    <div
      data-testid="reveal-vintage-mailer"
      className="flex w-full max-w-md flex-col items-center py-4 text-center"
    >
      <p
        className={`font-hand text-2xl font-medium ${
          isDarkTheme ? 'text-[#E6C987]' : 'text-rose-deep'
        }`}
      >
        Special Post Delivery
      </p>
      <h2
        className={`mt-1 font-serif text-2xl font-semibold sm:text-3xl ${
          isDarkTheme ? 'text-[#FAF4E8]' : 'text-ink'
        }`}
      >
        {teaserTitle}
      </h2>

      {/* Kraft / Parchment Mailer Sleeve */}
      <div className="relative mt-7 flex w-[min(82vw,380px)] items-end justify-center pt-12">
        {/* Soft surface shadow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-1 left-1/2 h-6 w-[84%] -translate-x-1/2 rounded-full bg-ink/15 blur-md"
        />

        {/* Inner keepsake card — ONLY slides upward AFTER torn strip falls away */}
        <motion.div
          aria-hidden="true"
          animate={
            phase === 'sliding'
              ? { y: -82, opacity: 1, scale: 1 }
              : phase === 'falling'
                ? { y: 4, opacity: 0.96, scale: 0.97 }
                : { y: 12, opacity: 0.85, scale: 0.95 }
          }
          transition={{ duration: 0.56 * speedMultiplier, ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-none absolute bottom-10 left-1/2 z-10 w-[84%] aspect-[264/178] -translate-x-1/2 rounded-xl border border-gold/45 bg-ivory p-4 text-left shadow-md"
        >
          <p className="font-hand text-lg text-rose-deep">Inside your mailer</p>
          <p className="mt-1 line-clamp-2 font-serif text-base font-semibold text-ink">
            {teaserTitle}
          </p>
        </motion.div>

        {/* Main Kraft Mailer Sleeve */}
        <div
          className="relative z-20 w-full aspect-[318/240] overflow-visible rounded-b-2xl rounded-t-lg border border-[#C7AE84] shadow-[0_18px_36px_rgba(44,38,39,0.14)]"
          style={{
            backgroundColor: '#E8D4B4',
            backgroundImage:
              'radial-gradient(rgba(122,86,30,0.06) 1px, transparent 1px), linear-gradient(180deg, rgba(255,250,240,0.22) 0%, rgba(185,154,106,0.12) 100%)',
            backgroundSize: '5px 5px, 100% 100%',
          }}
        >
          {/* SVG Paper Grain Filter */}
          <svg className="pointer-events-none absolute h-0 w-0" aria-hidden="true">
            <defs>
              <filter id={`kraft-grain-${filterId}`}>
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency="0.85"
                  numOctaves="2"
                  stitchTiles="stitch"
                />
                <feColorMatrix type="saturate" values="0" />
                <feComponentTransfer>
                  <feFuncA type="linear" slope="0.06" />
                </feComponentTransfer>
              </filter>
            </defs>
          </svg>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-b-2xl rounded-t-lg opacity-65"
            style={{ filter: `url(#kraft-grain-${filterId})` }}
          />

          {/* Top Tear Zone */}
          <div
            ref={stripRef}
            role="button"
            tabIndex={0}
            aria-label="Drag all the way across the top strip to rip open the vintage mailer"
            data-testid="mailer-tear-strip"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={() => {
              draggingRef.current = false;
              if (phase === 'sealed' && tearProgress > 0) setStoppedEarly(true);
            }}
            onContextMenu={(e) => e.preventDefault()}
            onKeyDown={handleKeyDown}
            style={{
              touchAction: 'none',
              userSelect: 'none',
              WebkitUserSelect: 'none',
              WebkitTouchCallout: 'none',
              perspective: 900,
            }}
            className="relative h-14 w-full cursor-grab select-none active:cursor-grabbing focus:outline-none focus-visible:ring-2 focus-visible:ring-teal"
          >
            {/* Revealed lighter raw paper-fiber jagged torn edge ONLY along ripped portion (0..tearProgress) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-14 overflow-hidden"
              style={{
                clipPath: `inset(0 ${Math.max(0, 100 - tearPct)}% 0 0)`,
              }}
            >
              <svg
                viewBox="0 0 320 56"
                preserveAspectRatio="none"
                className="h-full w-full"
              >
                {/* Raw pale inner paper fiber exposed along jagged rip */}
                <polygon points={tornFiberPolygon} fill="#F5ECD8" />
                <path
                  d={jaggedPath}
                  fill="none"
                  stroke="#B89B6E"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            {/* Perforated guide line ahead of the tear */}
            {!isDetached && (
              <svg
                viewBox="0 0 320 56"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-full w-full opacity-55"
              >
                <path
                  d={jaggedPath}
                  fill="none"
                  stroke="#9C7D52"
                  strokeWidth="1.4"
                  strokeDasharray="4 4"
                />
              </svg>
            )}

            {/* Physical Kraft Tear Strip — curls along dragged progress, then falls off screen with gravity */}
            <motion.div
              data-testid="mailer-tear-strip-piece"
              data-phase={phase}
              animate={
                isDetached
                  ? {
                      x: 46,
                      y: 440,
                      rotate: 28,
                      rotateX: -18,
                      opacity: 0,
                    }
                  : {
                      x: tearProgress * 22,
                      y: -tearProgress * 10,
                      rotate: tearProgress * 4.5,
                      rotateX: tearProgress * 22,
                      opacity: 1,
                    }
              }
              transition={
                isDetached
                  ? {
                      duration: 0.54 * speedMultiplier,
                      ease: [0.55, 0, 1, 0.45],
                    }
                  : { duration: 0.04 }
              }
              style={{ transformOrigin: 'right center' }}
              className="relative z-10 h-full w-full"
            >
              {/* Jagged strip SVG backing */}
              <svg
                viewBox="0 0 320 56"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="absolute inset-0 h-full w-full drop-shadow-xs"
              >
                <path
                  d={stripShapePath}
                  fill="#DEC6A0"
                  stroke="#BFA377"
                  strokeWidth="1.1"
                />
              </svg>

              {/* Strip prompt & pull tab */}
              <div className="relative z-10 flex h-11 items-center justify-between px-3.5">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-[#5C4527]">
                  <Scissors className="h-3.5 w-3.5 text-crimson" aria-hidden="true" />
                  <span>
                    {tearProgress > 0.05 && tearProgress < MAILER_TEAR_DETACH_THRESHOLD
                      ? `Torn ${tearPct}% — keep pulling →`
                      : 'Drag all the way across →'}
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className="h-4 w-4 rounded-full border border-[#A8885C] bg-[#F7EEDB]"
                />
              </div>
            </motion.div>
          </div>

          {/* Stamped Postmark + Postage Stamp + Address Card */}
          <div className="relative flex h-[calc(100%-3.5rem)] flex-col justify-between p-4 text-left">
            <div className="flex items-start justify-between gap-2">
              <div
                aria-hidden="true"
                className="flex h-12 w-12 -rotate-12 flex-col items-center justify-center rounded-full border border-dashed border-crimson/55 text-[7px] font-bold uppercase tracking-wider text-crimson/75"
              >
                <span>ADORELET</span>
                <span>POST</span>
              </div>

              <div
                aria-hidden="true"
                className="flex h-12 w-10 flex-col items-center justify-center rounded border-2 border-dotted border-ivory bg-teal/88 p-1 text-ivory shadow-xs"
              >
                <span className="text-[11px] leading-none">✿</span>
                <span className="mt-1 text-[7px] font-semibold uppercase tracking-widest">
                  LOVE
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-[#D4C3A3] bg-ivory/95 px-3.5 py-2.5 shadow-2xs">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-subtle">
                Deliver To
              </p>
              <p className="truncate font-hand text-2xl font-semibold leading-tight text-ink">
                {recipientPreview?.trim() || 'Someone Special'}
              </p>
            </div>
          </div>
        </div>
      </div>

      <p
        data-testid="mailer-tear-status"
        className={`mt-4 text-xs font-semibold tracking-wide ${
          isDarkTheme
            ? stoppedEarly && phase === 'sealed'
              ? 'text-[#F5B2BE]'
              : 'text-[#E8DFCE]/85'
            : stoppedEarly && phase === 'sealed'
              ? 'text-rose-deep'
              : 'text-ink-muted'
        }`}
      >
        {phase === 'falling'
          ? 'Strip torn off — unsealing...'
          : phase === 'sliding'
            ? 'Opening keepsake...'
            : stoppedEarly
              ? 'Keep tearing to the edge →'
              : 'Rip the kraft strip 100% across to open'}
      </p>
    </div>
  );
}
