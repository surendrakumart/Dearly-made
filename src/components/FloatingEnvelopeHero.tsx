import { motion, useReducedMotion } from 'framer-motion';
import { getPetalConfigs } from '../utils/giftSlug';

/**
 * Hero artwork: a softly floating vintage stationery envelope sealed with a pink wax heart,
 * tucked satin ribbon, peeking handwritten card, and slowly drifting rose & gold petals.
 * Strictly honors prefers-reduced-motion.
 */
export function FloatingEnvelopeHero() {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const petals = getPetalConfigs(prefersReducedMotion);

  return (
    <div
      className="relative mx-auto flex h-[340px] w-full max-w-[440px] select-none items-center justify-center sm:h-[400px] sm:max-w-[490px] lg:h-[440px]"
      data-testid="floating-envelope-stage"
      aria-label="Illustration of a softly floating vintage envelope sealed with a pink wax heart surrounded by drifting petals"
      role="img"
    >
      {/* Warm sunlit stationery halo behind envelope */}
      <div
        className="pointer-events-none absolute inset-4 rounded-full bg-[radial-gradient(circle,rgba(230,143,163,0.18)_0%,rgba(201,155,83,0.12)_44%,transparent_72%)]"
        aria-hidden="true"
      />

      {/* Delicate dashed botanical ring accent */}
      <svg
        viewBox="0 0 420 420"
        fill="none"
        className="pointer-events-none absolute h-[310px] w-[310px] opacity-55 sm:h-[370px] sm:w-[370px]"
        aria-hidden="true"
      >
        <circle
          cx="210"
          cy="210"
          r="168"
          stroke="#C99B53"
          strokeWidth="0.9"
          strokeDasharray="3 7"
          strokeOpacity="0.6"
        />
        <circle
          cx="210"
          cy="210"
          r="152"
          stroke="#E68FA3"
          strokeWidth="0.6"
          strokeOpacity="0.35"
        />
      </svg>

      {/* Drifting rose and gold petals */}
      <div
        className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible"
        aria-hidden="true"
      >
        {petals.map((petal) => (
          <motion.div
            key={petal.id}
            className="absolute"
            initial={{
              x: petal.initialX,
              y: petal.initialY,
              rotate: petal.rotateStart,
              scale: petal.scale,
              opacity: petal.opacity,
            }}
            animate={
              prefersReducedMotion
                ? {
                    x: petal.initialX,
                    y: petal.initialY,
                    rotate: petal.rotateStart,
                    opacity: petal.opacity,
                  }
                : {
                    x: [
                      petal.initialX,
                      petal.initialX + petal.driftX,
                      petal.initialX - petal.driftX * 0.4,
                      petal.initialX,
                    ],
                    y: [
                      petal.initialY,
                      petal.initialY + petal.driftY,
                      petal.initialY - petal.driftY * 0.35,
                      petal.initialY,
                    ],
                    rotate: [petal.rotateStart, petal.rotateEnd, petal.rotateStart],
                    opacity: [
                      petal.opacity * 0.8,
                      petal.opacity,
                      petal.opacity * 0.72,
                      petal.opacity * 0.8,
                    ],
                  }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : {
                    duration: petal.duration,
                    delay: petal.delay,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }
            }
          >
            <svg width="24" height="28" viewBox="0 0 24 28" fill="none">
              <path
                d="M12.5 2C17.2 4.2 21.4 10.6 20.4 17.5C19.5 23.2 14.8 26.2 10.2 25.4C5.4 24.5 2.4 19.6 3.5 13.7C4.5 8.1 8.8 4.4 12.5 2Z"
                fill={petal.fill}
              />
              <path
                d="M12.3 5.2C11.7 11.4 11.1 17.3 10.6 23.2"
                stroke="#FFFDF8"
                strokeWidth="0.8"
                strokeOpacity="0.5"
                strokeLinecap="round"
              />
            </svg>
          </motion.div>
        ))}
      </div>

      {/* Soft ground shadow that breathes with the floating envelope */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-8 h-6 w-52 rounded-full bg-ink/15 blur-lg sm:bottom-10 sm:w-64"
        animate={
          prefersReducedMotion
            ? { scaleX: 1, opacity: 0.2 }
            : {
                scaleX: [1, 0.88, 1],
                opacity: [0.22, 0.13, 0.22],
              }
        }
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : { duration: 5.4, repeat: Infinity, ease: 'easeInOut' }
        }
      />

      {/* Softly floating vintage envelope */}
      <motion.div
        className="relative z-10 w-[280px] sm:w-[332px] lg:w-[356px]"
        animate={
          prefersReducedMotion
            ? { y: 0, rotate: 0 }
            : {
                y: [0, -11, 0],
                rotate: [-1.1, 1.1, -1.1],
              }
        }
        whileHover={prefersReducedMotion ? undefined : { y: -14, scale: 1.02 }}
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : {
                y: { duration: 5.4, repeat: Infinity, ease: 'easeInOut' },
                rotate: { duration: 7.2, repeat: Infinity, ease: 'easeInOut' },
                scale: { duration: 0.2, ease: [0.16, 1, 0.3, 1] },
              }
        }
      >
        <svg
          viewBox="0 0 360 296"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-auto w-full drop-shadow-[0_22px_34px_rgba(44,38,39,0.14)]"
        >
          <defs>
            <linearGradient id="envPaper" x1="30" y1="68" x2="330" y2="274" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFDF8" />
              <stop offset="100%" stopColor="#F5EBDA" />
            </linearGradient>
            <linearGradient id="envFlap" x1="180" y1="74" x2="180" y2="196" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFDF8" />
              <stop offset="100%" stopColor="#F2E6D2" />
            </linearGradient>
            <linearGradient id="letterCard" x1="180" y1="22" x2="180" y2="145" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFDF8" />
              <stop offset="100%" stopColor="#FAF3E6" />
            </linearGradient>
            <radialGradient id="waxRose" cx="38%" cy="32%" r="68%">
              <stop offset="0%" stopColor="#F4B2C2" />
              <stop offset="52%" stopColor="#E68FA3" />
              <stop offset="100%" stopColor="#C4687E" />
            </radialGradient>
            <linearGradient id="ribbonGold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#DEC085" />
              <stop offset="50%" stopColor="#C99B53" />
              <stop offset="100%" stopColor="#A97D38" />
            </linearGradient>
            <filter id="sealShadow" x="136" y="140" width="88" height="88" filterUnits="userSpaceOnUse">
              <feDropShadow dx="0" dy="5" stdDeviation="5" floodColor="#7D3E4E" floodOpacity="0.28" />
            </filter>
          </defs>

          {/* Peeking handwritten stationery insert */}
          <g transform="rotate(-2.2 180 90)">
            <rect
              x="68"
              y="26"
              width="224"
              height="148"
              rx="10"
              fill="url(#letterCard)"
              stroke="#DFC9A4"
              strokeWidth="1.4"
            />
            {/* Delicate inner hairline border on card */}
            <rect
              x="78"
              y="36"
              width="204"
              height="128"
              rx="6"
              stroke="#E6DBC9"
              strokeWidth="0.9"
              strokeDasharray="2 3"
            />
            {/* Tiny botanical sprig illustration on top-left of letter */}
            <path
              d="M88 65C93 57 99 54 106 52M94 59C95 53 98 50 101 49M98 57C101 60 104 61 108 60"
              stroke="#2B6F71"
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeOpacity="0.72"
            />
            <circle cx="107" cy="51.5" r="2.1" fill="#E68FA3" />
            <circle cx="101.5" cy="48.8" r="1.7" fill="#C99B53" />

            {/* Handwritten greeting on peeking note */}
            <text
              x="188"
              y="69"
              textAnchor="middle"
              fill="#2C2627"
              fontFamily="Caveat, cursive"
              fontSize="24"
              fontWeight="600"
            >
              For you, with love
            </text>
            {/* Subtle ink stationery rules */}
            <line x1="112" y1="88" x2="248" y2="88" stroke="#E5D9C5" strokeWidth="1.1" strokeLinecap="round" />
            <line x1="128" y1="103" x2="232" y2="103" stroke="#E5D9C5" strokeWidth="1.1" strokeLinecap="round" />
          </g>

          {/* Main envelope back & body */}
          <rect
            x="28"
            y="84"
            width="304"
            height="192"
            rx="18"
            fill="url(#envPaper)"
            stroke="#D9C5A3"
            strokeWidth="1.6"
          />

          {/* Subtle vintage teal & rose airmail edge accent along top-right corner */}
          <g transform="translate(274 100)">
            <rect
              x="0"
              y="0"
              width="38"
              height="44"
              rx="4"
              fill="#FFFDF8"
              stroke="#C99B53"
              strokeWidth="1.1"
              strokeDasharray="3 2"
            />
            <circle cx="19" cy="19" r="9.5" fill="#FCEEF2" stroke="#E68FA3" strokeWidth="1" />
            <path
              d="M19 23.2C19 23.2 14.7 20.4 14.7 17.7C14.7 16.4 15.7 15.4 17 15.4C17.9 15.4 18.6 15.9 19 16.6C19.4 15.9 20.1 15.4 21 15.4C22.3 15.4 23.3 16.4 23.3 17.7C23.3 20.4 19 23.2 19 23.2Z"
              fill="#E68FA3"
            />
            <text
              x="19"
              y="38"
              textAnchor="middle"
              fill="#8C672A"
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontSize="5.2"
              fontWeight="600"
              letterSpacing="0.5"
            >
              ADORELET
            </text>
          </g>

          {/* Bottom envelope fold creases */}
          <path
            d="M36 268L154 178M324 268L206 178"
            stroke="#DFCEB4"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path
            d="M38 273L164 179C173.4 172 186.6 172 196 179L322 273"
            fill="#FAF3E6"
            fillOpacity="0.65"
          />

          {/* Soft satin silk ribbon tucked diagonally beneath wax seal */}
          <path
            d="M28 214C78 210 128 194 176 184C226 174 282 186 332 204"
            stroke="url(#ribbonGold)"
            strokeWidth="7.5"
            strokeLinecap="round"
            strokeOpacity="0.82"
          />
          <path
            d="M28 214C78 210 128 194 176 184C226 174 282 186 332 204"
            stroke="#FFFDF8"
            strokeWidth="1"
            strokeOpacity="0.5"
            strokeDasharray="1 0"
          />

          {/* Top triangular flap */}
          <path
            d="M34 92L166.5 186.2C174.6 192 185.4 192 193.5 186.2L326 92"
            fill="url(#envFlap)"
            stroke="#D6BE97"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Delicate gold foil stitch trim along flap */}
          <path
            d="M49 95L168.5 179.5C175.4 184.4 184.6 184.4 191.5 179.5L311 95"
            stroke="#C99B53"
            strokeWidth="0.9"
            strokeOpacity="0.5"
            strokeDasharray="3 4"
            strokeLinecap="round"
          />

          {/* Ribbon tails peeking from beneath wax seal */}
          <path
            d="M174 196L154 244L165 236L173 246L182 202"
            fill="#E68FA3"
            fillOpacity="0.88"
          />
          <path
            d="M186 196L210 241L198 235L191 246L180 202"
            fill="#D47A90"
            fillOpacity="0.9"
          />

          {/* Dimensional rose-pink wax heart seal */}
          <g filter="url(#sealShadow)">
            <path
              d="M181.2 150.5C194.2 149.8 207.8 156.6 211.7 169.3C215.7 182.1 210.8 199.1 198.6 207.4C186.5 215.7 167.4 216.1 156.2 206.3C144.8 196.4 142.2 179.2 148.5 166.4C154.5 154.2 168.2 151.2 181.2 150.5Z"
              fill="url(#waxRose)"
              stroke="#BE6077"
              strokeWidth="1.3"
            />
            {/* Embossed inner wax rim */}
            <circle
              cx="180"
              cy="183.5"
              r="22.5"
              stroke="#F7CDD7"
              strokeWidth="1.4"
              strokeOpacity="0.8"
            />
            <circle
              cx="180"
              cy="183.5"
              r="19.5"
              stroke="#C56980"
              strokeWidth="0.8"
              strokeOpacity="0.55"
            />
            {/* Embossed heart motif */}
            <path
              d="M180 195.8C180 195.8 167.2 187.5 167.2 179.1C167.2 175.1 170.3 172 174.1 172C176.7 172 178.9 173.4 180 175.6C181.1 173.4 183.3 172 185.9 172C189.7 172 192.8 175.1 192.8 179.1C192.8 187.5 180 195.8 180 195.8Z"
              fill="#FFFDF8"
              fillOpacity="0.95"
            />
            {/* Specular highlight glint on wax */}
            <path
              d="M161 167C164.5 162.5 170.5 159.5 176.5 159"
              stroke="#FFFDF8"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeOpacity="0.55"
            />
          </g>
        </svg>
      </motion.div>
    </div>
  );
}
