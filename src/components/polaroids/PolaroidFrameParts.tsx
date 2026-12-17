import { useRef, useState, type PointerEvent, type ReactNode } from 'react';
import {
  MAX_PHOTO_ZOOM,
  MIN_PHOTO_ZOOM,
  clampPhotoCrop,
  computeDraggedPhotoCrop,
  getPhotoCropImageStyle,
  normalizePolaroidFrameStyle,
  type GalleryFrameVariant,
  type PhotoCrop,
  type PolaroidFrameStyle,
} from '../../utils/chaptersMedia';

/**
 * Illustrated birchwood clothespin pinching the top edge of hanging prints.
 */
export function WoodenClothespin({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 38"
      fill="none"
      aria-hidden="true"
      className={`h-8 w-5 drop-shadow-[0_3px_4px_rgba(44,38,39,0.28)] ${className}`}
    >
      <defs>
        <linearGradient id="clothespin-wood" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#E4C191" />
          <stop offset="50%" stopColor="#CFA46D" />
          <stop offset="100%" stopColor="#AF804B" />
        </linearGradient>
      </defs>
      {/* Left & right wooden prongs */}
      <path
        d="M6.5 2.5 C6.5 1.4 7.4 0.5 8.5 0.5 H11.2 V35.5 C11.2 36.4 10.5 37 9.6 37 H7.8 C6.9 37 6.3 36.3 6.4 35.4 Z"
        fill="url(#clothespin-wood)"
        stroke="#8C6334"
        strokeWidth="0.9"
      />
      <path
        d="M12.8 0.5 H15.5 C16.6 0.5 17.5 1.4 17.5 2.5 L17.6 35.4 C17.7 36.3 17.1 37 16.2 37 H14.4 C13.5 37 12.8 36.4 12.8 35.5 Z"
        fill="url(#clothespin-wood)"
        stroke="#8C6334"
        strokeWidth="0.9"
      />
      {/* Brass coil spring */}
      <rect
        x="5.5"
        y="14"
        width="13"
        height="4"
        rx="1.6"
        fill="#D6B16A"
        stroke="#7A5A24"
        strokeWidth="0.8"
      />
      <line x1="7" y1="16" x2="17" y2="16" stroke="#8C672A" strokeWidth="0.8" />
    </svg>
  );
}

/**
 * Curving twine wire arc with warm amber fairy-light bulbs dotted along the cord.
 * Sized to overlap cleanly across horizontal gaps so multi-row wraps keep a wire.
 */
export function ClotheslineStrandSegment({ index }: { index: number }) {
  const alt = index % 2 === 1;
  return (
    <svg
      viewBox="0 0 260 44"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute -left-5 -right-5 top-0 z-10 h-11 w-[calc(100%+2.5rem)] overflow-visible"
    >
      <defs>
        <radialGradient id={`fairy-bulb-${index}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFFCE8" stopOpacity="1" />
          <stop offset="45%" stopColor="#FFE18C" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#F5BD56" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Main gently dipping twisted twine cord */}
      <path
        d={alt ? 'M 0 12 Q 130 28 260 12' : 'M 0 12 Q 130 24 260 12'}
        fill="none"
        stroke="#9C7A4C"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d={alt ? 'M 0 12 Q 130 28 260 12' : 'M 0 12 Q 130 24 260 12'}
        fill="none"
        stroke="#DFC59D"
        strokeWidth="0.8"
        strokeDasharray="4 4"
        strokeLinecap="round"
        opacity="0.7"
      />

      {/* Warm fairy-light bulbs along the cord */}
      {[
        { cx: 34, cy: alt ? 16 : 15 },
        { cx: 88, cy: alt ? 19 : 17.5 },
        { cx: 174, cy: alt ? 19 : 17.5 },
        { cx: 226, cy: alt ? 16 : 15 },
      ].map((bulb, bIdx) => (
        <g key={bIdx}>
          {/* Soft golden halo */}
          <circle cx={bulb.cx} cy={bulb.cy + 4} r="13" fill={`url(#fairy-bulb-${index})`} />
          {/* Tiny wire stem */}
          <line
            x1={bulb.cx}
            y1={bulb.cy}
            x2={bulb.cx}
            y2={bulb.cy + 3.5}
            stroke="#7B623C"
            strokeWidth="1"
          />
          {/* Warm glowing bulb */}
          <circle
            cx={bulb.cx}
            cy={bulb.cy + 5.2}
            r="3.2"
            fill="#FFF7C8"
            stroke="#D9A03E"
            strokeWidth="0.75"
          />
        </g>
      ))}
    </svg>
  );
}

