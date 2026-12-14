import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

interface WaxSealMonogramDProps {
  variant?: 'gold' | 'ivory';
  className?: string;
}

/**
 * Tiny embossed "D" wax-seal emblem for Dearly Made recipient CTAs.
 */
export function WaxSealMonogramD({
  variant = 'gold',
  className = 'h-5 w-5',
}: WaxSealMonogramDProps) {
  const colors =
    variant === 'ivory'
      ? {
          outer: '#C8A76B',
          rim: '#A38147',
          ring: '#F2E2BE',
          letter: '#FAF7F0',
        }
      : {
          outer: '#C4A468',
          rim: '#9A7B42',
          ring: '#EDE0C2',
          letter: '#FAF7F0',
        };

  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <path
        d="M14.3 2.1C19 1.9 23.6 4.4 25.1 9C26.7 13.4 25.4 19.3 21.5 22.6C17.7 25.9 11.2 26.3 7.1 23.1C3 19.9 1.7 13.9 3.8 9C5.6 4.7 10.1 2.3 14.3 2.1Z"
        fill={colors.outer}
        stroke={colors.rim}
        strokeWidth="1.1"
      />
      <circle
        cx="14"
        cy="14"
        r="8.7"
        stroke={colors.ring}
        strokeWidth="0.9"
        strokeOpacity="0.9"
      />
      <text
        x="14"
        y="18.1"
        textAnchor="middle"
        fill={colors.letter}
        fontFamily="Georgia, 'Times New Roman', serif"
        fontSize="12.5"
        fontWeight="700"
      >
        D
      </text>
    </svg>
  );
}

/**
 * Style 2 — Top-Right Corner Wax-Seal Pill (shown ONLY on shared /gift/:slug pages).
 */
export function TopRightCreatePill() {
  return (
    <Link
      to="/"
      data-testid="recipient-top-right-cta"
      style={{
        top: 'max(0.625rem, env(safe-area-inset-top))',
        right: '0.625rem',
      }}
      className="fixed z-40 inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#D8C39E] bg-[#FAF7F0]/95 py-1 pr-3 pl-1.5 text-xs font-semibold text-[#233329] shadow-[0_8px_22px_rgba(20,28,23,0.18)] backdrop-blur-md transition-all hover:border-[#C4A468] hover:bg-[#FFFDF8] active:scale-[0.98] whitespace-nowrap"
    >
      <WaxSealMonogramD variant="gold" className="h-5 w-5" />
      <span>Create your own &rarr;</span>
    </Link>
  );
}

/**
 * Style 4 — Closing Keepsake Card at the very bottom after all gift chapters are revealed
 * (shown ONLY on shared /gift/:slug pages, never in Studio Preview).
 */
export function ClosingKeepsakeCtaCard({
  isDarkSurface = false,
}: {
  isDarkSurface?: boolean;
}) {
  return (
    <section
      aria-label="Create your own keepsake"
      data-testid="recipient-closing-cta-card"
      className="relative mx-auto mt-12 w-full max-w-xl"
    >
      <div
        className={`relative overflow-hidden rounded-[26px] border border-[#D8C39E] bg-[#FAF7F0] px-6 py-8 text-center text-[#233329] sm:px-10 sm:py-9 ${
          isDarkSurface
            ? 'shadow-[0_24px_54px_rgba(0,0,0,0.44)]'
            : 'shadow-[0_18px_40px_rgba(35,51,41,0.12)]'
        }`}
        style={{
          // Delicate artisanal deckled-paper border edge treatment
          boxShadow: isDarkSurface
            ? '0 24px 54px rgba(0,0,0,0.44), inset 0 0 0 6px #FAF7F0, inset 0 0 0 7px rgba(216,195,158,0.62)'
            : '0 18px 40px rgba(35,51,41,0.12), inset 0 0 0 6px #FAF7F0, inset 0 0 0 7px rgba(216,195,158,0.68)',
        }}
      >
        {/* Subtle botanical corner flourish — top-left */}
        <svg
          viewBox="0 0 88 88"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute top-2 left-2 h-16 w-16 text-[#7D9482]/55 sm:h-20 sm:w-20"
        >
          <path
            d="M10 74 C12 46, 26 24, 68 12"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <path
            d="M17 53 C28 49, 34 41, 35 32 C26 35, 19 42, 17 53 Z"
            fill="currentColor"
            fillOpacity="0.28"
          />
          <path
            d="M31 33 C42 32, 50 26, 54 18 C44 19, 36 24, 31 33 Z"
            fill="currentColor"
            fillOpacity="0.28"
          />
          <circle cx="24" cy="24" r="3" fill="#C4A468" fillOpacity="0.6" />
          <circle cx="15" cy="36" r="2" fill="#C57D89" fillOpacity="0.5" />
        </svg>

        {/* Subtle botanical corner flourish — bottom-right */}
        <svg
          viewBox="0 0 88 88"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute right-2 bottom-2 h-16 w-16 rotate-180 text-[#7D9482]/55 sm:h-20 sm:w-20"
        >
          <path
            d="M10 74 C12 46, 26 24, 68 12"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <path
            d="M17 53 C28 49, 34 41, 35 32 C26 35, 19 42, 17 53 Z"
            fill="currentColor"
            fillOpacity="0.28"
          />
          <path
            d="M31 33 C42 32, 50 26, 54 18 C44 19, 36 24, 31 33 Z"
            fill="currentColor"
            fillOpacity="0.28"
          />
          <circle cx="24" cy="24" r="3" fill="#C4A468" fillOpacity="0.6" />
          <circle cx="15" cy="36" r="2" fill="#C57D89" fillOpacity="0.5" />
        </svg>

        <div className="relative z-10 flex flex-col items-center">
          <WaxSealMonogramD variant="gold" className="h-9 w-9" />

          <h2 className="mt-3.5 font-serif text-2xl font-semibold tracking-tight text-[#233329] text-balance sm:text-[1.7rem]">
            Want to craft a keepsake like this?
          </h2>

          <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-[#58655D]">
            Create your own personalized gift on Dearly Made
          </p>

          <Link
            to="/"
            data-testid="recipient-closing-cta-btn"
            className="mt-5 inline-flex min-h-[46px] items-center justify-center gap-2.5 rounded-full bg-[#233329] px-6 py-2.5 text-sm font-semibold text-[#FAF7F0] shadow-sm transition-all hover:bg-[#19261E] active:scale-[0.98] whitespace-nowrap"
          >
            <WaxSealMonogramD variant="ivory" className="h-5 w-5" />
            <span>Create Your Own Gift</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
