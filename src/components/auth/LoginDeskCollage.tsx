import coffeePhoto from '../../assets/images/demo_polaroid_coffee_1797065477135.jpg';
import wildflowersPhoto from '../../assets/images/demo_polaroid_wildflowers_1797065477953.jpg';
import twilightPhoto from '../../assets/images/demo_polaroid_twilight_1797065476296.jpg';
import locketPhoto from '../../assets/images/demo_locket_keepsake_1797065476883.jpg';
import { WrapPicture } from '../bouquet/WrapPicture';

interface LoginDeskCollageProps {
  /** Normalized mouse parallax offset (-1..1), zeroed when reduced motion is preferred */
  parallaxX: number;
  parallaxY: number;
}

/**
 * Responsive flat-lay keepsake desk props framing all four outer corners around
 * the centered Botanical Linen login card on mobile, tablet, and desktop.
 */
export function LoginDeskCollage({
  parallaxX,
  parallaxY,
}: LoginDeskCollageProps) {
  const shift = (depth: number) => ({
    transform: `translate3d(${(parallaxX * depth).toFixed(1)}px, ${(
      parallaxY * depth
    ).toFixed(1)}px, 0)`,
  });

  return (
    <div
      aria-hidden="true"
      data-testid="login-desk-collage"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden select-none"
    >
      {/* 1. TOP-LEFT: Overlapping Vintage Polaroid & Deckled Photo Print with Translucent Washi Tape */}
      <div
        data-testid="login-collage-top-left"
        className="absolute -left-2 top-14 transition-transform duration-300 ease-out sm:left-2 sm:top-16 lg:left-6 lg:top-20 2xl:left-12"
        style={shift(-10)}
      >
        <div className="relative h-28 w-28 sm:h-36 sm:w-36 lg:h-56 lg:w-56 xl:h-64 xl:w-64">
          {/* Back deckled print */}
          <div className="absolute left-9 top-4 w-20 rotate-[7deg] rounded-[3px] border border-[#D8C39E]/80 bg-[#FAF7F0] p-1 pb-2.5 shadow-[0_12px_24px_-12px_rgba(25,39,30,0.28)] sm:left-12 sm:top-5 sm:w-24 sm:p-1.5 sm:pb-3.5 lg:left-18 lg:top-8 lg:w-36 lg:p-2 lg:pb-5 lg:shadow-[0_18px_34px_-16px_rgba(25,39,30,0.28)]">
            <div className="aspect-[4/4.2] w-full overflow-hidden rounded-[2px] bg-[#E8E2D4]">
              <img
                src={wildflowersPhoto}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover sepia-[0.1] contrast-[0.98]"
                draggable={false}
              />
            </div>
            <p className="mt-1 hidden text-center font-hand text-xs text-ink-muted lg:block lg:text-sm">
              meadow afternoon
            </p>
          </div>

          {/* Front classic Polaroid pinned with translucent washi tape */}
          <div className="absolute left-0 top-1 w-20 -rotate-[9deg] rounded-[3px] border border-[#DFD4BF] bg-[#FCF9F2] p-1.5 pb-3 shadow-[0_14px_26px_-14px_rgba(25,39,30,0.32)] sm:w-28 sm:p-2 sm:pb-4 lg:top-2 lg:w-40 lg:rounded-[4px] lg:p-2.5 lg:pb-6 lg:shadow-[0_22px_40px_-18px_rgba(25,39,30,0.34)]">
            <span className="washi-strip washi-gold absolute -top-1.5 left-1/2 h-3 w-9 -translate-x-1/2 rotate-[4deg] sm:-top-2 sm:h-3.5 sm:w-12 lg:-top-2.5 lg:h-5 lg:w-16" />
            <div className="aspect-square w-full overflow-hidden rounded-[2px] bg-[#E8E2D4]">
              <img
                src={coffeePhoto}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover sepia-[0.08]"
                draggable={false}
              />
            </div>
            <p className="mt-1 text-center font-hand text-[10px] leading-none text-ink sm:text-xs lg:mt-2 lg:text-base">
              sunday morning
            </p>
          </div>

          {/* Small sage washi tape accent on corner */}
          <span className="washi-strip washi-sage absolute right-1 top-3 h-2.5 w-8 rotate-[26deg] opacity-85 sm:right-2 sm:h-3 sm:w-10 lg:right-4 lg:top-8 lg:h-4 lg:w-14" />
        </div>
      </div>

      {/* 2. BOTTOM-LEFT: Real 3-Layer Sage-Wrapped Watercolor Bouquet tilted at -14deg */}
      <div
        data-testid="login-collage-bottom-left"
        className="absolute -bottom-4 -left-3 transition-transform duration-300 ease-out sm:-bottom-5 sm:-left-2 lg:-bottom-8 lg:-left-4 xl:-bottom-6 xl:left-2 2xl:left-6"
        style={shift(12)}
      >
        <div
          data-testid="login-collage-bouquet"
          className="relative h-32 w-28 -rotate-[14deg] drop-shadow-[0_14px_18px_rgba(25,39,30,0.22)] sm:h-44 sm:w-36 lg:h-64 lg:w-56 lg:drop-shadow-[0_24px_30px_rgba(25,39,30,0.24)] xl:h-[310px] xl:w-[270px]"
        >
          {/* Layer 1: Sage Watercolor Back Wrap */}
          <WrapPicture
            src="/wraps/sage-back.webp"
            className="absolute inset-0 block h-full w-full"
            imgClassName="h-full w-full object-contain"
          />

          {/* Layer 2: Real Botanical Watercolor Stems & Greenery */}
          <img
            src="/flowers/greenery/eucalyptus.png"
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute left-[11%] top-[8%] h-[48%] w-[44%] -rotate-[22deg] object-contain"
            draggable={false}
          />
          <img
            src="/flowers/greenery/eucalyptus.png"
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute right-[10%] top-[10%] h-[46%] w-[42%] rotate-[24deg] scale-x-[-1] object-contain"
            draggable={false}
          />
          <img
            src="/flowers/fillers/babys-breath-white.png"
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute left-[22%] top-[4%] h-[42%] w-[52%] -rotate-[4deg] object-contain opacity-95"
            draggable={false}
          />
          <img
            src="/flowers/flowers/tulip-cream.png"
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute left-[16%] top-[18%] h-[40%] w-[36%] -rotate-[16deg] object-contain"
            draggable={false}
          />
          <img
            src="/flowers/flowers/rose-cream.png"
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute right-[15%] top-[17%] h-[39%] w-[37%] rotate-[14deg] object-contain"
            draggable={false}
          />
          <img
            src="/flowers/flowers/peony-dusty-rose.png"
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute left-[29%] top-[14%] h-[42%] w-[42%] rotate-[3deg] object-contain"
            draggable={false}
          />

          {/* Layer 3: Sage Watercolor Front Wrap Sleeve */}
          <WrapPicture
            src="/wraps/sage-front.webp"
            className="absolute inset-0 block h-full w-full"
            imgClassName="h-full w-full object-contain"
          />
        </div>
      </div>

      {/* 3. TOP-RIGHT: Tilted Cream Cotton Envelope with Script Lines & Classic Brass Fountain Pen */}
      <div
        data-testid="login-collage-top-right"
        className="absolute -right-3 top-3 transition-transform duration-300 ease-out sm:right-1 sm:top-5 lg:right-2 lg:top-8 xl:right-6 xl:top-10 2xl:right-12"
        style={shift(10)}
      >
        <div className="relative h-28 w-28 sm:h-36 sm:w-36 lg:h-56 lg:w-56 xl:h-64 xl:w-72">
          {/* Tilted Cream Cotton Envelope */}
          <div className="absolute right-2 top-1 w-28 rotate-[10deg] rounded-md border border-[#D8C39E] bg-[#FAF7F0] p-2.5 shadow-[0_14px_26px_-14px_rgba(25,39,30,0.28)] sm:w-36 sm:p-3 lg:right-4 lg:top-2 lg:w-60 lg:rounded-lg lg:p-5 lg:shadow-[0_22px_40px_-18px_rgba(25,39,30,0.3)]">
            {/* Inner envelope crease lines */}
            <svg
              viewBox="0 0 240 144"
              fill="none"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              <path
                d="M4 6L120 82L236 6"
                stroke="#D8C39E"
                strokeWidth="1.2"
                strokeOpacity="0.85"
                fill="#F5F0E6"
                fillOpacity="0.65"
              />
              <path
                d="M4 138L84 74M236 138L156 74"
                stroke="#E4D5B8"
                strokeWidth="1"
              />
            </svg>

            {/* Stamp corner */}
            <div className="relative ml-auto flex h-5 w-4.5 items-center justify-center rounded-[2px] border border-dashed border-[#C4A468] bg-[#FCF9F2] text-[5px] font-serif text-[#7A5F2E] sm:h-6 sm:w-5.5 sm:text-[6px] lg:h-9 lg:w-8 lg:text-[8px]">
              POST
            </div>

            {/* Handwritten address script */}
            <div className="relative mt-1.5 space-y-0.5 pl-0.5 lg:mt-4 lg:space-y-1 lg:pl-1">
              <p className="font-hand text-[11px] leading-none text-ink sm:text-sm lg:text-xl">
                For someone dear,
              </p>
              <p className="font-hand text-[9px] leading-tight text-ink-muted sm:text-xs lg:text-base">
                kept on cotton paper
              </p>
            </div>

            {/* Tiny antique gold seal dot */}
            <span className="relative mx-auto mt-1.5 block h-2.5 w-2.5 rounded-full border border-[#9E7F46] bg-[#C4A468] shadow-xs sm:h-3.5 sm:w-3.5 lg:mt-3 lg:h-5 lg:w-5" />
          </div>

          {/* Classic Brass & Deep Forest Fountain Pen resting alongside envelope */}
          <svg
            viewBox="0 0 240 44"
            fill="none"
            className="absolute bottom-1 right-2 h-5 w-28 -rotate-[19deg] drop-shadow-[0_6px_10px_rgba(25,39,30,0.24)] sm:bottom-0 sm:h-7 sm:w-36 lg:-bottom-1 lg:right-6 lg:h-12 lg:w-60 lg:drop-shadow-[0_10px_14px_rgba(25,39,30,0.28)]"
          >
            {/* Pen barrel (deep forest lacquer) */}
            <rect
              x="66"
              y="13"
              width="148"
              height="16"
              rx="8"
              fill="#233529"
              stroke="#19271E"
              strokeWidth="1"
            />
            {/* Barrel highlight */}
            <rect
              x="76"
              y="16"
              width="126"
              height="3.2"
              rx="1.6"
              fill="#486352"
              fillOpacity="0.55"
            />
            {/* Brushed brass center band & cap clip */}
            <rect x="114" y="12.5" width="7" height="17" rx="1" fill="#C4A468" />
            <rect x="124" y="13" width="2.5" height="16" fill="#E5D1A4" />
            <path
              d="M142 12.5H201C204 12.5 205 15.5 201 16H142V12.5Z"
              fill="#C4A468"
            />
            {/* Grip section */}
            <path
              d="M44 15.5L68 13.5V28.5L44 26.5V15.5Z"
              fill="#2D4234"
            />
            <rect x="65" y="13" width="4" height="16" fill="#C4A468" />
            {/* Gold fountain nib */}
            <path
              d="M10 21L44 15.5V26.5L10 21Z"
              fill="#D4B77C"
              stroke="#9E7F46"
              strokeWidth="1"
            />
            <line
              x1="12"
              y1="21"
              x2="33"
              y2="21"
              stroke="#6E5528"
              strokeWidth="1"
            />
            <circle cx="33.5" cy="21" r="1.5" fill="#6E5528" />
          </svg>
        </div>
      </div>

      {/* 4. BOTTOM-RIGHT: Deckled Vintage Prints + Cream String-Tied Gift Tag + Dried Botanical Sprig */}
      <div
        data-testid="login-collage-bottom-right"
        className="absolute -bottom-2 -right-2 transition-transform duration-300 ease-out sm:bottom-0 sm:right-2 lg:-bottom-2 lg:right-4 xl:bottom-4 xl:right-6 2xl:right-12"
        style={shift(-11)}
      >
        <div className="relative h-28 w-28 sm:h-36 sm:w-36 lg:h-56 lg:w-56 xl:h-64 xl:w-72">
          {/* Pressed eucalyptus botanical sprig tucked behind */}
          <img
            src="/flowers/greenery/eucalyptus.png"
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute -left-3 bottom-3 h-24 w-22 -rotate-[38deg] object-contain opacity-90 drop-shadow-[0_6px_10px_rgba(25,39,30,0.16)] sm:-left-4 sm:h-32 sm:w-28 lg:-left-6 lg:bottom-6 lg:h-48 lg:w-44 lg:drop-shadow-[0_10px_14px_rgba(25,39,30,0.16)]"
            draggable={false}
          />

          {/* Back deckled photo */}
          <div className="absolute bottom-6 right-11 w-16 -rotate-[11deg] rounded-[3px] border border-[#D8C39E]/80 bg-[#FAF7F0] p-1 pb-2.5 shadow-[0_12px_22px_-12px_rgba(25,39,30,0.28)] sm:bottom-8 sm:right-14 sm:w-22 sm:p-1.5 sm:pb-3.5 lg:bottom-12 lg:right-24 lg:w-36 lg:p-2 lg:pb-5 lg:shadow-[0_16px_30px_-14px_rgba(25,39,30,0.28)]">
            <div className="aspect-[4/4.3] w-full overflow-hidden rounded-[2px]">
              <img
                src={locketPhoto}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover sepia-[0.12]"
                draggable={false}
              />
            </div>
          </div>

          {/* Front deckled print */}
          <div className="absolute bottom-2 right-1 w-20 rotate-[6deg] rounded-[3px] border border-[#D8C39E] bg-[#FCF9F2] p-1.5 pb-3 shadow-[0_14px_26px_-14px_rgba(25,39,30,0.32)] sm:w-28 sm:p-2 sm:pb-4 lg:bottom-4 lg:right-2 lg:w-44 lg:p-2.5 lg:pb-6 lg:shadow-[0_22px_38px_-16px_rgba(25,39,30,0.34)]">
            <div className="aspect-[4/4.1] w-full overflow-hidden rounded-[2px]">
              <img
                src={twilightPhoto}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover sepia-[0.08]"
                draggable={false}
              />
            </div>
            <p className="mt-1 text-center font-hand text-[10px] leading-none text-ink-muted sm:text-xs lg:mt-1.5 lg:text-sm">
              golden hour
            </p>
          </div>

          {/* Cream string-tied keepsake gift tag */}
          <div className="absolute bottom-1 left-2 -rotate-[16deg] sm:left-4 lg:bottom-2 lg:left-8">
            {/* Delicate linen twine loop */}
            <svg
              viewBox="0 0 70 46"
              fill="none"
              className="pointer-events-none -mb-1.5 ml-3 h-5 w-8 sm:-mb-2 sm:h-7 sm:w-11 lg:-mb-3 lg:ml-5 lg:h-10 lg:w-16"
            >
              <path
                d="M14 42C8 24 22 4 40 8C56 11 58 28 38 34C25 38 18 32 14 42Z"
                stroke="#B89F74"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>
            <div className="relative flex h-7 w-16 items-center justify-center rounded border border-[#D8C39E] bg-[#FAF7F0] px-1.5 shadow-[0_8px_16px_-8px_rgba(25,39,30,0.24)] sm:h-9 sm:w-20 sm:rounded-md lg:h-12 lg:w-28 lg:px-3 lg:shadow-[0_12px_22px_-10px_rgba(25,39,30,0.26)]">
              <span className="absolute left-1.5 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full border border-[#C4A468] bg-[#C5D1C6] lg:left-2.5 lg:h-2.5 lg:w-2.5" />
              <span className="ml-2 font-hand text-[11px] text-ink sm:text-xs lg:ml-3 lg:text-base">
                for you ♥
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
