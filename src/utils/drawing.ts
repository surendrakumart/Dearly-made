export type DrawingPageStyle = 'cream-sketch' | 'dotted-journal' | 'warm-lined';

export type DrawingBrushTool = 'ink' | 'pencil' | 'watercolor' | 'eraser';

export type DrawingBrushSizeId = 'fine' | 'medium' | 'bold' | 'marker';

export type DrawingStampId = 'heart' | 'sparkle' | 'flower' | 'star';

export type DrawingReplayTool = 'pen' | 'highlighter' | 'eraser' | 'pencil' | 'watercolor';

export interface DrawingRecordedStroke {
  kind?: 'stroke' | 'stamp';
  points: Array<{ x: number; y: number }>;
  color: string;
  size: number;
  tool: DrawingReplayTool;
  stampId?: DrawingStampId;
  stampX?: number;
  stampY?: number;
  stampRadius?: number;
}

export interface DrawingChapterData {
  imageUrl: string;
  caption: string;
  pageStyle: DrawingPageStyle;
  uploadMode?: 'cloudinary' | 'local';
  strokes?: DrawingRecordedStroke[];
}

export interface DrawingPoint {
  x: number;
  y: number;
}

export interface DrawingColorOption {
  id: string;
  label: string;
  hex: string;
}

export interface DrawingBrushOption {
  id: DrawingBrushTool;
  label: string;
  hint: string;
}

export interface DrawingSizeOption {
  id: DrawingBrushSizeId;
  label: string;
  baseWidth: number;
  dotPx: number;
  stampSize: number;
}

export interface DrawingStampOption {
  id: DrawingStampId;
  symbol: string;
  label: string;
}

export interface DrawingPageStyleOption {
  id: DrawingPageStyle;
  label: string;
  hint: string;
}

export const DRAWING_CANVAS_WIDTH = 800;
export const DRAWING_CANVAS_HEIGHT = 1000;
export const DRAWING_MAX_HISTORY = 25;
export const DRAWING_AUTOSAVE_DEBOUNCE_MS = 600;

export const DRAWING_COLORS: DrawingColorOption[] = [
  { id: 'charcoal', label: 'Ink Charcoal', hex: '#2C2627' },
  { id: 'dusty-rose', label: 'Dusty Rose', hex: '#E68FA3' },
  { id: 'antique-teal', label: 'Antique Teal', hex: '#2B6F71' },
  { id: 'wax-gold', label: 'Wax Gold', hex: '#C99B53' },
  { id: 'sage-green', label: 'Sage Green', hex: '#6B8E6B' },
  { id: 'terracotta', label: 'Terracotta', hex: '#D87242' },
  { id: 'sky-blue', label: 'Sky Blue', hex: '#9BBCE0' },
  { id: 'soft-lavender', label: 'Soft Lavender', hex: '#B594C8' },
];

export const DRAWING_BRUSHES: DrawingBrushOption[] = [
  { id: 'ink', label: 'Ink Pen', hint: 'Crisp smooth line' },
  { id: 'pencil', label: 'Pencil', hint: 'Soft textured grain' },
  { id: 'watercolor', label: 'Watercolor', hint: 'Layered sheer wash' },
  { id: 'eraser', label: 'Eraser', hint: 'Lift ink cleanly' },
];

export const DRAWING_SIZES: DrawingSizeOption[] = [
  { id: 'fine', label: 'Fine', baseWidth: 3, dotPx: 6, stampSize: 32 },
  { id: 'medium', label: 'Medium', baseWidth: 6.5, dotPx: 10, stampSize: 48 },
  { id: 'bold', label: 'Bold', baseWidth: 13, dotPx: 14, stampSize: 66 },
  { id: 'marker', label: 'Marker', baseWidth: 24, dotPx: 18, stampSize: 86 },
];

export const DRAWING_STAMPS: DrawingStampOption[] = [
  { id: 'heart', symbol: '♥', label: 'Heart' },
  { id: 'sparkle', symbol: '✦', label: 'Sparkle' },
  { id: 'flower', symbol: '✿', label: 'Little Flower' },
  { id: 'star', symbol: '★', label: 'Star' },
];

export const DRAWING_PAGE_STYLES: DrawingPageStyleOption[] = [
  { id: 'cream-sketch', label: 'Cream Sketch', hint: 'Warm cotton tooth' },
  { id: 'dotted-journal', label: 'Dotted Journal', hint: 'Subtle dot grid' },
  { id: 'warm-lined', label: 'Warm Lined', hint: 'Soft notebook rules' },
];

const VALID_PAGE_STYLES: DrawingPageStyle[] = [
  'cream-sketch',
  'dotted-journal',
  'warm-lined',
];

