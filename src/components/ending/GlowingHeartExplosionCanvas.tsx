import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';

interface GlowingHeartExplosionCanvasProps {
  active: boolean;
  onComplete?: () => void;
}

interface HeartParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vRot: number;
  alpha: number;
  life: number;
  maxLife: number;
  hue: string;
  glow: string;
}

const HEART_PALETTE = [
  { hue: '#F29BB0', glow: 'rgba(242, 155, 176, 0.72)' },
  { hue: '#F5CCA0', glow: 'rgba(245, 204, 160, 0.72)' },
  { hue: '#E06C88', glow: 'rgba(224, 108, 136, 0.7)' },
  { hue: '#FFF1E4', glow: 'rgba(255, 241, 228, 0.75)' },
  { hue: '#D8A6F0', glow: 'rgba(216, 166, 240, 0.65)' },
];

function drawSmoothHeart(
  ctx: CanvasRenderingContext2D,
  size: number
): void {
  const s = size * 0.5;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.45);
  ctx.bezierCurveTo(-s * 1.15, -s * 0.35, -s * 0.95, -s * 1.35, 0, -s * 0.45);
  ctx.bezierCurveTo(s * 0.95, -s * 1.35, s * 1.15, -s * 0.35, 0, s * 0.45);
  ctx.closePath();
}

export function GlowingHeartExplosionCanvas({
  active,
  onComplete,
}: GlowingHeartExplosionCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const prefersReducedMotion = Boolean(useReducedMotion());
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (!active) return;
    if (prefersReducedMotion) {
      const t = window.setTimeout(() => onCompleteRef.current?.(), 300);
      return () => window.clearTimeout(t);
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const originX = width * 0.5;
    const originY = height * 0.48;
    const count = width < 640 ? 64 : 96;

    const particles: HeartParticle[] = Array.from({ length: count }, (_, idx) => {
      const angle = (idx / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      const speed = 2.4 + Math.random() * 8.2;
      const swatch = HEART_PALETTE[idx % HEART_PALETTE.length];
      return {
        x: originX + (Math.random() - 0.5) * 18,
        y: originY + (Math.random() - 0.5) * 18,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.4,
        size: 9 + Math.random() * 14,
        rotation: (Math.random() - 0.5) * 0.7,
        vRot: (Math.random() - 0.5) * 0.055,
        alpha: 1,
        life: 0,
        maxLife: 1.45 + Math.random() * 0.9,
        hue: swatch.hue,
        glow: swatch.glow,
      };
    });

    let rafId = 0;
    let lastTs = performance.now();
    let elapsed = 0;

    const frame = (ts: number) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      elapsed += dt;

      ctx.clearRect(0, 0, width, height);

      // Soft central starlight ring flash during first 0.55s
      if (elapsed < 0.55) {
        const p = elapsed / 0.55;
        const radius = 18 + p * Math.min(width, height) * 0.38;
        ctx.save();
        ctx.beginPath();
        ctx.arc(originX, originY, radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(245, 204, 160, ${(1 - p) * 0.55})`;
        ctx.lineWidth = 3 * (1 - p);
        ctx.stroke();
        ctx.restore();
      }

      let alive = 0;
      for (const p of particles) {
        p.life += dt;
        if (p.life >= p.maxLife) continue;
        alive += 1;

        p.vx *= 0.982;
        p.vy = p.vy * 0.982 + 4.8 * dt;
        p.x += p.vx * 60 * dt;
        p.y += p.vy * 60 * dt;
        p.rotation += p.vRot * 60 * dt;

        const ratio = p.life / p.maxLife;
        p.alpha = ratio < 0.15 ? ratio / 0.15 : Math.max(0, 1 - (ratio - 0.15) / 0.85);

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.globalAlpha = p.alpha;
        ctx.shadowBlur = 14;
        ctx.shadowColor = p.glow;
        ctx.fillStyle = p.hue;
        drawSmoothHeart(ctx, p.size * (0.82 + 0.3 * (1 - ratio)));
        ctx.fill();
        ctx.restore();
      }

      if (alive > 0 && elapsed < 2.6) {
        rafId = window.requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, width, height);
        onCompleteRef.current?.();
      }
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [active, prefersReducedMotion]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      data-testid="glowing-heart-explosion-canvas"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[70]"
    />
  );
}
