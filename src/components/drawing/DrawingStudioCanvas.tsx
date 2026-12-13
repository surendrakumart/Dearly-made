import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  Check,
  ChevronDown,
  Eraser,
  FileText,
  Highlighter,
  PenTool,
  Pencil,
  Redo2,
  Star,
  Trash2,
  Undo2,
} from 'lucide-react';
import {
  DEFAULT_ERASER_SIZE,
  DEFAULT_PEN_SIZE,
  DRAWING_AUTOSAVE_DEBOUNCE_MS,
  DRAWING_CANVAS_HEIGHT,
  DRAWING_CANVAS_WIDTH,
  DRAWING_COLORS,
  DRAWING_MAX_HISTORY,
  DRAWING_STAMPS,
  canRedoHistory,
  canUndoHistory,
  clampBrushSizePx,
  computeContinuousStrokeStyle,
  createHistoryState,
  getMidpoint,
  getSizeRangeForTool,
  getStampRadiusForSizePx,
  pushHistoryEntry,
  stepHistoryBack,
  stepHistoryForward,
  type DrawingBrushTool,
  type DrawingChapterData,
  type DrawingPageStyle,
  type DrawingPoint,
  type DrawingRecordedStroke,
  type DrawingReplayTool,
  type DrawingStampId,
  type HistoryState,
} from '../../utils/drawing';
import {
  SpiralBindingHeader,
  getSketchbookPageBackgroundStyle,
} from './SketchbookPaperChrome';

export interface DrawingHistoryFlags {
  canUndo: boolean;
  canRedo: boolean;
  hasInk: boolean;
}

interface DrawingStudioCanvasProps {
  data: DrawingChapterData;
  onUpdateDrawing: (updater: (prev: DrawingChapterData) => DrawingChapterData) => void;
}

const TRAY_TOOLS: Array<{
  id: DrawingBrushTool;
  label: string;
  icon: typeof PenTool;
}> = [
  { id: 'ink', label: 'Ink Pen', icon: PenTool },
  { id: 'pencil', label: 'Pencil', icon: Pencil },
  { id: 'watercolor', label: 'Marker', icon: Highlighter },
  { id: 'eraser', label: 'Eraser', icon: Eraser },
];

const TRAY_STAMP_LABELS: Record<DrawingStampId, string> = {
  heart: 'Heart',
  sparkle: 'Sparkle',
  flower: 'Flower',
  star: 'Star',
};

const PAPER_MENU_OPTIONS: Array<{
  id: DrawingPageStyle;
  label: string;
  shortLabel: string;
}> = [
  { id: 'cream-sketch', label: 'Cream', shortLabel: 'Cream' },
  { id: 'dotted-journal', label: 'Dotted', shortLabel: 'Dotted' },
  { id: 'warm-lined', label: 'Lined', shortLabel: 'Lined' },
];

