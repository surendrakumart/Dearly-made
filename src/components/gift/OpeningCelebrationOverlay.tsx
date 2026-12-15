import { useEffect, useMemo, useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  DEFAULT_FLOWER_CURTAIN_THEME,
  generateBotanicalParticles,
  generateButterflyFlights,
  generateSparkleParticles,
  normalizeFlowerCurtainTheme,
  normalizeOpeningEffect,
  type ButterflySpecies,
  type FlowerCurtainThemeId,
  type OpeningEffectId,
  type SparkleParticleState,
} from '../../utils/openingEffects';
import { scheduleEffectAssetPreload } from '../../utils/preloadAssets';

interface OpeningCelebrationOverlayProps {
  effect?: OpeningEffectId;
  curtainTheme?: FlowerCurtainThemeId;
  active: boolean;
  darkMood?: boolean;
  density?: 'full' | 'preview';
  scope?: 'viewport' | 'container';
}

/* ============================================================================
 * 1. PHOTOREALISTIC BOTANICAL FLOWERS & FALLING PETALS
 * ============================================================================ */

function BotanicalFallLayer({
  curtainTheme,
  darkMood,
  density,
  reducedMotion,
}: {
  curtainTheme: FlowerCurtainThemeId;
  darkMood: boolean;
  density: 'full' | 'preview';
  reducedMotion: boolean;
}) {
  const petals = useMemo(
    () =>
      generateBotanicalParticles(
        density === 'preview' ? 12 : 22,
        4201,
        curtainTheme
      ),
    [curtainTheme, density]
  );

  if (reducedMotion) {
    // Calm, refined static botanical accent framing for reduced-motion preference
    return (
      <div
        data-testid="opening-effect-flowers"
        className="pointer-events-none absolute inset-0 overflow-hidden"
        aria-hidden="true"
      >
        {petals.slice(0, 6).map((petal, idx) => (
          <img
            key={petal.id}
            src={petal.assetSrc}
            alt=""
            decoding="async"
            className="absolute select-none object-contain"
            style={{
              left: `${8 + idx * 16}%`,
              top: `${10 + (idx % 3) * 24}%`,
              width: `${petal.sizePx}px`,
              height: `${petal.sizePx}px`,
              opacity: 0.72,
              transform: `rotate(${petal.rotateZStart}deg)`,
              filter: darkMood
                ? 'drop-shadow(0 8px 14px rgba(0,0,0,0.45))'
                : 'drop-shadow(0 6px 10px rgba(35,51,41,0.18))',
            }}
          />
        ))}
      </div>
    );
  }

  return (
    <div
      data-testid="opening-effect-flowers"
      className="pointer-events-none absolute inset-0 overflow-hidden"
      style={{ perspective: '920px' }}
      aria-hidden="true"
    >
      {petals.map((petal) => {
        const amp = petal.swayAmpPx * petal.swayDirection;
        const shadowFilter = darkMood
          ? 'drop-shadow(0 10px 16px rgba(0, 0, 0, 0.48))'
          : 'drop-shadow(0 8px 11px rgba(35, 51, 41, 0.2))';
        const blurPart = petal.blurPx > 0 ? `blur(${petal.blurPx}px) ` : '';

        return (
          <motion.div
            key={petal.id}
            className="absolute will-change-transform"
            style={{
              left: `${petal.leftPct}%`,
              top: '-14%',
              width: `${petal.sizePx}px`,
              height: `${petal.sizePx}px`,
              zIndex:
                petal.depth === 'foreground'
                  ? 3
                  : petal.depth === 'midground'
                    ? 2
                    : 1,
              transformStyle: 'preserve-3d',
            }}
            initial={{
              y: '-10vh',
              x: 0,
              opacity: 0,
              rotateZ: petal.rotateZStart,
              rotateX: 0,
              rotateY: 0,
            }}
            animate={{
              y: density === 'preview' ? '560px' : '118vh',
              x: [0, amp, -amp * 0.65, amp * 0.8, -amp * 0.35],
              opacity: [0, petal.opacity, petal.opacity, petal.opacity * 0.82, 0],
              rotateZ: [
                petal.rotateZStart,
                petal.rotateZStart + (petal.rotateZEnd - petal.rotateZStart) * 0.35,
                petal.rotateZStart + (petal.rotateZEnd - petal.rotateZStart) * 0.7,
                petal.rotateZEnd,
              ],
              rotateX: [0, petal.rotateXPeak, -petal.rotateXPeak * 0.7, petal.rotateXPeak * 0.5, 0],
              rotateY: [0, -petal.rotateYPeak, petal.rotateYPeak * 0.85, -petal.rotateYPeak * 0.5, 0],
            }}
            transition={{
              duration: petal.durationSec,
              delay: petal.delaySec,
              repeat: Infinity,
              ease: 'linear',
              x: {
                duration: petal.durationSec,
                delay: petal.delaySec,
                repeat: Infinity,
                ease: 'easeInOut',
              },
              rotateX: {
                duration: petal.durationSec * 0.9,
                delay: petal.delaySec,
                repeat: Infinity,
                ease: 'easeInOut',
              },
              rotateY: {
                duration: petal.durationSec * 0.82,
                delay: petal.delaySec,
                repeat: Infinity,
                ease: 'easeInOut',
              },
            }}
          >
            <img
              src={petal.assetSrc}
              alt=""
              decoding="async"
              draggable={false}
              className="h-full w-full select-none object-contain"
              style={{
                filter: `${blurPart}${shadowFilter}`,
              }}
            />
          </motion.div>
        );
      })}
    </div>
  );
}