export function createDefaultDrawingData(
  overrides: Partial<DrawingChapterData> = {}
): DrawingChapterData {
  return {
    imageUrl: '',
    caption: 'Drew this for you ♥',
    pageStyle: 'cream-sketch',
    ...overrides,
  };
}

export function normalizeDrawingData(raw?: unknown): DrawingChapterData {
  if (!raw || typeof raw !== 'object') {
    return createDefaultDrawingData();
  }
  const candidate = raw as Partial<DrawingChapterData>;
  const pageStyle: DrawingPageStyle =
    candidate.pageStyle && VALID_PAGE_STYLES.includes(candidate.pageStyle)
      ? candidate.pageStyle
      : 'cream-sketch';

  const strokes: DrawingRecordedStroke[] | undefined = Array.isArray(candidate.strokes)
    ? candidate.strokes
        .filter(
          (s): s is DrawingRecordedStroke =>
            Boolean(s) &&
            typeof s === 'object' &&
            typeof s.color === 'string' &&
            typeof s.size === 'number' &&
            Number.isFinite(s.size) &&
            Array.isArray(s.points)
        )
        .map((s) => ({
          kind: s.kind === 'stamp' ? 'stamp' : 'stroke',
          points: s.points
            .filter(
              (pt) =>
                Boolean(pt) &&
                typeof pt.x === 'number' &&
                typeof pt.y === 'number' &&
                Number.isFinite(pt.x) &&
                Number.isFinite(pt.y)
            )
            .map((pt) => ({
              x: Math.max(0, Math.min(1, Number(pt.x.toFixed(4)))),
              y: Math.max(0, Math.min(1, Number(pt.y.toFixed(4)))),
            })),
          color: s.color,
          size: Math.max(1, Math.min(80, s.size)),
          tool:
            s.tool === 'highlighter' ||
            s.tool === 'eraser' ||
            s.tool === 'pencil' ||
            s.tool === 'watercolor'
              ? s.tool
              : 'pen',
          stampId: s.stampId,
          stampX: typeof s.stampX === 'number' ? s.stampX : undefined,
          stampY: typeof s.stampY === 'number' ? s.stampY : undefined,
          stampRadius: typeof s.stampRadius === 'number' ? s.stampRadius : undefined,
        }))
    : undefined;

  return {
    imageUrl: typeof candidate.imageUrl === 'string' ? candidate.imageUrl : '',
    caption:
      typeof candidate.caption === 'string'
        ? candidate.caption
        : 'Drew this for you ♥',
    pageStyle,
    uploadMode:
      candidate.uploadMode === 'cloudinary' || candidate.uploadMode === 'local'
        ? candidate.uploadMode
        : undefined,
    strokes: strokes && strokes.length > 0 ? strokes : undefined,
  };
}

export function getMidpoint(a: DrawingPoint, b: DrawingPoint): DrawingPoint {
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
  };
}

export interface ComputedStrokeStyle {
  lineWidth: number;
  strokeAlpha: number;
  layerAlpha: number;
  compositeOp: GlobalCompositeOperation;
  useOffscreenBuffer: boolean;
  grainPasses: number;
}

export function getDrawingSizeOption(sizeId: DrawingBrushSizeId): DrawingSizeOption {
  return DRAWING_SIZES.find((s) => s.id === sizeId) ?? DRAWING_SIZES[1];
}

export function computeStrokeStyle(
  tool: DrawingBrushTool,
  sizeId: DrawingBrushSizeId
): ComputedStrokeStyle {
  const size = getDrawingSizeOption(sizeId);

  switch (tool) {
    case 'ink':
      return {
        lineWidth: size.baseWidth,
        strokeAlpha: 0.98,
        layerAlpha: 1,
        compositeOp: 'source-over',
        useOffscreenBuffer: false,
        grainPasses: 0,
      };
    case 'pencil':
      return {
        lineWidth: Math.max(2, size.baseWidth * 0.85),
        strokeAlpha: 0.56,
        layerAlpha: 1,
        compositeOp: 'source-over',
        useOffscreenBuffer: false,
        grainPasses: 3,
      };
    case 'watercolor':
      return {
        lineWidth: size.baseWidth * 1.65,
        strokeAlpha: 1,
        layerAlpha: 0.28,
        compositeOp: 'source-over',
        useOffscreenBuffer: true,
        grainPasses: 0,
      };
    case 'eraser':
      return {
        lineWidth: size.baseWidth * 2.1,
        strokeAlpha: 1,
        layerAlpha: 1,
        compositeOp: 'destination-out',
        useOffscreenBuffer: false,
        grainPasses: 0,
      };
  }
}

export interface HistoryState<T> {
  entries: T[];
  index: number;
}

export function createHistoryState<T>(initialEntry: T): HistoryState<T> {
  return {
    entries: [initialEntry],
    index: 0,
  };
}

