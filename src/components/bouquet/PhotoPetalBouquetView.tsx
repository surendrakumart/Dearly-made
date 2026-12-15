import { useId } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

interface PhotoPetalBouquetViewProps {
  photos: string[];
  vaseLabel?: string;
  compact?: boolean;
}

interface BloomSlot {
  cx: number;
  cy: number;
  photoRadius: number;
  petalCount: number;
  petalLength: number;
  petalWidth: number;
  petalFill: string;
  petalStroke: string;
  innerRing: string;
  stemPath: string;
  delay: number;
}

const BLOOM_SLOTS: BloomSlot[] = [
  // Center hero bloom
  {
    cx: 210,
    cy: 112,
    photoRadius: 37,
    petalCount: 10,
    petalLength: 30,
    petalWidth: 16,
    petalFill: '#F2C6CF',
    petalStroke: '#C68494',
    innerRing: '#DFB977',
    stemPath: 'M210 150 Q212 224 210 315',
    delay: 0.04,
  },
  // Upper-left bloom
  {
    cx: 122,
    cy: 148,
    photoRadius: 32,
    petalCount: 9,
    petalLength: 26,
    petalWidth: 14,
    petalFill: '#F6DFC6',
    petalStroke: '#D1A070',
    innerRing: '#D7AE68',
    stemPath: 'M130 180 Q156 244 196 315',
    delay: 0.12,
  },
  // Upper-right bloom
  {
    cx: 298,
    cy: 148,
    photoRadius: 32,
    petalCount: 9,
    petalLength: 26,
    petalWidth: 14,
    petalFill: '#E5D3EC',
    petalStroke: '#A78AB8',
    innerRing: '#D7AE68',
    stemPath: 'M290 180 Q264 244 224 315',
    delay: 0.18,
  },
  // Lower-left nestled bloom
  {
    cx: 148,
    cy: 230,
    photoRadius: 29,
    petalCount: 8,
    petalLength: 23,
    petalWidth: 13,
    petalFill: '#FCE9DF',
    petalStroke: '#CF9683',
    innerRing: '#C99F57',
    stemPath: 'M158 258 Q178 286 198 318',
    delay: 0.24,
  },
  // Lower-right nestled bloom
  {
    cx: 272,
    cy: 230,
    photoRadius: 29,
    petalCount: 8,
    petalLength: 23,
    petalWidth: 13,
    petalFill: '#F5D3D9',
    petalStroke: '#C4818F',
    innerRing: '#C99F57',
    stemPath: 'M262 258 Q242 286 222 318',
    delay: 0.3,
  },
];

/**
 * Illustrated botanical bouquet masking up to 5 uploaded photos inside the
 * circular centers of blooming flowers arranged in an heirloom ceramic vase
 * bearing the sender's custom vase label.
 */
