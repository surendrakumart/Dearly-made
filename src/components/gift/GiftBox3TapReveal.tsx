import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  adjustHexLuminance,
  getBoxOpeningSteps,
  isHexColorDark,
  normalizeKeepsakeBoxConfig,
  type KeepsakeBoxConfig,
} from '../../utils/keepsakeBox';

interface GiftBox3TapRevealProps {
  teaserTitle: string;
  recipientPreview?: string;
  config?: KeepsakeBoxConfig;
  speedMultiplier?: number;
  isDarkTheme?: boolean;
  onComplete: () => void;
}

const SPARKLES = [
  { id: 'sp-1', x: -78, y: -88, color: '#E5C072', size: 10 },
  { id: 'sp-2', x: 76, y: -96, color: '#E68FA3', size: 9 },
  { id: 'sp-3', x: -112, y: -40, color: '#C99B53', size: 8 },
  { id: 'sp-4', x: 108, y: -46, color: '#F4D89A', size: 9 },
  { id: 'sp-5', x: -34, y: -122, color: '#E68FA3', size: 8 },
  { id: 'sp-6', x: 38, y: -118, color: '#D4B982', size: 10 },
];

export function GiftBox3TapReveal({
  teaserTitle,
  recipientPreview,
  config: rawConfig,
  speedMultiplier = 1,
  isDarkTheme = false,
  onComplete,
}: GiftBox3TapRevealProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const uid = useId().replace(/:/g, '');
  const config = normalizeKeepsakeBoxConfig(rawConfig);
  const steps = getBoxOpeningSteps(config);

  const [ribbonUntied, setRibbonUntied] = useState(config.tieStyle === 'none');
  const [claspUnlatched, setClaspUnlatched] = useState(false);
  const [lidTaps, setLidTaps] = useState(0);
  const [opened, setOpened] = useState(false);
  const [shakeTick, setShakeTick] = useState(0);

  const timerRef = useRef<number | null>(null);
  const pointerStartYRef = useRef<number | null>(null);

  // Reset internal interactive state if creator changes box style/tie live in Stage 3 preview
  useEffect(() => {
    setRibbonUntied(config.tieStyle === 'none');
    setClaspUnlatched(false);
    setLidTaps(0);
    setOpened(false);
  }, [config.boxStyle, config.tieStyle, config.tiePlacement]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const finishOpen = () => {
    if (opened) return;
    setOpened(true);
    if (prefersReducedMotion) {
      onComplete();
      return;
    }
    timerRef.current = window.setTimeout(() => {
      onComplete();
    }, Math.round(820 * speedMultiplier));
  };

  const handlePrimaryAction = () => {
    if (opened) return;

    // Step 1: Untie ribbon/twine first if present
    if (!ribbonUntied && config.tieStyle !== 'none') {
      setRibbonUntied(true);
      setShakeTick((t) => t + 1);
      return;
    }

    // Step 2A: Heirloom Clasp Chest -> snap brass clasp & swing lid open
    if (config.boxStyle === 'heirloom_clasp') {
      setClaspUnlatched(true);
      finishOpen();
      return;
    }

    // Step 2B: Classic Linen Box -> 3-tap (or single tap if ribbon was just untied) lid lift
    const requiredTaps = config.tieStyle === 'none' ? 3 : 2;
    const nextTaps = lidTaps + 1;
    setLidTaps(nextTaps);
    setShakeTick((t) => t + 1);
    if (nextTaps >= requiredTaps || prefersReducedMotion) {
      finishOpen();
    }
  };

  const handlePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    pointerStartYRef.current = event.clientY;
  };

  const handlePointerUp = (event: PointerEvent<HTMLButtonElement>) => {
    if (pointerStartYRef.current === null || opened) return;
    const dy = event.clientY - pointerStartYRef.current;
    pointerStartYRef.current = null;
    // Allow swiping lid upward to lift Classic Linen box immediately after untying
    if (dy < -42 && ribbonUntied && config.boxStyle === 'classic_linen') {
      finishOpen();
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handlePrimaryAction();
    }
  };

  const baseColor = config.boxColor;
  const lidTopColor = adjustHexLuminance(baseColor, 1.14);
  const sideShadowColor = adjustHexLuminance(baseColor, 0.78);
  const deepCreaseColor = adjustHexLuminance(baseColor, 0.62);
  const boxIsDark = isHexColorDark(baseColor);

  const ribbonBase = config.ribbonColor;
  const ribbonLight = adjustHexLuminance(ribbonBase, 1.18);
  const ribbonDark = adjustHexLuminance(ribbonBase, 0.74);

  const isHeirloom = config.boxStyle === 'heirloom_clasp';
  const requiredTaps = config.tieStyle === 'none' ? 3 : 2;

  const displayName = recipientPreview?.trim()
    ? `For ${recipientPreview.trim()}`
    : 'A Keepsake Box';

  const safeTitle =
    teaserTitle.trim().toLowerCase() === 'a little envelope made just for you'
      ? 'A keepsake box made just for you'
      : teaserTitle;

  const activePrompt = (() => {
    if (opened) return 'Opening your keepsake box...';
    if (!ribbonUntied && config.tieStyle !== 'none') {
      return config.tieStyle === 'florist_twine'
        ? 'Tap or pull the twine knot to untie'
        : 'Tap or pull the ribbon bow to untie';
    }
    if (isHeirloom) {
      return 'Tap the antique brass clasp to unlatch';
    }
    const remaining = Math.max(1, requiredTaps - lidTaps);
    return remaining === 1
      ? 'One last tap (or swipe up) to lift the lid'
      : `Tap box (${lidTaps}/${requiredTaps}) or swipe lid up to open`;
  })();

  // Coordinates for ribbon placement (keeps brass clasp unobstructed for left/right/corner)
  const ribbonCenterX =
    config.tiePlacement === 'left'
      ? 92
      : config.tiePlacement === 'right'
        ? 228
        : config.tiePlacement === 'corner_drape'
          ? 88
          : 160;
  const ribbonKnotY = config.tiePlacement === 'corner_drape' ? 92 : 98;
  const untieExitX =
    config.tiePlacement === 'left' || config.tiePlacement === 'corner_drape'
      ? -90
      : config.tiePlacement === 'right'
        ? 90
        : 0;

  return (
    <div
      data-testid="reveal-gift-box-3tap"
      data-box-style={config.boxStyle}
      data-tie-style={config.tieStyle}
      className="flex w-full max-w-md flex-col items-center py-4 text-center"
    >
      <p
        className={`font-hand text-2xl font-medium ${
          isDarkTheme ? 'text-[#E6C987]' : 'text-rose-deep'
        }`}
      >
        {isHeirloom ? 'Heirloom woven bookcloth chest' : 'Handcrafted linen keepsake box'}
      </p>
      <h2
        className={`mt-1 font-serif text-2xl font-semibold sm:text-3xl ${
          isDarkTheme ? 'text-[#FAF4E8]' : 'text-ink'
        }`}
      >
        {safeTitle}
      </h2>

      {/* Interactive 3D Tactile Keepsake Box Stage */}
      <div
        className="relative mt-6 flex h-[288px] w-full max-w-[336px] items-center justify-center sm:h-[304px]"
        style={{ perspective: 1300 }}
      >
        {/* Soft Ground Contact Shadow */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-5 left-1/2 h-9 w-[76%] -translate-x-1/2 rounded-full blur-lg ${
            isDarkTheme ? 'bg-black/50' : 'bg-[#2C2627]/22'
          }`}
        />

        {/* Celebratory Burst Sparkles when Lid Opens */}
        <AnimatePresence>
          {opened &&
            !prefersReducedMotion &&
            SPARKLES.map((sp, i) => (
              <motion.span
                key={sp.id}
                aria-hidden="true"
                initial={{ x: 0, y: 0, scale: 0.2, opacity: 0 }}
                animate={{
                  x: sp.x,
                  y: sp.y,
                  scale: [0.3, 1.15, 0.7],
                  opacity: [0, 1, 0],
                }}
                transition={{
                  duration: 0.85,
                  delay: i * 0.04,
                  ease: 'easeOut',
                }}
                className="pointer-events-none absolute left-1/2 top-1/2 z-30 rounded-full"
                style={{
                  width: sp.size,
                  height: sp.size,
                  backgroundColor: sp.color,
                  boxShadow: `0 0 10px ${sp.color}`,
                }}
              />
            ))}
        </AnimatePresence>

        {/* Primary Interactive Box Button */}
        <motion.button
          type="button"
          data-testid="gift-box-3tap-btn"
          aria-label={activePrompt}
          onClick={handlePrimaryAction}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onKeyDown={handleKeyDown}
          onContextMenu={(e) => e.preventDefault()}
          animate={
            opened
              ? { scale: 1.03, y: 6 }
              : shakeTick > 0 && !prefersReducedMotion
                ? { rotate: [0, -2.5, 2.5, -1.2, 0], scale: [1, 1.025, 1] }
                : { rotate: 0, scale: 1 }
          }
          transition={{ duration: 0.34, ease: 'easeOut' }}
          style={{
            touchAction: 'manipulation',
            userSelect: 'none',
            WebkitUserSelect: 'none',
          }}
          className="relative flex h-[256px] w-[320px] cursor-pointer items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-teal"
        >
          <svg
            viewBox="0 0 320 260"
            className="h-full w-full overflow-visible drop-shadow-[0_20px_28px_rgba(32,24,20,0.2)]"
            aria-hidden="true"
          >
            <defs>
              {/* Fine woven linen / bookcloth texture */}
              <filter id={`cloth-${uid}`} x="0%" y="0%" width="100%" height="100%">
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency="0.72"
                  numOctaves="3"
                  stitchTiles="stitch"
                  result="noise"
                />
                <feColorMatrix
                  type="saturate"
                  values="0"
                  in="noise"
                  result="grayNoise"
                />
                <feComponentTransfer in="grayNoise" result="softNoise">
                  <feFuncA type="linear" slope="0.11" />
                </feComponentTransfer>
                <feBlend in="SourceGraphic" in2="softNoise" mode="overlay" />
              </filter>

              <linearGradient id={`boxFront-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={lidTopColor} />
                <stop offset="48%" stopColor={baseColor} />
                <stop offset="100%" stopColor={sideShadowColor} />
              </linearGradient>

              <linearGradient id={`boxLid-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor={adjustHexLuminance(baseColor, 1.24)} />
                <stop offset="55%" stopColor={lidTopColor} />
                <stop offset="100%" stopColor={baseColor} />
              </linearGradient>

              <linearGradient id={`brass-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#F5DDA0" />
                <stop offset="40%" stopColor="#D4AF61" />
                <stop offset="78%" stopColor="#A67E36" />
                <stop offset="100%" stopColor="#7C5A21" />
              </linearGradient>

              <linearGradient id={`ribbonGrad-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={ribbonDark} />
                <stop offset="35%" stopColor={ribbonLight} />
                <stop offset="65%" stopColor={ribbonBase} />
                <stop offset="100%" stopColor={ribbonDark} />
              </linearGradient>

              <radialGradient id={`innerGlow-${uid}`} cx="50%" cy="45%" r="55%">
                <stop offset="0%" stopColor="#FFF7E2" stopOpacity="0.95" />
                <stop offset="60%" stopColor="#F1D497" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#F1D497" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* === BOX BASE BODY === */}
            <g filter={`url(#cloth-${uid})`}>
              {isHeirloom ? (
                <>
                  {/* Structured Rectangular Heirloom Chest Base */}
                  <rect
                    x="36"
                    y="108"
                    width="248"
                    height="122"
                    rx="10"
                    fill={`url(#boxFront-${uid})`}
                    stroke={deepCreaseColor}
                    strokeWidth="1.2"
                  />
                  {/* Soft vertical corner shading */}
                  <rect
                    x="36"
                    y="108"
                    width="248"
                    height="12"
                    fill="rgba(22,16,14,0.22)"
                  />
                  {/* Untinted delicate brushed gold foil lower trim */}
                  <rect
                    x="46"
                    y="120"
                    width="228"
                    height="100"
                    rx="5"
                    fill="none"
                    stroke="#DFC17D"
                    strokeWidth="0.9"
                    strokeOpacity="0.48"
                  />
                </>
              ) : (
                <>
                  {/* Classic Square Linen Gift Box Base */}
                  <rect
                    x="56"
                    y="104"
                    width="208"
                    height="128"
                    rx="9"
                    fill={`url(#boxFront-${uid})`}
                    stroke={deepCreaseColor}
                    strokeWidth="1.1"
                  />
                  {/* Subtle shadow right underneath overhanging lid */}
                  <rect
                    x="56"
                    y="104"
                    width="208"
                    height="14"
                    fill="rgba(28,20,18,0.2)"
                  />
                </>
              )}
            </g>

            {/* Warm Golden Interior Glow revealed when lid opens */}
            {opened && (
              <ellipse
                cx="160"
                cy="112"
                rx={isHeirloom ? 112 : 92}
                ry="28"
                fill={`url(#innerGlow-${uid})`}
              />
            )}

            {/* Subtle Embossed Recipient Nameplate on Front Base */}
            <g opacity={opened ? 0.45 : 0.92}>
              <rect
                x={isHeirloom ? 104 : 106}
                y={isHeirloom ? 174 : 166}
                width={isHeirloom ? 112 : 108}
                height="26"
                rx="4"
                fill={boxIsDark ? 'rgba(255,250,240,0.08)' : 'rgba(255,253,248,0.68)'}
                stroke={isHeirloom ? '#DFC17D' : 'rgba(140,103,42,0.35)'}
                strokeWidth="0.85"
              />
              <text
                x="160"
                y={isHeirloom ? 191 : 183}
                textAnchor="middle"
                fill={boxIsDark ? '#F5E5BE' : '#3B302A'}
                style={{
                  fontFamily: 'Caveat, cursive',
                  fontSize: '15px',
                  fontWeight: 600,
                }}
              >
                {displayName.slice(0, 20)}
              </text>
            </g>

            {/* === ANIMATED BOX LID LAYER === */}
            <motion.g
              style={{
                transformOrigin: isHeirloom ? '160px 62px' : '160px 90px',
              }}
              animate={
                opened
                  ? isHeirloom
                    ? { y: -34, scaleY: 0.42, opacity: 0.35 }
                    : { y: -74, rotate: -7, opacity: 0 }
                  : { y: lidTaps > 0 ? -lidTaps * 3 : 0, scaleY: 1, rotate: 0, opacity: 1 }
              }
              transition={{ type: 'spring', stiffness: 155, damping: 18 }}
            >
              <g filter={`url(#cloth-${uid})`}>
                {isHeirloom ? (
                  <>
                    {/* Heirloom Hinged Top Lid */}
                    <path
                      d="M32 76 C32 66 38 60 48 60 L272 60 C282 60 288 66 288 76 L288 112 L32 112 Z"
                      fill={`url(#boxLid-${uid})`}
                      stroke={deepCreaseColor}
                      strokeWidth="1.2"
                    />
                    {/* Top specular highlight bevel */}
                    <path
                      d="M42 64 L278 64"
                      stroke="rgba(255,255,255,0.28)"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                    {/* Razor-thin brushed antique gold foil perimeter trim on lid */}
                    <rect
                      x="41"
                      y="68"
                      width="238"
                      height="36"
                      rx="5"
                      fill="none"
                      stroke="#E3C47E"
                      strokeWidth="1.15"
                      strokeOpacity="0.82"
                    />
                  </>
                ) : (
                  <>
                    {/* Classic Linen Fitted Overhanging Lid */}
                    <rect
                      x="48"
                      y="64"
                      width="224"
                      height="46"
                      rx="8"
                      fill={`url(#boxLid-${uid})`}
                      stroke={deepCreaseColor}
                      strokeWidth="1.1"
                    />
                    <path
                      d="M56 69 L264 69"
                      stroke="rgba(255,255,255,0.34)"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  </>
                )}
              </g>

              {/* === METALLIC ANTIQUE BRASS FRONT CLASP (Heirloom Clasp Chest) === */}
              {isHeirloom && (
                <g
                  data-testid="keepsake-box-clasp"
                  transform={`translate(160, 112)`}
                >
                  {/* Back mounting plate */}
                  <rect
                    x="-17"
                    y="-12"
                    width="34"
                    height="28"
                    rx="5"
                    fill={`url(#brass-${uid})`}
                    stroke="#6D4F1B"
                    strokeWidth="1"
                  />
                  {/* Rivet dots */}
                  <circle cx="-11" cy="-6" r="1.4" fill="#6D4F1B" />
                  <circle cx="11" cy="-6" r="1.4" fill="#6D4F1B" />
                  {/* Hinged swing tab that snaps upward on unlatch */}
                  <motion.g
                    animate={
                      claspUnlatched || opened
                        ? { y: -12, rotate: -26, opacity: 0.7 }
                        : !ribbonUntied
                          ? { y: 0, rotate: 0 }
                          : { y: [0, -1.5, 0] }
                    }
                    transition={
                      claspUnlatched || opened
                        ? { type: 'spring', stiffness: 260, damping: 16 }
                        : { duration: 1.6, repeat: Infinity }
                    }
                  >
                    <rect
                      x="-10"
                      y="-4"
                      width="20"
                      height="18"
                      rx="4"
                      fill={`url(#brass-${uid})`}
                      stroke="#5C4014"
                      strokeWidth="1"
                    />
                    <circle cx="0" cy="6" r="3" fill="#5C4014" />
                    <circle cx="-0.8" cy="5.2" r="0.9" fill="#F9E7B6" />
                  </motion.g>
                </g>
              )}
            </motion.g>

            {/* === INDEPENDENT TINTED RIBBON / TWINE LAYER (Unties & slips away first) === */}
            <AnimatePresence>
              {config.tieStyle !== 'none' && !ribbonUntied && (
                <motion.g
                  data-testid="keepsake-box-ribbon"
                  initial={{ opacity: 1, x: 0, y: 0 }}
                  exit={{
                    x: untieExitX,
                    y: -38,
                    rotate: untieExitX < 0 ? -12 : 12,
                    opacity: 0,
                    transition: { duration: 0.48, ease: 'easeInOut' },
                  }}
                >
                  {/* Vertical / Diagonal Ribbon Straps */}
                  {config.tiePlacement === 'corner_drape' ? (
                    <g>
                      <path
                        d="M36 132 L134 60 L154 60 L36 150 Z"
                        fill={
                          config.tieStyle === 'florist_twine'
                            ? 'none'
                            : `url(#ribbonGrad-${uid})`
                        }
                        stroke={
                          config.tieStyle === 'florist_twine'
                            ? ribbonBase
                            : 'rgba(40,25,20,0.16)'
                        }
                        strokeWidth={config.tieStyle === 'florist_twine' ? 4 : 0.7}
                      />
                      {config.tieStyle === 'florist_twine' && (
                        <path
                          d="M36 140 L144 60"
                          fill="none"
                          stroke={ribbonDark}
                          strokeWidth="2.5"
                          strokeDasharray="6 3"
                        />
                      )}
                    </g>
                  ) : (
                    <>
                      {/* Horizontal band for center_cross */}
                      {config.tiePlacement === 'center_cross' && (
                        <g>
                          {config.tieStyle === 'florist_twine' ? (
                            <>
                              <line
                                x1={isHeirloom ? 36 : 56}
                                y1="158"
                                x2={isHeirloom ? 284 : 264}
                                y2="158"
                                stroke={ribbonBase}
                                strokeWidth="3.5"
                              />
                              <line
                                x1={isHeirloom ? 36 : 56}
                                y1="163"
                                x2={isHeirloom ? 284 : 264}
                                y2="163"
                                stroke={ribbonDark}
                                strokeWidth="2.2"
                                strokeDasharray="5 3"
                              />
                            </>
                          ) : (
                            <rect
                              x={isHeirloom ? 36 : 56}
                              y="150"
                              width={isHeirloom ? 248 : 208}
                              height="18"
                              fill={`url(#ribbonGrad-${uid})`}
                              opacity="0.95"
                            />
                          )}
                        </g>
                      )}

                      {/* Vertical Ribbon/Twine Band */}
                      {config.tieStyle === 'florist_twine' ? (
                        <g>
                          <line
                            x1={ribbonCenterX - 3}
                            y1="60"
                            x2={ribbonCenterX - 3}
                            y2="232"
                            stroke={ribbonBase}
                            strokeWidth="3.5"
                          />
                          <line
                            x1={ribbonCenterX + 3}
                            y1="60"
                            x2={ribbonCenterX + 3}
                            y2="232"
                            stroke={ribbonDark}
                            strokeWidth="2.4"
                            strokeDasharray="6 3"
                          />
                        </g>
                      ) : (
                        <rect
                          x={ribbonCenterX - 11}
                          y="60"
                          width="22"
                          height="172"
                          fill={`url(#ribbonGrad-${uid})`}
                          style={{
                            filter: 'drop-shadow(0 2px 4px rgba(24,18,16,0.22))',
                          }}
                        />
                      )}
                    </>
                  )}

                  {/* Untinted Botanical Sprig Tucked Beneath the Knot */}
                  {config.botanicalTuck === 'babys_breath' && (
                    <g
                      data-testid="keepsake-box-botanical"
                      transform={`translate(${ribbonCenterX}, ${ribbonKnotY}) rotate(-18)`}
                    >
                      <path
                        d="M0 0 C-10 -18 -20 -30 -32 -38 M-8 -14 C-22 -18 -32 -14 -40 -10 M0 0 C12 -16 24 -26 36 -30 M10 -12 C22 -8 30 -2 38 4"
                        fill="none"
                        stroke="#6C8269"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                      />
                      {[
                        [-32, -38],
                        [-24, -26],
                        [-40, -10],
                        [-26, -15],
                        [36, -30],
                        [24, -20],
                        [38, 4],
                        [24, -6],
                        [-14, -32],
                        [14, -28],
                      ].map(([bx, by], i) => (
                        <g key={i}>
                          <circle cx={bx} cy={by} r="3.4" fill="#FFFDF8" opacity="0.96" />
                          <circle cx={bx} cy={by} r="1.1" fill="#E8D39E" />
                        </g>
                      ))}
                    </g>
                  )}

                  {config.botanicalTuck === 'eucalyptus' && (
                    <g
                      data-testid="keepsake-box-botanical"
                      transform={`translate(${ribbonCenterX}, ${ribbonKnotY}) rotate(-14)`}
                    >
                      <path
                        d="M-38 -24 Q0 -6 42 -26"
                        fill="none"
                        stroke="#58705C"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                      {[
                        [-34, -24, -25, 7],
                        [-22, -16, 18, 8],
                        [-12, -20, -18, 7.5],
                        [14, -18, 20, 7.5],
                        [26, -14, -15, 8],
                        [36, -24, 15, 7],
                      ].map(([lx, ly, rot, r], i) => (
                        <ellipse
                          key={i}
                          cx={lx}
                          cy={ly}
                          rx={r}
                          ry={r * 0.72}
                          transform={`rotate(${rot} ${lx} ${ly})`}
                          fill={i % 2 === 0 ? '#8EA894' : '#76917C'}
                          stroke="#5A7360"
                          strokeWidth="0.6"
                        />
                      ))}
                    </g>
                  )}

                  {/* Sculpted Bow / Twine Knot */}
                  <g
                    transform={`translate(${ribbonCenterX}, ${ribbonKnotY})`}
                    style={{
                      filter: 'drop-shadow(0 6px 8px rgba(24,18,16,0.28))',
                    }}
                  >
                    {config.tieStyle === 'florist_twine' ? (
                      <>
                        {/* Rustic looped twine bow */}
                        <path
                          d="M0 0 C-18 -18 -34 -6 -22 6 C-12 14 -4 6 0 0 Z"
                          fill="none"
                          stroke={ribbonBase}
                          strokeWidth="4"
                          strokeLinecap="round"
                        />
                        <path
                          d="M0 0 C18 -18 34 -6 22 6 C12 14 4 6 0 0 Z"
                          fill="none"
                          stroke={ribbonLight}
                          strokeWidth="3.8"
                          strokeLinecap="round"
                        />
                        <path
                          d="M-2 3 C-10 18 -16 32 -24 44 M2 3 C10 18 18 30 24 42"
                          fill="none"
                          stroke={ribbonDark}
                          strokeWidth="3.2"
                          strokeLinecap="round"
                        />
                        <circle cx="0" cy="0" r="6" fill={ribbonBase} stroke={ribbonDark} strokeWidth="1.5" />
                      </>
                    ) : (
                      <>
                        {/* Flowing Silk / Velvet Tails */}
                        <path
                          d="M-4 4 C-14 22 -22 44 -34 56 L-22 52 L-16 62 C-8 44 -2 24 0 8 Z"
                          fill={ribbonDark}
                        />
                        <path
                          d="M4 4 C14 22 24 44 36 56 L24 52 L18 62 C8 44 2 24 0 8 Z"
                          fill={ribbonBase}
                        />
                        {/* Left & Right Bow Loops */}
                        <path
                          d="M-2 0 C-22 -24 -48 -14 -42 6 C-37 22 -14 14 -2 4 Z"
                          fill={config.tieStyle === 'velvet_bow' ? ribbonDark : ribbonBase}
                          stroke={ribbonLight}
                          strokeWidth={config.tieStyle === 'velvet_bow' ? '1.2' : '0.8'}
                        />
                        <path
                          d="M2 0 C22 -24 48 -14 42 6 C37 22 14 14 2 4 Z"
                          fill={ribbonBase}
                          stroke={ribbonLight}
                          strokeWidth={config.tieStyle === 'velvet_bow' ? '1.2' : '0.8'}
                        />
                        {/* Soft Silk Specular Fold Highlight */}
                        <path
                          d="M-12 -4 C-24 -12 -34 -8 -32 2 M12 -4 C24 -12 34 -8 32 2"
                          fill="none"
                          stroke={ribbonLight}
                          strokeOpacity={config.tieStyle === 'silk_bow' ? '0.65' : '0.28'}
                          strokeWidth="2"
                          strokeLinecap="round"
                        />
                        {/* Center Gathered Knot */}
                        <rect
                          x="-9"
                          y="-8"
                          width="18"
                          height="16"
                          rx="6"
                          fill={ribbonLight}
                          stroke={ribbonDark}
                          strokeWidth="1"
                        />
                      </>
                    )}
                  </g>
                </motion.g>
              )}
            </AnimatePresence>
          </svg>
        </motion.button>
      </div>

      {/* Step Progress Indicator (compact tactile dots) */}
      {steps.length > 1 && !opened && (
        <div className="mt-1 flex items-center justify-center gap-2 text-[11px] font-medium">
          <span
            className={`inline-flex items-center gap-1 ${
              ribbonUntied
                ? 'text-teal'
                : isDarkTheme
                  ? 'text-[#E6C987]'
                  : 'text-ink'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                ribbonUntied ? 'bg-teal' : 'bg-gold'
              }`}
            />
            1. Untie
          </span>
          <span className={isDarkTheme ? 'text-[#E8DFCE]/40' : 'text-hairline'}>→</span>
          <span
            className={`inline-flex items-center gap-1 ${
              ribbonUntied
                ? isDarkTheme
                  ? 'text-[#E6C987]'
                  : 'text-ink'
                : isDarkTheme
                  ? 'text-[#E8DFCE]/45'
                  : 'text-ink-subtle'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                ribbonUntied ? 'bg-gold' : 'bg-hairline'
              }`}
            />
            2. {isHeirloom ? 'Unlatch' : 'Lift Lid'}
          </span>
        </div>
      )}

      {/* Action Hint */}
      <p
        data-testid="gift-box-prompt"
        className={`mt-3 text-xs font-semibold tracking-wide ${
          isDarkTheme ? 'text-[#E8DFCE]/85' : 'text-ink-muted'
        }`}
      >
        {activePrompt}
      </p>
    </div>
  );
}
