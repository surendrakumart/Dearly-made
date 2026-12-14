import { useEffect, useMemo, useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  DEFAULT_FLOWER_CURTAIN_THEME,
  INTRO_CURTAIN_BLOOM_MS,
  INTRO_CURTAIN_TOTAL_MS,
  generateButterflyCurtainSpecs,
  generateFloralCurtainSpecs,
  generateSparkleCurtainParticles,
  getFlowerCurtainThemeOption,
  normalizeFlowerCurtainTheme,
  normalizeOpeningEffect,
  type FlowerCurtainThemeId,
  type OpeningEffectId,
  type SparkleCurtainParticle,
} from '../../utils/openingEffects';
import { ButterflyWingHalf } from './OpeningCelebrationOverlay';

interface IntroCurtainOverlayProps {
  effect?: OpeningEffectId;
  curtainTheme?: FlowerCurtainThemeId;
  active: boolean;
  /** 'viewport' covers entire screen (shared gift); 'container' fills preview panel */
  scope?: 'viewport' | 'container';
  onComplete: () => void;
}

const BLOOM_FRACTION = INTRO_CURTAIN_BLOOM_MS / INTRO_CURTAIN_TOTAL_MS; // ~0.476
const TOTAL_SEC = INTRO_CURTAIN_TOTAL_MS / 1000; // 2.1s

/* ============================================================================
 * 1. PHOTOREALISTIC FLOWERS CURTAIN (CENTER-BLOOM -> CURTAIN-PART)
 * ============================================================================ */

function FloralIntroCurtain({
  curtainTheme,
  compact,
}: {
  curtainTheme: FlowerCurtainThemeId;
  compact: boolean;
}) {
  const theme = getFlowerCurtainThemeOption(curtainTheme);
  const blossoms = useMemo(
    () => generateFloralCurtainSpecs(curtainTheme, compact ? 14 : 26, 5821),
    [curtainTheme, compact]
  );

  const leftBlossoms = useMemo(
    () => blossoms.filter((b) => b.side === 'left'),
    [blossoms]
  );
  const rightBlossoms = useMemo(
    () => blossoms.filter((b) => b.side === 'right'),
    [blossoms]
  );

  const sizeScale = compact ? 0.62 : 1;

  const renderHalf = (
    side: 'left' | 'right',
    items: typeof blossoms,
    veilBg: string
  ) => {
    const isLeft = side === 'left';
    const exitX = isLeft ? '-112%' : '112%';

    return (
      <motion.div
        data-curtain-half={side}
        className={`absolute top-0 bottom-0 overflow-visible will-change-transform ${
          isLeft ? 'left-0 right-1/2' : 'left-1/2 right-0'
        }`}
        initial={{ x: '0%' }}
        animate={{ x: ['0%', '0%', exitX] }}
        transition={{
          duration: TOTAL_SEC,
          times: [0, BLOOM_FRACTION, 1],
          ease: ['linear', [0.32, 0.04, 0.18, 1]],
        }}
      >
        {/* Lush tinted botanical veil that blooms from center seam so zero gaps show at peak */}
        <motion.div
          className="absolute inset-0"
          style={{
            background: veilBg,
            transformOrigin: isLeft ? '100% 50%' : '0% 50%',
          }}
          initial={{ scale: 0.14, opacity: 0 }}
          animate={{
            scale: [0.14, 1.04, 1.06],
            opacity: [0, 0.96, 0],
          }}
          transition={{
            duration: TOTAL_SEC,
            times: [0, BLOOM_FRACTION * 0.92, 1],
            ease: ['easeOut', 'easeInOut'],
          }}
        />

        {/* Dense photorealistic blooms expanding outward from the center seam */}
        {items.map((item) => {
          // Map full-viewport targetXPct to local half coordinates
          const localXPct = isLeft
            ? (item.targetXPct / 50) * 100
            : ((item.targetXPct - 50) / 50) * 100;
          const startLocalX = isLeft ? 100 : 0;
          const pxSize = Math.round(item.sizePx * sizeScale);
          const blurStr = item.blurPx > 0 ? `blur(${item.blurPx}px) ` : '';

          return (
            <motion.img
              key={item.id}
              src={item.assetSrc}
              alt=""
              decoding="async"
              draggable={false}
              className="pointer-events-none absolute select-none object-contain will-change-transform"
              style={{
                width: `${pxSize}px`,
                height: `${pxSize}px`,
                marginLeft: `-${pxSize / 2}px`,
                marginTop: `-${pxSize / 2}px`,
                zIndex:
                  item.depth === 'foreground'
                    ? 3
                    : item.depth === 'midground'
                      ? 2
                      : 1,
                filter: `${blurStr}drop-shadow(0 12px 20px rgba(24, 18, 16, 0.28))`,
              }}
              initial={{
                left: `${startLocalX}%`,
                top: '50%',
                scale: 0.14,
                opacity: 0,
                rotate: item.rotateStartDeg,
              }}
              animate={{
                left: [`${startLocalX}%`, `${localXPct}%`, `${localXPct}%`],
                top: ['50%', `${item.targetYPct}%`, `${item.targetYPct}%`],
                scale: [0.14, 1.15, 1.04],
                opacity: [0, 1, 0.96, 0],
                rotate: [item.rotateStartDeg, item.rotatePeakDeg, item.rotatePartDeg],
              }}
              transition={{
                duration: TOTAL_SEC,
                delay: item.bloomDelaySec * 0.55,
                times: [0, BLOOM_FRACTION, 1],
                ease: 'easeInOut',
                opacity: {
                  duration: TOTAL_SEC,
                  delay: item.bloomDelaySec * 0.55,
                  times: [0, 0.2, 0.84, 1],
                  ease: 'easeInOut',
                },
              }}
            />
          );
        })}
      </motion.div>
    );
  };

  return (
    <div
      data-testid="intro-curtain-flowers"
      data-curtain-theme={curtainTheme}
      className="relative h-full w-full overflow-hidden"
    >
      {renderHalf('left', leftBlossoms, theme.veilTintLeft)}
      {renderHalf('right', rightBlossoms, theme.veilTintRight)}
    </div>
  );
}