export function pushHistoryEntry<T>(
  state: HistoryState<T>,
  entry: T,
  maxEntries: number = DRAWING_MAX_HISTORY
): HistoryState<T> {
  const truncated = state.entries.slice(0, state.index + 1);
  truncated.push(entry);
  if (truncated.length > maxEntries) {
    const trimmed = truncated.slice(truncated.length - maxEntries);
    return {
      entries: trimmed,
      index: trimmed.length - 1,
    };
  }
  return {
    entries: truncated,
    index: truncated.length - 1,
  };
}

export function stepHistoryBack<T>(state: HistoryState<T>): HistoryState<T> {
  if (state.index <= 0) return state;
  return {
    ...state,
    index: state.index - 1,
  };
}

export function stepHistoryForward<T>(state: HistoryState<T>): HistoryState<T> {
  if (state.index >= state.entries.length - 1) return state;
  return {
    ...state,
    index: state.index + 1,
  };
}

export function canUndoHistory<T>(state: HistoryState<T>): boolean {
  return state.index > 0;
}

export function canRedoHistory<T>(state: HistoryState<T>): boolean {
  return state.index < state.entries.length - 1;
}

export const PEN_SIZE_MIN = 1;
export const PEN_SIZE_MAX = 48;
export const ERASER_SIZE_MIN = 4;
export const ERASER_SIZE_MAX = 64;
export const DEFAULT_PEN_SIZE = 6;
export const DEFAULT_ERASER_SIZE = 24;

export function getSizeRangeForTool(tool: DrawingBrushTool): {
  min: number;
  max: number;
  defaultPx: number;
} {
  if (tool === 'eraser') {
    return {
      min: ERASER_SIZE_MIN,
      max: ERASER_SIZE_MAX,
      defaultPx: DEFAULT_ERASER_SIZE,
    };
  }
  return {
    min: PEN_SIZE_MIN,
    max: PEN_SIZE_MAX,
    defaultPx: DEFAULT_PEN_SIZE,
  };
}

export function clampBrushSizePx(tool: DrawingBrushTool, rawPx: number): number {
  const { min, max, defaultPx } = getSizeRangeForTool(tool);
  if (!Number.isFinite(rawPx)) return defaultPx;
  return Math.round(Math.max(min, Math.min(max, rawPx)));
}

export function computeContinuousStrokeStyle(
  tool: DrawingBrushTool,
  sizePx: number
): ComputedStrokeStyle {
  const px = clampBrushSizePx(tool, sizePx);

  switch (tool) {
    case 'ink':
      return {
        lineWidth: px,
        strokeAlpha: 0.98,
        layerAlpha: 1,
        compositeOp: 'source-over',
        useOffscreenBuffer: false,
        grainPasses: 0,
      };
    case 'pencil':
      return {
        lineWidth: Math.max(1.2, Number((px * 0.85).toFixed(2))),
        strokeAlpha: 0.56,
        layerAlpha: 1,
        compositeOp: 'source-over',
        useOffscreenBuffer: false,
        grainPasses: 3,
      };
    case 'watercolor':
      return {
        lineWidth: Number((px * 1.45).toFixed(2)),
        strokeAlpha: 1,
        layerAlpha: 0.28,
        compositeOp: 'source-over',
        useOffscreenBuffer: true,
        grainPasses: 0,
      };
    case 'eraser':
      return {
        lineWidth: px,
        strokeAlpha: 1,
        layerAlpha: 1,
        compositeOp: 'destination-out',
        useOffscreenBuffer: false,
        grainPasses: 0,
      };
  }
}

export function getStampRadiusForSizePx(sizePx: number): number {
  const clamped = clampBrushSizePx('ink', sizePx);
  return Math.round(Math.max(14, Math.min(54, clamped * 0.85 + 15)));
}

export function isLocalDrawingDataUrl(url?: string | null): boolean {
  return Boolean(url && url.startsWith('data:image/'));
}

export function countStrokeSegments(strokes?: DrawingRecordedStroke[]): number {
  if (!strokes || strokes.length === 0) return 0;
  return strokes.reduce((sum, stroke) => {
    if (stroke.kind === 'stamp') return sum + 4;
    return sum + Math.max(1, stroke.points.length - 1);
  }, 0);
}

/**
 * Computes total replay duration in milliseconds for fast-motion sketchbook playback,
 * strictly capped at 3000ms (3.0 seconds) and at least 1000ms when strokes exist.
 */
export function computeDoodleReplayDurationMs(
  strokes?: DrawingRecordedStroke[]
): number {
  const totalSegments = countStrokeSegments(strokes);
  if (totalSegments <= 0) return 0;
  return Math.min(3000, Math.max(1000, totalSegments * 8));
}

