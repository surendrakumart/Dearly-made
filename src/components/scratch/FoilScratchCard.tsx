import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { useReducedMotion } from 'framer-motion';
import {
  DEFAULT_SCRATCH_SECRET_MESSAGE,
  SCRATCH_REVEAL_THRESHOLD,
  calculateClearedRatio,
  hasReachedScratchThreshold,
  resolveScratchDisplayPrompt,
} from '../../utils/scratchMath';

interface FoilFleck {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vRot: number;
  alpha: number;
  color: string;
}

const FOIL_FLECK_COLORS = ['#E7D7B9', '#D8C39E', '#C3A97E', '#F4E8CF', '#AE8F5E'];

export interface FoilScratchCardProps {
  secretMessage: string;
  coverPrompt?: string;
  resetSeed?: number;
  interactive?: boolean;
  onRevealedChange?: (revealed: boolean) => void;
  className?: string;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i += 1) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines.slice(0, 3);
}

/**
 * Paints a realistic brushed antique-gold & champagne metallic foil layer
 * with fine micro-grain, diagonal metallic sheen, hairline inset frame,
 * and embossed "Scratch to reveal" lettering.
 */
function paintMetallicFoil(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  coverPrompt: string
): void {
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.clearRect(0, 0, width, height);

  // 1. Multi-stop brushed champagne & antique-gold metallic gradient
  const baseGrad = ctx.createLinearGradient(0, 0, width, height);
  baseGrad.addColorStop(0.0, '#C7AE83');
  baseGrad.addColorStop(0.18, '#DFCCA9');
  baseGrad.addColorStop(0.36, '#E9DAC0');
  baseGrad.addColorStop(0.52, '#C8AE82');
  baseGrad.addColorStop(0.71, '#E7D7B9');
  baseGrad.addColorStop(0.86, '#D8C39E');
  baseGrad.addColorStop(1.0, '#BE9F71');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Diagonal soft metallic sheen band for authentic foil luster
  const sheenGrad = ctx.createLinearGradient(width * 0.1, 0, width * 0.9, height);
  sheenGrad.addColorStop(0.0, 'rgba(255, 250, 238, 0)');
  sheenGrad.addColorStop(0.32, 'rgba(255, 249, 232, 0.28)');
  sheenGrad.addColorStop(0.45, 'rgba(255, 252, 242, 0.42)');
  sheenGrad.addColorStop(0.58, 'rgba(174, 141, 90, 0.14)');
  sheenGrad.addColorStop(0.78, 'rgba(255, 248, 230, 0.22)');
  sheenGrad.addColorStop(1.0, 'rgba(145, 114, 68, 0.12)');
  ctx.fillStyle = sheenGrad;
  ctx.fillRect(0, 0, width, height);

  // 3. Brushed horizontal & subtle diagonal micro-hairlines
  ctx.lineWidth = 0.75;
  for (let y = 0; y < height; y += 3) {
    const shade = (y * 17) % 11;
    ctx.strokeStyle =
      shade < 5
        ? `rgba(255, 250, 236, ${(0.04 + shade * 0.015).toFixed(3)})`
        : `rgba(128, 99, 58, ${(0.03 + (shade - 5) * 0.011).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(width, y + ((y % 6) - 3) * 0.45);
    ctx.stroke();
  }

  // 4. Deterministic metallic foil micro-grain specks
  let seed = 90210;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const grainCount = Math.min(2600, Math.round((width * height) / 48));
  for (let i = 0; i < grainCount; i += 1) {
    const gx = nextRand() * width;
    const gy = nextRand() * height;
    const bright = nextRand() > 0.46;
    ctx.fillStyle = bright
      ? `rgba(255, 251, 240, ${(0.08 + nextRand() * 0.14).toFixed(3)})`
      : `rgba(116, 89, 50, ${(0.06 + nextRand() * 0.11).toFixed(3)})`;
    ctx.fillRect(gx, gy, 1.25, 1.25);
  }

  // 5. Recessed inner antique-gold hairline border (embossed foil impression)
  const pad = Math.max(12, Math.round(Math.min(width, height) * 0.055));
  ctx.strokeStyle = 'rgba(255, 251, 240, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(pad + 1, pad + 1, width - pad * 2, height - pad * 2);

  ctx.strokeStyle = 'rgba(124, 96, 56, 0.42)';
  ctx.lineWidth = 1;
  ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2);

  // Subtle corner diamond ornaments
  const cornerPts = [
    [pad + 10, pad + 10],
    [width - pad - 10, pad + 10],
    [pad + 10, height - pad - 10],
    [width - pad - 10, height - pad - 10],
  ];
  for (const [cx, cy] of cornerPts) {
    ctx.fillStyle = 'rgba(124, 96, 56, 0.38)';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 3.5);
    ctx.lineTo(cx + 3.5, cy);
    ctx.lineTo(cx, cy + 3.5);
    ctx.lineTo(cx - 3.5, cy);
    ctx.closePath();
    ctx.fill();
  }

  // 6. Embossed lettering ("SCRATCH TO REVEAL" + sender cover prompt)
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const centerX = width / 2;
  const centerY = height / 2;

  const titleSize = Math.max(11, Math.min(13, Math.round(width * 0.028)));
  ctx.font = `600 ${titleSize}px "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif`;

  // Subtle highlight + shadow for true embossed stamp depth
  const drawEmbossedText = (text: string, x: number, y: number) => {
    ctx.fillStyle = 'rgba(255, 251, 242, 0.68)';
    ctx.fillText(text, x, y + 1);
    ctx.fillStyle = 'rgba(92, 70, 39, 0.82)';
    ctx.fillText(text, x, y);
  };

  drawEmbossedText('S C R A T C H   T O   R E V E A L', centerX, centerY - 26);

  // Hairline rule under heading
  ctx.strokeStyle = 'rgba(118, 91, 52, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(centerX - 38, centerY - 12);
  ctx.lineTo(centerX + 38, centerY - 12);
  ctx.stroke();

  const promptFontSize = Math.max(17, Math.min(23, Math.round(width * 0.048)));
  ctx.font = `italic 500 ${promptFontSize}px "Cormorant Garamond", Georgia, serif`;
  const lines = wrapCanvasText(ctx, coverPrompt, width - pad * 3.4);
  const lineHeight = promptFontSize * 1.24;
  const startY = centerY + 12 - ((lines.length - 1) * lineHeight) / 2;
  lines.forEach((line, idx) => {
    drawEmbossedText(line, centerX, startY + idx * lineHeight);
  });

  ctx.restore();
}

export function FoilScratchCard({
  secretMessage,
  coverPrompt,
  resetSeed = 0,
  interactive = true,
  onRevealedChange,
  className = '',
}: FoilScratchCardProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const containerRef = useRef<HTMLDivElement | null>(null);
  const foilCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const flecksCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const lastRatioCheckRef = useRef(0);
  const lastVibrateRef = useRef(0);
  const flecksRef = useRef<FoilFleck[]>([]);
  const rafRef = useRef<number | null>(null);
  const sizeRef = useRef<{ width: number; height: number; dpr: number }>({
    width: 0,
    height: 0,
    dpr: 1,
  });

  const [clearedRatio, setClearedRatio] = useState(0);
  const [revealed, setRevealed] = useState(false);

  const resolvedPrompt = resolveScratchDisplayPrompt(coverPrompt);
  const displayMessage =
    secretMessage.trim().length > 0
      ? secretMessage
      : DEFAULT_SCRATCH_SECRET_MESSAGE;

  const stopFleckLoop = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const runFleckLoop = useCallback(() => {
    if (rafRef.current !== null) return;

    const tick = () => {
      const canvas = flecksCanvasRef.current;
      const { width, height } = sizeRef.current;
      if (!canvas || width <= 0 || height <= 0) {
        rafRef.current = null;
        return;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafRef.current = null;
        return;
      }

      ctx.clearRect(0, 0, width, height);
      const active: FoilFleck[] = [];

      for (const fleck of flecksRef.current) {
        fleck.x += fleck.vx;
        fleck.y += fleck.vy;
        fleck.vy += 0.13; // gentle gravity
        fleck.vx *= 0.985;
        fleck.rotation += fleck.vRot;
        fleck.alpha -= 0.026;

        if (fleck.alpha > 0.02 && fleck.y < height + 16) {
          active.push(fleck);
          ctx.save();
          ctx.translate(fleck.x, fleck.y);
          ctx.rotate(fleck.rotation);
          ctx.globalAlpha = Math.max(0, fleck.alpha);
          ctx.fillStyle = fleck.color;
          ctx.fillRect(
            -fleck.size * 0.6,
            -fleck.size * 0.35,
            fleck.size * 1.2,
            fleck.size * 0.7
          );
          ctx.restore();
        }
      }

      flecksRef.current = active;
      if (active.length > 0) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    };

    rafRef.current = window.requestAnimationFrame(tick);
  }, []);

  const spawnFlecks = useCallback(
    (x: number, y: number) => {
      if (prefersReducedMotion) return;
      const count = 4;
      for (let i = 0; i < count; i += 1) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 0.7 + Math.random() * 2.1;
        flecksRef.current.push({
          x: x + (Math.random() - 0.5) * 14,
          y: y + (Math.random() - 0.5) * 14,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.85,
          size: 2 + Math.random() * 3.2,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.25,
          alpha: 0.85 + Math.random() * 0.15,
          color:
            FOIL_FLECK_COLORS[
              Math.floor(Math.random() * FOIL_FLECK_COLORS.length)
            ],
        });
      }
      if (flecksRef.current.length > 90) {
        flecksRef.current = flecksRef.current.slice(-90);
      }
      runFleckLoop();
    },
    [prefersReducedMotion, runFleckLoop]
  );

  // Initialize & repaint metallic foil layer cleanly on mount, resize, prompt change, or reset
  const initializeFoil = useCallback(() => {
    const container = containerRef.current;
    const foilCanvas = foilCanvasRef.current;
    const flecksCanvas = flecksCanvasRef.current;
    if (!container || !foilCanvas || !flecksCanvas) return;

    const rect = container.getBoundingClientRect();
    const width = Math.max(240, Math.round(rect.width));
    const height = Math.max(190, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    sizeRef.current = { width, height, dpr };

    foilCanvas.width = Math.round(width * dpr);
    foilCanvas.height = Math.round(height * dpr);
    foilCanvas.style.width = `${width}px`;
    foilCanvas.style.height = `${height}px`;

    flecksCanvas.width = Math.round(width * dpr);
    flecksCanvas.height = Math.round(height * dpr);
    flecksCanvas.style.width = `${width}px`;
    flecksCanvas.style.height = `${height}px`;

    const foilCtx = foilCanvas.getContext('2d', { willReadFrequently: true });
    const flecksCtx = flecksCanvas.getContext('2d');
    if (foilCtx) {
      foilCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      paintMetallicFoil(foilCtx, width, height, resolvedPrompt);
    }
    if (flecksCtx) {
      flecksCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      flecksCtx.clearRect(0, 0, width, height);
    }
    flecksRef.current = [];
  }, [resolvedPrompt]);

  useEffect(() => {
    setRevealed(false);
    setClearedRatio(0);
    onRevealedChange?.(false);
    isDrawingRef.current = false;
    lastPointRef.current = null;
    initializeFoil();
  }, [resetSeed, initializeFoil, onRevealedChange]);

  // Clear residual foil pixels right after the smooth 480ms dissolve completes
  useEffect(() => {
    if (!revealed) return;
    const timer = window.setTimeout(() => {
      const foilCanvas = foilCanvasRef.current;
      if (!foilCanvas) return;
      const ctx = foilCanvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, foilCanvas.width, foilCanvas.height);
      ctx.restore();
    }, prefersReducedMotion ? 0 : 500);
    return () => window.clearTimeout(timer);
  }, [revealed, prefersReducedMotion]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return;

    let prevWidth = Math.round(container.getBoundingClientRect().width);
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const nextWidth = Math.round(entry.contentRect.width);
      // Only repaint on meaningful width change when not yet revealed
      if (Math.abs(nextWidth - prevWidth) >= 12 && !revealed) {
        prevWidth = nextWidth;
        initializeFoil();
      }
    });
    observer.observe(container);
    return () => {
      observer.disconnect();
      stopFleckLoop();
    };
  }, [initializeFoil, revealed, stopFleckLoop]);

  const measureAndMaybeReveal = useCallback(
    (force = false) => {
      if (revealed) return;
      const now = performance.now();
      if (!force && now - lastRatioCheckRef.current < 130) return;
      lastRatioCheckRef.current = now;

      const foilCanvas = foilCanvasRef.current;
      if (!foilCanvas || foilCanvas.width === 0 || foilCanvas.height === 0) return;
      const ctx = foilCanvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;

      const imageData = ctx.getImageData(
        0,
        0,
        foilCanvas.width,
        foilCanvas.height
      );
      const ratio = calculateClearedRatio(imageData.data, 128, 6);
      setClearedRatio(ratio);

      if (hasReachedScratchThreshold(ratio, SCRATCH_REVEAL_THRESHOLD)) {
        setRevealed(true);
        setClearedRatio(1);
        onRevealedChange?.(true);
      }
    },
    [onRevealedChange, revealed]
  );

  const eraseSegment = useCallback(
    (from: { x: number; y: number }, to: { x: number; y: number }) => {
      const foilCanvas = foilCanvasRef.current;
      if (!foilCanvas) return;
      const ctx = foilCanvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;

      const { dpr } = sizeRef.current;
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 42;

      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();

      // Organic micro-feathered edge dabs for authentic coin-scratched foil
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const dist = Math.hypot(dx, dy);
      const steps = Math.max(1, Math.ceil(dist / 10));
      for (let i = 0; i <= steps; i += 1) {
        const t = i / steps;
        const px = from.x + dx * t;
        const py = from.y + dy * t;
        ctx.beginPath();
        ctx.arc(px, py, 20, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
    []
  );

  const getLocalPoint = (
    event: ReactPointerEvent<HTMLCanvasElement>
  ): { x: number; y: number } => {
    const canvas = foilCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
  };

  const triggerSubtleHaptic = () => {
    const now = performance.now();
    if (now - lastVibrateRef.current < 90) return;
    lastVibrateRef.current = now;
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(10);
      }
    } catch {
      // Ignore unsupported environments
    }
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!interactive || revealed) return;
    // Prevent parent swipeable card stack / book page drag from stealing the scratch gesture
    event.stopPropagation();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const pt = getLocalPoint(event);
    isDrawingRef.current = true;
    lastPointRef.current = pt;
    eraseSegment(pt, { x: pt.x + 0.5, y: pt.y + 0.5 });
    spawnFlecks(pt.x, pt.y);
    triggerSubtleHaptic();
    measureAndMaybeReveal(false);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!interactive || revealed || !isDrawingRef.current) return;
    event.stopPropagation();
    const pt = getLocalPoint(event);
    const prev = lastPointRef.current ?? pt;
    eraseSegment(prev, pt);
    lastPointRef.current = pt;
    spawnFlecks(pt.x, pt.y);
    triggerSubtleHaptic();
    measureAndMaybeReveal(false);
  };

  const handlePointerEnd = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    event.stopPropagation();
    isDrawingRef.current = false;
    lastPointRef.current = null;
    try {
      event.currentTarget.releasePointerCapture?.(event.pointerId);
    } catch {
      // Ignore if pointer capture already released
    }
    measureAndMaybeReveal(true);
  };

  const handleManualReveal = () => {
    setRevealed(true);
    setClearedRatio(1);
    onRevealedChange?.(true);
  };

  const percentCleared = Math.min(100, Math.round(clearedRatio * 100));

  return (
    <div
      data-testid="foil-scratch-card"
      data-revealed={revealed ? 'true' : 'false'}
      data-cleared-percent={percentCleared}
      className={`relative mx-auto w-full max-w-[460px] select-none ${className}`}
    >
      {/* Outer cream-bordered heirloom stationery frame */}
      <div className="rounded-[24px] border border-[#D8C39E] bg-[#FAF7F0] p-3 shadow-[0_18px_40px_rgba(25,39,30,0.12)] sm:p-3.5">
        <div
          ref={containerRef}
          className="relative flex min-h-[224px] w-full flex-col items-center justify-center overflow-hidden rounded-[16px] border border-[#DFCFAF]/90 bg-[#FAF7F0] px-6 py-8 text-center sm:min-h-[250px] sm:px-8"
          style={{
            backgroundImage:
              'radial-gradient(circle at 22% 18%, rgba(216,195,158,0.16), transparent 56%), radial-gradient(circle at 82% 84%, rgba(197,209,198,0.22), transparent 58%)',
          }}
        >
          {/* Delicate inner stationery hairline */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-2.5 rounded-[12px] border border-[#D8C39E]/55"
          />

          {/* Hidden Secret Message underneath the metallic foil */}
          <div className="relative z-0 max-w-sm space-y-2.5">
            <p className="font-hand text-xl font-medium text-[#7A5D3B]">
              A secret note for you
            </p>
            <p
              data-testid="scratch-secret-message"
              className="whitespace-pre-wrap font-serif text-xl font-medium leading-relaxed text-[#233329] sm:text-2xl"
            >
              {displayMessage}
            </p>
          </div>

          {/* Interactive Metallic Gold Foil Overlay Canvas */}
          <canvas
            ref={foilCanvasRef}
            data-testid="scratch-foil-canvas"
            aria-label={`Metallic gold foil scratch surface: ${resolvedPrompt}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            style={{
              touchAction: 'none',
              opacity: revealed ? 0 : 1,
              transition: prefersReducedMotion
                ? 'none'
                : 'opacity 480ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
            className={`absolute inset-0 z-10 h-full w-full cursor-crosshair ${
              revealed ? 'pointer-events-none' : ''
            }`}
          />

          {/* Shimmering Gold Foil Flecks Particle Layer */}
          <canvas
            ref={flecksCanvasRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 h-full w-full"
          />
        </div>
      </div>

      {/* Subtle status & keyboard accessibility fallback below the card */}
      <div className="mt-2.5 flex items-center justify-between px-1 text-xs text-ink-muted">
        <span data-testid="scratch-progress" className="tabular-nums">
          {revealed
            ? 'Secret note revealed'
            : percentCleared > 0
              ? `${percentCleared}% scratched — keep going`
              : 'Swipe or drag across the gold foil'}
        </span>

        {!revealed && interactive && (
          <button
            type="button"
            data-testid="scratch-reveal-accessible-btn"
            onClick={handleManualReveal}
            className="font-medium text-teal-dark underline decoration-[#D8C39E] underline-offset-4 transition-colors hover:text-ink"
          >
            Tap to reveal
          </button>
        )}
      </div>
    </div>
  );
}
