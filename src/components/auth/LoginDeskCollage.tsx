import coffeePhoto from '../../assets/images/demo_polaroid_coffee_1797065477135.jpg';
import wildflowersPhoto from '../../assets/images/demo_polaroid_wildflowers_1797065477953.jpg';
import twilightPhoto from '../../assets/images/demo_polaroid_twilight_1797065476296.jpg';
import locketPhoto from '../../assets/images/demo_locket_keepsake_1797065476883.jpg';

interface LoginDeskCollageProps {
  /** Normalized mouse parallax offset (-1..1), zeroed when reduced motion is preferred */
  parallaxX: number;
  parallaxY: number;
}

/**
 * Desktop-only (lg+) flat-lay keepsake desk props framing the outer perimeter
 * of the centered login stationery card with subtle depth parallax.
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
      className="pointer-events-none fixed inset-0 z-0 hidden overflow-hidden select-none lg:block"
    >
      {/* 1. TOP-LEFT: Overlapping Vintage Polaroid & Deckled Photo Prints with Translucent Washi Tape */}
      <div
        className="absolute -left-4 top-16 transition-transform duration-300 ease-out xl:left-6 xl:top-20 2xl:left-12"
        style={shift(-10)}
      >
        <div className="relative h-64 w-64 xl:h-72 xl:w-72">
          {/* Back deckled print */}
          <div className="absolute left-20 top-10 w-40 rotate-[7deg] rounded-[3px] border border-[#D8C39E]/80 bg-[#FAF7F0] p-2 pb-6 shadow-[0_18px_34px_-16px_rgba(25,39,30,0.28)]">
            <div className="aspect-[4/4.2] w-full overflow-hidden rounded-[2px] bg-[#E8E2D4]">
              <img
                src={wildflowersPhoto}
                alt=""
                className="h-full w-full object-cover sepia-[0.1] contrast-[0.98]"
                draggable={false}
              />
            </div>
            <p className="mt-1.5 text-center font-hand text-sm text-ink-muted">
              meadow afternoon
            </p>
          </div>

          {/* Front classic Polaroid pinned with washi tape */}
          <div className="absolute left-0 top-2 w-44 -rotate-[9deg] rounded-[4px] border border-[#DFD4BF] bg-[#FCF9F2] p-2.5 pb-7 shadow-[0_22px_40px_-18px_rgba(25,39,30,0.34)]">
            <span className="washi-strip washi-gold absolute -top-2.5 left-1/2 h-5 w-16 -translate-x-1/2 rotate-[4deg]" />
            <div className="aspect-square w-full overflow-hidden rounded-[2px] bg-[#E8E2D4]">
              <img
                src={coffeePhoto}
                alt=""
                className="h-full w-full object-cover sepia-[0.08]"
                draggable={false}
              />
            </div>
            <p className="mt-2 text-center font-hand text-base text-ink">
              sunday morning
            </p>
          </div>

          {/* Small sage washi tape accent on corner */}
          <span className="washi-strip washi-sage absolute right-6 top-9 h-4 w-14 rotate-[26deg] opacity-85" />
        </div>
      </div>

      {/* 2. BOTTOM-LEFT: Real 3-Layer Sage-Wrapped Watercolor Bouquet tilted at -14deg */}
      <div
        className="absolute -bottom-10 -left-10 transition-transform duration-300 ease-out xl:-bottom-8 xl:-left-2 2xl:left-6"
        style={shift(12)}
      >
        <div
          data-testid="login-collage-bouquet"
          className="relative h-[320px] w-[280px] -rotate-[14deg] drop-shadow-[0_24px_30px_rgba(25,39,30,0.24)] xl:h-[360px] xl:w-[310px]"
        >
          {/* Layer 1: Sage Watercolor Back Wrap */}
          <img
            src="/wraps/sage-back.png"
            alt=""
            className="absolute inset-0 h-full w-full object-contain"
            draggable={false}
          />

          {/* Layer 2: Real Botanical Watercolor Stems & Greenery */}
          <img
            src="/flowers/greenery/eucalyptus.png"
            alt=""
            className="absolute left-[11%] top-[8%] h-[48%] w-[44%] -rotate-[22deg] object-contain"
            draggable={false}
          />
          <img
            src="/flowers/greenery/eucalyptus.png"
            alt=""
            className="absolute right-[10%] top-[10%] h-[46%] w-[42%] rotate-[24deg] scale-x-[-1] object-contain"
            draggable={false}
          />
          <img
            src="/flowers/fillers/babys-breath-white.png"
            alt=""
            className="absolute left-[22%] top-[4%] h-[42%] w-[52%] -rotate-[4deg] object-contain opacity-95"
            draggable={false}
          />
          <img
            src="/flowers/flowers/tulip-cream.png"
            alt=""
            className="absolute left-[16%] top-[18%] h-[40%] w-[36%] -rotate-[16deg] object-contain"
            draggable={false}
          />
          <img
            src="/flowers/flowers/rose-cream.png"
            alt=""
            className="absolute right-[15%] top-[17%] h-[39%] w-[37%] rotate-[14deg] object-contain"
            draggable={false}
          />
          <img
            src="/flowers/flowers/peony-dusty-rose.png"
            alt=""
            className="absolute left-[29%] top-[14%] h-[42%] w-[42%] rotate-[3deg] object-contain"
            draggable={false}
          />

          {/* Layer 3: Sage Watercolor Front Wrap Sleeve */}
          <img
            src="/wraps/sage-front.png"
            alt=""
            className="absolute inset-0 h-full w-full object-contain"
            draggable={false}
          />
        </div>
      </div>

      {/* 3. TOP-RIGHT: Tilted Cream Cotton Envelope with Handwritten Script & Classic Brass Fountain Pen */}
      <div
        className="absolute -right-6 top-8 transition-transform duration-300 ease-out xl:right-6 xl:top-10 2xl:right-12"
        style={shift(10)}
      >
        <div className="relative h-60 w-72 xl:h-64 xl:w-80">
          {/* Tilted Cream Cotton Envelope */}
          <div className="absolute right-4 top-2 w-60 rotate-[10deg] rounded-lg border border-[#D8C39E] bg-[#FAF7F0] p-5 shadow-[0_22px_40px_-18px_rgba(25,39,30,0.3)]">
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
            <div className="relative ml-auto flex h-9 w-8 items-center justify-center rounded-[2px] border border-dashed border-[#C4A468] bg-[#FCF9F2] text-[8px] font-serif text-[#7A5F2E]">
              POST
            </div>

            {/* Handwritten address script */}
            <div className="relative mt-4 space-y-1 pl-1">
              <p className="font-hand text-xl leading-none text-ink">
                For someone dear,
              </p>
              <p className="font-hand text-base leading-tight text-ink-muted">
                kept on cotton paper
              </p>
            </div>

            {/* Tiny antique gold seal dot */}
            <span className="relative mx-auto mt-3 block h-5 w-5 rounded-full border border-[#9E7F46] bg-[#C4A468] shadow-xs" />
          </div>

          {/* Classic Brass & Deep Forest Fountain Pen resting alongside envelope */}
          <svg
            viewBox="0 0 240 44"
            fill="none"
            className="absolute -bottom-1 right-6 h-12 w-60 -rotate-[19deg] drop-shadow-[0_10px_14px_rgba(25,39,30,0.28)]"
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
        className="absolute -bottom-4 -right-6 transition-transform duration-300 ease-out xl:bottom-4 xl:right-6 2xl:right-12"
        style={shift(-11)}
      >
        <div className="relative h-64 w-72 xl:h-72 xl:w-80">
          {/* Pressed eucalyptus botanical sprig tucked behind */}
          <img
            src="/flowers/greenery/eucalyptus.png"
            alt=""
            className="absolute -left-6 bottom-6 h-48 w-44 -rotate-[38deg] object-contain opacity-90 drop-shadow-[0_10px_14px_rgba(25,39,30,0.16)]"
            draggable={false}
          />

          {/* Back deckled photo */}
          <div className="absolute right-24 bottom-12 w-36 -rotate-[11deg] rounded-[3px] border border-[#D8C39E]/80 bg-[#FAF7F0] p-2 pb-5 shadow-[0_16px_30px_-14px_rgba(25,39,30,0.28)]">
            <div className="aspect-[4/4.3] w-full overflow-hidden rounded-[2px]">
              <img
                src={locketPhoto}
                alt=""
                className="h-full w-full object-cover sepia-[0.12]"
                draggable={false}
              />
            </div>
          </div>

          {/* Front deckled print */}
          <div className="absolute right-2 bottom-4 w-44 rotate-[6deg] rounded-[3px] border border-[#D8C39E] bg-[#FCF9F2] p-2.5 pb-6 shadow-[0_22px_38px_-16px_rgba(25,39,30,0.34)]">
            <div className="aspect-[4/4.1] w-full overflow-hidden rounded-[2px]">
              <img
                src={twilightPhoto}
                alt=""
                className="h-full w-full object-cover sepia-[0.08]"
                draggable={false}
              />
            </div>
            <p className="mt-1.5 text-center font-hand text-sm text-ink-muted">
              golden hour
            </p>
          </div>

          {/* Cream string-tied keepsake gift tag */}
          <div className="absolute bottom-2 left-8 -rotate-[16deg]">
            {/* Delicate linen twine loop */}
            <svg
              viewBox="0 0 70 46"
              fill="none"
              className="pointer-events-none -mb-3 ml-5 h-10 w-16"
            >
              <path
                d="M14 42C8 24 22 4 40 8C56 11 58 28 38 34C25 38 18 32 14 42Z"
                stroke="#B89F74"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>
            <div className="relative flex h-12 w-28 items-center justify-center rounded-md border border-[#D8C39E] bg-[#FAF7F0] px-3 shadow-[0_12px_22px_-10px_rgba(25,39,30,0.26)]">
              <span className="absolute left-2.5 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full border border-[#C4A468] bg-[#C5D1C6]" />
              <span className="ml-3 font-hand text-base text-ink">
                for you ♥
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