function sampleCurvePoints(
  fn: (t: number) => { x: number; y: number },
  steps: number
): Array<{ x: number; y: number }> {
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const pt = fn(t);
    pts.push({
      x: Number(pt.x.toFixed(4)),
      y: Number(pt.y.toFixed(4)),
    });
  }
  return pts;
}

/**
 * Hand-drawn botanical bloom & ribbon sketch strokes in normalized 0..1 coordinates
 * for the Midnight Sketch live demo 3-second fast-motion playback.
 */
export function createDemoHeartSketchStrokes(): DrawingRecordedStroke[] {
  const stemCenter = sampleCurvePoints(
    (t) => ({ x: 0.5 + Math.sin(t * Math.PI) * 0.012, y: 0.74 - t * 0.32 }),
    26
  );
  const stemLeft = sampleCurvePoints(
    (t) => ({ x: 0.5 - t * 0.16, y: 0.66 - Math.pow(t, 0.85) * 0.24 }),
    22
  );
  const stemRight = sampleCurvePoints(
    (t) => ({ x: 0.5 + t * 0.17, y: 0.64 - Math.pow(t, 0.85) * 0.23 }),
    22
  );
  const roseHeart = sampleCurvePoints((t) => {
    const angle = t * Math.PI * 2;
    const hx = 16 * Math.pow(Math.sin(angle), 3);
    const hy =
      13 * Math.cos(angle) -
      5 * Math.cos(2 * angle) -
      2 * Math.cos(3 * angle) -
      Math.cos(4 * angle);
    return {
      x: 0.5 + hx * 0.0068,
      y: 0.33 - hy * 0.0056,
    };
  }, 48);
  const leftBlossom = sampleCurvePoints((t) => {
    const a = t * Math.PI * 2;
    const r = 0.036 + 0.01 * Math.cos(5 * a);
    return { x: 0.34 + Math.cos(a) * r, y: 0.41 + Math.sin(a) * r * 0.85 };
  }, 36);
  const rightBlossom = sampleCurvePoints((t) => {
    const a = t * Math.PI * 2;
    const r = 0.034 + 0.01 * Math.cos(5 * a);
    return { x: 0.67 + Math.cos(a) * r, y: 0.40 + Math.sin(a) * r * 0.85 };
  }, 36);
  const ribbonBowLeft = sampleCurvePoints((t) => {
    const a = t * Math.PI * 2;
    return {
      x: 0.44 + Math.cos(a) * 0.055,
      y: 0.74 + Math.sin(a) * 0.022,
    };
  }, 24);
  const ribbonBowRight = sampleCurvePoints((t) => {
    const a = t * Math.PI * 2;
    return {
      x: 0.56 + Math.cos(a) * 0.055,
      y: 0.74 + Math.sin(a) * 0.022,
    };
  }, 24);
  const ribbonTailLeft = sampleCurvePoints(
    (t) => ({ x: 0.48 - t * 0.05, y: 0.75 + t * 0.08 }),
    12
  );
  const ribbonTailRight = sampleCurvePoints(
    (t) => ({ x: 0.52 + t * 0.05, y: 0.75 + t * 0.08 }),
    12
  );

  return [
    { kind: 'stroke', points: stemCenter, color: '#6B8E6B', size: 6, tool: 'pen' },
    { kind: 'stroke', points: stemLeft, color: '#6B8E6B', size: 5, tool: 'pen' },
    { kind: 'stroke', points: stemRight, color: '#6B8E6B', size: 5, tool: 'pen' },
    { kind: 'stroke', points: roseHeart, color: '#A63A50', size: 7, tool: 'pen' },
    { kind: 'stroke', points: leftBlossom, color: '#E68FA3', size: 6, tool: 'pen' },
    { kind: 'stroke', points: rightBlossom, color: '#2B6F71', size: 6, tool: 'pen' },
    { kind: 'stroke', points: ribbonBowLeft, color: '#C99B53', size: 5, tool: 'pen' },
    { kind: 'stroke', points: ribbonBowRight, color: '#C99B53', size: 5, tool: 'pen' },
    { kind: 'stroke', points: ribbonTailLeft, color: '#C99B53', size: 4.5, tool: 'pen' },
    { kind: 'stroke', points: ribbonTailRight, color: '#C99B53', size: 4.5, tool: 'pen' },
    {
      kind: 'stamp',
      points: [{ x: 0.24, y: 0.24 }],
      color: '#C99B53',
      size: 26,
      tool: 'pen',
      stampId: 'sparkle',
      stampX: 0.24,
      stampY: 0.24,
      stampRadius: 24,
    },
    {
      kind: 'stamp',
      points: [{ x: 0.76, y: 0.28 }],
      color: '#E68FA3',
      size: 24,
      tool: 'pen',
      stampId: 'heart',
      stampX: 0.76,
      stampY: 0.28,
      stampRadius: 22,
    },
  ];
}