/* ============================================================================
 * 2. REALISTIC OPTICAL BOKEH & SUNLIGHT SPARKLES (ADDITIVE CANVAS)
 * ============================================================================ */

const SPARKLE_PALETTES: Record<
  SparkleParticleState['hue'],
  { core: string; mid: string; rim: string }
> = {
  gold: {
    core: '255, 250, 232',
    mid: '240, 206, 134',
    rim: '216, 174, 96',
  },
  champagne: {
    core: '255, 252, 240',
    mid: '238, 217, 178',
    rim: '209, 181, 132',
  },
  ivory: {
    core: '255, 255, 250',
    mid: '250, 243, 224',
    rim: '231, 215, 185',
  },
  rose: {
    core: '255, 248, 244',
    mid: '246, 210, 198',
    rim: '226, 176, 162',
  },
};

function drawOpticalSparkleFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  particles: SparkleParticleState[],
  timeSec: number,
  darkMood: boolean
): void {
  ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  const intensityScale = darkMood ? 1.2 : 1.12;

  for (const p of particles) {
    const px = p.xNorm * width;
    const py = p.yNorm * height;
    const twinkle = 0.52 + 0.48 * Math.sin(timeSec * p.twinkleSpeed + p.phase);
    const alpha = Math.min(1, p.baseAlpha * twinkle * intensityScale);
    const palette = SPARKLE_PALETTES[p.hue];

    if (p.kind === 'bokeh') {
      // Soft out-of-focus optical bokeh ring with luminous outer edge
      const grad = ctx.createRadialGradient(px, py, 0, px, py, p.radiusPx);
      grad.addColorStop(0, `rgba(${palette.mid}, ${(alpha * 0.24).toFixed(3)})`);
      grad.addColorStop(0.58, `rgba(${palette.mid}, ${(alpha * 0.16).toFixed(3)})`);
      grad.addColorStop(0.8, `rgba(${palette.core}, ${(alpha * 0.62).toFixed(3)})`);
      grad.addColorStop(0.92, `rgba(${palette.rim}, ${(alpha * 0.25).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${palette.rim}, 0)`);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, py, p.radiusPx, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }

    if (p.kind === 'mote') {
      // Soft sunlit dust mote with multi-stop radial bloom
      const r = p.radiusPx * 2.4;
      const grad = ctx.createRadialGradient(px, py, 0, px, py, r);
      grad.addColorStop(0, `rgba(${palette.core}, ${(alpha * 0.92).toFixed(3)})`);
      grad.addColorStop(0.32, `rgba(${palette.mid}, ${(alpha * 0.45).toFixed(3)})`);
      grad.addColorStop(0.7, `rgba(${palette.rim}, ${(alpha * 0.14).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${palette.rim}, 0)`);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }

    // Delicate four-point crystalline optical glint + soft core bloom
    const glowR = p.radiusPx * 2.2;
    const bloom = ctx.createRadialGradient(px, py, 0, px, py, glowR);
    bloom.addColorStop(0, `rgba(${palette.core}, ${(alpha * 0.95).toFixed(3)})`);
    bloom.addColorStop(0.28, `rgba(${palette.mid}, ${(alpha * 0.42).toFixed(3)})`);
    bloom.addColorStop(1, `rgba(${palette.rim}, 0)`);
    ctx.fillStyle = bloom;
    ctx.beginPath();
    ctx.arc(px, py, glowR, 0, Math.PI * 2);
    ctx.fill();

    // Fine tapered four-point crystalline flare spikes
    const rayLen = p.radiusPx * (1.85 + twinkle * 0.95);
    const drawRay = (angleRad: number, len: number, widthPx: number, opacityFactor: number) => {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(angleRad);
      const rayGrad = ctx.createLinearGradient(-len, 0, len, 0);
      rayGrad.addColorStop(0, `rgba(${palette.mid}, 0)`);
      rayGrad.addColorStop(0.42, `rgba(${palette.core}, ${(alpha * opacityFactor * 0.55).toFixed(3)})`);
      rayGrad.addColorStop(0.5, `rgba(${palette.core}, ${(alpha * opacityFactor).toFixed(3)})`);
      rayGrad.addColorStop(0.58, `rgba(${palette.core}, ${(alpha * opacityFactor * 0.55).toFixed(3)})`);
      rayGrad.addColorStop(1, `rgba(${palette.mid}, 0)`);

      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(-len, 0);
      ctx.quadraticCurveTo(0, -widthPx, len, 0);
      ctx.quadraticCurveTo(0, widthPx, -len, 0);
      ctx.fill();
      ctx.restore();
    };

    drawRay(0, rayLen, 1.05, 0.95);
    drawRay(Math.PI / 2, rayLen, 1.05, 0.95);
    // Subtle secondary diagonal crystalline micro-rays
    drawRay(Math.PI / 4, rayLen * 0.48, 0.65, 0.45);
    drawRay(-Math.PI / 4, rayLen * 0.48, 0.65, 0.45);
  }

  ctx.restore();
}

