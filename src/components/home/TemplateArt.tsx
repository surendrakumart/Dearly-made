import type { TemplateId } from '../../utils/templates';

interface TemplateArtProps {
  templateId: TemplateId;
}

/**
 * Bespoke CSS + SVG stationery artwork for each template card.
 * Uses category palettes:
 * - Letters: cream, wax crimson #A63A50, gold #C99B53
 * - Flowers: sage #E9F2EC, blush #F4B8C5, teal #2E6F68
 * - All-in-One: cream parchment, rose #E68FA3, gold #C99B53, teal #2B6F71
 */
export function TemplateArt({ templateId }: TemplateArtProps) {
  switch (templateId) {
    case 'letter-classic':
      return (
        <div
          className="relative flex h-44 w-full items-center justify-center overflow-hidden rounded-2xl bg-[radial-gradient(circle_at_30%_20%,#FFFDF8_0%,#F6ECDC_75%,#EFE1CA_100%)] p-4"
          aria-hidden="true"
        >
          <svg viewBox="0 0 240 150" fill="none" className="h-full w-full max-w-[220px]">
            {/* Classic cream envelope */}
            <rect
              x="24"
              y="26"
              width="192"
              height="108"
              rx="10"
              fill="#FFFDF8"
              stroke="#C99B53"
              strokeWidth="1.4"
            />
            <rect
              x="32"
              y="34"
              width="176"
              height="92"
              rx="6"
              stroke="#C99B53"
              strokeWidth="0.7"
              strokeOpacity="0.45"
              strokeDasharray="3 3"
            />
            <path d="M28 130L98 82M212 130L142 82" stroke="#E6D8C0" strokeWidth="1.1" />
            <path
              d="M27 30L114 86C117.6 88.4 122.4 88.4 126 86L213 30"
              fill="#FAF3E5"
              stroke="#C99B53"
              strokeWidth="1.3"
            />
            {/* Wax crimson seal #A63A50 */}
            <path
              d="M120 68C128.5 67.6 135.8 72.1 137.4 80.1C139 87.9 134.9 96.8 127.6 100.3C120.4 103.8 110.2 103.5 104.5 97.6C98.9 91.8 98.2 81.9 102.5 75.3C106.5 69.2 113.2 68.3 120 68Z"
              fill="#A63A50"
              stroke="#7D2638"
              strokeWidth="1.1"
            />
            <circle cx="119.5" cy="85.2" r="12.2" stroke="#E09AA7" strokeWidth="0.9" strokeOpacity="0.7" />
            <path
              d="M119.5 91.5C119.5 91.5 112.4 86.9 112.4 82.3C112.4 80.1 114.1 78.4 116.2 78.4C117.6 78.4 118.9 79.2 119.5 80.4C120.1 79.2 121.4 78.4 122.8 78.4C124.9 78.4 126.6 80.1 126.6 82.3C126.6 86.9 119.5 91.5 119.5 91.5Z"
              fill="#FFFDF8"
            />
          </svg>
        </div>
      );

    case 'letter-vintage':
      return (
        <div
          className="relative flex h-44 w-full items-center justify-center overflow-hidden rounded-2xl bg-[radial-gradient(circle_at_70%_25%,#FBF5E8_0%,#EFE1C6_80%,#E4D1AE_100%)] p-4"
          aria-hidden="true"
        >
          <svg viewBox="0 0 240 150" fill="none" className="h-full w-full max-w-[220px]">
            {/* Tilted back parchment sheet */}
            <g transform="rotate(-5 120 76)">
              <rect
                x="44"
                y="18"
                width="152"
                height="112"
                rx="6"
                fill="#F7ECD6"
                stroke="#C99B53"
                strokeWidth="1.2"
              />
            </g>
            {/* Front vintage epistle */}
            <rect
              x="46"
              y="22"
              width="148"
              height="108"
              rx="6"
              fill="#FFFDF8"
              stroke="#C99B53"
              strokeWidth="1.3"
            />
            {/* Vintage postage stamp */}
            <rect
              x="154"
              y="32"
              width="28"
              height="32"
              rx="2.5"
              fill="#FAF3E5"
              stroke="#A63A50"
              strokeWidth="1"
              strokeDasharray="2 2"
            />
            <circle cx="168" cy="46" r="6" fill="#A63A50" fillOpacity="0.2" stroke="#A63A50" strokeWidth="0.9" />
            {/* Handwritten script lines */}
            <line x1="62" y1="48" x2="122" y2="48" stroke="#C99B53" strokeWidth="1.4" strokeLinecap="round" />
            <line x1="62" y1="64" x2="140" y2="64" stroke="#DCCAB0" strokeWidth="1.2" strokeLinecap="round" />
            <line x1="62" y1="78" x2="168" y2="78" stroke="#DCCAB0" strokeWidth="1.2" strokeLinecap="round" />
            <line x1="62" y1="92" x2="148" y2="92" stroke="#DCCAB0" strokeWidth="1.2" strokeLinecap="round" />
            {/* Gold twine tie & tiny crimson seal */}
            <path d="M46 108C94 102 146 112 194 105" stroke="#C99B53" strokeWidth="2.4" />
            <circle cx="154" cy="107" r="10.5" fill="#A63A50" stroke="#7D2638" strokeWidth="1" />
            <circle cx="154" cy="107" r="6.8" stroke="#E5A2AE" strokeWidth="0.8" />
          </svg>
        </div>
      );

    case 'letter-midnight':
      return (
        <div
          className="relative flex h-44 w-full items-center justify-center overflow-hidden rounded-2xl bg-[radial-gradient(circle_at_50%_20%,#24314A_0%,#172033_68%,#111725_100%)] p-4"
          aria-hidden="true"
        >
          <svg viewBox="0 0 240 150" fill="none" className="h-full w-full max-w-[220px]">
            {/* Tiny constellation stars */}
            <circle cx="32" cy="30" r="1.4" fill="#E8C987" />
            <circle cx="206" cy="28" r="1.6" fill="#E8C987" />
            <circle cx="212" cy="112" r="1.2" fill="#E8C987" fillOpacity="0.7" />
            <circle cx="26" cy="104" r="1.1" fill="#FFFDF8" fillOpacity="0.6" />
            <path d="M192 40L193.5 44L197.5 45.5L193.5 47L192 51L190.5 47L186.5 45.5L190.5 44L192 40Z" fill="#C99B53" />
            {/* Midnight gold-framed stationery card */}
            <rect
              x="44"
              y="22"
              width="152"
              height="106"
              rx="10"
              fill="#1C273D"
              stroke="#C99B53"
              strokeWidth="1.3"
            />
            <rect
              x="52"
              y="30"
              width="136"
              height="90"
              rx="6"
              stroke="#C99B53"
              strokeWidth="0.75"
              strokeOpacity="0.55"
            />
            {/* Crescent moon */}
            <path
              d="M122 44C116.5 44 112 48.5 112 54C112 59.5 116.5 64 122 64C125 64 127.7 62.7 129.5 60.6C125.2 61.2 121.3 58 121.3 53.7C121.3 49.8 124.2 46.6 127.9 46.1C126.2 44.8 124.2 44 122 44Z"
              fill="#E8C987"
            />
            <line x1="78" y1="78" x2="162" y2="78" stroke="#C99B53" strokeWidth="1" strokeOpacity="0.65" />
            <line x1="90" y1="90" x2="150" y2="90" stroke="#FFFDF8" strokeWidth="0.9" strokeOpacity="0.4" />
            {/* Crimson wax seal accent at bottom center */}
            <circle cx="120" cy="112" r="10.5" fill="#A63A50" stroke="#E8C987" strokeWidth="1" />
            <circle cx="120" cy="112" r="4" fill="#FFFDF8" fillOpacity="0.9" />
          </svg>
        </div>
      );

    case 'flowers-quick-florist':
      return (
        <div
          className="relative flex h-44 w-full items-center justify-center overflow-hidden rounded-2xl bg-[radial-gradient(circle_at_30%_20%,#F4FAF6_0%,#E9F2EC_70%,#DCEBE1_100%)] p-4"
          aria-hidden="true"
        >
          <svg viewBox="0 0 240 150" fill="none" className="h-full w-full max-w-[220px]">
            {/* Kraft florist paper cone */}
            <path
              d="M78 72L120 134L162 72L144 62L120 74L96 62L78 72Z"
              fill="#FAF4E8"
              stroke="#2E6F68"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            {/* Eucalyptus stems & botanical teal leaves */}
            <path d="M120 82V36M106 76L88 44M134 76L154 44" stroke="#2E6F68" strokeWidth="1.8" strokeLinecap="round" />
            <ellipse cx="90" cy="54" rx="10" ry="5.5" transform="rotate(-35 90 54)" fill="#2E6F68" fillOpacity="0.82" />
            <ellipse cx="150" cy="54" rx="10" ry="5.5" transform="rotate(35 150 54)" fill="#2E6F68" fillOpacity="0.82" />
            <ellipse cx="100" cy="40" rx="8" ry="4.5" transform="rotate(-18 100 40)" fill="#4D8E86" />
            <ellipse cx="142" cy="40" rx="8" ry="4.5" transform="rotate(18 142 40)" fill="#4D8E86" />
            {/* Blush roses #F4B8C5 */}
            <circle cx="120" cy="46" r="15" fill="#F4B8C5" stroke="#D98B9E" strokeWidth="1.1" />
            <circle cx="120" cy="46" r="8.5" fill="#F9D2DB" />
            <circle cx="101" cy="58" r="12" fill="#F7C7D2" stroke="#D98B9E" strokeWidth="1" />
            <circle cx="139" cy="58" r="12" fill="#F4B8C5" stroke="#D98B9E" strokeWidth="1" />
            <circle cx="120" cy="64" r="11" fill="#FFFDF8" stroke="#F4B8C5" strokeWidth="1.4" />
            {/* Teal satin bow #2E6F68 */}
            <path
              d="M104 94C109 89 115 91 120 96C125 91 131 89 136 94C131 100 125 100 120 96C115 100 109 100 104 94Z"
              fill="#2E6F68"
            />
            <path d="M118 96L108 116M122 96L132 116" stroke="#2E6F68" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
        </div>
      );

    case 'allinone-love-story':
      return (
        <div
          className="relative flex h-44 w-full items-center justify-center overflow-hidden rounded-2xl bg-[radial-gradient(circle_at_25%_20%,#FFFDF8_0%,#FCEEF2_65%,#F5E6D3_100%)] p-4"
          aria-hidden="true"
        >
          <svg viewBox="0 0 240 150" fill="none" className="h-full w-full max-w-[220px]">
            {/* Tucked Polaroid frame on left */}
            <g transform="rotate(-10 86 78)">
              <rect x="44" y="28" width="76" height="92" rx="6" fill="#FFFDF8" stroke="#E0D2BD" strokeWidth="1.2" />
              <rect x="52" y="36" width="60" height="58" rx="3" fill="#FCEEF2" />
              <path
                d="M82 74C82 74 69 65.5 69 57.5C69 53.6 72.1 50.5 75.8 50.5C78.4 50.5 80.7 51.9 82 54.1C83.3 51.9 85.6 50.5 88.2 50.5C91.9 50.5 95 53.6 95 57.5C95 65.5 82 74 82 74Z"
                fill="#E68FA3"
              />
            </g>
            {/* Layered Love Story Envelope on right */}
            <g transform="rotate(6 152 78)">
              <rect x="104" y="34" width="96" height="84" rx="8" fill="#FFFDF8" stroke="#C99B53" strokeWidth="1.3" />
              <path d="M106 38L152 74L198 38" fill="#FAF4E8" stroke="#C99B53" strokeWidth="1.2" />
              <circle cx="152" cy="74" r="11" fill="#E68FA3" stroke="#C26A80" strokeWidth="1" />
              <path
                d="M152 78.6C152 78.6 147 75.3 147 72.2C147 70.7 148.2 69.5 149.6 69.5C150.6 69.5 151.5 70 152 70.9C152.5 70 153.4 69.5 154.4 69.5C155.8 69.5 157 70.7 157 72.2C157 75.3 152 78.6 152 78.6Z"
                fill="#FFFDF8"
              />
            </g>
          </svg>
        </div>
      );

    case 'allinone-birthday-story':
      return (
        <div
          className="relative flex h-44 w-full items-center justify-center overflow-hidden rounded-2xl bg-[radial-gradient(circle_at_75%_20%,#FFFDF8_0%,#F6EFE1_60%,#E7F1F0_100%)] p-4"
          aria-hidden="true"
        >
          <svg viewBox="0 0 240 150" fill="none" className="h-full w-full max-w-[220px]">
            {/* Confetti dots */}
            <circle cx="44" cy="36" r="3" fill="#E68FA3" />
            <circle cx="196" cy="34" r="3.2" fill="#C99B53" />
            <circle cx="198" cy="108" r="2.6" fill="#2B6F71" />
            <circle cx="40" cy="104" r="2.5" fill="#C99B53" />
            {/* Keepsake gift card box */}
            <rect x="54" y="42" width="132" height="86" rx="10" fill="#FFFDF8" stroke="#2B6F71" strokeWidth="1.4" />
            {/* Ribbon cross */}
            <rect x="114" y="42" width="12" height="86" fill="#2B6F71" fillOpacity="0.16" />
            <rect x="54" y="79" width="132" height="10" fill="#E68FA3" fillOpacity="0.28" />
            {/* Birthday candle emblem */}
            <rect x="116" y="54" width="8" height="24" rx="3" fill="#E68FA3" />
            <path d="M120 32C124 38 125 43 120 47C115 43 116 38 120 32Z" fill="#C99B53" />
            {/* Wax gold emblem */}
            <circle cx="120" cy="84" r="11" fill="#C99B53" stroke="#9B7232" strokeWidth="1" />
            <path
              d="M120 77.5L121.8 81.8L126.5 82.2L122.9 85.2L124 89.8L120 87.3L116 89.8L117.1 85.2L113.5 82.2L118.2 81.8L120 77.5Z"
              fill="#FFFDF8"
            />
          </svg>
        </div>
      );
  }
}
