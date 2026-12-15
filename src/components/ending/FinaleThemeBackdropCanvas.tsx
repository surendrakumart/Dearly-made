import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
import type { FinaleBannerThemeId } from '../../utils/scrapbookStationery';

interface FinaleThemeBackdropCanvasProps {
  themeId: FinaleBannerThemeId;
}

interface SeasonalParticle {
  xNorm: number;
  yNorm: number;
  size: number;
  speedY: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  rot: number;
  rotSpeed: number;
  variant: number;
  alpha: number;
}

interface ShootingStar {
  xNorm: number;
  yNorm: number;
  vx: number;
  vy: number;
  len: number;
  life: number;
  maxLife: number;
  cooldown: number;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawCherryBlossom(
  ctx: CanvasRenderingContext2D,
  size: number,
  isFullBlossom: boolean,
  variant: number,
  tumble: number
) {
  if (!isFullBlossom) {
    // Single notched sakura petal twirling
    ctx.save();
    ctx.scale(1, 0.52 + 0.48 * Math.abs(Math.cos(tumble)));
    const pGrad = ctx.createRadialGradient(0, -size * 0.15, 1, 0, 0, size);
    pGrad.addColorStop(0, variant % 2 === 0 ? '#FFE8EF' : '#FFF1F5');
    pGrad.addColorStop(0.65, variant % 2 === 0 ? '#F9B2C7' : '#F69EB8');
    pGrad.addColorStop(1, '#EA7C9E');
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.moveTo(0, size * 0.45);
    ctx.bezierCurveTo(-size * 0.48, size * 0.15, -size * 0.45, -size * 0.45, -size * 0.12, -size * 0.5);
    ctx.lineTo(0, -size * 0.36);
    ctx.lineTo(size * 0.12, -size * 0.5);
    ctx.bezierCurveTo(size * 0.45, -size * 0.45, size * 0.48, size * 0.15, 0, size * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }

  // 5-petal sakura blossom with notched tips and golden stamen center
  const petalR = size * 0.54;
  for (let p = 0; p < 5; p += 1) {
    ctx.save();
    ctx.rotate((p / 5) * Math.PI * 2);
    const g = ctx.createRadialGradient(0, 0, 1, 0, -petalR * 0.6, petalR);
    g.addColorStop(0, '#E96F95');
    g.addColorStop(0.35, '#F9BACD');
    g.addColorStop(1, '#FFF3F7');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-petalR * 0.42, -petalR * 0.25, -petalR * 0.46, -petalR * 0.85, -petalR * 0.14, -petalR);
    ctx.lineTo(0, -petalR * 0.82);
    ctx.lineTo(petalR * 0.14, -petalR);
    ctx.bezierCurveTo(petalR * 0.46, -petalR * 0.85, petalR * 0.42, -petalR * 0.25, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Tiny stamen crown
  ctx.fillStyle = '#FFE49C';
  for (let s = 0; s < 6; s += 1) {
    const a = (s / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * size * 0.1, Math.sin(a) * size * 0.1, Math.max(0.8, size * 0.04), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawAutumnLeaf(
  ctx: CanvasRenderingContext2D,
  size: number,
  variant: number
) {
  const palettes = [
    { light: '#E34E2B', dark: '#961E14', vein: '#FFB48A' },
    { light: '#EA8124', dark: '#A83F10', vein: '#FFD29E' },
    { light: '#EBB234', dark: '#B06E12', vein: '#FFF0B8' },
    { light: '#C42E22', dark: '#731411', vein: '#F59F8E' },
  ];
  const pal = palettes[variant % palettes.length];
  const s = size * 0.56;

  const grad = ctx.createLinearGradient(0, s, 0, -s);
  grad.addColorStop(0, pal.dark);
  grad.addColorStop(1, pal.light);
  ctx.fillStyle = grad;

  if (variant % 3 === 2) {
    // Lobed oak leaf
    ctx.beginPath();
    ctx.moveTo(0, s * 0.92);
    ctx.lineTo(0, s * 0.65);
    ctx.bezierCurveTo(-s * 0.35, s * 0.55, -s * 0.42, s * 0.25, -s * 0.24, s * 0.14);
    ctx.bezierCurveTo(-s * 0.55, s * 0.04, -s * 0.52, -s * 0.32, -s * 0.22, -s * 0.38);
    ctx.bezierCurveTo(-s * 0.44, -s * 0.62, -s * 0.22, -s * 0.9, 0, -s * 0.95);
    ctx.bezierCurveTo(s * 0.22, -s * 0.9, s * 0.44, -s * 0.62, s * 0.22, -s * 0.38);
    ctx.bezierCurveTo(s * 0.52, -s * 0.32, s * 0.55, s * 0.04, s * 0.24, s * 0.14);
    ctx.bezierCurveTo(s * 0.42, s * 0.25, s * 0.35, s * 0.55, 0, s * 0.65);
    ctx.closePath();
    ctx.fill();
  } else {
    // Detailed 5-pointed maple leaf
    ctx.beginPath();
    ctx.moveTo(0, s * 0.58);
    ctx.lineTo(-s * 0.18, s * 0.42);
    ctx.lineTo(-s * 0.68, s * 0.48);
    ctx.lineTo(-s * 0.5, s * 0.16);
    ctx.lineTo(-s * 0.92, -s * 0.06);
    ctx.lineTo(-s * 0.48, -s * 0.24);
    ctx.lineTo(-s * 0.56, -s * 0.58);
    ctx.lineTo(-s * 0.22, -s * 0.46);
    ctx.lineTo(0, -s * 0.96);
    ctx.lineTo(s * 0.22, -s * 0.46);
    ctx.lineTo(s * 0.56, -s * 0.58);
    ctx.lineTo(s * 0.48, -s * 0.24);
    ctx.lineTo(s * 0.92, -s * 0.06);
    ctx.lineTo(s * 0.5, s * 0.16);
    ctx.lineTo(s * 0.68, s * 0.48);
    ctx.lineTo(s * 0.18, s * 0.42);
    ctx.closePath();
    ctx.fill();

    // Stem + veins
    ctx.strokeStyle = pal.dark;
    ctx.lineWidth = Math.max(1, size * 0.055);
    ctx.beginPath();
    ctx.moveTo(0, s * 0.56);
    ctx.lineTo(0, s * 0.96);
    ctx.stroke();

    ctx.strokeStyle = pal.vein;
    ctx.globalAlpha *= 0.55;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(0, s * 0.5);
    ctx.lineTo(0, -s * 0.78);
    ctx.moveTo(0, s * 0.15);
    ctx.lineTo(-s * 0.68, -s * 0.04);
    ctx.moveTo(0, s * 0.15);
    ctx.lineTo(s * 0.68, -s * 0.04);
    ctx.stroke();
  }
}

function drawRosePetal(
  ctx: CanvasRenderingContext2D,
  size: number,
  variant: number,
  tumble: number
) {
  const colors = [
    { rim: '#E97C94', mid: '#B72645', base: '#690D21' },
    { rim: '#F7C2CE', mid: '#DD738C', base: '#962943' },
    { rim: '#D94362', mid: '#9B1733', base: '#540819' },
  ];
  const pal = colors[variant % colors.length];
  ctx.scale(1, 0.56 + 0.44 * Math.abs(Math.cos(tumble)));

  const s = size * 0.52;
  const grad = ctx.createRadialGradient(0, s * 0.28, 1, 0, -s * 0.2, s * 1.1);
  grad.addColorStop(0, pal.base);
  grad.addColorStop(0.55, pal.mid);
  grad.addColorStop(1, pal.rim);

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.78);
  ctx.bezierCurveTo(-s * 0.85, s * 0.52, -s * 0.95, -s * 0.35, -s * 0.25, -s * 0.78);
  ctx.bezierCurveTo(-s * 0.05, -s * 0.92, s * 0.12, -s * 0.88, s * 0.32, -s * 0.75);
  ctx.bezierCurveTo(s * 0.95, -s * 0.32, s * 0.82, s * 0.55, 0, s * 0.78);
  ctx.closePath();
  ctx.fill();
}

export function FinaleThemeBackdropCanvas({
  themeId,
}: FinaleThemeBackdropCanvasProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rand = mulberry32(
      themeId === 'cherry_blossom'
        ? 1141
        : themeId === 'autumn_maple'
          ? 2287
          : themeId === 'velvet_rose'
            ? 3391
            : themeId === 'starry_midnight'
              ? 4473
              : 5569
    );

    const count =
      themeId === 'starry_midnight' || themeId === 'candlelit_ivory' ? 46 : 34;

    const particles: SeasonalParticle[] = Array.from({ length: count }, (_, i) => ({
      xNorm: rand(),
      yNorm: rand(),
      size:
        themeId === 'starry_midnight'
          ? 3 + rand() * 7
          : themeId === 'candlelit_ivory'
            ? 8 + rand() * 16
            : 12 + rand() * 14,
      speedY:
        themeId === 'starry_midnight'
          ? 0.02 + rand() * 0.035
          : themeId === 'candlelit_ivory'
            ? 0.025 + rand() * 0.04
            : 0.055 + rand() * 0.075,
      swayAmp: 12 + rand() * 22,
      swayFreq: 0.9 + rand() * 1.4,
      phase: rand() * Math.PI * 2,
      rot: rand() * Math.PI * 2,
      rotSpeed: (rand() - 0.5) * 1.6,
      variant: i,
      alpha: 0.58 + rand() * 0.38,
    }));

    const shootingStars: ShootingStar[] =
      themeId === 'starry_midnight'
        ? Array.from({ length: 3 }, (_, i) => ({
            xNorm: 0.1 + rand() * 0.65,
            yNorm: 0.05 + rand() * 0.35,
            vx: 0.36 + rand() * 0.22,
            vy: 0.22 + rand() * 0.16,
            len: 52 + rand() * 48,
            life: 0,
            maxLife: 0.8 + rand() * 0.45,
            cooldown: i * 1.4 + rand() * 1.2,
          }))
        : [];

    let width = 0;
    let height = 0;
    let dpr = 1;

    const resize = () => {
      const rect = parent.getBoundingClientRect();
      width = Math.max(200, Math.round(rect.width));
      height = Math.max(200, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(parent);

    let rafId = 0;
    let lastTs = performance.now();

    const drawFrame = (now: number) => {
      const dt = prefersReducedMotion
        ? 0
        : Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const timeSec = now * 0.001;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        if (!prefersReducedMotion) {
          p.yNorm += p.speedY * dt;
          p.rot += p.rotSpeed * dt;
          if (p.yNorm > 1.08) {
            p.yNorm = -0.08;
            p.xNorm = (p.xNorm + 0.37) % 1;
          }
        }

        const px =
          p.xNorm * width +
          Math.sin(timeSec * p.swayFreq + p.phase) * p.swayAmp;
        const py = p.yNorm * height;

        ctx.save();
        ctx.translate(px, py);

        if (themeId === 'cherry_blossom') {
          ctx.globalAlpha = p.alpha;
          ctx.rotate(p.rot);
          drawCherryBlossom(
            ctx,
            p.size,
            p.variant % 3 === 0,
            p.variant,
            timeSec * 1.4 + p.phase
          );
        } else if (themeId === 'autumn_maple') {
          ctx.globalAlpha = p.alpha;
          const swayAngle = Math.sin(timeSec * p.swayFreq + p.phase) * 0.45;
          ctx.rotate(p.rot * 0.45 + swayAngle);
          drawAutumnLeaf(ctx, p.size * 1.15, p.variant);
        } else if (themeId === 'velvet_rose') {
          ctx.globalAlpha = p.alpha;
          ctx.rotate(p.rot);
          drawRosePetal(ctx, p.size, p.variant, timeSec * 1.3 + p.phase);
        } else if (themeId === 'starry_midnight') {
          const twinkle =
            0.55 + 0.45 * Math.sin(timeSec * 2.8 + p.phase);
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = p.alpha * twinkle;

          // Golden stardust glow
          const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, p.size * 2.2);
          glow.addColorStop(0, 'rgba(255, 248, 224, 0.95)');
          glow.addColorStop(0.45, 'rgba(243, 207, 160, 0.45)');
          glow.addColorStop(1, 'rgba(243, 207, 160, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 2.2, 0, Math.PI * 2);
          ctx.fill();

          if (p.variant % 3 === 0) {
            // Crisp 4-point star glint
            const ray = p.size * 1.9;
            ctx.fillStyle = 'rgba(255, 250, 234, 0.92)';
            ctx.beginPath();
            ctx.moveTo(-ray, 0);
            ctx.quadraticCurveTo(0, -1, ray, 0);
            ctx.quadraticCurveTo(0, 1, -ray, 0);
            ctx.moveTo(0, -ray);
            ctx.quadraticCurveTo(1, 0, 0, ray);
            ctx.quadraticCurveTo(-1, 0, 0, -ray);
            ctx.fill();
          }
        } else {
          // Candlelit Ivory: soft golden bokeh light flakes
          const twinkle =
            0.55 + 0.45 * Math.sin(timeSec * 1.8 + p.phase);
          ctx.globalAlpha = p.alpha * twinkle * 0.72;
          const g = ctx.createRadialGradient(0, 0, 0, 0, 0, p.size);
          g.addColorStop(0, 'rgba(255, 248, 222, 0.85)');
          g.addColorStop(0.65, 'rgba(242, 206, 128, 0.42)');
          g.addColorStop(0.88, 'rgba(225, 178, 92, 0.58)');
          g.addColorStop(1, 'rgba(225, 178, 92, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      // Gentle diagonal shooting stars for Starry Midnight
      if (themeId === 'starry_midnight' && !prefersReducedMotion) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const star of shootingStars) {
          if (star.cooldown > 0) {
            star.cooldown -= dt;
            continue;
          }
          star.life += dt;
          if (star.life >= star.maxLife) {
            star.life = 0;
            star.cooldown = 1.6 + rand() * 2.4;
            star.xNorm = 0.05 + rand() * 0.65;
            star.yNorm = 0.02 + rand() * 0.35;
            continue;
          }

          const prog = star.life / star.maxLife;
          const fade = Math.sin(prog * Math.PI);
          const sx = (star.xNorm + star.vx * star.life) * width;
          const sy = (star.yNorm + star.vy * star.life) * height;
          const ang = Math.atan2(star.vy, star.vx);
          const tx = sx - Math.cos(ang) * star.len;
          const ty = sy - Math.sin(ang) * star.len;

          const grad = ctx.createLinearGradient(tx, ty, sx, sy);
          grad.addColorStop(0, 'rgba(243, 207, 160, 0)');
          grad.addColorStop(0.7, `rgba(248, 218, 168, ${(0.55 * fade).toFixed(3)})`);
          grad.addColorStop(1, `rgba(255, 252, 240, ${(0.95 * fade).toFixed(3)})`);

          ctx.strokeStyle = grad;
          ctx.lineWidth = 2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(sx, sy);
          ctx.stroke();

          ctx.fillStyle = `rgba(255, 252, 242, ${fade.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, 2.1, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    if (prefersReducedMotion) {
      drawFrame(performance.now());
    } else {
      rafId = window.requestAnimationFrame(drawFrame);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro?.disconnect();
    };
  }, [themeId, prefersReducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="finale-theme-canvas"
      data-finale-theme={themeId}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 h-full w-full"
    />
  );
}
