import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Heart } from 'lucide-react';
import type { KeepsakeLocketData } from '../../utils/chaptersMedia';

interface KeepsakeGoldLocketProps {
  locket: KeepsakeLocketData;
  defaultOpen?: boolean;
}

export function KeepsakeGoldLocket({
  locket,
  defaultOpen = false,
}: KeepsakeGoldLocketProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const engravingText = locket.engraving.trim() || 'Always';

  return (
    <div
      data-testid="keepsake-gold-locket"
      data-open={isOpen ? 'true' : 'false'}
      className="flex flex-col items-center py-3"
    >
      {/* Delicate gold chain arc & bail */}
      <svg
        viewBox="0 0 180 44"
        fill="none"
        aria-hidden="true"
        className="-mb-2 h-10 w-40 opacity-85"
      >
        <path
          d="M12 4C44 30 72 34 90 34C108 34 136 30 168 4"
          stroke="#C99B53"
          strokeWidth="1.6"
          strokeDasharray="3 2.5"
          strokeLinecap="round"
        />
        <ellipse
          cx="90"
          cy="36"
          rx="7"
          ry="5.5"
          stroke="#A87A35"
          strokeWidth="2.2"
          fill="#FAF4E8"
        />
      </svg>

      {/* Interactive Hinged Oval Gold Locket */}
      <motion.div
        animate={
          prefersReducedMotion ? { x: 0 } : { x: isOpen ? 46 : 0 }
        }
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : { type: 'spring', stiffness: 120, damping: 18 }
        }
        className="flex justify-center"
      >
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          aria-label={
            isOpen
              ? `Close keepsake gold locket engraved "${engravingText}"`
              : `Open keepsake gold locket engraved "${engravingText}"`
          }
          className="group relative flex items-center justify-center rounded-[50%] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal"
          style={{ perspective: '950px' }}
        >
          {/* Outer Antique Gold Rim & Recessed Interior Portrait */}
          <div
            className="relative flex h-[204px] w-[164px] items-center justify-center rounded-[50%] p-3 shadow-[0_14px_30px_-10px_rgba(122,86,30,0.42)] sm:h-[234px] sm:w-[188px]"
            style={{
              background:
                'linear-gradient(140deg, #F0D99F 0%, #CFA256 38%, #A67930 72%, #E8C984 100%)',
            }}
          >
            {/* Inner Velvet / Brushed Gold Bezel */}
            <div className="relative h-full w-full overflow-hidden rounded-[50%] border-2 border-[#7E5A20]/55 bg-[#2C2119] shadow-inner">
              {locket.photoUrl ? (
                <img
                  src={locket.photoUrl}
                  alt={`Keepsake locket photo — ${engravingText}`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-[#FAF2E2] px-4 text-center">
                  <Heart
                    className="h-7 w-7 text-rose-deep/75"
                    aria-hidden="true"
                  />
                  <p className="mt-1.5 font-hand text-base text-ink-muted">
                    Pick a locket photo
                  </p>
                </div>
              )}

              {/* Subtle glass dome highlight over interior photo */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-[50%]"
                style={{
                  background:
                    'radial-gradient(ellipse at 30% 24%, rgba(255,253,248,0.28) 0%, transparent 56%)',
                }}
              />
            </div>

            {/* Gold Hinge Pin on the Left Edge */}
            <span
              aria-hidden="true"
              className="absolute -left-1 top-1/2 z-30 h-9 w-2.5 -translate-y-1/2 rounded-full border border-[#8A6122] bg-gradient-to-b from-[#F4DFAA] via-[#C99B53] to-[#8F6524] shadow-xs"
            />

            {/* Two-Sided Hinged Lid that Swings Open without Mirroring Engraving */}
            <motion.div
              aria-hidden="true"
              initial={false}
              animate={
                prefersReducedMotion
                  ? { opacity: isOpen ? 0.14 : 1, rotateY: 0 }
                  : { rotateY: isOpen ? -150 : 0, opacity: 1 }
              }
              transition={
                prefersReducedMotion
                  ? { duration: 0.15 }
                  : { type: 'spring', stiffness: 110, damping: 16, mass: 0.9 }
              }
              style={{
                transformOrigin: 'left center',
                transformStyle: 'preserve-3d',
              }}
              className="absolute inset-0 z-20 rounded-[50%]"
            >
              {/* Front Engraved Outer Face */}
              <div
                style={{
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  background:
                    'linear-gradient(142deg, #F6E4B4 0%, #D7AB5E 42%, #B28238 78%, #EED394 100%)',
                }}
                className="absolute inset-0 flex flex-col items-center justify-center rounded-[50%] border-2 border-[#9B6E2A]/60 p-4 shadow-[inset_0_2px_10px_rgba(255,253,248,0.55)]"
              >
                <div className="flex h-full w-full flex-col items-center justify-center rounded-[50%] border border-dashed border-[#7E561B]/45 px-4 text-center">
                  <svg
                    viewBox="0 0 40 16"
                    fill="none"
                    className="mb-1.5 h-3.5 w-9 opacity-70"
                  >
                    <path
                      d="M2 8C10 8 14 2 20 8C26 14 30 8 38 8"
                      stroke="#7A561E"
                      strokeWidth="1.2"
                      strokeLinecap="round"
                    />
                  </svg>
                  <span className="font-serif text-xl font-semibold italic tracking-wide text-[#5E3F12] drop-shadow-[0_1px_0_rgba(255,248,225,0.7)] sm:text-2xl">
                    {engravingText}
                  </span>
                  <svg
                    viewBox="0 0 40 16"
                    fill="none"
                    className="mt-1.5 h-3.5 w-9 opacity-70"
                  >
                    <path
                      d="M2 8C10 8 14 14 20 8C26 2 30 8 38 8"
                      stroke="#7A561E"
                      strokeWidth="1.2"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              </div>

              {/* Inner Brushed-Gold Face (Visible Right-Side Up When Open) */}
              <div
                style={{
                  transform: 'rotateY(180deg)',
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  background:
                    'linear-gradient(145deg, #E8CE8E 0%, #C89B4F 50%, #A97B32 100%)',
                }}
                className="absolute inset-0 flex flex-col items-center justify-center rounded-[50%] border-2 border-[#8E6524]/60 p-4 shadow-inner"
              >
                <div className="flex h-full w-full flex-col items-center justify-center rounded-[50%] border border-[#7E561B]/35 bg-[#F4E3B8]/35 px-4 text-center">
                  <Heart
                    className="h-5 w-5 fill-[#9E6A28]/50 text-[#7A5018]"
                    aria-hidden="true"
                  />
                  <span className="mt-2 font-hand text-xl text-[#5E3F12]">
                    {engravingText}
                  </span>
                </div>
              </div>
            </motion.div>
          </div>
        </button>
      </motion.div>

      <p className="mt-3 text-xs font-medium text-ink-muted">
        {isOpen ? 'Tap locket to close' : 'Tap the gold locket to swing it open'}
      </p>
    </div>
  );
}