/**
 * Organic torn/deckled paper edge clip-path used by the Vintage Deckled frame.
 */
const DECKLED_EDGE_CLIP_PATH =
  'polygon(0.8% 1.2%, 4.5% 0.3%, 9.2% 1.1%, 15% 0.2%, 21.4% 0.9%, 28% 0.3%, 35.2% 1%, 42.8% 0.2%, 50.6% 0.8%, 58% 0.2%, 65.4% 1%, 73% 0.3%, 80.5% 1.1%, 88% 0.2%, 94.8% 0.9%, 99.1% 0.4%, 99.7% 6.5%, 99% 13.5%, 99.8% 21%, 99.1% 29.5%, 99.8% 38%, 99.2% 46.5%, 99.9% 55%, 99.1% 64%, 99.7% 72.5%, 99% 81%, 99.8% 89.5%, 99.1% 98.8%, 94.6% 99.6%, 88.2% 98.9%, 81% 99.7%, 74.2% 99%, 66.8% 99.8%, 59.5% 99.1%, 51.8% 99.7%, 44.2% 99%, 36.6% 99.8%, 29% 99.1%, 21.8% 99.7%, 14.5% 99%, 7.4% 99.6%, 1.1% 98.9%, 0.3% 91.5%, 0.9% 83.5%, 0.2% 75%, 0.9% 66.5%, 0.2% 57.5%, 0.8% 48.5%, 0.1% 40%, 0.9% 31%, 0.3% 22.5%, 0.9% 14%, 0.2% 6.8%)';

const LINEN_WEAVE_BG =
  'repeating-linear-gradient(0deg, rgba(130,111,83,0.055) 0px, rgba(130,111,83,0.055) 1px, transparent 1px, transparent 4px), repeating-linear-gradient(90deg, rgba(130,111,83,0.055) 0px, rgba(130,111,83,0.055) 1px, transparent 1px, transparent 4px), linear-gradient(155deg, #F5EEE0 0%, #ECE1CE 100%)';

const PAPER_GRAIN_BG =
  'radial-gradient(circle at 20% 15%, rgba(255,255,255,0.65), transparent 55%), linear-gradient(160deg, #FFFDF9 0%, #FAF3E6 100%)';

const DECKLED_PARCHMENT_BG =
  'radial-gradient(circle at 80% 20%, rgba(255,250,238,0.6), transparent 55%), linear-gradient(155deg, #F7EEDC 0%, #EDE0C7 100%)';

export function isDarkPhotoFrame(frameStyle?: PolaroidFrameStyle): boolean {
  return normalizePolaroidFrameStyle(frameStyle) === 'darkroom_film';
}

export function getFilmFrameStamp(index: number): string {
  const num = String((index % 36) + 1).padStart(2, '0');
  return `${num}A`;
}

interface PhotoStyledFrameSurfaceProps {
  frameStyle?: PolaroidFrameStyle;
  index: number;
  selected?: boolean;
  topDecoration?: ReactNode;
  imageSlot: ReactNode;
  captionSlot?: ReactNode;
  compact?: boolean;
}

/**
 * Unified heirloom print frame wrapper used identically across Studio (Scrapbook
 * and Clothesline) and Recipient views + lightbox.
 */
