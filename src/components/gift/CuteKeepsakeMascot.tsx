import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import type { PopupMascotKind } from '../../utils/giftProject';

export type MascotExpression = 'ask' | 'pleading' | 'excited';

interface CuteKeepsakeMascotProps {
  mascot?: PopupMascotKind;
  expression: MascotExpression;
  customGifUrl?: string;
  size?: 'sm' | 'md';
}

/**
 * Custom multi-part animated heirloom storybook bear & kitten character.
 * Uses pure inline SVG + Framer Motion transforms (blinking eyes, waving paw,
 * teary pleading pout, happy bouncing hug) so it never breaks like external GIFs.
 */
export function CuteKeepsakeMascot({
  mascot = 'bear',
  expression,
  customGifUrl,
  size = 'md',
}: CuteKeepsakeMascotProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [gifError, setGifError] = useState(false);

  const dims = size === 'sm' ? 'h-24 w-24' : 'h-36 w-36 sm:h-40 sm:w-40';

  if (customGifUrl && customGifUrl.trim() && !gifError) {
    return (
      <motion.div
        data-testid="popup-custom-gif-frame"
        data-expression={expression}
        animate={
          prefersReducedMotion
            ? { y: 0 }
            : expression === 'excited'
              ? { y: [0, -10, 0, -7, 0], scale: [1, 1.06, 1] }
              : expression === 'pleading'
                ? { rotate: [-2, 2, -1.5, 1.5, 0] }
                : { y: [0, -3, 0] }
        }
        transition={{
          duration: expression === 'excited' ? 0.65 : expression === 'pleading' ? 0.55 : 2.8,
          repeat: expression === 'excited' ? 1 : Infinity,
          ease: 'easeInOut',
        }}
        className={`relative mx-auto overflow-hidden rounded-3xl border-2 border-[#D8C39E] bg-[#FAF7F0] shadow-[0_10px_24px_rgba(35,51,41,0.14)] ${dims}`}
      >
        <img
          src={customGifUrl}
          alt="Opening keepsake animation"
          referrerPolicy="no-referrer"
          onError={() => setGifError(true)}
          className="h-full w-full object-cover"
        />
      </motion.div>
    );
  }

  const isKitten = mascot === 'kitten';
  const isBunny = mascot === 'bunny';
  const isShiba = mascot === 'shiba';

  const furMain = isBunny
    ? '#FBF4EE'
    : isShiba
      ? '#DDA163'
      : isKitten
        ? '#F3DEC9'
        : '#C9986E';
  const furShade = isBunny
    ? '#EADBD0'
    : isShiba
      ? '#C38547'
      : isKitten
        ? '#E3C3A7'
        : '#AF7E56';
  const earInner = isBunny
    ? '#F4B6C2'
    : isShiba
      ? '#F2BCC2'
      : isKitten
        ? '#F2B9C0'
        : '#EBC0B8';
  const muzzleFill = isBunny
    ? '#FFFFFF'
    : isShiba
      ? '#FFF6EB'
      : isKitten
        ? '#FFF8F0'
        : '#F4E2CE';
  const strokeInk = '#3D2B24';

  const bodyAnimate = prefersReducedMotion
    ? { y: 0 }
    : expression === 'excited'
      ? { y: [0, -11, 0, -8, 0], scale: [1, 1.05, 0.98, 1.04, 1] }
      : expression === 'pleading'
        ? { y: [0, 1.5, 0], rotate: [-1.2, 1.2, -1.2] }
        : { y: [0, -3.5, 0] };

  const bodyTransition =
    expression === 'excited'
      ? { duration: 0.72, repeat: Infinity, ease: 'easeInOut' as const }
      : expression === 'pleading'
        ? { duration: 1.6, repeat: Infinity, ease: 'easeInOut' as const }
        : { duration: 2.9, repeat: Infinity, ease: 'easeInOut' as const };

  return (
    <div
      data-testid="cute-keepsake-mascot"
      data-mascot={mascot}
      data-expression={expression}
      className={`relative mx-auto flex items-center justify-center select-none ${dims}`}
      aria-hidden="true"
    >
      {/* Soft circular storybook vignette halo behind character */}
      <div
        className="pointer-events-none absolute inset-2 rounded-full"
        style={{
          background:
            expression === 'pleading'
              ? 'radial-gradient(circle, rgba(220, 232, 240, 0.72) 0%, rgba(250, 247, 240, 0) 72%)'
              : expression === 'excited'
                ? 'radial-gradient(circle, rgba(246, 206, 212, 0.78) 0%, rgba(245, 224, 174, 0.3) 48%, rgba(250, 247, 240, 0) 74%)'
                : 'radial-gradient(circle, rgba(242, 226, 199, 0.65) 0%, rgba(250, 247, 240, 0) 72%)',
        }}
      />

      <motion.svg
        viewBox="0 0 180 180"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative z-10 h-full w-full overflow-visible"
        animate={bodyAnimate}
        transition={bodyTransition}
      >
        {/* Floating decorative hearts on Excited ("Yes") state */}
        {expression === 'excited' && (
          <g>
            <motion.path
              d="M42 46 C42 46 34 40.5 34 36 C34 33.4 36 31.5 38.4 31.5 C40 31.5 41.3 32.3 42 33.6 C42.7 32.3 44 31.5 45.6 31.5 C48 31.5 50 33.4 50 36 C50 40.5 42 46 42 46 Z"
              fill="#D4667B"
              initial={{ opacity: 0, y: 8, scale: 0.6 }}
              animate={
                prefersReducedMotion
                  ? { opacity: 1, y: 0, scale: 1 }
                  : { opacity: [0, 1, 1, 0], y: [8, -14], scale: [0.7, 1.1, 0.95] }
              }
              transition={{ duration: 1.15, repeat: Infinity, ease: 'easeOut' }}
            />
            <motion.path
              d="M140 42 C140 42 133 37 133 33.2 C133 31 134.8 29.4 136.8 29.4 C138.2 29.4 139.4 30.2 140 31.2 C140.6 30.2 141.8 29.4 143.2 29.4 C145.2 29.4 147 31 147 33.2 C147 37 140 42 140 42 Z"
              fill="#C89F59"
              initial={{ opacity: 0, y: 10, scale: 0.6 }}
              animate={
                prefersReducedMotion
                  ? { opacity: 1, y: 0, scale: 1 }
                  : { opacity: [0, 1, 1, 0], y: [10, -16], scale: [0.65, 1.05, 0.9] }
              }
              transition={{
                duration: 1.15,
                delay: 0.25,
                repeat: Infinity,
                ease: 'easeOut',
              }}
            />
            <motion.path
              d="M92 26 C92 26 86 21.8 86 18.4 C86 16.4 87.6 15 89.4 15 C90.6 15 91.5 15.6 92 16.5 C92.5 15.6 93.4 15 94.6 15 C96.4 15 98 16.4 98 18.4 C98 21.8 92 26 92 26 Z"
              fill="#DF8596"
              initial={{ opacity: 0, y: 6, scale: 0.7 }}
              animate={
                prefersReducedMotion
                  ? { opacity: 1, y: 0, scale: 1 }
                  : { opacity: [0, 1, 1, 0], y: [6, -15], scale: [0.75, 1.15, 0.95] }
              }
              transition={{
                duration: 1.05,
                delay: 0.12,
                repeat: Infinity,
                ease: 'easeOut',
              }}
            />
          </g>
        )}

        {/* Floating soft blush sparkle accents on Ask state */}
        {expression === 'ask' && (
          <g>
            <motion.path
              d="M144 46 L146 51 L151 53 L146 55 L144 60 L142 55 L137 53 L142 51 Z"
              fill="#D4A968"
              animate={
                prefersReducedMotion
                  ? { opacity: 0.7 }
                  : { opacity: [0.3, 0.95, 0.3], scale: [0.85, 1.15, 0.85] }
              }
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
              style={{ transformBox: 'view-box', transformOrigin: '144px 53px' }}
            />
            <motion.path
              d="M36 52 C36 52 31.5 48.8 31.5 46.2 C31.5 44.7 32.7 43.6 34.1 43.6 C35 43.6 35.7 44.1 36 44.8 C36.3 44.1 37 43.6 37.9 43.6 C39.3 43.6 40.5 44.7 40.5 46.2 C40.5 48.8 36 52 36 52 Z"
              fill="#E496A4"
              animate={
                prefersReducedMotion
                  ? { opacity: 0.75 }
                  : { y: [0, -5, 0], opacity: [0.55, 0.95, 0.55] }
              }
              transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
            />
          </g>
        )}

        {/* Kitten or Shiba swishing tail behind body */}
        {(isKitten || isShiba) && (
          <motion.path
            d={
              isShiba
                ? 'M124 146 C149 144, 159 124, 149 109 C143 100, 131 104, 134 114 C136 121, 144 123, 140 131 C136 137, 129 138, 122 138'
                : 'M126 146 C148 144, 158 128, 150 112 C146 105, 138 108, 141 116 C145 125, 139 135, 124 137'
            }
            fill={isShiba ? muzzleFill : furMain}
            stroke={strokeInk}
            strokeWidth="2.4"
            strokeLinecap="round"
            style={{ transformBox: 'view-box', transformOrigin: '126px 142px' }}
            animate={
              prefersReducedMotion
                ? { rotate: 0 }
                : expression === 'pleading'
                  ? { rotate: [-3, 1, -3] }
                  : expression === 'excited'
                    ? { rotate: [-12, 14, -12] }
                    : { rotate: [-6, 8, -6] }
            }
            transition={{
              duration: expression === 'excited' ? 0.6 : 2.2,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
        )}

        {/* Bunny fluffy cotton tail */}
        {isBunny && (
          <circle
            cx="131"
            cy="144"
            r="10"
            fill="#FFFFFF"
            stroke={strokeInk}
            strokeWidth="2.2"
          />
        )}

        {/* Ground soft shadow */}
        <ellipse
          cx="90"
          cy="163"
          rx={expression === 'excited' ? 36 : 44}
          ry="7"
          fill="rgba(45, 36, 30, 0.12)"
        />

        {/* Rounded cozy torso */}
        <path
          d="M52 146 C52 117, 67 104, 90 104 C113 104, 128 117, 128 146 C128 158, 117 162, 90 162 C63 162, 52 158, 52 146 Z"
          fill={furMain}
          stroke={strokeInk}
          strokeWidth="2.5"
        />
        {/* Soft belly cream patch */}
        <ellipse cx="90" cy="138" rx="22" ry="18" fill={muzzleFill} fillOpacity="0.88" />

        {/* Ears (droop gently while staying snugly attached when pleading) */}
        <motion.g
          style={{ transformBox: 'view-box', transformOrigin: '90px 66px' }}
          animate={
            expression === 'pleading'
              ? { y: 5 }
              : expression === 'excited'
                ? { y: -2 }
                : { y: 0 }
          }
          transition={{ duration: 0.3 }}
        >
          {isBunny ? (
            <>
              {/* Tall plush Bunny ears (flop down tenderly when pleading) */}
              <motion.g
                style={{ transformBox: 'view-box', transformOrigin: '69px 56px' }}
                animate={{
                  rotate:
                    expression === 'pleading'
                      ? -48
                      : expression === 'excited'
                        ? [-7, -2, -7]
                        : -10,
                }}
                transition={{
                  duration: expression === 'excited' ? 0.55 : 0.35,
                  repeat: expression === 'excited' ? Infinity : 0,
                }}
              >
                <ellipse
                  cx="67"
                  cy="31"
                  rx="11.5"
                  ry="27"
                  fill={furMain}
                  stroke={strokeInk}
                  strokeWidth="2.5"
                />
                <ellipse cx="67" cy="33" rx="6" ry="18" fill={earInner} />
              </motion.g>
              <motion.g
                style={{ transformBox: 'view-box', transformOrigin: '111px 56px' }}
                animate={{
                  rotate:
                    expression === 'pleading'
                      ? 48
                      : expression === 'excited'
                        ? [7, 2, 7]
                        : 10,
                }}
                transition={{
                  duration: expression === 'excited' ? 0.55 : 0.35,
                  repeat: expression === 'excited' ? Infinity : 0,
                }}
              >
                <ellipse
                  cx="113"
                  cy="31"
                  rx="11.5"
                  ry="27"
                  fill={furMain}
                  stroke={strokeInk}
                  strokeWidth="2.5"
                />
                <ellipse cx="113" cy="33" rx="6" ry="18" fill={earInner} />
              </motion.g>
            </>
          ) : isKitten || isShiba ? (
            <>
              {/* Pointed kitten / Shiba triangle ears */}
              <motion.g
                style={{ transformBox: 'view-box', transformOrigin: '64px 58px' }}
                animate={{
                  rotate: expression === 'pleading' ? (isShiba ? -16 : -12) : 0,
                  x: expression === 'pleading' ? -1.5 : 0,
                }}
                transition={{ duration: 0.35 }}
              >
                <path
                  d={
                    isShiba
                      ? 'M46 72 L50 36 C51 31, 58 30, 62 35 L78 54 Z'
                      : 'M48 70 L53 38 C54 33, 60 32, 64 36 L78 54 Z'
                  }
                  fill={furMain}
                  stroke={strokeInk}
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
                <path d="M55 62 L56.5 43 L70 55 Z" fill={earInner} />
              </motion.g>
              <motion.g
                style={{ transformBox: 'view-box', transformOrigin: '116px 58px' }}
                animate={{
                  rotate: expression === 'pleading' ? (isShiba ? 16 : 12) : 0,
                  x: expression === 'pleading' ? 1.5 : 0,
                }}
                transition={{ duration: 0.35 }}
              >
                <path
                  d={
                    isShiba
                      ? 'M134 72 L130 36 C129 31, 122 30, 118 35 L102 54 Z'
                      : 'M132 70 L127 38 C126 33, 120 32, 116 36 L102 54 Z'
                  }
                  fill={furMain}
                  stroke={strokeInk}
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
                <path d="M125 62 L123.5 43 L110 55 Z" fill={earInner} />
              </motion.g>
            </>
          ) : (
            <>
              {/* Round storybook bear ears */}
              <motion.g
                style={{ transformBox: 'view-box', transformOrigin: '64px 62px' }}
                animate={{
                  rotate: expression === 'pleading' ? -10 : 0,
                  x: expression === 'pleading' ? -1.5 : 0,
                }}
                transition={{ duration: 0.35 }}
              >
                <circle
                  cx="55"
                  cy="54"
                  r="16"
                  fill={furMain}
                  stroke={strokeInk}
                  strokeWidth="2.5"
                />
                <circle cx="55" cy="54" r="8.5" fill={earInner} />
              </motion.g>
              <motion.g
                style={{ transformBox: 'view-box', transformOrigin: '116px 62px' }}
                animate={{
                  rotate: expression === 'pleading' ? 10 : 0,
                  x: expression === 'pleading' ? 1.5 : 0,
                }}
                transition={{ duration: 0.35 }}
              >
                <circle
                  cx="125"
                  cy="54"
                  r="16"
                  fill={furMain}
                  stroke={strokeInk}
                  strokeWidth="2.5"
                />
                <circle cx="125" cy="54" r="8.5" fill={earInner} />
              </motion.g>
            </>
          )}
        </motion.g>

        {/* Head */}
        <ellipse
          cx="90"
          cy="82"
          rx="42"
          ry="36"
          fill={furMain}
          stroke={strokeInk}
          strokeWidth="2.5"
        />

        {/* Shiba cream urajiro cheek mask + signature brow dots */}
        {isShiba && (
          <g>
            <path
              d="M50 86 C50 106, 67 116, 90 116 C113 116, 130 106, 130 86 C122 86, 114 82, 106 84 C99 86, 95 79, 90 79 C85 79, 81 86, 74 84 C66 82, 58 86, 50 86 Z"
              fill={muzzleFill}
            />
            <ellipse cx="72" cy="64" rx="4.2" ry="2.6" fill={muzzleFill} />
            <ellipse cx="108" cy="64" rx="4.2" ry="2.6" fill={muzzleFill} />
          </g>
        )}

        {/* Subtle tabby forehead stripes for kitten */}
        {isKitten && (
          <g stroke={furShade} strokeWidth="2.6" strokeLinecap="round">
            <path d="M90 48 V57" />
            <path d="M81 50 L83 57" />
            <path d="M99 50 L97 57" />
          </g>
        )}

        {/* Muzzle */}
        <ellipse cx="90" cy="92" rx="17" ry="12.5" fill={muzzleFill} />

        {/* Rosy Blush Cheeks */}
        <motion.ellipse
          cx="62"
          cy="89"
          rx="8.5"
          ry="5"
          fill="#E892A0"
          animate={
            prefersReducedMotion
              ? { opacity: 0.55 }
              : expression === 'excited'
                ? { opacity: [0.65, 0.9, 0.65], scale: [1, 1.12, 1] }
                : { opacity: [0.42, 0.62, 0.42] }
          }
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformBox: 'view-box', transformOrigin: '62px 89px' }}
        />
        <motion.ellipse
          cx="118"
          cy="89"
          rx="8.5"
          ry="5"
          fill="#E892A0"
          animate={
            prefersReducedMotion
              ? { opacity: 0.55 }
              : expression === 'excited'
                ? { opacity: [0.65, 0.9, 0.65], scale: [1, 1.12, 1] }
                : { opacity: [0.42, 0.62, 0.42] }
          }
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformBox: 'view-box', transformOrigin: '118px 89px' }}
        />

        {/* Kitten & Bunny whiskers */}
        {(isKitten || isBunny) && (
          <g stroke={strokeInk} strokeWidth="1.5" strokeLinecap="round" strokeOpacity="0.6">
            <path d="M46 86 L57 88" />
            <path d="M45 93 L57 93" />
            <path d="M134 86 L123 88" />
            <path d="M135 93 L123 93" />
          </g>
        )}

        {/* EYES by Expression State */}
        {expression === 'excited' ? (
          /* Happy joyful crescent eyes */
          <g stroke={strokeInk} strokeWidth="3" strokeLinecap="round" fill="none">
            <path d="M66 78 C69 72, 76 72, 79 78" />
            <path d="M101 78 C104 72, 111 72, 114 78" />
          </g>
        ) : expression === 'pleading' ? (
          /* Big glossy teary pleading eyes + raised worried brows + animated teardrop */
          <g>
            {/* Worried little brows */}
            <path
              d="M65 65 C69 63, 74 61, 77 61"
              stroke={strokeInk}
              strokeWidth="2.1"
              strokeLinecap="round"
            />
            <path
              d="M115 65 C111 63, 106 61, 103 61"
              stroke={strokeInk}
              strokeWidth="2.1"
              strokeLinecap="round"
            />
            {/* Big watery eyes */}
            <circle cx="72" cy="77" r="7.2" fill={strokeInk} />
            <circle cx="108" cy="77" r="7.2" fill={strokeInk} />
            {/* Shimmering watery catchlights */}
            <circle cx="69.5" cy="74.5" r="2.7" fill="#FFFFFF" />
            <circle cx="74.2" cy="79.5" r="1.4" fill="#CBE7F8" />
            <circle cx="105.5" cy="74.5" r="2.7" fill="#FFFFFF" />
            <circle cx="110.2" cy="79.5" r="1.4" fill="#CBE7F8" />
            {/* Shimmering lower tear rim */}
            <path
              d="M66.5 81.8 C70 84.2, 74 84.2, 77.5 81.8"
              stroke="#9ED0EE"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path
              d="M102.5 81.8 C106 84.2, 110 84.2, 113.5 81.8"
              stroke="#9ED0EE"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            {/* Wobbling falling teardrop */}
            <motion.path
              d="M63 85 C63 85, 59 90.5, 59 93 C59 95.2, 60.8 97, 63 97 C65.2 97, 67 95.2, 67 93 C67 90.5, 63 85, 63 85 Z"
              fill="#8CC7EB"
              animate={
                prefersReducedMotion
                  ? { opacity: 0.9, y: 0 }
                  : { opacity: [0, 0.95, 0.95, 0], y: [-1, 8, 16] }
              }
              transition={{ duration: 1.5, repeat: Infinity, ease: 'easeIn' }}
            />
          </g>
        ) : (
          /* Friendly blinking eyes on Ask state */
          <motion.g
            style={{ transformBox: 'view-box', transformOrigin: '90px 76px' }}
            animate={
              prefersReducedMotion
                ? { scaleY: 1 }
                : { scaleY: [1, 1, 1, 0.08, 1, 1] }
            }
            transition={{
              duration: 3.6,
              times: [0, 0.44, 0.48, 0.51, 0.54, 1],
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          >
            <circle cx="72" cy="76" r="5.2" fill={strokeInk} />
            <circle cx="108" cy="76" r="5.2" fill={strokeInk} />
            <circle cx="70.2" cy="74.2" r="1.9" fill="#FFFFFF" />
            <circle cx="106.2" cy="74.2" r="1.9" fill="#FFFFFF" />
          </motion.g>
        )}

        {/* Nose */}
        <path
          d={
            isKitten || isBunny
              ? 'M86 86.5 L94 86.5 L90 91 Z'
              : 'M85 86 C85 84, 95 84, 95 86 C95 89.2, 92 91.2, 90 91.2 C88 91.2, 85 89.2, 85 86 Z'
          }
          fill={isKitten || isBunny ? '#D98692' : strokeInk}
        />

        {/* Mouth by Expression State */}
        {expression === 'pleading' ? (
          /* Tiny quivering upside-down pout */
          <path
            d="M84.5 98.5 C86.5 95, 93.5 95, 95.5 98.5"
            stroke={strokeInk}
            strokeWidth="2.3"
            strokeLinecap="round"
            fill="none"
          />
        ) : expression === 'excited' ? (
          /* Big joyful open smile */
          <path
            d="M82 94.5 C84 102, 96 102, 98 94.5 Z"
            fill="#DC7D8A"
            stroke={strokeInk}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        ) : (
          /* Gentle warm smile */
          <path
            d="M83.5 95 C86 98.5, 89 98.2, 90 95.8 C91 98.2, 94 98.5, 96.5 95"
            stroke={strokeInk}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* PAWS & SEALED ENVELOPE by Expression State */}
        {expression === 'pleading' ? (
          /* Both paws pressed together pleadingly in front of chest */
          <g>
            <ellipse
              cx="80"
              cy="132"
              rx="10"
              ry="13"
              transform="rotate(-14 80 132)"
              fill={furMain}
              stroke={strokeInk}
              strokeWidth="2.4"
            />
            <ellipse
              cx="100"
              cy="132"
              rx="10"
              ry="13"
              transform="rotate(14 100 132)"
              fill={furMain}
              stroke={strokeInk}
              strokeWidth="2.4"
            />
          </g>
        ) : expression === 'excited' ? (
          /* Outstretched happy hugging paws */
          <g>
            <motion.ellipse
              cx="45"
              cy="118"
              rx="11"
              ry="14"
              transform="rotate(-48 45 118)"
              fill={furMain}
              stroke={strokeInk}
              strokeWidth="2.4"
              animate={prefersReducedMotion ? undefined : { rotate: [-48, -60, -48] }}
              transition={{ duration: 0.45, repeat: Infinity, ease: 'easeInOut' }}
              style={{ transformBox: 'view-box', transformOrigin: '55px 124px' }}
            />
            <motion.ellipse
              cx="135"
              cy="118"
              rx="11"
              ry="14"
              transform="rotate(48 135 118)"
              fill={furMain}
              stroke={strokeInk}
              strokeWidth="2.4"
              animate={prefersReducedMotion ? undefined : { rotate: [48, 60, 48] }}
              transition={{ duration: 0.45, repeat: Infinity, ease: 'easeInOut' }}
              style={{ transformBox: 'view-box', transformOrigin: '125px 124px' }}
            />
            {/* Tiny sealed letter tucked proudly over belly */}
            <g transform="translate(73 125)">
              <rect
                x="0"
                y="0"
                width="34"
                height="23"
                rx="4"
                fill="#FAF7F0"
                stroke="#C4A468"
                strokeWidth="1.8"
              />
              <path
                d="M2 2 L17 13 L32 2"
                stroke="#C4A468"
                strokeWidth="1.6"
                fill="none"
              />
              <circle cx="17" cy="12" r="3.6" fill="#B84B60" />
            </g>
          </g>
        ) : (
          /* Ask state: Left paw holds a tiny sealed letter, Right paw waves hello! */
          <g>
            {/* Tiny sealed letter held gently */}
            <g transform="translate(55 123) rotate(-8)">
              <rect
                x="0"
                y="0"
                width="36"
                height="24"
                rx="4"
                fill="#FAF7F0"
                stroke="#C4A468"
                strokeWidth="1.8"
              />
              <path
                d="M2 2 L18 14 L34 2"
                stroke="#C4A468"
                strokeWidth="1.6"
                fill="none"
              />
              <circle cx="18" cy="13" r="3.6" fill="#B84B60" />
            </g>
            {/* Left paw holding envelope */}
            <ellipse
              cx="56"
              cy="135"
              rx="10"
              ry="12"
              transform="rotate(-18 56 135)"
              fill={furMain}
              stroke={strokeInk}
              strokeWidth="2.4"
            />
            {/* Waving right paw */}
            <motion.g
              style={{ transformBox: 'view-box', transformOrigin: '124px 128px' }}
              animate={
                prefersReducedMotion
                  ? { rotate: 0 }
                  : { rotate: [0, 18, -8, 16, 0] }
              }
              transition={{
                duration: 2.1,
                repeat: Infinity,
                repeatDelay: 0.6,
                ease: 'easeInOut',
              }}
            >
              <ellipse
                cx="135"
                cy="114"
                rx="10.5"
                ry="14"
                transform="rotate(34 135 114)"
                fill={furMain}
                stroke={strokeInk}
                strokeWidth="2.4"
              />
              <ellipse
                cx="136"
                cy="112"
                rx="4.5"
                ry="5.5"
                transform="rotate(34 136 112)"
                fill={earInner}
                fillOpacity="0.8"
              />
            </motion.g>
          </g>
        )}

        {/* Cozy seated little feet */}
        <ellipse
          cx="70"
          cy="158"
          rx="12.5"
          ry="8"
          fill={furShade}
          stroke={strokeInk}
          strokeWidth="2.4"
        />
        <ellipse
          cx="110"
          cy="158"
          rx="12.5"
          ry="8"
          fill={furShade}
          stroke={strokeInk}
          strokeWidth="2.4"
        />
      </motion.svg>
    </div>
  );
}