/* ============================================================================
 * 2. 3D-WINGED BUTTERFLIES CURTAIN (CENTER-BLOOM -> FLUTTER PART)
 * ============================================================================ */

function ButterfliesIntroCurtain({ compact }: { compact: boolean }) {
  const specs = useMemo(
    () => generateButterflyCurtainSpecs(compact ? 9 : 16, 8341),
    [compact]
  );

  const sizeScale = compact ? 0.72 : 1;

  return (
    <div
      data-testid="intro-curtain-butterflies"
      className="relative h-full w-full overflow-hidden"
    >
      {/* Left & Right translucent shimmering ivory-sage veils parting smoothly */}
      {(['left', 'right'] as const).map((side) => {
        const isLeft = side === 'left';
        return (
          <motion.div
            key={side}
            data-curtain-half={side}
            className={`absolute top-0 bottom-0 ${
              isLeft ? 'left-0 right-1/2' : 'left-1/2 right-0'
            }`}
            style={{
              background: isLeft
                ? 'radial-gradient(ellipse 95% 85% at 92% 50%, rgba(250, 245, 234, 0.9) 0%, rgba(220, 229, 219, 0.82) 55%, rgba(197, 209, 198, 0.72) 100%)'
                : 'radial-gradient(ellipse 95% 85% at 8% 50%, rgba(250, 245, 234, 0.9) 0%, rgba(220, 229, 219, 0.82) 55%, rgba(197, 209, 198, 0.72) 100%)',
              transformOrigin: isLeft ? '100% 50%' : '0% 50%',
            }}
            initial={{ x: '0%', scale: 0.16, opacity: 0 }}
            animate={{
              x: ['0%', '0%', isLeft ? '-110%' : '110%'],
              scale: [0.16, 1.04, 1.04],
              opacity: [0, 0.9, 0],
            }}
            transition={{
              duration: TOTAL_SEC,
              times: [0, BLOOM_FRACTION, 1],
              ease: ['easeOut', [0.32, 0.04, 0.2, 1]],
            }}
          />
        );
      })}

      {/* 3D Hinged Botanical Butterflies blooming outward from center, then parting left/right */}
      {specs.map((spec) => {
        const widthPx = Math.round(spec.sizePx * sizeScale);
        const heightPx = Math.round(widthPx * 0.84);

        return (
          <motion.div
            key={spec.id}
            data-butterfly-curtain-side={spec.side}
            className="absolute will-change-transform"
            style={{
              width: `${widthPx}px`,
              height: `${heightPx}px`,
              marginLeft: `-${widthPx / 2}px`,
              marginTop: `-${heightPx / 2}px`,
            }}
            initial={{
              left: '50%',
              top: '50%',
              scale: 0.18,
              opacity: 0,
              rotate: spec.bloomHeadingDeg,
            }}
            animate={{
              left: ['50%', `${spec.bloomXPct}%`, `${spec.exitXPct}%`],
              top: ['50%', `${spec.bloomYPct}%`, `${spec.exitYPct}%`],
              scale: [0.18, 1.08, 0.96],
              opacity: [0, 1, 0.96, 0],
              rotate: [
                spec.bloomHeadingDeg,
                spec.bloomHeadingDeg,
                spec.exitHeadingDeg,
              ],
            }}
            transition={{
              duration: TOTAL_SEC,
              delay: spec.bloomDelaySec * 0.6,
              times: [0, BLOOM_FRACTION, 1],
              opacity: {
                duration: TOTAL_SEC,
                delay: spec.bloomDelaySec * 0.6,
                times: [0, 0.2, 0.85, 1],
              },
              ease: [[0.18, 0.86, 0.26, 1], [0.34, 0.06, 0.22, 1]],
            }}
          >
            <div
              className="relative flex h-full w-full items-center justify-center"
              style={{
                perspective: '420px',
                transformStyle: 'preserve-3d',
              }}
            >
              <motion.div
                className="h-full w-1/2 will-change-transform"
                style={{ transformOrigin: '100% 50%' }}
                animate={{ rotateY: [12, 76, 12] }}
                transition={{
                  duration: spec.flapDurationSec * 2,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
              >
                <ButterflyWingHalf
                  species={spec.species}
                  uid={spec.id}
                  side="left"
                />
              </motion.div>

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
                <ellipse cx="6" cy="15.5" rx="1.7" ry="3.2" fill="#2B231D" />
                <ellipse cx="6" cy="27.5" rx="1.45" ry="9.5" fill="#3A3027" />
              </svg>

              <motion.div
                className="h-full w-1/2 will-change-transform"
                style={{ transformOrigin: '0% 50%' }}
                animate={{ rotateY: [-12, -76, -12] }}
                transition={{
                  duration: spec.flapDurationSec * 2,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
              >
                <ButterflyWingHalf
                  species={spec.species}
                  uid={spec.id}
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
 * 3. LUMINOUS SPARKLES & BOKEH CURTAIN (ADDITIVE CANVAS BLOOM -> PART)
 * ============================================================================ */

const CURTAIN_SPARKLE_COLORS: Record<
  SparkleCurtainParticle['hue'],
  { core: string; mid: string; rim: string }
> = {
  gold: {
    core: '255, 250, 232',
    mid: '242, 206, 130',
    rim: '214, 168, 86',
  },
  champagne: {
    core: '255, 253, 242',
    mid: '240, 219, 178',
    rim: '210, 179, 128',
  },
  ivory: {
    core: '255, 255, 250',
    mid: '252, 243, 224',
    rim: '231, 214, 180',
  },
  rose: {
    core: '255, 248, 244',
    mid: '248, 212, 198',
    rim: '226, 174, 158',
  },
};

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutQuart(t: number): number {
  return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
}

function SparklesIntroCurtain({ compact }: { compact: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particles = useMemo(
    () => generateSparkleCurtainParticles(compact ? 58 : 104, 9411),
    [compact]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId: number | null = null;
    const startTs = performance.now();

    const resize = () => {
      const rect = parent.getBoundingClientRect();
      width = Math.max(120, Math.round(rect.width));
      height = Math.max(120, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };

    resize();
    const ro =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(parent);

    const draw = (now: number) => {
      const elapsedMs = now - startTs;
      const totalProgress = Math.min(1, elapsedMs / INTRO_CURTAIN_TOTAL_MS);
      const bloomRaw = Math.min(1, elapsedMs / INTRO_CURTAIN_BLOOM_MS);
      const bloomT = easeOutCubic(bloomRaw);
      const partRaw = Math.max(
        0,
        Math.min(
          1,
          (elapsedMs - INTRO_CURTAIN_BLOOM_MS) /
            (INTRO_CURTAIN_TOTAL_MS - INTRO_CURTAIN_BLOOM_MS)
        )
      );
      const partT = easeInOutQuart(partRaw);
      const timeSec = now / 1000;

      const ctx = canvas.getContext('2d');
      if (ctx && width > 0 && height > 0) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, width, height);

        // Soft warm champagne atmospheric light cloud that blooms then parts cleanly from center
        const veilAlpha =
          partT <= 0
            ? bloomT * 0.72
            : Math.max(0, (1 - partT) * 0.72);
        const halfGap = partT * width * 0.62;
        const leftCenterX = width * 0.5 - halfGap - width * 0.14 * bloomT;
        const rightCenterX = width * 0.5 + halfGap + width * 0.14 * bloomT;
        const cloudRadius = Math.max(width, height) * (0.18 + bloomT * 0.52);

        if (veilAlpha > 0.01) {
          for (const cx of [leftCenterX, rightCenterX]) {
            const cloud = ctx.createRadialGradient(
              cx,
              height * 0.5,
              0,
              cx,
              height * 0.5,
              cloudRadius
            );
            cloud.addColorStop(0, `rgba(255, 245, 214, ${(veilAlpha * 0.9).toFixed(3)})`);
            cloud.addColorStop(0.55, `rgba(232, 198, 132, ${(veilAlpha * 0.52).toFixed(3)})`);
            cloud.addColorStop(1, 'rgba(216, 178, 108, 0)');
            ctx.fillStyle = cloud;
            ctx.fillRect(0, 0, width, height);
          }
        }

        // Additive luminous golden bokeh orbs & crystalline four-point glints
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        for (const p of particles) {
          const baseX = 0.5 + (p.targetXNorm - 0.5) * bloomT;
          const baseY = 0.5 + (p.targetYNorm - 0.5) * bloomT;
          const partDir = p.side === 'left' ? -1 : 1;
          const px = (baseX + partDir * partT * 0.76 * p.partSpeed) * width;
          const py = (baseY + (p.targetYNorm - 0.5) * partT * 0.14) * height;

          const twinkle = 0.62 + 0.38 * Math.sin(timeSec * p.twinkleSpeed + p.phase);
          const fadeOut = partT > 0.55 ? Math.max(0, 1 - (partT - 0.55) / 0.45) : 1;
          const alpha = Math.min(1, p.baseAlpha * bloomT * twinkle * fadeOut * 1.35);
          if (alpha <= 0.01) continue;

          const palette = CURTAIN_SPARKLE_COLORS[p.hue];
          const r = p.radiusPx * (0.45 + 0.65 * bloomT) * (compact ? 0.72 : 1);

          if (p.kind === 'bokeh') {
            const grad = ctx.createRadialGradient(px, py, 0, px, py, r);
            grad.addColorStop(0, `rgba(${palette.mid}, ${(alpha * 0.28).toFixed(3)})`);
            grad.addColorStop(0.65, `rgba(${palette.mid}, ${(alpha * 0.18).toFixed(3)})`);
            grad.addColorStop(0.84, `rgba(${palette.core}, ${(alpha * 0.68).toFixed(3)})`);
            grad.addColorStop(1, `rgba(${palette.rim}, 0)`);
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(px, py, r, 0, Math.PI * 2);
            ctx.fill();
          } else if (p.kind === 'mote') {
            const mr = r * 2.5;
            const grad = ctx.createRadialGradient(px, py, 0, px, py, mr);
            grad.addColorStop(0, `rgba(${palette.core}, ${(alpha * 0.95).toFixed(3)})`);
            grad.addColorStop(0.35, `rgba(${palette.mid}, ${(alpha * 0.46).toFixed(3)})`);
            grad.addColorStop(1, `rgba(${palette.rim}, 0)`);
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(px, py, mr, 0, Math.PI * 2);
            ctx.fill();
          } else {
            // Crystalline four-point lens flare glint
            const glowR = r * 2.2;
            const bloom = ctx.createRadialGradient(px, py, 0, px, py, glowR);
            bloom.addColorStop(0, `rgba(${palette.core}, ${alpha.toFixed(3)})`);
            bloom.addColorStop(0.32, `rgba(${palette.mid}, ${(alpha * 0.45).toFixed(3)})`);
            bloom.addColorStop(1, `rgba(${palette.rim}, 0)`);
            ctx.fillStyle = bloom;
            ctx.beginPath();
            ctx.arc(px, py, glowR, 0, Math.PI * 2);
            ctx.fill();

            const rayLen = r * (2.1 + twinkle * 0.85);
            const drawRay = (angle: number, len: number, thick: number, factor: number) => {
              ctx.save();
              ctx.translate(px, py);
              ctx.rotate(angle);
              const rg = ctx.createLinearGradient(-len, 0, len, 0);
              rg.addColorStop(0, `rgba(${palette.mid}, 0)`);
              rg.addColorStop(0.5, `rgba(${palette.core}, ${(alpha * factor).toFixed(3)})`);
              rg.addColorStop(1, `rgba(${palette.mid}, 0)`);
              ctx.fillStyle = rg;
              ctx.beginPath();
              ctx.moveTo(-len, 0);
              ctx.quadraticCurveTo(0, -thick, len, 0);
              ctx.quadraticCurveTo(0, thick, -len, 0);
              ctx.fill();
              ctx.restore();
            };

            drawRay(0, rayLen, 1.2, 0.96);
            drawRay(Math.PI / 2, rayLen, 1.2, 0.96);
            drawRay(Math.PI / 4, rayLen * 0.46, 0.7, 0.48);
            drawRay(-Math.PI / 4, rayLen * 0.46, 0.7, 0.48);
          }
        }

        ctx.restore();
      }

      if (totalProgress < 1) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    rafId = window.requestAnimationFrame(draw);
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      ro?.disconnect();
    };
  }, [compact, particles]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="intro-curtain-sparkles"
      className="h-full w-full"
    />
  );
}

/* ============================================================================
 * PUBLIC INTRO CURTAIN OVERLAY
 * ============================================================================ */

export function IntroCurtainOverlay({
  effect,
  curtainTheme = DEFAULT_FLOWER_CURTAIN_THEME,
  active,
  scope = 'viewport',
  onComplete,
}: IntroCurtainOverlayProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const normalizedEffect = normalizeOpeningEffect(effect);
  const normalizedTheme = normalizeFlowerCurtainTheme(curtainTheme);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (!active) return;

    if (normalizedEffect === 'none') {
      onCompleteRef.current();
      return;
    }

    const durationMs = prefersReducedMotion ? 320 : INTRO_CURTAIN_TOTAL_MS + 60;
    const timer = window.setTimeout(() => {
      onCompleteRef.current();
    }, durationMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [active, normalizedEffect, prefersReducedMotion]);

  if (!active || normalizedEffect === 'none') {
    return null;
  }

  const positionClass =
    scope === 'viewport'
      ? 'fixed inset-0 z-50'
      : 'absolute inset-0 z-40 rounded-3xl';

  if (prefersReducedMotion) {
    const theme = getFlowerCurtainThemeOption(normalizedTheme);
    return (
      <motion.div
        data-testid="intro-curtain-overlay"
        data-curtain-effect={normalizedEffect}
        data-curtain-theme={normalizedTheme}
        aria-hidden="true"
        initial={{ opacity: 0.85 }}
        animate={{ opacity: 0 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className={`pointer-events-none overflow-hidden ${positionClass}`}
        style={{
          background:
            normalizedEffect === 'flowers'
              ? theme.veilTintLeft
              : 'radial-gradient(circle at 50% 50%, rgba(250, 245, 232, 0.86), rgba(216, 195, 158, 0.55))',
        }}
      />
    );
  }

  return (
    <div
      data-testid="intro-curtain-overlay"
      data-curtain-effect={normalizedEffect}
      data-curtain-theme={normalizedTheme}
      aria-hidden="true"
      className={`pointer-events-none overflow-hidden ${positionClass}`}
    >
      {normalizedEffect === 'flowers' && (
        <FloralIntroCurtain
          curtainTheme={normalizedTheme}
          compact={scope === 'container'}
        />
      )}
      {normalizedEffect === 'butterflies' && (
        <ButterfliesIntroCurtain compact={scope === 'container'} />
      )}
      {normalizedEffect === 'sparkles' && (
        <SparklesIntroCurtain compact={scope === 'container'} />
      )}
    </div>
  );
}