function OpticalSparklesCanvas({
  darkMood,
  density,
  reducedMotion,
}: {
  darkMood: boolean;
  density: 'full' | 'preview';
  reducedMotion: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<SparkleParticleState[]>(
    generateSparkleParticles(density === 'preview' ? 28 : 46, 9183)
  );

  useEffect(() => {
    particlesRef.current = generateSparkleParticles(
      density === 'preview' ? 28 : 46,
      9183
    );
  }, [density]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId: number | null = null;
    let lastTs = performance.now();

    const resize = () => {
      const rect = parent.getBoundingClientRect();
      width = Math.max(100, Math.round(rect.width));
      height = Math.max(100, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (reducedMotion) {
          drawOpticalSparkleFrame(
            ctx,
            width,
            height,
            particlesRef.current,
            1.4,
            darkMood
          );
        }
      }
    };

    resize();
    const ro =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(parent);

    if (reducedMotion) {
      return () => {
        ro?.disconnect();
      };
    }

    const animate = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const timeSec = now / 1000;

      for (const p of particlesRef.current) {
        p.xNorm += p.vx * dt + Math.sin(timeSec * 0.45 + p.phase) * 0.003 * dt;
        p.yNorm += p.vy * dt;
        if (p.yNorm < -0.06) {
          p.yNorm = 1.06;
        }
        if (p.xNorm < -0.05) p.xNorm = 1.05;
        if (p.xNorm > 1.05) p.xNorm = -0.05;
      }

      const ctx = canvas.getContext('2d');
      if (ctx && width > 0 && height > 0) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        drawOpticalSparkleFrame(
          ctx,
          width,
          height,
          particlesRef.current,
          timeSec,
          darkMood
        );
      }

      rafId = window.requestAnimationFrame(animate);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      ro?.disconnect();
    };
  }, [darkMood, reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="opening-effect-sparkles"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}

/* ============================================================================
 * 3. REALISTIC 3D-WINGED FLUTTERING BOTANICAL BUTTERFLIES
 * ============================================================================ */

