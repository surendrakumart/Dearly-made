import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import {
  generateConstellationHeartPoints,
  type NebulaPalette,
} from '../../utils/memoryUniverse';

interface ConstellationHoldUnlockProps {
  teaser: string;
  palette: NebulaPalette;
  onUnlocked: () => void;
}

const HOLD_DURATION_MS = 1480;

export function ConstellationHoldUnlock({
  teaser,
  palette,
  onUnlocked,
}: ConstellationHoldUnlockProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onUnlockedRef = useRef(onUnlocked);
  onUnlockedRef.current = onUnlocked;

  const isHoldingRef = useRef(false);
  const progressRef = useRef(0);
  const shockwaveRef = useRef(0);
  const completedRef = useRef(false);
  const lastHapticStepRef = useRef(0);

  const [uiProgress, setUiProgress] = useState(0);
  const [holding, setHolding] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const heartPts = generateConstellationHeartPoints(18);
    const bgStars = Array.from({ length: 130 }, (_, i) => ({
      nx: ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1,
      ny: ((Math.cos(i * 78.233) * 19341.123) % 1 + 1) % 1,
      r: 0.6 + (i % 4) * 0.45,
      twinkle: (i * 0.7) % (Math.PI * 2),
      speed: 0.7 + (i % 5) * 0.25,
    }));

    let width = window.innerWidth;
    let height = window.innerHeight;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let lastTs = performance.now();
    let uiSyncAccum = 0;

    const render = (ts: number) => {
      const rawDt = Math.max(0, (ts - lastTs) / 1000);
      const holdDt = Math.min(0.25, rawDt);
      lastTs = ts;
      const t = ts * 0.001;

      if (!completedRef.current) {
        if (isHoldingRef.current) {
          const rate = prefersReducedMotion ? 2.4 : 1000 / HOLD_DURATION_MS;
          progressRef.current = Math.min(1, progressRef.current + holdDt * rate);

          const step = Math.floor(progressRef.current * 4);
          if (step > lastHapticStepRef.current) {
            lastHapticStepRef.current = step;
            if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
              try {
                navigator.vibrate(12);
              } catch {
                // Ignore vibrate restrictions
              }
            }
          }

          if (progressRef.current >= 1) {
            completedRef.current = true;
            shockwaveRef.current = 0.001;
            if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
              try {
                navigator.vibrate([16, 26, 22]);
              } catch {
                // Ignore vibrate restrictions
              }
            }
          }
        } else if (progressRef.current > 0) {
          progressRef.current = Math.max(0, progressRef.current - holdDt * 1.45);
          lastHapticStepRef.current = Math.floor(progressRef.current * 4);
        }
      } else {
        shockwaveRef.current = Math.min(1, shockwaveRef.current + holdDt * 1.85);
        if (shockwaveRef.current >= 1) {
          onUnlockedRef.current();
          return;
        }
      }

      uiSyncAccum += holdDt;
      if (uiSyncAccum >= 0.04) {
        uiSyncAccum = 0;
        setUiProgress(progressRef.current);
      }

      // Deep velvety cosmos backdrop
      const bgGrad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.46,
        12,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.78
      );
      bgGrad.addColorStop(0, palette.bgMid);
      bgGrad.addColorStop(0.55, palette.bgTop);
      bgGrad.addColorStop(1, palette.bgBottom);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Soft ambient nebula haze that brightens with hold progress
      const p = progressRef.current;
      const cx = width * 0.5;
      const cy = height * 0.48;
      const hazeRadius = Math.min(width, height) * (0.34 + p * 0.16);
      const haze = ctx.createRadialGradient(cx, cy, 4, cx, cy, hazeRadius);
      haze.addColorStop(0, `${palette.nebulaCore}${Math.round((0.12 + p * 0.24) * 255).toString(16).padStart(2, '0')}`);
      haze.addColorStop(0.55, `${palette.nebulaArm}${Math.round((0.06 + p * 0.12) * 255).toString(16).padStart(2, '0')}`);
      haze.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = haze;
      ctx.fillRect(0, 0, width, height);

      // Twinkling background starfield
      for (const s of bgStars) {
        const alpha = 0.24 + 0.55 * (0.5 + 0.5 * Math.sin(t * s.speed + s.twinkle));
        ctx.fillStyle = `rgba(255, 248, 240, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.nx * width, s.ny * height, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Constellation heart around the center hold ring
      const heartScale = Math.min(width, height) * 0.26;
      const litCount = Math.floor(p * heartPts.length);

      // Connect illuminated constellation edges
      if (litCount >= 1) {
        ctx.save();
        ctx.strokeStyle = palette.accentHex;
        ctx.lineWidth = 1.6;
        ctx.shadowBlur = 12;
        ctx.shadowColor = palette.heartPrimary;
        ctx.globalAlpha = 0.35 + p * 0.65;
        ctx.beginPath();
        for (let i = 0; i <= Math.min(litCount, heartPts.length); i += 1) {
          const pt = heartPts[i % heartPts.length];
          const px = cx + pt.nx * heartScale;
          const py = cy + pt.ny * heartScale;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Draw constellation star vertices
      for (let i = 0; i < heartPts.length; i += 1) {
        const pt = heartPts[i];
        const px = cx + pt.nx * heartScale;
        const py = cy + pt.ny * heartScale;
        const isLit = i <= litCount && p > 0.02;
        const starAlpha = isLit ? 0.96 : 0.22 + 0.12 * Math.sin(t * 2 + i);
        const radius = isLit ? pt.starSize * (1 + p * 0.35) : pt.starSize * 0.72;

        ctx.save();
        ctx.globalAlpha = starAlpha;
        ctx.fillStyle = isLit ? palette.heartHighlight : '#DCE4F5';
        if (isLit) {
          ctx.shadowBlur = 14;
          ctx.shadowColor = palette.heartPrimary;
        }
        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Radial starlight shockwave burst on 100% completion
      if (shockwaveRef.current > 0) {
        const sw = shockwaveRef.current;
        const maxR = Math.hypot(width, height) * 0.65;
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, 24 + sw * maxR, 0, Math.PI * 2);
        ctx.strokeStyle = palette.heartHighlight;
        ctx.globalAlpha = Math.max(0, 1 - sw);
        ctx.lineWidth = Math.max(1, 8 * (1 - sw));
        ctx.shadowBlur = 24;
        ctx.shadowColor = palette.heartPrimary;
        ctx.stroke();

        const flash = ctx.createRadialGradient(cx, cy, 0, cx, cy, 80 + sw * 340);
        flash.addColorStop(0, `rgba(255, 248, 238, ${Math.max(0, 0.55 * (1 - sw))})`);
        flash.addColorStop(1, 'rgba(255, 248, 238, 0)');
        ctx.fillStyle = flash;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [palette, prefersReducedMotion]);

  const startHold = () => {
    if (completedRef.current) return;
    isHoldingRef.current = true;
    setHolding(true);
  };

  const stopHold = () => {
    isHoldingRef.current = false;
    setHolding(false);
  };

  const ringCircumference = 2 * Math.PI * 52;
  const dashOffset = ringCircumference * (1 - uiProgress);

  return (
    <div
      data-testid="universe-stage-constellation"
      className="relative flex min-h-[100dvh] w-full flex-col items-center justify-center select-none bg-transparent"
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          width: '100vw',
          height: '100dvh',
          zIndex: 0,
          pointerEvents: 'none',
        }}
      />

      <div className="relative z-10 flex max-w-md flex-col items-center px-6 text-center">
        <p
          className="font-serif text-2xl italic tracking-wide text-[#FAF7F0] sm:text-3xl"
          style={{ textShadow: `0 0 22px ${palette.nebulaCore}88` }}
        >
          {teaser}
        </p>

        {/* Centered Luminous Press & Hold Ring */}
        <div className="mt-12 flex flex-col items-center">
          <button
            type="button"
            data-testid="constellation-hold-ring"
            aria-label="Press and hold to hold space and unlock your galaxy"
            onPointerDown={(e) => {
              e.preventDefault();
              startHold();
            }}
            onPointerUp={stopHold}
            onPointerCancel={stopHold}
            onPointerLeave={stopHold}
            onKeyDown={(e) => {
              if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                startHold();
              }
            }}
            onKeyUp={(e) => {
              if (e.key === ' ' || e.key === 'Enter') {
                stopHold();
              }
            }}
            onContextMenu={(e) => e.preventDefault()}
            style={{ touchAction: 'none', userSelect: 'none' }}
            className={`group relative flex h-36 w-36 items-center justify-center rounded-full transition-transform duration-200 focus-visible:outline-2 focus-visible:outline-[#F3C59B] ${
              holding ? 'scale-105' : 'hover:scale-[1.03]'
            }`}
          >
            {/* Outer ambient halo */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full blur-xl transition-opacity duration-300"
              style={{
                background: `radial-gradient(circle, ${palette.heartPrimary}55 0%, transparent 72%)`,
                opacity: holding ? 0.95 : 0.45,
              }}
            />

            {/* Progress Ring SVG */}
            <svg
              viewBox="0 0 120 120"
              className="absolute inset-0 h-full w-full -rotate-90"
              aria-hidden="true"
            >
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="rgba(16, 12, 26, 0.46)"
                stroke="rgba(255, 247, 236, 0.24)"
                strokeWidth="2"
              />
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                stroke={palette.accentHex}
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={dashOffset}
                style={{
                  filter: `drop-shadow(0 0 8px ${palette.heartPrimary})`,
                }}
              />
            </svg>

            {/* Inner glowing label */}
            <span className="relative z-10 flex flex-col items-center px-4 text-center">
              <span
                className="text-lg"
                style={{ color: palette.accentHex }}
                aria-hidden="true"
              >
                ✦
              </span>
              <span className="mt-1 text-[11px] font-medium lowercase tracking-[0.14em] text-[#FAF7F0]/90">
                {holding ? 'holding space...' : 'press & hold'}
              </span>
            </span>
          </button>

          <p className="mt-5 font-mono text-[11px] tracking-[0.2em] lowercase text-white/65">
            press &amp; hold to hold space
          </p>
        </div>
      </div>
    </div>
  );
}