function drawStampOnContext(
  ctx: CanvasRenderingContext2D,
  stamp: DrawingStampId,
  x: number,
  y: number,
  radius: number,
  colorHex: string
) {
  ctx.save();
  ctx.translate(x, y);
  // Subtle deterministic organic tilt from tap coordinates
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
      ctx.beginPath();
      ctx.arc(outer * 0.72, -outer * 0.62, Math.max(2.2, radius * 0.11), 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'flower': {
      const petalDist = radius * 0.44;
      const petalR = radius * 0.34;
      for (let i = 0; i < 5; i += 1) {
        const angle = (i * Math.PI * 2) / 5 - Math.PI / 2;
        ctx.beginPath();
        ctx.arc(
          Math.cos(angle) * petalDist,
          Math.sin(angle) * petalDist,
          petalR,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      ctx.fillStyle = '#FFFDF8';
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.23, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = colorHex;
      ctx.lineWidth = Math.max(1.5, radius * 0.06);
      ctx.stroke();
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

function detectHasInk(ctx: CanvasRenderingContext2D): boolean {
  try {
    const data = ctx.getImageData(0, 0, DRAWING_CANVAS_WIDTH, DRAWING_CANVAS_HEIGHT).data;
    // Sample every 16th pixel alpha channel for instant 60fps detection
    for (let i = 3; i < data.length; i += 64) {
      if (data[i] > 8) return true;
    }
    return false;
  } catch {
    return false;
  }
}

function exportCanvasDataUrl(canvas: HTMLCanvasElement): string {
  try {
    const webp = canvas.toDataURL('image/webp', 0.85);
    if (webp && webp.startsWith('data:image/webp')) {
      return webp;
    }
  } catch {
    // Fall back to PNG
  }
  return canvas.toDataURL('image/png');
}

interface CanvasHistoryEntry {
  imageData: ImageData;
  strokes: DrawingRecordedStroke[];
}

function mapBrushToolToReplayTool(tool: DrawingBrushTool): DrawingReplayTool {
  if (tool === 'ink') return 'pen';
  if (tool === 'watercolor') return 'highlighter';
  if (tool === 'pencil') return 'pencil';
  return 'eraser';
}

export function DrawingStudioCanvas({
  data,
  onUpdateDrawing,
}: DrawingStudioCanvasProps) {
  const mainCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const paperMenuRef = useRef<HTMLDivElement | null>(null);
  const historyRef = useRef<HistoryState<CanvasHistoryEntry> | null>(null);
  const strokesRef = useRef<DrawingRecordedStroke[]>(data.strokes ?? []);
  const pointsRef = useRef<DrawingPoint[]>([]);
  const isDrawingRef = useRef(false);
  const activePointerIdRef = useRef<number | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const hydratedImageUrlRef = useRef<string | null>(null);

  // Always-visible pencil-case tray state with independent pen & eraser sizes
  const [tool, setTool] = useState<DrawingBrushTool>('ink');
  const [colorHex, setColorHex] = useState<string>(DRAWING_COLORS[0].hex);
  const [penSize, setPenSize] = useState<number>(DEFAULT_PEN_SIZE);
  const [eraserSize, setEraserSize] = useState<number>(DEFAULT_ERASER_SIZE);
  const [activeStamp, setActiveStamp] = useState<DrawingStampId | null>(null);
  const [paperMenuOpen, setPaperMenuOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [hoverCursor, setHoverCursor] = useState<{
    x: number;
    y: number;
    diameterPx: number;
    visible: boolean;
  }>({ x: 0, y: 0, diameterPx: 6, visible: false });

  const [flags, setFlags] = useState<DrawingHistoryFlags>({
    canUndo: false,
    canRedo: false,
    hasInk: Boolean(data.imageUrl),
  });

  const isEraserActive = !activeStamp && tool === 'eraser';
  const activeSizePx = isEraserActive ? eraserSize : penSize;
  const activeSizeRange = getSizeRangeForTool(isEraserActive ? 'eraser' : 'ink');

  // Close Paper Style dropdown on outside click or Escape
  useEffect(() => {
    if (!paperMenuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (
        paperMenuRef.current &&
        !paperMenuRef.current.contains(event.target as Node)
      ) {
        setPaperMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPaperMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [paperMenuOpen]);

  const scheduleAutosave = useCallback(
    (immediate = false) => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }

      const flush = () => {
        const canvas = mainCanvasRef.current;
        const ctx = canvas?.getContext('2d', { willReadFrequently: true });
        if (!canvas || !ctx) return;

        const hasInk = detectHasInk(ctx);
        const nextUrl = hasInk ? exportCanvasDataUrl(canvas) : '';
        const recordedStrokes = hasInk ? [...strokesRef.current] : [];
        hydratedImageUrlRef.current = nextUrl;

        onUpdateDrawing((prev) => ({
          ...prev,
          imageUrl: nextUrl,
          uploadMode: nextUrl ? 'local' : undefined,
          strokes: recordedStrokes.length > 0 ? recordedStrokes : undefined,
        }));
      };

      if (immediate) {
        flush();
      } else {
        saveTimerRef.current = window.setTimeout(flush, DRAWING_AUTOSAVE_DEBOUNCE_MS);
      }
    },
    [onUpdateDrawing]
  );

  const commitHistorySnapshot = useCallback(
    (ctx: CanvasRenderingContext2D, nextStrokes: DrawingRecordedStroke[]) => {
      strokesRef.current = nextStrokes;
      const snap = ctx.getImageData(0, 0, DRAWING_CANVAS_WIDTH, DRAWING_CANVAS_HEIGHT);
      const entry: CanvasHistoryEntry = {
        imageData: snap,
        strokes: [...nextStrokes],
      };
      const nextHistory = historyRef.current
        ? pushHistoryEntry(historyRef.current, entry, DRAWING_MAX_HISTORY)
        : createHistoryState(entry);
      historyRef.current = nextHistory;
      setFlags({
        canUndo: canUndoHistory(nextHistory),
        canRedo: canRedoHistory(nextHistory),
        hasInk: detectHasInk(ctx),
      });
    },
    []
  );

  // Hydrate canvas from persisted data.imageUrl on mount or external project switch
  useEffect(() => {
    const canvas = mainCanvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    if (!canvas || !ctx) return;

    if (hydratedImageUrlRef.current === data.imageUrl && historyRef.current) {
      return;
    }
    hydratedImageUrlRef.current = data.imageUrl;
    const initialStrokes = Array.isArray(data.strokes) ? [...data.strokes] : [];
    strokesRef.current = initialStrokes;

    ctx.clearRect(0, 0, DRAWING_CANVAS_WIDTH, DRAWING_CANVAS_HEIGHT);

    if (!data.imageUrl) {
      const blank = ctx.getImageData(0, 0, DRAWING_CANVAS_WIDTH, DRAWING_CANVAS_HEIGHT);
      historyRef.current = createHistoryState({ imageData: blank, strokes: [] });
      setFlags({ canUndo: false, canRedo: false, hasInk: false });
      return;
    }

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      ctx.clearRect(0, 0, DRAWING_CANVAS_WIDTH, DRAWING_CANVAS_HEIGHT);
      ctx.drawImage(img, 0, 0, DRAWING_CANVAS_WIDTH, DRAWING_CANVAS_HEIGHT);
      const snap = ctx.getImageData(0, 0, DRAWING_CANVAS_WIDTH, DRAWING_CANVAS_HEIGHT);
      historyRef.current = createHistoryState({
        imageData: snap,
        strokes: initialStrokes,
      });
      setFlags({ canUndo: false, canRedo: false, hasInk: true });
    };
    img.onerror = () => {
      if (cancelled) return;
      const blank = ctx.getImageData(0, 0, DRAWING_CANVAS_WIDTH, DRAWING_CANVAS_HEIGHT);
      historyRef.current = createHistoryState({ imageData: blank, strokes: [] });
      setFlags({ canUndo: false, canRedo: false, hasInk: false });
    };
    img.src = data.imageUrl;

    return () => {
      cancelled = true;
    };
  }, [data.imageUrl, data.strokes]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  const handleUndo = useCallback(() => {
    const canvas = mainCanvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    const history = historyRef.current;
    if (!canvas || !ctx || !history || !canUndoHistory(history)) return;

    const next = stepHistoryBack(history);
    historyRef.current = next;
    const activeEntry = next.entries[next.index];
    ctx.putImageData(activeEntry.imageData, 0, 0);
    strokesRef.current = [...activeEntry.strokes];
    setFlags({
      canUndo: canUndoHistory(next),
      canRedo: canRedoHistory(next),
      hasInk: detectHasInk(ctx),
    });
    setConfirmClear(false);
    scheduleAutosave(false);
  }, [scheduleAutosave]);

  const handleRedo = useCallback(() => {
    const canvas = mainCanvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    const history = historyRef.current;
    if (!canvas || !ctx || !history || !canRedoHistory(history)) return;

    const next = stepHistoryForward(history);
    historyRef.current = next;
    const activeEntry = next.entries[next.index];
    ctx.putImageData(activeEntry.imageData, 0, 0);
    strokesRef.current = [...activeEntry.strokes];
    setFlags({
      canUndo: canUndoHistory(next),
      canRedo: canRedoHistory(next),
      hasInk: detectHasInk(ctx),
    });
    setConfirmClear(false);
    scheduleAutosave(false);
  }, [scheduleAutosave]);

  const handleClear = useCallback(() => {
    const canvas = mainCanvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    if (!canvas || !ctx) return;

    ctx.clearRect(0, 0, DRAWING_CANVAS_WIDTH, DRAWING_CANVAS_HEIGHT);
    commitHistorySnapshot(ctx, []);
    setConfirmClear(false);
    scheduleAutosave(true);
  }, [commitHistorySnapshot, scheduleAutosave]);

  // Keyboard undo/redo shortcuts when not typing in an input
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        if (event.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
      } else if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'y') {
        event.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleRedo, handleUndo]);

  const getCanvasCoords = (
    event: ReactPointerEvent<HTMLCanvasElement>
  ): DrawingPoint => {
    const canvas = mainCanvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = DRAWING_CANVAS_WIDTH / Math.max(1, rect.width);
    const scaleY = DRAWING_CANVAS_HEIGHT / Math.max(1, rect.height);
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  };

  const renderStrokeSegment = (
    ctx: CanvasRenderingContext2D,
    points: DrawingPoint[],
    style: ReturnType<typeof computeContinuousStrokeStyle>
  ) => {
    const len = points.length;
    if (len === 0) return;

    ctx.save();
    ctx.globalCompositeOperation = style.compositeOp;
    ctx.strokeStyle = colorHex;
    ctx.fillStyle = colorHex;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = style.lineWidth;
    ctx.globalAlpha = style.strokeAlpha;

    if (len === 1) {
      ctx.beginPath();
      ctx.arc(points[0].x, points[0].y, style.lineWidth / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    const drawPath = (offsetX = 0, offsetY = 0, widthScale = 1, alphaScale = 1) => {
      ctx.save();
      ctx.lineWidth = Math.max(1, style.lineWidth * widthScale);
      ctx.globalAlpha = style.strokeAlpha * alphaScale;
      ctx.beginPath();
      if (len === 2) {
        const mid = getMidpoint(points[0], points[1]);
        ctx.moveTo(points[0].x + offsetX, points[0].y + offsetY);
        ctx.lineTo(mid.x + offsetX, mid.y + offsetY);
      } else {
        const prev = points[len - 2];
        const curr = points[len - 1];
        const prevMid = getMidpoint(points[len - 3], prev);
        const currMid = getMidpoint(prev, curr);
        ctx.moveTo(prevMid.x + offsetX, prevMid.y + offsetY);
        ctx.quadraticCurveTo(
          prev.x + offsetX,
          prev.y + offsetY,
          currMid.x + offsetX,
          currMid.y + offsetY
        );
      }
      ctx.stroke();
      ctx.restore();
    };

    drawPath(0, 0, 1, 1);

    // Subtle organic graphite grain for Pencil brush
    if (style.grainPasses > 0) {
      const spread = Math.max(0.9, style.lineWidth * 0.24);
      drawPath(-spread, spread * 0.45, 0.55, 0.35);
      drawPath(spread * 0.85, -spread * 0.55, 0.5, 0.3);
      drawPath(spread * 0.25, spread * 0.75, 0.4, 0.25);
    }

    ctx.restore();
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    const mainCanvas = mainCanvasRef.current;
    const mainCtx = mainCanvas?.getContext('2d', { willReadFrequently: true });
    if (!mainCanvas || !mainCtx) return;

    setPaperMenuOpen(false);
    setConfirmClear(false);

    const pt = getCanvasCoords(event);

    // Quick Stamp mode: single tap stamps vector art cleanly & records stamp for 3s replay
    if (activeStamp) {
      const stampRadius = getStampRadiusForSizePx(penSize);
      drawStampOnContext(mainCtx, activeStamp, pt.x, pt.y, stampRadius, colorHex);
      const nx = Number((pt.x / DRAWING_CANVAS_WIDTH).toFixed(4));
      const ny = Number((pt.y / DRAWING_CANVAS_HEIGHT).toFixed(4));
      const nextStrokes: DrawingRecordedStroke[] = [
        ...strokesRef.current,
        {
          kind: 'stamp',
          points: [{ x: nx, y: ny }],
          color: colorHex,
          size: penSize,
          tool: 'pen',
          stampId: activeStamp,
          stampX: nx,
          stampY: ny,
          stampRadius,
        },
      ];
      commitHistorySnapshot(mainCtx, nextStrokes);
      scheduleAutosave(false);
      return;
    }

    mainCanvas.setPointerCapture(event.pointerId);
    activePointerIdRef.current = event.pointerId;
    isDrawingRef.current = true;
    pointsRef.current = [pt];

    const style = computeContinuousStrokeStyle(tool, activeSizePx);

    if (style.useOffscreenBuffer) {
      const strokeCanvas = strokeCanvasRef.current;
      const strokeCtx = strokeCanvas?.getContext('2d');
      if (strokeCanvas && strokeCtx) {
        strokeCtx.clearRect(0, 0, DRAWING_CANVAS_WIDTH, DRAWING_CANVAS_HEIGHT);
        renderStrokeSegment(strokeCtx, pointsRef.current, style);
      }
    } else {
      renderStrokeSegment(mainCtx, pointsRef.current, style);
    }

    if (!flags.hasInk && tool !== 'eraser') {
      setFlags((prev) => ({ ...prev, hasInk: true }));
    }
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = mainCanvasRef.current;
    if (canvas && event.pointerType === 'mouse' && !activeStamp) {
      const rect = canvas.getBoundingClientRect();
      const style = computeContinuousStrokeStyle(tool, activeSizePx);
      const renderedDiameter = Math.max(
        3,
        style.lineWidth * (rect.width / DRAWING_CANVAS_WIDTH)
      );
      setHoverCursor({
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
        diameterPx: renderedDiameter,
        visible: true,
      });
    } else if (hoverCursor.visible && (activeStamp || event.pointerType !== 'mouse')) {
      setHoverCursor((prev) => ({ ...prev, visible: false }));
    }

    if (!isDrawingRef.current || activePointerIdRef.current !== event.pointerId) return;

    const pt = getCanvasCoords(event);
    const prev = pointsRef.current[pointsRef.current.length - 1];
    if (prev && Math.hypot(pt.x - prev.x, pt.y - prev.y) < 1.2) {
      return;
    }

    pointsRef.current.push(pt);
    const style = computeContinuousStrokeStyle(tool, activeSizePx);

    if (style.useOffscreenBuffer) {
      const strokeCtx = strokeCanvasRef.current?.getContext('2d');
      if (strokeCtx) {
        renderStrokeSegment(strokeCtx, pointsRef.current, style);
      }
    } else {
      const mainCtx = mainCanvasRef.current?.getContext('2d', {
        willReadFrequently: true,
      });
      if (mainCtx) {
        renderStrokeSegment(mainCtx, pointsRef.current, style);
      }
    }
  };

  const finishStroke = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || activePointerIdRef.current !== event.pointerId) return;

    isDrawingRef.current = false;
    activePointerIdRef.current = null;

    const mainCanvas = mainCanvasRef.current;
    const mainCtx = mainCanvas?.getContext('2d', { willReadFrequently: true });
    if (mainCanvas && mainCanvas.hasPointerCapture(event.pointerId)) {
      mainCanvas.releasePointerCapture(event.pointerId);
    }
    if (!mainCanvas || !mainCtx) return;

    const style = computeContinuousStrokeStyle(tool, activeSizePx);
    if (style.useOffscreenBuffer) {
      const strokeCanvas = strokeCanvasRef.current;
      const strokeCtx = strokeCanvas?.getContext('2d');
      if (strokeCanvas && strokeCtx) {
        mainCtx.save();
        mainCtx.globalAlpha = style.layerAlpha;
        mainCtx.drawImage(strokeCanvas, 0, 0);
        mainCtx.restore();
        strokeCtx.clearRect(0, 0, DRAWING_CANVAS_WIDTH, DRAWING_CANVAS_HEIGHT);
      }
    }

    const rawPoints = pointsRef.current;
    const normalizedPoints = rawPoints.map((p) => ({
      x: Number((p.x / DRAWING_CANVAS_WIDTH).toFixed(4)),
      y: Number((p.y / DRAWING_CANVAS_HEIGHT).toFixed(4)),
    }));
    const nextStrokes: DrawingRecordedStroke[] =
      normalizedPoints.length > 0
        ? [
            ...strokesRef.current,
            {
              kind: 'stroke',
              points: normalizedPoints,
              color: colorHex,
              size: activeSizePx,
              tool: mapBrushToolToReplayTool(tool),
            },
          ]
        : strokesRef.current;

    pointsRef.current = [];
    commitHistorySnapshot(mainCtx, nextStrokes);
    scheduleAutosave(false);
  };

  const handlePickColor = (nextHex: string) => {
    setColorHex(nextHex);
    if (tool === 'eraser' && !activeStamp) {
      setTool('ink');
    }
  };

  const handleSizeSliderChange = (rawVal: number) => {
    if (isEraserActive) {
      setEraserSize(clampBrushSizePx('eraser', rawVal));
    } else {
      setPenSize(clampBrushSizePx('ink', rawVal));
    }
  };

  const watercolorStyle = computeContinuousStrokeStyle('watercolor', penSize);
  const isCustomColor = !DRAWING_COLORS.some(
    (c) => c.hex.toLowerCase() === colorHex.toLowerCase()
  );
  const currentPaperOption =
    PAPER_MENU_OPTIONS.find((opt) => opt.id === data.pageStyle) ??
    PAPER_MENU_OPTIONS[0];

  return (
    <div
      data-testid="drawing-studio-canvas"
      className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-start px-3 pt-0 pb-2 sm:-mt-5 sm:px-6"
    >
      {/* 1. Always-Visible Top Action Strip (directly above silver spiral binding) */}
      <div
        data-testid="drawing-top-action-strip"
        className="mb-1.5 flex w-full max-w-[356px] flex-wrap items-center justify-between gap-1.5 sm:max-w-[344px]"
      >
        {/* Left: Undo & Redo */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={!flags.canUndo}
            onClick={handleUndo}
            data-testid="drawing-undo-btn"
            aria-label="Undo stroke"
            className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-hairline bg-ivory/95 px-2.5 py-1 text-xs font-semibold text-ink-muted shadow-xs transition-colors hover:border-teal/60 hover:text-ink disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
          >
            <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Undo</span>
          </button>

          <button
            type="button"
            disabled={!flags.canRedo}
            onClick={handleRedo}
            data-testid="drawing-redo-btn"
            aria-label="Redo stroke"
            className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-hairline bg-ivory/95 px-2.5 py-1 text-xs font-semibold text-ink-muted shadow-xs transition-colors hover:border-teal/60 hover:text-ink disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
          >
            <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Redo</span>
          </button>
        </div>

        {/* Right: Paper Style Dropdown + Clear (1-click inline confirm) */}
        <div className="flex items-center gap-1.5">
          {/* Paper Style Dropdown */}
          <div ref={paperMenuRef} className="relative">
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={paperMenuOpen}
              data-testid="drawing-paper-style-trigger"
              onClick={() => {
                setConfirmClear(false);
                setPaperMenuOpen((prev) => !prev);
              }}
              className={`inline-flex min-h-[34px] items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold shadow-xs transition-colors whitespace-nowrap ${
                paperMenuOpen
                  ? 'border-teal bg-teal-soft text-teal-dark'
                  : 'border-hairline bg-ivory/95 text-ink-muted hover:border-teal/60 hover:text-ink'
              }`}
            >
              <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{currentPaperOption.shortLabel}</span>
              <ChevronDown
                className={`h-3 w-3 shrink-0 transition-transform ${
                  paperMenuOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {paperMenuOpen && (
              <div
                role="menu"
                aria-label="Paper style"
                data-testid="drawing-paper-style-menu"
                className="absolute right-0 top-[calc(100%+6px)] z-30 w-36 overflow-hidden rounded-2xl border border-hairline bg-ivory p-1.5 shadow-xl"
              >
                {PAPER_MENU_OPTIONS.map((opt) => {
                  const active = data.pageStyle === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={active}
                      data-testid={`drawing-page-${opt.id}`}
                      onClick={() => {
                        onUpdateDrawing((prev) => ({ ...prev, pageStyle: opt.id }));
                        setPaperMenuOpen(false);
                      }}
                      className={`flex min-h-[36px] w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-teal-soft text-teal-dark'
                          : 'text-ink-muted hover:bg-parchment hover:text-ink'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span
                          style={getSketchbookPageBackgroundStyle(opt.id)}
                          aria-hidden="true"
                          className="h-4 w-4 shrink-0 rounded border border-[#D8CBB7]"
                        />
                        <span>{opt.label}</span>
                      </span>
                      {active && (
                        <Check className="h-3.5 w-3.5 text-teal" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Clear with quick 1-click inline confirmation */}
          {confirmClear ? (
            <div
              role="group"
              aria-label="Confirm clear drawing"
              data-testid="drawing-clear-confirm-group"
              className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-rose-deep/55 bg-rose-soft/75 px-2 py-0.5 text-xs font-semibold text-crimson shadow-xs"
            >
              <span className="pl-1">Clear?</span>
              <button
                type="button"
                data-testid="drawing-clear-confirm-yes"
                onClick={handleClear}
                className="rounded-full bg-crimson px-2 py-0.5 text-[11px] font-semibold text-ivory hover:bg-crimson/90"
              >
                Yes
              </button>
              <button
                type="button"
                data-testid="drawing-clear-confirm-no"
                onClick={() => setConfirmClear(false)}
                className="rounded-full bg-ivory px-2 py-0.5 text-[11px] font-semibold text-ink-muted hover:text-ink"
              >
                No
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={!flags.hasInk}
              data-testid="drawing-clear-btn"
              onClick={() => {
                setPaperMenuOpen(false);
                setConfirmClear(true);
              }}
              aria-label="Clear sketchbook page"
              className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-hairline bg-ivory/95 px-2.5 py-1 text-xs font-semibold text-ink-muted shadow-xs transition-colors hover:border-rose/70 hover:text-crimson disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. Tactile Silver-Bound Spiral Sketchbook Page */}
      <div className="relative w-full max-w-[348px] sm:max-w-[336px]">
        <SpiralBindingHeader />

        <div
          data-testid="sketchbook-page-frame"
          data-page-style={data.pageStyle}
          style={getSketchbookPageBackgroundStyle(data.pageStyle)}
          className="relative aspect-[4/5] w-full overflow-hidden rounded-b-2xl rounded-t-xl border border-[#DFD2BE] shadow-[0_14px_34px_rgba(44,38,39,0.11),0_3px_8px_rgba(44,38,39,0.06)]"
        >
          {/* Subtle top paper shadow under silver coils */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-10 h-5 bg-gradient-to-b from-[#2C2627]/[0.05] to-transparent"
          />

          {/* Main ink canvas (transparent over CSS paper texture so eraser preserves lines/dots) */}
          <canvas
            ref={mainCanvasRef}
            width={DRAWING_CANVAS_WIDTH}
            height={DRAWING_CANVAS_HEIGHT}
            data-testid="sketchbook-canvas"
            data-has-ink={flags.hasInk ? 'true' : 'false'}
            aria-label="Sketchbook drawing canvas"
            style={{ touchAction: 'none' }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishStroke}
            onPointerCancel={finishStroke}
            onPointerLeave={() =>
              setHoverCursor((prev) => (prev.visible ? { ...prev, visible: false } : prev))
            }
            className={`relative z-10 block h-full w-full touch-none select-none ${
              activeStamp
                ? 'cursor-copy'
                : hoverCursor.visible
                  ? 'cursor-none'
                  : tool === 'eraser'
                    ? 'cursor-cell'
                    : 'cursor-crosshair'
            }`}
          />

          {/* Desktop Circular Brush / Eraser Hover Cursor */}
          {hoverCursor.visible && !activeStamp && (
            <div
              aria-hidden="true"
              data-testid="drawing-hover-cursor"
              style={{
                left: hoverCursor.x,
                top: hoverCursor.y,
                width: hoverCursor.diameterPx,
                height: hoverCursor.diameterPx,
                borderColor: isEraserActive ? '#2C2627' : colorHex,
              }}
              className={`pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2 rounded-full border shadow-[0_0_0_1px_rgba(255,253,248,0.85)] ${
                isEraserActive ? 'border-dashed bg-ivory/45' : 'bg-transparent'
              }`}
            />
          )}

          {/* Live offscreen marker/watercolor wash overlay so overlapping segments never darken */}
          <canvas
            ref={strokeCanvasRef}
            width={DRAWING_CANVAS_WIDTH}
            height={DRAWING_CANVAS_HEIGHT}
            aria-hidden="true"
            style={{ opacity: watercolorStyle.layerAlpha }}
            className="pointer-events-none absolute inset-0 z-10 h-full w-full"
          />

          {/* Subtle blank-page invitation that fades out as soon as ink appears */}
          {!flags.hasInk && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-0 flex flex-col items-center justify-center px-6 text-center"
            >
              <p className="font-hand text-2xl text-ink-subtle/75 sm:text-3xl">
                Draw a little doodle, flower, or note...
              </p>
              <p className="mt-1 text-xs text-ink-subtle/65">
                Pick a pen, color, or stamp right below
              </p>
            </div>
          )}
        </div>
      </div>

      {/* 3. Always-Visible Compact Pencil-Case Tray (directly below paper) */}
      <div
        data-testid="drawing-pencil-case-tray"
        aria-label="Drawing tools and colors"
        className="mt-2.5 w-full max-w-[668px] space-y-2 rounded-2xl border border-hairline/95 bg-ivory/95 px-2.5 py-2 shadow-[0_6px_20px_rgba(44,38,39,0.06)] sm:px-3.5 sm:py-2"
      >
        {/* Row 1: Tools + Vertical Divider + Continuous Brush/Eraser Size Adjuster */}
        <div className="flex flex-wrap items-center justify-center gap-2 md:flex-nowrap md:justify-between">
          <div
            role="group"
            aria-label="Brushes and stamps"
            className="flex flex-wrap items-center justify-center gap-1"
          >
            {TRAY_TOOLS.map((brush) => {
              const Icon = brush.icon;
              const active = !activeStamp && tool === brush.id;
              return (
                <button
                  key={brush.id}
                  type="button"
                  aria-pressed={active}
                  data-testid={`drawing-brush-${brush.id}`}
                  onClick={() => {
                    setActiveStamp(null);
                    setTool(brush.id);
                  }}
                  className={`inline-flex min-h-[32px] items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap sm:text-xs ${
                    active
                      ? 'border-teal bg-teal text-ivory shadow-xs'
                      : 'border-hairline bg-parchment/55 text-ink-muted hover:border-teal/55 hover:text-ink'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{brush.label}</span>
                </button>
              );
            })}

            <button
              type="button"
              aria-pressed={activeStamp !== null}
              data-testid="drawing-tool-stamps"
              onClick={() =>
                setActiveStamp((prev) => (prev ? null : 'heart'))
              }
              className={`inline-flex min-h-[32px] items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap sm:text-xs ${
                activeStamp !== null
                  ? 'border-teal bg-teal text-ivory shadow-xs'
                  : 'border-hairline bg-parchment/55 text-ink-muted hover:border-teal/55 hover:text-ink'
              }`}
            >
              <Star className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Stamps</span>
            </button>
          </div>

          {/* Divider */}
          <span
            aria-hidden="true"
            className="hidden h-5 w-px shrink-0 bg-hairline md:inline-block"
          />

          {/* Single Continuous Pen & Eraser Size Adjuster Slider + Live Preview */}
          <div
            role="group"
            aria-label={isEraserActive ? 'Eraser size adjuster' : 'Brush size adjuster'}
            className="flex max-w-full items-center gap-2 rounded-full border border-hairline bg-parchment/60 px-2.5 py-1 shrink-0"
          >
            <span
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-hairline/75 bg-ivory/85"
              aria-hidden="true"
            >
              <span
                data-testid="drawing-size-preview"
                className={`rounded-full transition-[width,height] duration-75 ${
                  isEraserActive
                    ? 'border border-dashed border-ink/80 bg-ivory'
                    : ''
                }`}
                style={{
                  width: Math.max(3, Math.min(20, Math.round(activeSizePx * 0.36))),
                  height: Math.max(3, Math.min(20, Math.round(activeSizePx * 0.36))),
                  backgroundColor: isEraserActive ? undefined : colorHex,
                }}
              />
            </span>

            <input
              type="range"
              min={activeSizeRange.min}
              max={activeSizeRange.max}
              step={1}
              value={activeSizePx}
              data-testid="drawing-size-slider"
              aria-label={isEraserActive ? 'Eraser size in pixels' : 'Brush size in pixels'}
              onChange={(e) => handleSizeSliderChange(Number(e.target.value))}
              className="h-1.5 w-24 cursor-pointer accent-teal"
            />

            <span
              data-testid="drawing-size-value"
              className="min-w-[32px] text-right text-[11px] font-semibold text-ink tabular-nums"
            >
              {activeSizePx}px
            </span>
          </div>
        </div>

        {/* Row 2 (Conditional): Stamp Options when Stamps tool is selected */}
        {activeStamp !== null && (
          <div
            role="group"
            aria-label="Stamp shapes"
            data-testid="drawing-stamps-row"
            className="flex flex-wrap items-center justify-center gap-1.5 border-t border-hairline/70 pt-2"
          >
            {DRAWING_STAMPS.map((stamp) => {
              const active = activeStamp === stamp.id;
              return (
                <button
                  key={stamp.id}
                  type="button"
                  aria-pressed={active}
                  data-testid={`drawing-stamp-${stamp.id}`}
                  onClick={() => setActiveStamp(stamp.id)}
                  className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'border-teal bg-teal-soft text-teal-dark shadow-xs'
                      : 'border-hairline bg-parchment/45 text-ink-muted hover:border-teal/50 hover:text-ink'
                  }`}
                >
                  <span aria-hidden="true" className="text-sm leading-none">
                    {stamp.symbol}
                  </span>
                  <span>{TRAY_STAMP_LABELS[stamp.id]}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Row 3: Always-Visible Ink Color Dots + Native Color Wheel Circle */}
        <div
          role="group"
          aria-label="Ink colors"
          data-testid="drawing-color-dots-row"
          className="flex flex-wrap items-center justify-center gap-2 border-t border-hairline/70 pt-2"
        >
          {DRAWING_COLORS.map((swatch) => {
            const active =
              colorHex.toLowerCase() === swatch.hex.toLowerCase() &&
              (tool !== 'eraser' || activeStamp !== null);
            return (
              <button
                key={swatch.id}
                type="button"
                aria-pressed={active}
                aria-label={`Color: ${swatch.label}`}
                data-testid={`drawing-color-${swatch.id}`}
                onClick={() => handlePickColor(swatch.hex)}
                className={`flex h-7 w-7 items-center justify-center rounded-full border transition-transform ${
                  active
                    ? 'scale-110 border-teal ring-2 ring-teal/40'
                    : 'border-hairline hover:scale-105'
                }`}
              >
                <span
                  className="h-5 w-5 rounded-full border border-ink/15"
                  style={{ backgroundColor: swatch.hex }}
                  aria-hidden="true"
                />
              </button>
            );
          })}

          {/* Subtle native color wheel circle */}
          <label
            aria-label="Custom ink color"
            title="Custom ink color"
            className={`relative flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border transition-transform ${
              isCustomColor
                ? 'scale-110 border-teal ring-2 ring-teal/40'
                : 'border-hairline hover:scale-105'
            }`}
          >
            <span
              aria-hidden="true"
              className="h-5 w-5 rounded-full border border-ink/15"
              style={{
                background: isCustomColor
                  ? colorHex
                  : 'conic-gradient(#E68FA3, #C99B53, #6B8E6B, #2B6F71, #9BBCE0, #B594C8, #E68FA3)',
              }}
            />
            <input
              type="color"
              value={colorHex}
              data-testid="drawing-custom-color"
              onChange={(e) => handlePickColor(e.target.value)}
              className="sr-only"
            />
          </label>
        </div>
      </div>

      {/* 4. Editable Cursive Caveat Caption with Subtle Edit Pencil Icon */}
      <div className="mt-1.5 flex w-full max-w-[384px] items-center justify-center gap-1.5">
        <div className="relative flex w-full items-center">
          <input
            type="text"
            aria-label="Sketchbook caption"
            data-testid="drawing-caption-input"
            value={data.caption}
            maxLength={80}
            onChange={(e) =>
              onUpdateDrawing((prev) => ({
                ...prev,
                caption: e.target.value,
              }))
            }
            placeholder="Drew this for you ♥"
            className="min-h-[38px] w-full rounded-xl border border-transparent bg-transparent px-8 py-1 text-center font-hand text-2xl font-medium text-ink transition-colors hover:border-hairline hover:bg-ivory/65 focus:border-teal focus:bg-ivory focus:outline-none sm:text-[1.6rem]"
          />
          <Pencil
            className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-ink-subtle/75"
            aria-hidden="true"
          />
        </div>
      </div>
    </div>
  );
}