export function ButterflyWingHalf({
  species,
  uid,
  side,
  isShadow = false,
}: {
  species: ButterflySpecies;
  uid: string;
  side: 'left' | 'right';
  isShadow?: boolean;
}) {
  const gradFore = `bf-fore-${uid}-${side}`;
  const gradHind = `bf-hind-${uid}-${side}`;

  const colors =
    species === 'monarch'
      ? {
          foreStart: '#F2AE4B',
          foreMid: '#DC6F28',
          foreEnd: '#B54418',
          hindStart: '#F4B858',
          hindEnd: '#C8581E',
          border: '#251B16',
          vein: '#2B1F18',
          spot: '#FAF4E8',
          accent: '#F6D38C',
        }
      : species === 'swallowtail'
        ? {
            foreStart: '#FDF7E6',
            foreMid: '#EBD396',
            foreEnd: '#CBA659',
            hindStart: '#FAF0D2',
            hindEnd: '#D5B165',
            border: '#322B23',
            vein: '#473D30',
            spot: '#FAF7F0',
            accent: '#5B847E',
          }
        : {
            foreStart: '#FAF7F0',
            foreMid: '#D8E3D8',
            foreEnd: '#9EB5A2',
            hindStart: '#F4F6F1',
            hindEnd: '#B2C5B5',
            border: '#2F4236',
            vein: '#3F5547',
            spot: '#FFFDF8',
            accent: '#D8C39E',
          };

  const mirrorTransform = side === 'right' ? 'translate(50 0) scale(-1 1)' : undefined;

  // Anatomical forewing + hindwing silhouette (right-edge sits at x=50, thorax hinge)
  const forewingPath =
    'M49.5 34 C46 21, 34 6, 17 5 C7 4.5, 2.5 11, 5 20 C7.5 29, 17 37, 29 41 C37 43.5, 44 42.5, 49.5 41 Z';
  const hindwingPath =
    species === 'swallowtail'
      ? 'M49.5 42 C41 42, 26 42.5, 19 49 C14 54, 15.5 63.5, 22.5 68 C25 69.5, 22 76.5, 24.5 78 C27 79, 30.5 72, 34 70 C41 66.5, 47 57, 49.5 48.5 Z'
      : 'M49.5 42 C40 41.8, 25 43, 18.5 50 C13.5 55.5, 16 65, 24.5 68.5 C33 72, 44 64, 49.5 50 Z';

  return (
    <svg
      viewBox="0 0 50 82"
      fill="none"
      className="h-full w-full overflow-visible"
      aria-hidden="true"
    >
      <g transform={mirrorTransform}>
        {!isShadow && (
          <defs>
            <linearGradient id={gradFore} x1="49" y1="36" x2="7" y2="9" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor={colors.foreStart} />
              <stop offset="52%" stopColor={colors.foreMid} />
              <stop offset="100%" stopColor={colors.foreEnd} />
            </linearGradient>
            <linearGradient id={gradHind} x1="49" y1="44" x2="18" y2="69" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor={colors.hindStart} />
              <stop offset="100%" stopColor={colors.hindEnd} />
            </linearGradient>
          </defs>
        )}

        {/* Forewing */}
        <path
          d={forewingPath}
          fill={isShadow ? 'rgba(22, 32, 26, 0.72)' : `url(#${gradFore})`}
          stroke={isShadow ? 'none' : colors.border}
          strokeWidth={isShadow ? 0 : 1.7}
          strokeLinejoin="round"
        />

        {/* Hindwing */}
        <path
          d={hindwingPath}
          fill={isShadow ? 'rgba(22, 32, 26, 0.72)' : `url(#${gradHind})`}
          stroke={isShadow ? 'none' : colors.border}
          strokeWidth={isShadow ? 1.4 : 1.5}
          strokeLinejoin="round"
        />

        {!isShadow && (
          <>
            {/* Anatomical dark outer wing tip margin */}
            <path
              d="M21 6.2 C10.5 5.4, 4.5 11.2, 6.8 19.6 C8.4 25.4, 13.5 31.5, 19.5 35.4 C15.2 28.4, 13.8 19.5, 18.2 12.6 C19.5 10.4, 21 8.2, 21 6.2 Z"
              fill={colors.border}
              fillOpacity={species === 'monarch' ? 0.85 : 0.42}
            />

            {/* Fine botanical wing venation radiating from thorax */}
            <g stroke={colors.vein} strokeLinecap="round" strokeOpacity={0.78}>
              <path d="M48 35 C38 26, 26 16, 13 10" strokeWidth="1.05" />
              <path d="M48 37 C36 30, 22 23, 8.5 19" strokeWidth="0.95" />
              <path d="M48 39 C36 36, 23 32, 13 29.5" strokeWidth="0.9" />
              <path d="M48 40.5 C38 40.5, 29 39.5, 22 38" strokeWidth="0.85" />
              <path d="M48 44 C38 45.5, 28 49, 20.5 54" strokeWidth="0.85" />
              <path d="M48 46.5 C39 51, 31 58, 25 65.5" strokeWidth="0.85" />
              <path d="M48 49 C42 56, 37 62, 34 67.5" strokeWidth="0.8" />
            </g>

            {/* Delicate marginal spots / botanical eyespot */}
            <circle cx="11.5" cy="11.8" r="1.45" fill={colors.spot} fillOpacity="0.92" />
            <circle cx="8.6" cy="17.2" r="1.15" fill={colors.spot} fillOpacity="0.88" />
            <circle cx="11.2" cy="23.5" r="1.05" fill={colors.spot} fillOpacity="0.82" />
            <circle cx="24" cy="60.5" r="2.2" fill={colors.accent} fillOpacity="0.88" />
            <circle cx="24" cy="60.5" r="0.9" fill={colors.spot} fillOpacity="0.9" />
          </>
        )}
      </g>
    </svg>
  );
}

