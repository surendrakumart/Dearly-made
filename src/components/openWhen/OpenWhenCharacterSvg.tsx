import { motion, useReducedMotion } from 'framer-motion';
import type { OpenWhenMood } from '../../utils/openWhen';

interface OpenWhenCharacterSvgProps {
  mood: OpenWhenMood;
  size?: number;
  className?: string;
}

/**
 * Bespoke animated keepsake bear character tailored for each "Open When..." mood.
 * Uses `transformBox: 'view-box'` on all animated SVG sub-groups so ears, paws,
 * and props stay tightly anchored to the body across every viewport.
 */
export function OpenWhenCharacterSvg({
  mood,
  size = 118,
  className = '',
}: OpenWhenCharacterSvgProps) {
  const reduced = Boolean(useReducedMotion());

  const bodyAnimate = reduced
    ? {}
    : mood === 'laughing'
      ? { y: [0, -5, 0, -3, 0], rotate: [0, -2.5, 2.5, 0] }
      : mood === 'hugging'
        ? { scale: [1, 1.03, 1], y: [0, -2, 0] }
        : mood === 'cheering_up'
          ? { rotate: [-2, 2.5, -2], y: [0, -2.5, 0] }
          : mood === 'cozy'
            ? { y: [0, -1.8, 0] }
            : { rotate: [-2.5, 1.5, -2.5] };

  return (
    <div
      data-testid={`open-when-character-${mood}`}
      className={`inline-flex items-center justify-center ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        viewBox="0 0 160 160"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-full overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`ow-fur-${mood}`} cx="44%" cy="34%" r="68%">
            <stop offset="0%" stopColor="#E6C39A" />
            <stop offset="65%" stopColor="#CE9F70" />
            <stop offset="100%" stopColor="#B68355" />
          </radialGradient>
          <radialGradient id={`ow-muzzle-${mood}`} cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#FFF7EC" />
            <stop offset="100%" stopColor="#F2DFC6" />
          </radialGradient>
          <radialGradient id={`ow-cheek-${mood}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#E98B9A" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#E98B9A" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Ground shadow */}
        <ellipse cx="80" cy="144" rx="44" ry="8" fill="rgba(35, 53, 41, 0.14)" />

        <motion.g
          style={{ transformOrigin: '80px 104px', transformBox: 'view-box' }}
          animate={bodyAnimate}
          transition={{
            duration: mood === 'laughing' ? 2.1 : 3.2,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        >
          {/* Left & Right Ears */}
          <circle cx="48" cy="48" r="16" fill={`url(#ow-fur-${mood})`} stroke="#7D5636" strokeWidth="2.4" />
          <circle cx="48" cy="48" r="8.5" fill="#F0C7B5" />
          <circle cx="112" cy="48" r="16" fill={`url(#ow-fur-${mood})`} stroke="#7D5636" strokeWidth="2.4" />
          <circle cx="112" cy="48" r="8.5" fill="#F0C7B5" />

          {/* Torso */}
          <ellipse
            cx="80"
            cy="116"
            rx="34"
            ry="29"
            fill={`url(#ow-fur-${mood})`}
            stroke="#7D5636"
            strokeWidth="2.4"
          />
          <ellipse cx="80" cy="118" rx="19" ry="17" fill="#F8EBD8" opacity="0.92" />

          {/* Cozy knitted sage scarf for 'cozy' mood */}
          {mood === 'cozy' && (
            <g>
              <path
                d="M52 98 C64 108, 96 108, 108 98 C110 104, 106 111, 98 113 C86 116, 74 116, 62 113 C54 111, 50 104, 52 98 Z"
                fill="#4D6B59"
                stroke="#2E4437"
                strokeWidth="2"
              />
              <path
                d="M93 108 L104 128 C100 131, 93 131, 88 128 L84 112 Z"
                fill="#5E7E6B"
                stroke="#2E4437"
                strokeWidth="1.8"
              />
              <path d="M62 106 H98" stroke="#D8C39E" strokeWidth="1.8" strokeDasharray="4 4" />
            </g>
          )}

          {/* Head */}
          <ellipse
            cx="80"
            cy="72"
            rx="38"
            ry="33"
            fill={`url(#ow-fur-${mood})`}
            stroke="#7D5636"
            strokeWidth="2.4"
          />

          {/* Soft Cheek Blushes */}
          <ellipse cx="53" cy="79" rx="9" ry="6" fill={`url(#ow-cheek-${mood})`} />
          <ellipse cx="107" cy="79" rx="9" ry="6" fill={`url(#ow-cheek-${mood})`} />

          {/* Muzzle */}
          <ellipse cx="80" cy="81" rx="16.5" ry="12.5" fill={`url(#ow-muzzle-${mood})`} />
          {/* Nose */}
          <ellipse cx="80" cy="76.5" rx="5.2" ry="3.7" fill="#4A3222" />
          <ellipse cx="78.4" cy="75.4" rx="1.6" ry="0.9" fill="#FFF7EC" opacity="0.6" />

          {/* Eyes & Mouth by mood */}
          {mood === 'laughing' ? (
            <g>
              <path d="M58 69 Q64 62 70 69" stroke="#3E281B" strokeWidth="2.8" strokeLinecap="round" fill="none" />
              <path d="M90 69 Q96 62 102 69" stroke="#3E281B" strokeWidth="2.8" strokeLinecap="round" fill="none" />
              <path
                d="M72 82 Q80 93 88 82 Z"
                fill="#C85E70"
                stroke="#4A3222"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </g>
          ) : mood === 'cozy' ? (
            <g>
              <path d="M59 70 Q64.5 74.5 70 70" stroke="#3E281B" strokeWidth="2.6" strokeLinecap="round" fill="none" />
              <path d="M90 70 Q95.5 74.5 101 70" stroke="#3E281B" strokeWidth="2.6" strokeLinecap="round" fill="none" />
              <path d="M74 83 Q80 88 86 83" stroke="#4A3222" strokeWidth="2.1" strokeLinecap="round" fill="none" />
            </g>
          ) : mood === 'making_up' ? (
            <g>
              <circle cx="64" cy="69" r="4.4" fill="#3A2518" />
              <circle cx="65.4" cy="67.5" r="1.5" fill="#FFFFFF" />
              <circle cx="96" cy="69" r="4.4" fill="#3A2518" />
              <circle cx="97.4" cy="67.5" r="1.5" fill="#FFFFFF" />
              {/* Gentle earnest brows */}
              <path d="M57 60 Q63 58 68 61" stroke="#6E4A2F" strokeWidth="2" strokeLinecap="round" />
              <path d="M103 60 Q97 58 92 61" stroke="#6E4A2F" strokeWidth="2" strokeLinecap="round" />
              <path d="M75 84 Q80 86.5 85 84" stroke="#4A3222" strokeWidth="2.1" strokeLinecap="round" fill="none" />
            </g>
          ) : (
            <g>
              <circle cx="64" cy="68.5" r="4.5" fill="#3A2518" />
              <circle cx="65.6" cy="67" r="1.6" fill="#FFFFFF" />
              <circle cx="96" cy="68.5" r="4.5" fill="#3A2518" />
              <circle cx="97.6" cy="67" r="1.6" fill="#FFFFFF" />
              <path
                d="M73.5 82.5 Q80 88.5 86.5 82.5"
                stroke="#4A3222"
                strokeWidth="2.2"
                strokeLinecap="round"
                fill="none"
              />
            </g>
          )}

          {/* Mood-specific Paws & Props */}
          {mood === 'hugging' && (
            <g>
              <motion.ellipse
                cx="45"
                cy="111"
                rx="13"
                ry="9.5"
                fill={`url(#ow-fur-${mood})`}
                stroke="#7D5636"
                strokeWidth="2.2"
                style={{ transformOrigin: '54px 111px', transformBox: 'view-box' }}
                animate={reduced ? undefined : { rotate: [-14, 6, -14] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
              />
              <motion.ellipse
                cx="115"
                cy="111"
                rx="13"
                ry="9.5"
                fill={`url(#ow-fur-${mood})`}
                stroke="#7D5636"
                strokeWidth="2.2"
                style={{ transformOrigin: '106px 111px', transformBox: 'view-box' }}
                animate={reduced ? undefined : { rotate: [14, -6, 14] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
              />
              {/* Warm crimson stitched heart cradled in center */}
              <motion.path
                d="M80 124 C80 124 67 115 67 107.5 C67 103.5 70.2 100.5 74 100.5 C76.7 100.5 78.8 102 80 104 C81.2 102 83.3 100.5 86 100.5 C89.8 100.5 93 103.5 93 107.5 C93 115 80 124 80 124 Z"
                fill="#B84558"
                stroke="#7A2434"
                strokeWidth="1.8"
                style={{ transformOrigin: '80px 112px', transformBox: 'view-box' }}
                animate={reduced ? undefined : { scale: [1, 1.12, 1] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
              />
            </g>
          )}

          {mood === 'cheering_up' && (
            <g>
              <ellipse cx="52" cy="116" rx="11" ry="9" fill={`url(#ow-fur-${mood})`} stroke="#7D5636" strokeWidth="2.2" />
              {/* Holding up a bright golden flower */}
              <motion.g
                style={{ transformOrigin: '106px 118px', transformBox: 'view-box' }}
                animate={reduced ? undefined : { rotate: [-6, 8, -6] }}
                transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
              >
                <path d="M114 114 Q122 96 125 76" stroke="#4D7856" strokeWidth="3.2" strokeLinecap="round" />
                <ellipse cx="122" cy="96" rx="6" ry="3" transform="rotate(-24 122 96)" fill="#628E6B" />
                {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                  <ellipse
                    key={deg}
                    cx="126"
                    cy="62"
                    rx="4"
                    ry="8"
                    transform={`rotate(${deg} 126 73)`}
                    fill="#F2C864"
                    stroke="#B68328"
                    strokeWidth="1"
                  />
                ))}
                <circle cx="126" cy="73" r="5.5" fill="#8C562B" />
                <ellipse cx="110" cy="113" rx="11" ry="9" fill={`url(#ow-fur-${mood})`} stroke="#7D5636" strokeWidth="2.2" />
              </motion.g>
            </g>
          )}

          {mood === 'cozy' && (
            <g>
              {/* Warm ceramic teacup */}
              <rect x="65" y="114" width="30" height="20" rx="7" fill="#FAF5EA" stroke="#8C7151" strokeWidth="2" />
              <path d="M95 119 C101 119, 101 129, 95 129" stroke="#8C7151" strokeWidth="2" fill="none" />
              <path d="M72 123 H88" stroke="#C8A26A" strokeWidth="1.8" />
              {/* Gentle rising steam */}
              <motion.path
                d="M74 110 Q72 104 75 99 M82 109 Q80 103 83 98"
                stroke="#D8C39E"
                strokeWidth="1.8"
                strokeLinecap="round"
                fill="none"
                animate={reduced ? undefined : { opacity: [0.35, 0.9, 0.35], y: [0, -3, 0] }}
                transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
              />
              <ellipse cx="59" cy="123" rx="10" ry="8" fill={`url(#ow-fur-${mood})`} stroke="#7D5636" strokeWidth="2" />
              <ellipse cx="101" cy="123" rx="10" ry="8" fill={`url(#ow-fur-${mood})`} stroke="#7D5636" strokeWidth="2" />
            </g>
          )}

          {mood === 'laughing' && (
            <g>
              <motion.ellipse
                cx="44"
                cy="103"
                rx="11"
                ry="8.5"
                transform="rotate(-28 44 103)"
                fill={`url(#ow-fur-${mood})`}
                stroke="#7D5636"
                strokeWidth="2.2"
                style={{ transformOrigin: '54px 109px', transformBox: 'view-box' }}
                animate={reduced ? undefined : { rotate: [-12, 10, -12] }}
                transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
              />
              <motion.ellipse
                cx="116"
                cy="103"
                rx="11"
                ry="8.5"
                transform="rotate(28 116 103)"
                fill={`url(#ow-fur-${mood})`}
                stroke="#7D5636"
                strokeWidth="2.2"
                style={{ transformOrigin: '106px 109px', transformBox: 'view-box' }}
                animate={reduced ? undefined : { rotate: [12, -10, 12] }}
                transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
              />
              {/* Crisp celebratory four-point sparkles */}
              <motion.path
                d="M27 56 L29 50 L31 56 L37 58 L31 60 L29 66 L27 60 L21 58 Z"
                fill="#D4A651"
                animate={reduced ? undefined : { scale: [0.85, 1.18, 0.85], opacity: [0.6, 1, 0.6] }}
                style={{ transformOrigin: '29px 58px', transformBox: 'view-box' }}
                transition={{ duration: 1.6, repeat: Infinity }}
              />
              <motion.path
                d="M132 45 L133.5 40.5 L135 45 L139.5 46.5 L135 48 L133.5 52.5 L132 48 L127.5 46.5 Z"
                fill="#D4A651"
                animate={reduced ? undefined : { scale: [1.1, 0.8, 1.1], opacity: [0.65, 1, 0.65] }}
                style={{ transformOrigin: '133.5px 46.5px', transformBox: 'view-box' }}
                transition={{ duration: 1.8, repeat: Infinity }}
              />
            </g>
          )}

          {mood === 'making_up' && (
            <g>
              {/* Tiny folded peace note with wax heart */}
              <rect
                x="62"
                y="112"
                width="36"
                height="24"
                rx="4"
                fill="#FAF5EA"
                stroke="#8D755C"
                strokeWidth="2"
              />
              <path d="M63 114 L80 125 L97 114" stroke="#C6AF92" strokeWidth="1.6" fill="none" />
              <circle cx="80" cy="124" r="4.5" fill="#9E3A47" />
              <ellipse cx="56" cy="123" rx="10" ry="8" fill={`url(#ow-fur-${mood})`} stroke="#7D5636" strokeWidth="2" />
              <ellipse cx="104" cy="123" rx="10" ry="8" fill={`url(#ow-fur-${mood})`} stroke="#7D5636" strokeWidth="2" />
            </g>
          )}
        </motion.g>
      </svg>
    </div>
  );
}