export function PhotoPetalBouquetView({
  photos,
  vaseLabel = 'Picked with love',
  compact = false,
}: PhotoPetalBouquetViewProps) {
  const uid = useId().replace(/:/g, '');
  const prefersReducedMotion = Boolean(useReducedMotion());

  const activeSlots = BLOOM_SLOTS;

  return (
    <div
      data-testid="photo-petal-bouquet-view"
      className={`mx-auto flex w-full flex-col items-center justify-center ${
        compact ? 'max-w-[290px]' : 'max-w-[440px]'
      }`}
    >
      <svg
        viewBox="0 0 420 475"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${
          compact ? 'h-auto max-h-[38dvh] w-auto max-w-full' : 'h-auto w-full'
        } overflow-visible drop-shadow-[0_18px_32px_rgba(35,51,41,0.14)]`}
        role="img"
        aria-label={`Photo-petal flower bouquet in ceramic vase labeled ${vaseLabel || 'Picked with love'}`}
      >
        <defs>
          {activeSlots.map((slot, idx) => (
            <clipPath key={`clip-${idx}`} id={`petal-photo-clip-${uid}-${idx}`}>
              <circle cx={slot.cx} cy={slot.cy} r={slot.photoRadius} />
            </clipPath>
          ))}

          {/* Heirloom ceramic glaze gradient */}
          <linearGradient id={`vase-glaze-${uid}`} x1="15%" y1="0%" x2="88%" y2="100%">
            <stop offset="0%" stopColor="#FAF6EC" />
            <stop offset="45%" stopColor="#EAE1CF" />
            <stop offset="100%" stopColor="#D3C4AA" />
          </linearGradient>

          <linearGradient id={`vase-rim-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#C8B696" />
            <stop offset="50%" stopColor="#FFFDF8" />
            <stop offset="100%" stopColor="#BCA887" />
          </linearGradient>

          <radialGradient id={`halo-${uid}`} cx="50%" cy="42%" r="48%">
            <stop offset="0%" stopColor="#F5E7CE" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#F5E7CE" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Soft watercolor botanical halo behind the bouquet */}
        <circle cx="210" cy="195" r="175" fill={`url(#halo-${uid})`} />

        {/* Back Eucalyptus & Botanical Greenery Leaves */}
        <g opacity="0.92">
          <path
            d="M206 318 Q154 252 84 198"
            stroke="#4F6E5A"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <ellipse cx="100" cy="212" rx="18" ry="9" transform="rotate(-38 100 212)" fill="#7A9B83" />
          <ellipse cx="128" cy="242" rx="17" ry="8.5" transform="rotate(-14 128 242)" fill="#62846C" />
          <ellipse cx="110" cy="264" rx="15" ry="7.5" transform="rotate(-48 110 264)" fill="#8CAB94" />

          <path
            d="M214 318 Q266 252 336 198"
            stroke="#4F6E5A"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <ellipse cx="320" cy="212" rx="18" ry="9" transform="rotate(38 320 212)" fill="#7A9B83" />
          <ellipse cx="292" cy="242" rx="17" ry="8.5" transform="rotate(14 292 242)" fill="#62846C" />
          <ellipse cx="310" cy="264" rx="15" ry="7.5" transform="rotate(48 310 264)" fill="#8CAB94" />

          <path
            d="M210 315 Q196 196 168 72"
            stroke="#587762"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <ellipse cx="166" cy="92" rx="14" ry="7" transform="rotate(-55 166 92)" fill="#87A68F" />
          <path
            d="M210 315 Q224 196 252 72"
            stroke="#587762"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <ellipse cx="254" cy="92" rx="14" ry="7" transform="rotate(55 254 92)" fill="#87A68F" />
        </g>

        {/* Flower Stems descending neatly into vase neck */}
        <g>
          {activeSlots.map((slot, idx) => (
            <path
              key={`stem-${idx}`}
              d={slot.stemPath}
              stroke="#466550"
              strokeWidth="4.5"
              strokeLinecap="round"
              fill="none"
            />
          ))}
        </g>

        {/* Ground Shadow beneath ceramic vase */}
        <ellipse cx="210" cy="448" rx="86" ry="13" fill="rgba(35, 51, 41, 0.15)" />

        {/* Illustrated Heirloom Ceramic Vase */}
        <g>
          {/* Vase Interior Mouth */}
          <ellipse cx="210" cy="306" rx="54" ry="11" fill="#3D4F43" />

          {/* Ceramic Vase Body */}
          <path
            d="M156 306 C158 328, 144 344, 138 372 C131 408, 152 438, 174 445 L246 445 C268 438, 289 408, 282 372 C276 344, 262 328, 264 306 Z"
            fill={`url(#vase-glaze-${uid})`}
            stroke="#B9A584"
            strokeWidth="2.2"
          />

          {/* Subtle ceramic rim collar */}
          <path
            d="M154 306 C154 314, 266 314, 266 306 C266 299, 154 299, 154 306 Z"
            fill={`url(#vase-rim-${uid})`}
            stroke="#B9A584"
            strokeWidth="1.8"
          />

          {/* Soft ceramic glaze highlight */}
          <path
            d="M164 336 C154 362, 153 398, 168 426"
            stroke="#FFFFFF"
            strokeWidth="5"
            strokeLinecap="round"
            opacity="0.52"
          />

          {/* Twine neck tie around vase collar */}
          <path
            d="M157 323 Q210 332 263 323"
            stroke="#A88652"
            strokeWidth="3"
            fill="none"
          />
          <circle cx="210" cy="328" r="4" fill="#A88652" />

          {/* Custom Sender Text Vase Label Plaque */}
          <rect
            x="151"
            y="362"
            width="118"
            height="44"
            rx="9"
            fill="#FFFDF8"
            stroke="#C9AF82"
            strokeWidth="1.7"
          />
          <rect
            x="155"
            y="366"
            width="110"
            height="36"
            rx="6"
            fill="none"
            stroke="#DFCBA8"
            strokeWidth="0.9"
          />
          <text
            x="210"
            y="388"
            textAnchor="middle"
            data-testid="photo-petal-vase-label"
            fill="#233329"
            style={{
              fontFamily: 'Cormorant Garamond, Georgia, serif',
              fontSize: '14px',
              fontWeight: 600,
              letterSpacing: '0.02em',
            }}
          >
            {(vaseLabel || 'Picked with love').slice(0, 26)}
          </text>
        </g>

        {/* Up to 5 Blooming Photo-Petal Flowers */}
        {activeSlots.map((slot, idx) => {
          const photoUrl = photos[idx];
          const petals = Array.from({ length: slot.petalCount }, (_, pIdx) => {
            const angle = (pIdx / slot.petalCount) * 360;
            return angle;
          });

          return (
            <motion.g
              key={`bloom-${idx}`}
              data-testid={`photo-petal-bloom-${idx}`}
              style={{
                transformOrigin: `${slot.cx}px ${slot.cy}px`,
                transformBox: 'view-box',
              }}
              initial={
                prefersReducedMotion
                  ? { opacity: 1, scale: 1 }
                  : { opacity: 0, scale: 0.72 }
              }
              animate={{ opacity: 1, scale: 1 }}
              transition={{
                duration: prefersReducedMotion ? 0 : 0.55,
                delay: prefersReducedMotion ? 0 : slot.delay,
                ease: [0.16, 1, 0.3, 1],
              }}
            >
              {/* Layered Botanical Petals Radiating Around Circular Center */}
              {petals.map((deg) => (
                <ellipse
                  key={`p-${deg}`}
                  cx={slot.cx}
                  cy={slot.cy - slot.photoRadius - slot.petalLength * 0.44}
                  rx={slot.petalWidth}
                  ry={slot.petalLength * 0.78}
                  transform={`rotate(${deg} ${slot.cx} ${slot.cy})`}
                  fill={slot.petalFill}
                  stroke={slot.petalStroke}
                  strokeWidth="1.2"
                />
              ))}

              {/* Secondary offset inner petals for lush botanical depth */}
              {petals.map((deg) => (
                <ellipse
                  key={`ip-${deg}`}
                  cx={slot.cx}
                  cy={slot.cy - slot.photoRadius - slot.petalLength * 0.25}
                  rx={slot.petalWidth * 0.74}
                  ry={slot.petalLength * 0.52}
                  transform={`rotate(${deg + 180 / slot.petalCount} ${slot.cx} ${slot.cy})`}
                  fill="#FFFBF4"
                  opacity="0.58"
                />
              ))}

              {/* Circular Center Background */}
              <circle
                cx={slot.cx}
                cy={slot.cy}
                r={slot.photoRadius + 3}
                fill={slot.innerRing}
              />
              <circle
                cx={slot.cx}
                cy={slot.cy}
                r={slot.photoRadius}
                fill="#FAF4E8"
              />

              {/* Masked Uploaded Photo Inside Flower Center */}
              {photoUrl ? (
                <image
                  href={photoUrl}
                  x={slot.cx - slot.photoRadius}
                  y={slot.cy - slot.photoRadius}
                  width={slot.photoRadius * 2}
                  height={slot.photoRadius * 2}
                  preserveAspectRatio="xMidYMid slice"
                  clipPath={`url(#petal-photo-clip-${uid}-${idx})`}
                />
              ) : (
                /* Delicate botanical seed center when slot has no photo yet */
                <g opacity="0.72">
                  <circle cx={slot.cx} cy={slot.cy} r={slot.photoRadius * 0.62} fill="#E9C77B" />
                  <circle cx={slot.cx - 8} cy={slot.cy - 6} r="2.2" fill="#9E7330" />
                  <circle cx={slot.cx + 7} cy={slot.cy - 4} r="2.2" fill="#9E7330" />
                  <circle cx={slot.cx} cy={slot.cy + 6} r="2.2" fill="#9E7330" />
                  <circle cx={slot.cx - 6} cy={slot.cy + 8} r="1.8" fill="#9E7330" />
                  <circle cx={slot.cx + 8} cy={slot.cy + 7} r="1.8" fill="#9E7330" />
                </g>
              )}

              {/* Crisp antique-gold rim framing the circular photo center */}
              <circle
                cx={slot.cx}
                cy={slot.cy}
                r={slot.photoRadius}
                fill="none"
                stroke="#FFFDF8"
                strokeWidth="2.2"
              />
              <circle
                cx={slot.cx}
                cy={slot.cy}
                r={slot.photoRadius + 2.4}
                fill="none"
                stroke={slot.petalStroke}
                strokeWidth="1"
                opacity="0.6"
              />
            </motion.g>
          );
        })}
      </svg>
    </div>
  );
}