function BotanicalButterfliesLayer({
  darkMood,
  density,
  reducedMotion,
}: {
  darkMood: boolean;
  density: 'full' | 'preview';
  reducedMotion: boolean;
}) {
  const flights = useMemo(
    () => generateButterflyFlights(density === 'preview' ? 4 : 7, 7712),
    [density]
  );

  if (reducedMotion) {
    return (
      <div
        data-testid="opening-effect-butterflies"
        className="pointer-events-none absolute inset-0 overflow-hidden"
        aria-hidden="true"
      >
        {flights.slice(0, 3).map((flight, idx) => (
          <div
            key={flight.id}
            className="absolute"
            style={{
              left: `${16 + idx * 30}%`,
              top: `${16 + (idx % 2) * 32}%`,
              width: `${flight.sizePx}px`,
              height: `${Math.round(flight.sizePx * 0.82)}px`,
              transform: `rotate(${idx % 2 === 0 ? -18 : 22}deg)`,
            }}
          >
            <div className="relative flex h-full w-full items-center justify-center">
              <div className="h-full w-1/2">
                <ButterflyWingHalf species={flight.species} uid={`${flight.id}-rm`} side="left" />
              </div>
              <div className="h-full w-1/2">
                <ButterflyWingHalf species={flight.species} uid={`${flight.id}-rm`} side="right" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div
      data-testid="opening-effect-butterflies"
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
    >
      {flights.map((flight) => {
        const wingHeight = Math.round(flight.sizePx * 0.84);
        const leftFrames = flight.waypoints.map((w) => `${w.xPct}%`);
        const topFrames = flight.waypoints.map((w) => `${w.yPct}%`);
        const rotateFrames = flight.waypoints.map((w) => w.headingDeg);

        return (
          <motion.div
            key={flight.id}
            data-butterfly-species={flight.species}
            className="absolute will-change-transform"
            style={{
              width: `${flight.sizePx}px`,
              height: `${wingHeight}px`,
              left: leftFrames[0],
              top: topFrames[0],
              marginLeft: `-${flight.sizePx / 2}px`,
              marginTop: `-${wingHeight / 2}px`,
            }}
            initial={{
              left: leftFrames[0],
              top: topFrames[0],
              rotate: rotateFrames[0],
              opacity: 0,
            }}
            animate={{
              left: leftFrames,
              top: topFrames,
              rotate: rotateFrames,
              opacity: [0, 0.96, 0.98, 0.98, 0.98, 0.95, 0],
            }}
            transition={{
              duration: flight.flightDurationSec,
              delay: flight.delaySec,
              repeat: Infinity,
              repeatDelay: 1.4,
              ease: 'easeInOut',
            }}
          >
            {/* Soft offset shadow cast onto the stationery paper surface below */}
            <div
              className="pointer-events-none absolute inset-0 flex items-center justify-center"
              style={{
                transform: 'translate(10px, 16px) scale(0.88)',
                filter: 'blur(3.5px)',
                opacity: darkMood ? 0.36 : 0.22,
                perspective: '420px',
                transformStyle: 'preserve-3d',
              }}
            >
              <motion.div
                className="h-full w-1/2"
                style={{ transformOrigin: '100% 50%' }}
                animate={{ rotateY: [14, 74, 14] }}
                transition={{
                  duration: flight.flapDurationSec * 2,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
              >
                <ButterflyWingHalf
                  species={flight.species}
                  uid={`${flight.id}-sh`}
                  side="left"
                  isShadow
                />
              </motion.div>
              <motion.div
                className="h-full w-1/2"
                style={{ transformOrigin: '0% 50%' }}
                animate={{ rotateY: [-14, -74, -14] }}
                transition={{
                  duration: flight.flapDurationSec * 2,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
              >
                <ButterflyWingHalf
                  species={flight.species}
                  uid={`${flight.id}-sh`}
                  side="right"
                  isShadow
                />
              </motion.div>
            </div>

            {/* 3D Hinged Left & Right Wings + Thorax */}
            <div
              className="relative flex h-full w-full items-center justify-center"
              style={{
                perspective: '420px',
                transformStyle: 'preserve-3d',
              }}
            >
              {/* Left Hinged Wing */}
              <motion.div
                data-wing="left"
                className="h-full w-1/2 will-change-transform"
                style={{
                  transformOrigin: '100% 50%',
                  backfaceVisibility: 'visible',
                }}
                animate={{ rotateY: [14, 76, 14] }}
                transition={{
                  duration: flight.flapDurationSec * 2,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
              >
                <ButterflyWingHalf
                  species={flight.species}
                  uid={flight.id}
                  side="left"
                />
              </motion.div>

              {/* Slender Botanical Thorax + Delicate Antennae */}
              <svg
                viewBox="0 0 12 48"
                fill="none"
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 z-10 h-[56%] w-[16%] -translate-x-1/2 -translate-y-1/2 overflow-visible"
              >
                <path
                  d="M5.2 12 C4.2 6.5, 2.2 3.2, 0.8 1.5 M6.8 12 C7.8 6.5, 9.8 3.2, 11.2 1.5"
                  stroke="#2B231D"
                  strokeWidth="0.9"
                  strokeLinecap="round"
                />
                <circle cx="0.8" cy="1.5" r="0.7" fill="#2B231D" />
                <circle cx="11.2" cy="1.5" r="0.7" fill="#2B231D" />
                <ellipse cx="6" cy="15.5" rx="1.7" ry="3.2" fill="#2B231D" />
                <ellipse cx="6" cy="27.5" rx="1.45" ry="9.5" fill="#3A3027" />
              </svg>

              {/* Right Hinged Wing */}
              <motion.div
                data-wing="right"
                className="h-full w-1/2 will-change-transform"
                style={{
                  transformOrigin: '0% 50%',
                  backfaceVisibility: 'visible',
                }}
                animate={{ rotateY: [-14, -76, -14] }}
                transition={{
                  duration: flight.flapDurationSec * 2,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
              >
                <ButterflyWingHalf
                  species={flight.species}
                  uid={flight.id}
                  side="right"
                />
              </motion.div>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

/* ============================================================================
 * PUBLIC OVERLAY COMPONENT
 * ============================================================================ */

export function OpeningCelebrationOverlay({
  effect,
  curtainTheme = DEFAULT_FLOWER_CURTAIN_THEME,
  active,
  darkMood = false,
  density = 'full',
  scope = 'container',
}: OpeningCelebrationOverlayProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const normalized = normalizeOpeningEffect(effect);
  const normalizedTheme = normalizeFlowerCurtainTheme(curtainTheme);

  useEffect(() => {
    if (!active || normalized === 'none') return;
    return scheduleEffectAssetPreload();
  }, [active, normalized]);

  if (!active || normalized === 'none') {
    return null;
  }

  return (
    <div
      data-testid="opening-celebration-overlay"
      data-opening-effect={normalized}
      data-curtain-theme={normalizedTheme}
      style={
        scope === 'viewport'
          ? {
              position: 'fixed',
              inset: 0,
              width: '100vw',
              height: '100dvh',
              zIndex: 15,
              pointerEvents: 'none',
              overflow: 'hidden',
            }
          : undefined
      }
      className={
        scope === 'viewport'
          ? 'pointer-events-none overflow-hidden'
          : 'pointer-events-none absolute inset-0 z-20 overflow-hidden'
      }
      aria-hidden="true"
    >
      {normalized === 'flowers' && (
        <BotanicalFallLayer
          curtainTheme={normalizedTheme}
          darkMood={darkMood}
          density={density}
          reducedMotion={prefersReducedMotion}
        />
      )}
      {normalized === 'sparkles' && (
        <OpticalSparklesCanvas
          darkMood={darkMood}
          density={density}
          reducedMotion={prefersReducedMotion}
        />
      )}
      {normalized === 'butterflies' && (
        <BotanicalButterfliesLayer
          darkMood={darkMood}
          density={density}
          reducedMotion={prefersReducedMotion}
        />
      )}
    </div>
  );
}
