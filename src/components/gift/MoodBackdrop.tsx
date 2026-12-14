import { motion, useReducedMotion } from 'framer-motion';
import { getMoodConfig, type GiftMood } from '../../utils/giftProject';

interface MoodBackdropProps {
  mood: GiftMood;
  showAmbientParticles?: boolean;
}

const PARTICLE_SLOTS = [
  { id: 'm1', left: '8%', top: '14%', size: 15, delay: 0, baseDuration: 7.4 },
  { id: 'm2', left: '22%', top: '66%', size: 13, delay: 1.1, baseDuration: 8.2 },
  { id: 'm3', left: '42%', top: '10%', size: 12, delay: 0.6, baseDuration: 7.8 },
  { id: 'm4', left: '72%', top: '16%', size: 16, delay: 1.7, baseDuration: 8.5 },
  { id: 'm5', left: '86%', top: '58%', size: 14, delay: 0.4, baseDuration: 7.1 },
  { id: 'm6', left: '62%', top: '78%', size: 12, delay: 1.4, baseDuration: 8.8 },
];

const STAR_DOTS = [
  { id: 's1', left: '12%', top: '18%', size: 2.5, delay: 0.2 },
  { id: 's2', left: '28%', top: '9%', size: 2, delay: 1.4 },
  { id: 's3', left: '54%', top: '14%', size: 3, delay: 0.7 },
  { id: 's4', left: '79%', top: '22%', size: 2, delay: 2.1 },
  { id: 's5', left: '91%', top: '40%', size: 2.5, delay: 0.9 },
  { id: 's6', left: '15%', top: '54%', size: 2, delay: 1.8 },
  { id: 's7', left: '84%', top: '72%', size: 2.5, delay: 0.5 },
  { id: 's8', left: '36%', top: '84%', size: 2, delay: 1.3 },
];

export function MoodBackdrop({
  mood,
  showAmbientParticles = true,
}: MoodBackdropProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const config = getMoodConfig(mood);
  const isMidnight = mood === 'dramatic';

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
      data-mood={mood}
    >
      {/* Base midnight velvet navy sky for Midnight (dramatic) mood */}
      {isMidnight && (
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, #121A2F 0%, #0E1528 52%, #0B1122 100%)',
          }}
        />
      )}

      {/* Soft mood-tinted ambient glow */}
      <div
        className="absolute inset-0 transition-opacity duration-500"
        style={{ backgroundImage: config.glowGradient }}
      />

      {/* Subtle starlight field on Midnight theme */}
      {isMidnight &&
        STAR_DOTS.map((star) => (
          <motion.span
            key={star.id}
            className="absolute rounded-full bg-[#F5DFAA]"
            style={{
              left: star.left,
              top: star.top,
              width: star.size,
              height: star.size,
              boxShadow: '0 0 6px rgba(245, 223, 170, 0.7)',
            }}
            initial={{ opacity: 0.35 }}
            animate={
              prefersReducedMotion
                ? { opacity: 0.45 }
                : { opacity: [0.22, 0.85, 0.22], scale: [0.85, 1.25, 0.85] }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : {
                    duration: 4.8,
                    delay: star.delay,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }
            }
          />
        ))}

      {/* Ambient mood particles (disabled when photorealistic opening effects are active) */}
      {showAmbientParticles &&
        PARTICLE_SLOTS.map((slot, index) => {
        const duration = slot.baseDuration * config.speedMultiplier;

        return (
          <motion.div
            key={`${mood}-${slot.id}`}
            className="absolute"
            style={{ left: slot.left, top: slot.top }}
            initial={{ opacity: 0.35, scale: 0.9 }}
            animate={
              prefersReducedMotion
                ? { opacity: 0.32, scale: 0.95 }
                : config.particleType === 'sparkles'
                  ? {
                      opacity: [0.18, 0.88, 0.18],
                      scale: [0.72, 1.15, 0.72],
                      rotate: [0, 22, 0],
                    }
                  : {
                      y: [0, index % 2 === 0 ? 22 : -20, 0],
                      x: [0, index % 2 === 0 ? 12 : -12, 0],
                      rotate: [-12, 14, -12],
                      opacity: [0.25, 0.62, 0.25],
                    }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : {
                    duration,
                    delay: slot.delay,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }
            }
          >
            {config.particleType === 'petals' && (
              <svg width={slot.size} height={slot.size + 4} viewBox="0 0 20 24" fill="none">
                <path
                  d="M10.5 1.5C14.8 3.6 18 9 17.2 15C16.4 19.8 12.6 22.4 8.6 21.6C4.4 20.8 2 16.5 3 11.4C3.9 6.6 7.4 3.5 10.5 1.5Z"
                  fill={index % 2 === 0 ? '#E68FA3' : '#F4B8C5'}
                />
              </svg>
            )}

            {config.particleType === 'hearts' && (
              <svg width={slot.size} height={slot.size} viewBox="0 0 20 20" fill="none">
                <path
                  d="M10 17C10 17 3 12.4 3 7.6C3 5.2 4.8 3.4 7 3.4C8.4 3.4 9.5 4.2 10 5.4C10.5 4.2 11.6 3.4 13 3.4C15.2 3.4 17 5.2 17 7.6C17 12.4 10 17 10 17Z"
                  fill={index % 2 === 0 ? '#E68FA3' : '#C99B53'}
                />
              </svg>
            )}

            {config.particleType === 'sparkles' && (
              <svg width={slot.size} height={slot.size} viewBox="0 0 18 18" fill="none">
                <path
                  d="M9 0.5L10.9 7.1L17.5 9L10.9 10.9L9 17.5L7.1 10.9L0.5 9L7.1 7.1L9 0.5Z"
                  fill={index % 2 === 0 ? '#F0D493' : '#C99B53'}
                />
              </svg>
            )}
          </motion.div>
        );
      })}
    </div>
  );
}