export function PhotoStyledFrameSurface({
  frameStyle,
  index,
  selected = false,
  topDecoration,
  imageSlot,
  captionSlot,
  compact = false,
}: PhotoStyledFrameSurfaceProps) {
  const styleId = normalizePolaroidFrameStyle(frameStyle);
  const filmStamp = getFilmFrameStamp(index);

  const selectionRing = selected
    ? 'ring-2 ring-teal ring-offset-2 ring-offset-parchment/80'
    : '';

  // 1. Vintage Deckled: drop-shadow filter on wrapper + torn clip-path paper layer behind content
  if (styleId === 'deckled_vintage') {
    return (
      <div
        data-frame-style="deckled_vintage"
        className={`relative w-full transition-shadow ${
          selected
            ? 'drop-shadow-[0_0_0_2px_rgba(47,122,120,0.7)]'
            : 'drop-shadow-[0_14px_20px_rgba(44,38,39,0.22)]'
        }`}
      >
        {topDecoration}
        <div
          className={`relative w-full ${compact ? 'p-3 pb-3.5' : 'p-3.5 pb-4'}`}
          style={{
            background: DECKLED_PARCHMENT_BG,
            clipPath: DECKLED_EDGE_CLIP_PATH,
          }}
        >
          {/* Subtle aged edge vignette */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 shadow-[inset_0_0_18px_rgba(148,118,74,0.22)]"
          />
          <div className="relative z-10 overflow-hidden rounded-[2px] border border-[#D4C09F] bg-[#E8DEC9] shadow-[inset_0_1px_3px_rgba(44,38,39,0.16)]">
            {imageSlot}
          </div>
          {captionSlot && <div className="relative z-10">{captionSlot}</div>}
        </div>
      </div>
    );
  }

  // 2. 35mm Darkroom: matte charcoal film border + warm amber frame number stamp
  if (styleId === 'darkroom_film') {
    return (
      <div
        data-frame-style="darkroom_film"
        className={`relative w-full rounded-[3px] border border-[#3F3936] bg-[#211E1D] ${
          compact ? 'px-3 pb-3 pt-2.5' : 'px-3 pb-3.5 pt-2.5'
        } text-[#F7F1E5] shadow-[0_18px_30px_-14px_rgba(20,17,16,0.52)] ${selectionRing}`}
      >
        {topDecoration}
        {/* Subtle 35mm film rebate header */}
        <div
          aria-hidden="true"
          className="mb-1.5 flex items-center justify-between px-0.5 font-mono text-[9px] tracking-[0.18em] text-[#E4A857]/90 uppercase"
        >
          <span>400TX &middot; {filmStamp}</span>
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-2 rounded-[1px] bg-[#36312E]" />
            <span className="h-1.5 w-2 rounded-[1px] bg-[#36312E]" />
            <span className="h-1.5 w-2 rounded-[1px] bg-[#36312E]" />
          </span>
        </div>

        <div className="relative overflow-hidden rounded-[1px] border border-[#49423E] bg-[#161413] ring-1 ring-black/50">
          {imageSlot}
        </div>

        {captionSlot}

        <div
          aria-hidden="true"
          className="mt-1.5 flex items-center justify-between px-0.5 font-mono text-[8px] tracking-[0.2em] text-[#E4A857]/65 uppercase"
        >
          <span>&#9656; {filmStamp}</span>
          <span>SAFETY FILM</span>
        </div>
      </div>
    );
  }

  // 3. Heirloom Gold: warm cream archival card + razor-thin antique brushed-gold hairline inlay
  if (styleId === 'heirloom_gold') {
    return (
      <div
        data-frame-style="heirloom_gold"
        className={`relative w-full rounded-[4px] border border-[#DFCEAF] bg-[#FCF7EC] ${
          compact ? 'p-3 pb-3.5' : 'p-3.5 pb-4'
        } shadow-[0_16px_28px_-14px_rgba(68,51,24,0.28)] ${selectionRing}`}
      >
        {topDecoration}
        {/* Razor-thin antique brushed-gold inner hairline border */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-[6px] rounded-[2px] border border-[#C99B53]/75"
        />
        <div className="relative z-10 overflow-hidden rounded-[2px] border border-[#C99B53]/85 bg-[#EFE7D8] p-[2px]">
          <div className="overflow-hidden bg-[#EFE8DC]">{imageSlot}</div>
        </div>
        {captionSlot && <div className="relative z-10">{captionSlot}</div>}
      </div>
    );
  }

  // 4. Linen Mat: woven cream mat board + recessed inner bevel shadow
  if (styleId === 'linen_mat') {
    return (
      <div
        data-frame-style="linen_mat"
        style={{ background: LINEN_WEAVE_BG }}
        className={`relative w-full rounded-[4px] border border-[#D4C5AC] ${
          compact ? 'p-3.5 pb-4' : 'p-4 pb-5'
        } shadow-[0_16px_28px_-14px_rgba(44,38,39,0.28)] ${selectionRing}`}
      >
        {topDecoration}
        {/* Recessed bevel-cut mat aperture */}
        <div className="rounded-[2px] border border-[#C8B79B] bg-[#DFD2BC] p-[4px] shadow-[inset_0_2px_5px_rgba(44,38,39,0.24),0_1px_0_rgba(255,255,255,0.75)]">
          <div className="overflow-hidden bg-[#EFE8DC] shadow-[inset_0_1px_4px_rgba(44,38,39,0.2)]">
            {imageSlot}
          </div>
        </div>
        {captionSlot}
      </div>
    );
  }

  // 5. Minimal Print (frameless): thin crisp white border + soft lifted paper shadow
  if (styleId === 'frameless') {
    return (
      <div
        data-frame-style="frameless"
        className={`relative w-full rounded-[2px] border border-[#ECE8E0] bg-white ${
          compact ? 'p-1.5 pb-2.5' : 'p-2 pb-3'
        } shadow-[0_16px_30px_-12px_rgba(44,38,39,0.26),0_2px_6px_-2px_rgba(44,38,39,0.1)] ${selectionRing}`}
      >
        {topDecoration}
        <div className="overflow-hidden bg-[#F2EEE7]">{imageSlot}</div>
        {captionSlot}
      </div>
    );
  }

  // 6. Default — Classic Polaroid: warm ivory instant-film border, thicker bottom chin, subtle paper texture
  return (
    <div
      data-frame-style="classic_polaroid"
      style={{ background: PAPER_GRAIN_BG }}
      className={`relative w-full rounded-[3px] border border-[#E7DEC8] ${
        compact ? 'p-2.5 pb-4' : 'p-3 pb-5'
      } shadow-[0_14px_28px_-14px_rgba(44,38,39,0.25)] ${selectionRing}`}
    >
      {topDecoration}
      <div className="overflow-hidden rounded-[2px] bg-[#EFE8DC] shadow-[inset_0_1px_2px_rgba(44,38,39,0.12)]">
        {imageSlot}
      </div>
      {captionSlot}
    </div>
  );
}

interface CroppedPhotoViewportProps {
  src: string;
  alt: string;
  crop?: PhotoCrop;
  aspectClassName?: string;
  adjusting?: boolean;
  onChangeCrop?: (nextCrop: PhotoCrop) => void;
  testId?: string;
}

/**
 * Clipped photo viewport that renders the exact saved focal crop
 * (`objectPosition: ${posX}% ${posY}%`, `transform: scale(${scale})`, `transformOrigin: ${posX}% ${posY}%`).
 * When `adjusting` is true, supports direct 1-finger/mouse drag-to-reposition EVEN AT 1.0x
 * along any overflowing axis, plus both X/Y axes when zoomed in and 2-finger pinch-to-zoom.
 */
export function CroppedPhotoViewport({
  src,
  alt,
  crop,
  aspectClassName = 'aspect-square',
  adjusting = false,
  onChangeCrop,
  testId,
}: CroppedPhotoViewportProps) {
  const safeCrop = clampPhotoCrop(crop);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(
    new Map()
  );
  const gestureRef = useRef<{
    startCrop: PhotoCrop;
    startCenter: { x: number; y: number };
    startDist: number;
    mode: 'drag' | 'pinch';
  } | null>(null);

  const [isDragging, setIsDragging] = useState(false);

  const getPointersCentroid = () => {
    const pts = Array.from(activePointersRef.current.values());
    if (pts.length === 0) return { x: 0, y: 0 };
    const sum = pts.reduce(
      (acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }),
      { x: 0, y: 0 }
    );
    return { x: sum.x / pts.length, y: sum.y / pts.length };
  };

  const getPinchDistance = () => {
    const pts = Array.from(activePointersRef.current.values());
    if (pts.length < 2) return 0;
    const dx = pts[0].x - pts[1].x;
    const dy = pts[0].y - pts[1].y;
    return Math.hypot(dx, dy);
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!adjusting || !onChangeCrop) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    const count = activePointersRef.current.size;
    gestureRef.current = {
      startCrop: safeCrop,
      startCenter: getPointersCentroid(),
      startDist: count >= 2 ? getPinchDistance() : 0,
      mode: count >= 2 ? 'pinch' : 'drag',
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!adjusting || !onChangeCrop || !gestureRef.current) return;
    if (!activePointersRef.current.has(e.pointerId)) return;
    e.stopPropagation();

    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return;

    const gesture = gestureRef.current;
    const currentCenter = getPointersCentroid();
    const dxPx = currentCenter.x - gesture.startCenter.x;
    const dyPx = currentCenter.y - gesture.startCenter.y;

    let nextScale = gesture.startCrop.scale;
    if (
      gesture.mode === 'pinch' &&
      activePointersRef.current.size >= 2 &&
      gesture.startDist > 8
    ) {
      const dist = getPinchDistance();
      const ratio = dist / gesture.startDist;
      nextScale = Math.max(
        MIN_PHOTO_ZOOM,
        Math.min(MAX_PHOTO_ZOOM, gesture.startCrop.scale * ratio)
      );
    }

    onChangeCrop(
      computeDraggedPhotoCrop({
        startCrop: gesture.startCrop,
        dxPx,
        dyPx,
        boxWidth: rect.width,
        boxHeight: rect.height,
        naturalWidth: imgRef.current?.naturalWidth ?? 0,
        naturalHeight: imgRef.current?.naturalHeight ?? 0,
        scale: nextScale,
      })
    );
  };

  const handlePointerEnd = (e: PointerEvent<HTMLDivElement>) => {
    if (!adjusting) return;
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size === 0) {
      gestureRef.current = null;
      setIsDragging(false);
    } else if (activePointersRef.current.size === 1) {
      gestureRef.current = {
        startCrop: safeCrop,
        startCenter: getPointersCentroid(),
        startDist: 0,
        mode: 'drag',
      };
    }
  };

  return (
    <div
      ref={containerRef}
      data-testid={testId}
      data-adjusting={adjusting ? 'true' : 'false'}
      onPointerDown={adjusting ? handlePointerDown : undefined}
      onPointerMove={adjusting ? handlePointerMove : undefined}
      onPointerUp={adjusting ? handlePointerEnd : undefined}
      onPointerCancel={adjusting ? handlePointerEnd : undefined}
      style={
        adjusting
          ? { touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none' }
          : undefined
      }
      className={`relative w-full overflow-hidden bg-[#EFE8DC] ${aspectClassName} ${
        adjusting
          ? isDragging
            ? 'cursor-grabbing select-none'
            : 'cursor-grab select-none'
          : ''
      }`}
    >
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        draggable={false}
        referrerPolicy="no-referrer"
        style={getPhotoCropImageStyle(safeCrop)}
        className="h-full w-full object-cover select-none will-change-transform"
      />

      {adjusting && (
        <>
          {/* Subtle rule-of-thirds framing hairline while adjusting */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 border-2 border-teal/85"
          >
            <span className="absolute inset-y-0 left-1/3 w-px bg-white/30" />
            <span className="absolute inset-y-0 left-2/3 w-px bg-white/30" />
            <span className="absolute inset-x-0 top-1/3 h-px bg-white/30" />
            <span className="absolute inset-x-0 top-2/3 h-px bg-white/30" />
          </div>

          <div className="pointer-events-none absolute inset-x-2 bottom-2 flex justify-center">
            <span
              data-testid="photo-drag-hint"
              className="rounded-full bg-ink/75 px-2.5 py-0.5 text-[10px] font-medium text-ivory backdrop-blur-xs"
            >
              Drag to reposition
            </span>
          </div>
        </>
      )}
    </div>
  );
}

/**
 * Curated heirloom gallery wall frames with brass wall pin + fine hanging wire.
 * Respects per-photo `frameStyle` mat accents so frame selections stay consistent
 * across all three display layouts.
 */
export function GalleryWallFrame({
  variant,
  frameStyle,
  index = 0,
  selected = false,
  children,
}: {
  variant: GalleryFrameVariant;
  frameStyle?: PolaroidFrameStyle;
  index?: number;
  selected?: boolean;
  children: ReactNode;
}) {
  const styleId = normalizePolaroidFrameStyle(frameStyle);
  const isDark = styleId === 'darkroom_film';
  const isLinen = styleId === 'linen_mat';
  const isGold = styleId === 'heirloom_gold';
  const isDeckled = styleId === 'deckled_vintage';
  const isFrameless = styleId === 'frameless';

  const matClass = isDark
    ? 'bg-[#211E1D] border-[#49423E]'
    : isDeckled
      ? 'bg-[#F5EBD7] border-[#D3BE9B]'
      : isGold
        ? 'bg-[#FCF7EC] border-[#C99B53]'
        : isFrameless
          ? 'bg-white border-transparent'
          : 'bg-[#FAF4E8] border-[#B0883F]/60';

  const matStyle = isLinen ? { background: LINEN_WEAVE_BG } : undefined;
  const matPadding = isFrameless ? 'p-1' : 'p-2.5 sm:p-3';
  const selectedOutline = selected
    ? 'ring-2 ring-teal ring-offset-2 ring-offset-[#F5F0E8]'
    : '';

  const wallHanger = (
    <div
      aria-hidden="true"
      className="pointer-events-none relative mx-auto mb-0.5 flex h-6 w-24 items-start justify-center"
    >
      {/* Brass wall nail / pin */}
      <span className="relative z-10 h-2.5 w-2.5 rounded-full border border-[#8C672A] bg-gradient-to-br from-[#F2D68A] via-[#C99B53] to-[#8C672A] shadow-2xs" />
      {/* Delicate triangular hanging wire */}
      <svg
        viewBox="0 0 96 24"
        fill="none"
        className="absolute inset-x-0 top-1 h-6 w-full"
      >
        <path
          d="M48 1 L18 23 M48 1 L78 23"
          stroke="#9E8A6E"
          strokeWidth="0.9"
          opacity="0.75"
        />
      </svg>
    </div>
  );

  const filmStampBadge = isDark ? (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute bottom-1.5 right-3 z-20 font-mono text-[8px] tracking-[0.16em] text-[#E4A857]/85"
    >
      {getFilmFrameStamp(index)}
    </span>
  ) : null;

  if (variant === 'gold_oval') {
    return (
      <div
        data-frame-style={styleId}
        className="flex w-full flex-col items-center"
      >
        {wallHanger}
        <div
          className={`relative w-full max-w-[236px] rounded-[50%] p-3 shadow-[0_18px_28px_-14px_rgba(44,38,39,0.34),0_4px_10px_-3px_rgba(140,103,42,0.22)] ${selectedOutline}`}
          style={{
            background:
              'linear-gradient(135deg, #EBD08A 0%, #C69847 36%, #8F6824 68%, #DFBE74 100%)',
            border: '1px solid #8A6424',
          }}
        >
          <div
            style={matStyle}
            className={`relative rounded-[50%] border ${matClass} ${matPadding} shadow-[inset_0_2px_6px_rgba(44,38,39,0.16)]`}
          >
            <div
              className={`aspect-[4/5] w-full overflow-hidden rounded-[50%] border bg-[#EFE8DC] shadow-inner ${
                isGold ? 'border-[#C99B53]' : 'border-[#D4C3A6]'
              }`}
            >
              {children}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'walnut_arch') {
    return (
      <div
        data-frame-style={styleId}
        className="flex w-full flex-col items-center"
      >
        {wallHanger}
        <div
          className={`relative w-full max-w-[236px] rounded-t-[130px] rounded-b-xl p-3 shadow-[0_18px_28px_-14px_rgba(44,38,39,0.36)] ${selectedOutline}`}
          style={{
            background:
              'linear-gradient(145deg, #6E4A34 0%, #523523 50%, #3E2719 100%)',
            border: '1px solid #352014',
          }}
        >
          <div
            style={matStyle}
            className={`relative rounded-t-[118px] rounded-b-md border ${matClass} ${matPadding} shadow-[inset_0_2px_6px_rgba(44,38,39,0.18)]`}
          >
            <div
              className={`aspect-[4/4.4] w-full overflow-hidden rounded-t-[106px] rounded-b-xs border bg-[#EFE8DC] ${
                isGold ? 'border-[#C99B53]' : 'border-[#DFD2BC]'
              }`}
            >
              {children}
            </div>
            {filmStampBadge}
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'brass_rect') {
    return (
      <div
        data-frame-style={styleId}
        className="flex w-full flex-col items-center"
      >
        {wallHanger}
        <div
          className={`relative w-full max-w-[244px] rounded-md p-2.5 shadow-[0_18px_28px_-14px_rgba(44,38,39,0.32)] ring-1 ring-inset ring-[#FFF3CF]/40 ${selectedOutline}`}
          style={{
            background:
              'linear-gradient(135deg, #DFBE74 0%, #C2994A 50%, #9E7730 100%)',
            border: '1px solid #825F23',
          }}
        >
          <div
            style={matStyle}
            className={`relative rounded-[2px] border ${matClass} ${matPadding} shadow-[inset_0_2px_5px_rgba(44,38,39,0.14)]`}
          >
            <div
              className={`aspect-square w-full overflow-hidden border bg-[#EFE8DC] ${
                isGold ? 'border-[#C99B53]' : 'border-[#DFD2BC]'
              }`}
            >
              {children}
            </div>
            {filmStampBadge}
          </div>
        </div>
      </div>
    );
  }

  // 'cream_mat' — Double-matted ivory heirloom frame
  return (
    <div
      data-frame-style={styleId}
      className="flex w-full flex-col items-center"
    >
      {wallHanger}
      <div
        className={`relative w-full max-w-[248px] rounded-lg border border-[#C9B79B] bg-[#EFE6D6] p-2.5 shadow-[0_16px_26px_-14px_rgba(44,38,39,0.28)] ${selectedOutline}`}
      >
        <div
          style={matStyle}
          className={`relative rounded-xs border ${matClass} ${matPadding} shadow-[inset_0_1px_4px_rgba(44,38,39,0.1)]`}
        >
          <div
            className={`aspect-[5/4] w-full overflow-hidden border bg-[#EFE8DC] ${
              isGold ? 'border-[#C99B53]' : 'border-[#D8C8AE]'
            }`}
          >
            {children}
          </div>
          {filmStampBadge}
        </div>
      </div>
    </div>
  );
}
