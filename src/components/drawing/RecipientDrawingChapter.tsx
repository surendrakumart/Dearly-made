import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Maximize2, RotateCcw, X } from 'lucide-react';
import {
  DRAWING_CANVAS_HEIGHT,
  DRAWING_CANVAS_WIDTH,
  computeContinuousStrokeStyle,
  computeDoodleReplayDurationMs,
  countStrokeSegments,
  getMidpoint,
  type DrawingBrushTool,
  type DrawingChapterData,
  type DrawingPoint,
  type DrawingRecordedStroke,
  type DrawingReplayTool,
  type DrawingStampId,
} from '../../utils/drawing';
import {
  SpiralBindingHeader,
  getSketchbookPageBackgroundStyle,
} from './SketchbookPaperChrome';

interface RecipientDrawingChapterProps {
  data: DrawingChapterData;
  chapterIndex: number;
  compact?: boolean;
}

function replayToolToBrushTool(tool: DrawingReplayTool): DrawingBrushTool {
  if (tool === 'highlighter' || tool === 'watercolor') return 'watercolor';
  if (tool === 'pencil') return 'pencil';
  if (tool === 'eraser') return 'eraser';
  return 'ink';
}

function drawStampReplay(
  ctx: CanvasRenderingContext2D,
  stamp: DrawingStampId,
  x: number,
  y: number,
  radius: number,
  colorHex: string
) {
  ctx.save();
  ctx.translate(x, y);
  const tiltRad = (((Math.round(x + y) % 15) - 7) * Math.PI) / 180;
  ctx.rotate(tiltRad);
  ctx.fillStyle = colorHex;
  ctx.strokeStyle = colorHex;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.globalAlpha = 0.92;

  switch (stamp) {
    case 'heart': {
      const s = radius * 0.85;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.78);
      ctx.bezierCurveTo(-s * 1.15, s * 0.12, -s * 1.12, -s * 0.9, -s * 0.48, -s * 0.88);
      ctx.bezierCurveTo(-s * 0.12, -s * 0.86, 0, -s * 0.52, 0, -s * 0.38);
      ctx.bezierCurveTo(0, -s * 0.52, s * 0.12, -s * 0.86, s * 0.48, -s * 0.88);
      ctx.bezierCurveTo(s * 1.12, -s * 0.9, s * 1.15, s * 0.12, 0, s * 0.78);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'sparkle': {
      const outer = radius * 0.96;
      const inner = radius * 0.24;
      ctx.beginPath();
      for (let i = 0; i < 8; i += 1) {
        const angle = (i * Math.PI) / 4 - Math.PI / 2;
        const r = i % 2 === 0 ? outer : inner;
        const px = Math.cos(angle) * r;
        const py = Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'flower': {
      const petalDist = radius * 0.44;
      const petalR = radius * 0.34;
      for (let i = 0; i < 5; i += 1) {
        const angle = (i * Math.PI * 2) / 5 - Math.PI / 2;
        ctx.beginPath();
        ctx.arc(Math.cos(angle) * petalDist, Math.sin(angle) * petalDist, petalR, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#FFFDF8';
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.23, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'star': {
      const outer = radius * 0.94;
      const inner = radius * 0.42;
      ctx.beginPath();
      for (let i = 0; i < 10; i += 1) {
        const angle = (i * Math.PI) / 5 - Math.PI / 2;
        const r = i % 2 === 0 ? outer : inner;
        const px = Math.cos(angle) * r;
        const py = Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }
  }
  ctx.restore();
}

function renderStrokesUpToSegment(
  ctx: CanvasRenderingContext2D,
  strokes: DrawingRecordedStroke[],
  targetSegmentCount: number
) {
  ctx.clearRect(0, 0, DRAWING_CANVAS_WIDTH, DRAWING_CANVAS_HEIGHT);
  let remaining = targetSegmentCount;

  for (const stroke of strokes) {
    if (remaining <= 0) break;

    if (stroke.kind === 'stamp' && stroke.stampId) {
      const sx = (stroke.stampX ?? stroke.points[0]?.x ?? 0.5) * DRAWING_CANVAS_WIDTH;
      const sy = (stroke.stampY ?? stroke.points[0]?.y ?? 0.5) * DRAWING_CANVAS_HEIGHT;
      drawStampReplay(
        ctx,
        stroke.stampId,
        sx,
        sy,
        stroke.stampRadius ?? Math.max(18, stroke.size * 1.1),
        stroke.color
      );
      remaining -= 4;
      continue;
    }

    const pts: DrawingPoint[] = stroke.points.map((p) => ({
      x: p.x * DRAWING_CANVAS_WIDTH,
      y: p.y * DRAWING_CANVAS_HEIGHT,
    }));
    if (pts.length === 0) continue;

    const brushTool = replayToolToBrushTool(stroke.tool);
    const style = computeContinuousStrokeStyle(brushTool, stroke.size);
    const strokeSegs = Math.max(1, pts.length - 1);
    const segsToDraw = Math.min(strokeSegs, remaining);

    ctx.save();
    ctx.globalCompositeOperation = style.compositeOp;
    ctx.strokeStyle = stroke.color;
    ctx.fillStyle = stroke.color;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = style.lineWidth;
    ctx.globalAlpha = style.useOffscreenBuffer ? style.layerAlpha : style.strokeAlpha;

    if (pts.length === 1) {
      ctx.beginPath();
      ctx.arc(pts[0].x, pts[0].y, style.lineWidth / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      remaining -= 1;
      continue;
    }

    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    const fullCount = Math.floor(segsToDraw);
    const frac = segsToDraw - fullCount;

    for (let i = 1; i <= fullCount && i < pts.length; i += 1) {
      if (i === 1) {
        const mid = getMidpoint(pts[0], pts[1]);
        ctx.lineTo(mid.x, mid.y);
      } else {
        const prev = pts[i - 1];
        const curr = pts[i];
        const currMid = getMidpoint(prev, curr);
        ctx.quadraticCurveTo(prev.x, prev.y, currMid.x, currMid.y);
      }
    }

    if (fullCount >= strokeSegs) {
      ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
    } else if (frac > 0 && fullCount + 1 < pts.length) {
      const a = pts[fullCount];
      const b = pts[fullCount + 1];
      ctx.lineTo(a.x + (b.x - a.x) * frac, a.y + (b.y - a.y) * frac);
    }

    ctx.stroke();
    ctx.restore();

    remaining -= strokeSegs;
  }
}

export function RecipientDrawingChapter({
  data,
  chapterIndex,
  compact = false,
}: RecipientDrawingChapterProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [zoomOpen, setZoomOpen] = useState(false);
  const [replaySeed, setReplaySeed] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const [isReplaying, setIsReplaying] = useState(false);

  const containerRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);

  const strokes = data.strokes;
  const hasRecordedStrokes = Boolean(strokes && strokes.length > 0);
  const hasImage = Boolean(data.imageUrl) || hasRecordedStrokes;
  const caption = data.caption.trim();

  // Trigger fast-motion playback as soon as the sketchbook becomes visible in viewport
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const runPlayback = useCallback(() => {
    if (!hasRecordedStrokes || !strokes) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    const totalSegments = countStrokeSegments(strokes);
    if (prefersReducedMotion || totalSegments <= 0) {
      renderStrokesUpToSegment(ctx, strokes, totalSegments);
      setIsReplaying(false);
      return;
    }

    const durationMs = computeDoodleReplayDurationMs(strokes);
    const startTime = performance.now();
    setIsReplaying(true);

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / Math.max(1, durationMs));
      // Smooth slight ease-out so the final strokes land naturally
      const eased = t < 0.92 ? t * 1.03 : 0.9476 + (t - 0.92) * 0.655;
      const targetSegs = Math.min(totalSegments, Math.max(1, eased * totalSegments));
      renderStrokesUpToSegment(ctx, strokes, targetSegs);

      if (t < 1) {
        rafRef.current = window.requestAnimationFrame(step);
      } else {
        renderStrokesUpToSegment(ctx, strokes, totalSegments);
        rafRef.current = null;
        setIsReplaying(false);
      }
    };

    rafRef.current = window.requestAnimationFrame(step);
  }, [hasRecordedStrokes, prefersReducedMotion, strokes]);

  useEffect(() => {
    if (!isVisible || !hasRecordedStrokes) return;
    runPlayback();
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [isVisible, hasRecordedStrokes, replaySeed, runPlayback]);

  useEffect(() => {
    if (!zoomOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setZoomOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [zoomOpen]);

  return (
    <section
      ref={containerRef}
      data-testid="recipient-drawing-chapter"
      data-has-strokes={hasRecordedStrokes ? 'true' : 'false'}
      data-replaying={isReplaying ? 'true' : 'false'}
      aria-label={`Sketchbook chapter ${chapterIndex + 1}`}
      className={`flex flex-col items-center ${compact ? 'py-0.5' : 'py-2'}`}
    >
      {/* Taped-Down Spiral Sketchbook Page */}
      <div
        className={`relative mx-auto w-full ${
          compact ? 'max-w-[205px] pt-1' : 'max-w-[258px] pt-2 sm:max-w-[274px]'
        }`}
      >
        {/* Translucent Pastel Washi Tape Corners */}
        <span
          aria-hidden="true"
          className="washi-strip washi-rose pointer-events-none absolute -left-3.5 top-5 z-30 h-4 w-16 -rotate-[28deg]"
        />
        <span
          aria-hidden="true"
          className="washi-strip washi-gold pointer-events-none absolute -right-3.5 top-5 z-30 h-4 w-16 rotate-[26deg]"
        />

        <SpiralBindingHeader />

        <div
          style={getSketchbookPageBackgroundStyle(data.pageStyle)}
          className="group relative aspect-[4/5] w-full overflow-hidden rounded-b-2xl rounded-t-xl border border-[#DFD2BE] text-left shadow-[0_14px_34px_rgba(44,38,39,0.12),0_3px_10px_rgba(44,38,39,0.06)]"
        >
          {/* Subtle shadow beneath spiral coils */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-10 h-5 bg-gradient-to-b from-[#2C2627]/[0.05] to-transparent"
          />

          {hasRecordedStrokes ? (
            <canvas
              ref={canvasRef}
              width={DRAWING_CANVAS_WIDTH}
              height={DRAWING_CANVAS_HEIGHT}
              data-testid="recipient-drawing-replay-canvas"
              aria-label={caption || 'Animated hand-drawn sketchbook keepsake'}
              onClick={() => hasImage && setZoomOpen(true)}
              className="relative z-10 h-full w-full cursor-zoom-in object-contain"
            />
          ) : hasImage ? (
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              aria-label="Zoom sketchbook drawing full screen"
              data-testid="recipient-drawing-zoom-trigger"
              className="relative z-10 block h-full w-full cursor-zoom-in"
            >
              <img
                src={data.imageUrl}
                alt={caption || 'Hand-drawn sketchbook keepsake'}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                data-testid="recipient-drawing-img"
                className="h-full w-full object-contain"
              />
            </button>
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center px-8 text-center">
              <p className="font-hand text-2xl text-ink-subtle">
                A quiet sketchbook page
              </p>
            </div>
          )}

          {/* Unobtrusive Bottom-Right Controls: ↻ Replay (for stroke-recorded sketches) + Zoom */}
          {hasImage && (
            <div className="absolute bottom-3 right-3 z-20 flex items-center gap-1.5">
              {hasRecordedStrokes && (
                <button
                  type="button"
                  data-testid="recipient-drawing-replay-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    setReplaySeed((s) => s + 1);
                  }}
                  aria-label="Replay 3-second doodle drawing animation"
                  className="inline-flex min-h-[30px] items-center gap-1 rounded-full border border-hairline bg-ivory/94 px-2.5 py-1 text-[11px] font-semibold text-ink-muted shadow-xs transition-colors hover:border-teal/60 hover:text-teal"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  <span>Replay</span>
                </button>
              )}
              <button
                type="button"
                data-testid="recipient-drawing-zoom-trigger"
                onClick={(e) => {
                  e.stopPropagation();
                  setZoomOpen(true);
                }}
                aria-label="Zoom sketchbook drawing full screen"
                className="inline-flex min-h-[30px] items-center gap-1 rounded-full border border-hairline bg-ivory/94 px-2.5 py-1 text-[11px] font-semibold text-ink-muted shadow-xs transition-colors hover:border-teal/60 hover:text-teal"
              >
                <Maximize2 className="h-3 w-3" aria-hidden="true" />
                <span>Zoom</span>
              </button>
            </div>
          )}
        </div>

        {/* Handwritten Caption underneath */}
        {caption && (
          <p
            data-testid="recipient-drawing-caption"
            className="mt-2.5 text-center font-hand text-xl font-medium leading-snug sm:text-2xl"
          >
            {caption}
          </p>
        )}
      </div>

      {/* Tap-to-Zoom Full-Screen Lightbox */}
      <AnimatePresence>
        {zoomOpen && hasImage && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Sketchbook drawing full-screen view"
            data-testid="drawing-lightbox"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
            onClick={() => setZoomOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-ink/82 p-4 sm:p-8"
          >
            <motion.div
              initial={
                prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.94 }
              }
              animate={{ opacity: 1, scale: 1 }}
              exit={
                prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95 }
              }
              transition={{ duration: prefersReducedMotion ? 0 : 0.2, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative flex max-h-[92vh] w-full max-w-xl flex-col items-center"
            >
              <button
                type="button"
                onClick={() => setZoomOpen(false)}
                aria-label="Close full-screen drawing"
                data-testid="drawing-lightbox-close"
                className="mb-3 ml-auto inline-flex h-10 w-10 items-center justify-center rounded-full border border-ivory/25 bg-ivory/95 text-ink shadow-md transition-colors hover:bg-ivory"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>

              <div
                style={getSketchbookPageBackgroundStyle(data.pageStyle)}
                className="relative aspect-[4/5] max-h-[76vh] w-auto overflow-hidden rounded-2xl border border-[#DFD2BE] shadow-2xl"
              >
                <img
                  src={data.imageUrl}
                  alt={caption || 'Hand-drawn sketchbook keepsake'}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-contain"
                />
              </div>

              {caption && (
                <p className="mt-3 text-center font-hand text-2xl text-ivory">
                  {caption}
                </p>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
