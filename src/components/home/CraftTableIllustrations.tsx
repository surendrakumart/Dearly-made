import type { CraftObjectId } from '../../utils/craftTable';

interface CraftTableIllustrationProps {
  id: CraftObjectId;
}

/**
 * Tactile CSS/SVG scrapbook illustrations for the 6 gift objects on the craft desk.
 * Pure vector + gradients (no heavy SVG filters) so hover animations stay silky smooth.
 */
export function CraftTableIllustration({ id }: CraftTableIllustrationProps) {
  switch (id) {
    case 'letters':
      return (
        <svg
          viewBox="0 0 210 132"
          fill="none"
          aria-hidden="true"
          className="h-24 w-full max-w-[184px] sm:h-28"
        >
          {/* Peeking handwritten letter sheet */}
          <g transform="rotate(-4 105 56)">
            <rect
              x="44"
              y="12"
              width="122"
              height="74"
              rx="6"
              fill="#FFFDF8"
              stroke="#D9C5A3"
              strokeWidth="1.2"
            />
            <line x1="60" y1="28" x2="112" y2="28" stroke="#C99B53" strokeWidth="1.4" strokeLinecap="round" />
            <line x1="60" y1="39" x2="146" y2="39" stroke="#E2D3BC" strokeWidth="1.2" strokeLinecap="round" />
            <line x1="60" y1="49" x2="132" y2="49" stroke="#E2D3BC" strokeWidth="1.2" strokeLinecap="round" />
          </g>

          {/* Pressed wildflower tucked behind flap */}
          <g transform="translate(136, 18) rotate(14)">
            <path d="M16 56C14 38 16 24 22 10" stroke="#2E6F68" strokeWidth="1.6" strokeLinecap="round" />
            <ellipse cx="11" cy="34" rx="6" ry="3" transform="rotate(-32 11 34)" fill="#78A79B" />
            <ellipse cx="22" cy="28" rx="6" ry="3" transform="rotate(28 22 28)" fill="#588E83" />
            <circle cx="22" cy="9" r="5" fill="#F4B8C5" />
            <circle cx="27" cy="14" r="4.2" fill="#E68FA3" />
            <circle cx="17" cy="14" r="4.2" fill="#F8D2DC" />
            <circle cx="22" cy="12" r="2.2" fill="#C99B53" />
          </g>

          {/* Vintage cotton envelope */}
          <rect
            x="24"
            y="42"
            width="162"
            height="80"
            rx="9"
            fill="#FFFDF8"
            stroke="#C99B53"
            strokeWidth="1.4"
          />
          <path d="M27 119L86 80M183 119L124 80" stroke="#E7D8C2" strokeWidth="1.1" />
          <path
            d="M26 45L99 88C102.6 90.2 107.4 90.2 111 88L184 45"
            fill="#FAF2E2"
            stroke="#C99B53"
            strokeWidth="1.3"
          />

          {/* Pink/crimson heart wax seal */}
          <path
            d="M105 71C112.5 70.5 119 74.6 120.3 81.6C121.6 88.4 117.9 96 111.5 98.9C105.2 101.8 96.4 101.6 91.5 96.5C86.7 91.5 86.2 83 90 77.3C93.5 72 99.2 71.3 105 71Z"
            fill="#E68FA3"
            stroke="#B85C72"
            strokeWidth="1.1"
          />
          <circle cx="104.5" cy="86" r="10.2" stroke="#FCEEF2" strokeWidth="0.9" strokeOpacity="0.72" />
          <path
            d="M104.5 91.2C104.5 91.2 98.4 87.2 98.4 83.2C98.4 81.3 99.9 79.8 101.7 79.8C102.9 79.8 104 80.5 104.5 81.5C105 80.5 106.1 79.8 107.3 79.8C109.1 79.8 110.6 81.3 110.6 83.2C110.6 87.2 104.5 91.2 104.5 91.2Z"
            fill="#FFFDF8"
          />
        </svg>
      );

    case 'bouquets':
      return (
        <svg
          viewBox="0 0 210 132"
          fill="none"
          aria-hidden="true"
          className="h-24 w-full max-w-[184px] sm:h-28"
        >
          {/* Soft watercolor wash halo behind blooms */}
          <ellipse cx="105" cy="54" rx="56" ry="38" fill="#E9F2EC" fillOpacity="0.85" />
          <ellipse cx="92" cy="46" rx="34" ry="24" fill="#FCEEF2" fillOpacity="0.75" />

          {/* Eucalyptus & botanical stems */}
          <path d="M105 78V26M92 74L72 36M118 74L138 36" stroke="#2E6F68" strokeWidth="1.8" strokeLinecap="round" />
          <ellipse cx="72" cy="48" rx="11" ry="5.5" transform="rotate(-34 72 48)" fill="#528E85" />
          <ellipse cx="138" cy="48" rx="11" ry="5.5" transform="rotate(34 138 48)" fill="#528E85" />
          <ellipse cx="82" cy="32" rx="9" ry="4.5" transform="rotate(-18 82 32)" fill="#78ADA4" />
          <ellipse cx="128" cy="32" rx="9" ry="4.5" transform="rotate(18 128 32)" fill="#78ADA4" />
          <ellipse cx="64" cy="62" rx="8.5" ry="4.2" transform="rotate(-48 64 62)" fill="#2E6F68" fillOpacity="0.82" />
          <ellipse cx="146" cy="62" rx="8.5" ry="4.2" transform="rotate(48 146 62)" fill="#2E6F68" fillOpacity="0.82" />

          {/* Watercolor-layered blush roses */}
          <circle cx="105" cy="36" r="16" fill="#F4B8C5" />
          <circle cx="105" cy="36" r="11" fill="#F9D0DA" />
          <path d="M99 35C101 31 108 31 110 35C111 39 106 42 102 40" stroke="#C96F84" strokeWidth="1.2" strokeLinecap="round" />

          <circle cx="84" cy="50" r="13.5" fill="#E68FA3" />
          <circle cx="84" cy="50" r="8.5" fill="#F4B8C5" />
          <path d="M80 49C82 46 87 46 88 50" stroke="#FFFDF8" strokeWidth="1.1" strokeLinecap="round" strokeOpacity="0.85" />

          <circle cx="126" cy="50" r="13.5" fill="#F2AEBE" />
          <circle cx="126" cy="50" r="8.5" fill="#FAD7E0" />
          <path d="M122 49C124 46 129 46 130 50" stroke="#B85C72" strokeWidth="1.1" strokeLinecap="round" strokeOpacity="0.7" />

          <circle cx="105" cy="56" r="12.5" fill="#FFFDF8" stroke="#F4B8C5" strokeWidth="1.4" />
          <circle cx="105" cy="56" r="6" fill="#FCEEF2" />

          {/* Tiny baby's breath buds */}
          <circle cx="70" cy="32" r="2.6" fill="#FFFDF8" stroke="#C99B53" strokeWidth="0.7" />
          <circle cx="141" cy="33" r="2.6" fill="#FFFDF8" stroke="#C99B53" strokeWidth="0.7" />
          <circle cx="95" cy="22" r="2.4" fill="#FFFDF8" />
          <circle cx="117" cy="21" r="2.4" fill="#FFFDF8" />

          {/* Kraft parchment florist wrap */}
          <path
            d="M66 64L105 124L144 64L126 56L105 68L84 56L66 64Z"
            fill="#F6EAD4"
            stroke="#C99B53"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <path d="M84 56L105 124L126 56" stroke="#DEC8A4" strokeWidth="1" />

          {/* Pink satin ribbon bow */}
          <path
            d="M88 86C93 80 100 82 105 88C110 82 117 80 122 86C117 93 110 93 105 88C100 93 93 93 88 86Z"
            fill="#E68FA3"
            stroke="#B85C72"
            strokeWidth="1"
          />
          <path d="M103 88L93 111M107 88L117 111" stroke="#E68FA3" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="105" cy="88" r="3.4" fill="#B85C72" />
        </svg>
      );

    case 'surprises':
      return (
        <svg
          viewBox="0 0 210 132"
          fill="none"
          aria-hidden="true"
          className="h-24 w-full max-w-[184px] sm:h-28"
        >
          {/* Floating tiny gold sparkles & heart */}
          <path d="M46 34L48 39L53 41L48 43L46 48L44 43L39 41L44 39L46 34Z" fill="#C99B53" />
          <path d="M164 28L165.6 32L169.6 33.6L165.6 35.2L164 39.2L162.4 35.2L158.4 33.6L162.4 32L164 28Z" fill="#E68FA3" />
          <circle cx="168" cy="64" r="2.5" fill="#2B6F71" fillOpacity="0.45" />

          {/* Ribbon bow loops on top */}
          <path
            d="M105 44C97 26 76 24 74 37C73 46 89 49 105 46Z"
            fill="#2B6F71"
            stroke="#21585A"
            strokeWidth="1.1"
          />
          <path
            d="M105 44C113 26 134 24 136 37C137 46 121 49 105 46Z"
            fill="#2B6F71"
            stroke="#21585A"
            strokeWidth="1.1"
          />
          <circle cx="105" cy="44" r="5" fill="#C99B53" />

          {/* Dusty pink gift box lid */}
          <rect
            x="48"
            y="45"
            width="114"
            height="22"
            rx="6"
            fill="#F4B8C5"
            stroke="#C97388"
            strokeWidth="1.3"
          />

          {/* Dusty pink gift box base */}
          <rect
            x="55"
            y="67"
            width="100"
            height="54"
            rx="7"
            fill="#FCEEF2"
            stroke="#C97388"
            strokeWidth="1.3"
          />

          {/* Soft vertical stripes on box */}
          <line x1="74" y1="68" x2="74" y2="120" stroke="#F4B8C5" strokeWidth="2.5" strokeOpacity="0.6" />
          <line x1="136" y1="68" x2="136" y2="120" stroke="#F4B8C5" strokeWidth="2.5" strokeOpacity="0.6" />

          {/* Vertical & horizontal antique teal ribbon */}
          <rect x="97" y="45" width="16" height="76" fill="#2B6F71" fillOpacity="0.88" />
          <rect x="55" y="88" width="100" height="10" fill="#E68FA3" fillOpacity="0.55" />

          {/* Tiny gift tag dangling from bow */}
          <g transform="rotate(14 132 76)">
            <rect x="122" y="62" width="24" height="30" rx="4" fill="#FFFDF8" stroke="#C99B53" strokeWidth="1.1" />
            <circle cx="134" cy="68" r="1.8" fill="#C99B53" />
            <path
              d="M134 83.2C134 83.2 129.5 80.2 129.5 77.3C129.5 76 130.6 74.9 131.9 74.9C132.8 74.9 133.6 75.4 134 76.2C134.4 75.4 135.2 74.9 136.1 74.9C137.4 74.9 138.5 76 138.5 77.3C138.5 80.2 134 83.2 134 83.2Z"
              fill="#E68FA3"
            />
          </g>
        </svg>
      );

    case 'polaroids':
      return (
        <svg
          viewBox="0 0 210 132"
          fill="none"
          aria-hidden="true"
          className="h-24 w-full max-w-[184px] sm:h-28"
        >
          {/* Left tilted polaroid */}
          <g transform="rotate(-10 78 70)">
            <rect x="34" y="22" width="76" height="92" rx="5" fill="#FFFDF8" stroke="#DFD2BE" strokeWidth="1.2" />
            <rect x="42" y="30" width="60" height="56" rx="2.5" fill="#FBE8ED" />
            {/* Soft hill & sun sketch */}
            <circle cx="84" cy="45" r="7" fill="#F2D399" />
            <path d="M42 74C56 62 72 64 84 73C92 78 97 74 102 71V86H42V74Z" fill="#89B4AA" fillOpacity="0.65" />
            <line x1="50" y1="99" x2="88" y2="99" stroke="#C99B53" strokeWidth="1.2" strokeLinecap="round" strokeOpacity="0.65" />
          </g>

          {/* Right tilted polaroid */}
          <g transform="rotate(8 134 70)">
            <rect x="96" y="24" width="76" height="92" rx="5" fill="#FFFDF8" stroke="#DFD2BE" strokeWidth="1.2" />
            <rect x="104" y="32" width="60" height="56" rx="2.5" fill="#E9F2EC" />
            {/* Tiny heart & sparkles photo */}
            <path
              d="M134 70C134 70 122 62.2 122 54.6C122 50.9 124.9 48 128.4 48C130.8 48 132.9 49.3 134 51.3C135.1 49.3 137.2 48 139.6 48C143.1 48 146 50.9 146 54.6C146 62.2 134 70 134 70Z"
              fill="#E68FA3"
            />
            <line x1="114" y1="101" x2="152" y2="101" stroke="#B85C72" strokeWidth="1.2" strokeLinecap="round" strokeOpacity="0.6" />
          </g>

          {/* Tiny pastel washi tape piece across top overlap */}
          <rect
            x="84"
            y="14"
            width="42"
            height="12"
            rx="2"
            transform="rotate(-3 105 20)"
            fill="#E68FA3"
            fillOpacity="0.45"
          />
        </svg>
      );

    case 'soundtrack':
      return (
        <svg
          viewBox="0 0 210 132"
          fill="none"
          aria-hidden="true"
          className="h-24 w-full max-w-[184px] sm:h-28"
        >
          {/* Floating musical notes */}
          <path d="M164 20V35M164 20L174 17V32" stroke="#B85C72" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="161.5" cy="35" r="2.8" fill="#B85C72" />
          <circle cx="171.5" cy="32" r="2.8" fill="#B85C72" />

          {/* Pastel retro cassette body */}
          <rect
            x="32"
            y="30"
            width="146"
            height="88"
            rx="12"
            fill="#FCEEF2"
            stroke="#D295A4"
            strokeWidth="1.4"
          />
          {/* Corner screw dots */}
          <circle cx="42" cy="40" r="2.2" fill="#C99B53" fillOpacity="0.7" />
          <circle cx="168" cy="40" r="2.2" fill="#C99B53" fillOpacity="0.7" />
          <circle cx="42" cy="108" r="2.2" fill="#C99B53" fillOpacity="0.7" />
          <circle cx="168" cy="108" r="2.2" fill="#C99B53" fillOpacity="0.7" />

          {/* Cream cassette label sticker */}
          <rect x="44" y="40" width="122" height="52" rx="6" fill="#FFFDF8" stroke="#E5D7C2" strokeWidth="1.1" />
          <rect x="44" y="40" width="122" height="12" rx="4" fill="#F5DFC2" fillOpacity="0.7" />
          <line x1="56" y1="46" x2="112" y2="46" stroke="#8C672A" strokeWidth="1.3" strokeLinecap="round" />

          {/* Tape spool window */}
          <rect x="62" y="58" width="86" height="24" rx="12" fill="#FAF4E8" stroke="#C99B53" strokeWidth="1.1" />
          <circle cx="80" cy="70" r="8" fill="#2B6F71" fillOpacity="0.85" />
          <circle cx="80" cy="70" r="3" fill="#FFFDF8" />
          <circle cx="130" cy="70" r="8" fill="#2B6F71" fillOpacity="0.85" />
          <circle cx="130" cy="70" r="3" fill="#FFFDF8" />
          <line x1="88" y1="70" x2="122" y2="70" stroke="#C99B53" strokeWidth="1.2" strokeDasharray="3 3" />

          {/* Bottom cassette trapezoid */}
          <path d="M62 118L70 100H140L148 118H62Z" fill="#F4DCE2" stroke="#D295A4" strokeWidth="1.1" />
          <circle cx="84" cy="110" r="2.5" fill="#B85C72" fillOpacity="0.55" />
          <circle cx="126" cy="110" r="2.5" fill="#B85C72" fillOpacity="0.55" />
        </svg>
      );

    case 'doodles':
      return (
        <svg
          viewBox="0 0 210 132"
          fill="none"
          aria-hidden="true"
          className="h-24 w-full max-w-[184px] sm:h-28"
        >
          {/* Mini spiral sketchbook */}
          <rect
            x="48"
            y="24"
            width="112"
            height="92"
            rx="8"
            fill="#FFFDF8"
            stroke="#D6C4AA"
            strokeWidth="1.4"
          />
          {/* Subtle notebook dot grid */}
          <circle cx="70" cy="48" r="1.2" fill="#D9C5A3" />
          <circle cx="94" cy="48" r="1.2" fill="#D9C5A3" />
          <circle cx="118" cy="48" r="1.2" fill="#D9C5A3" />
          <circle cx="142" cy="48" r="1.2" fill="#D9C5A3" />
          <circle cx="70" cy="96" r="1.2" fill="#D9C5A3" />
          <circle cx="142" cy="96" r="1.2" fill="#D9C5A3" />

          {/* Gold wire spiral rings along top */}
          {[62, 78, 94, 110, 126, 142].map((cx) => (
            <g key={cx}>
              <path
                d={`M${cx} 16C${cx + 4} 16 ${cx + 5} 28 ${cx} 29`}
                stroke="#C99B53"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <circle cx={cx} cy="29" r="2.2" fill="#E6DBC9" />
            </g>
          ))}

          {/* Hand-drawn rose heart doodle */}
          <path
            d="M104 94C104 94 78 78.6 78 63.4C78 55.6 84 50 91.2 50C96.2 50 100.7 52.8 104 57C107.3 52.8 111.8 50 116.8 50C124 50 130 55.6 130 63.4C130 78.6 104 94 104 94Z"
            fill="#FCEEF2"
            stroke="#E68FA3"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M90 61C91.5 57.5 95 56 98 57" stroke="#B85C72" strokeWidth="1.4" strokeLinecap="round" />

          {/* Tiny wooden pencil resting diagonally */}
          <g transform="rotate(-32 152 84)">
            <rect x="136" y="46" width="10" height="58" rx="2" fill="#2B6F71" />
            <rect x="136" y="46" width="10" height="9" rx="2" fill="#E68FA3" />
            <rect x="136" y="55" width="10" height="4" fill="#C99B53" />
            <path d="M136 104L141 116L146 104H136Z" fill="#F2DEC0" />
            <path d="M139.2 111.8L141 116L142.8 111.8H139.2Z" fill="#2C2627" />
          </g>
        </svg>
      );
  }
}
