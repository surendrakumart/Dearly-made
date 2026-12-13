import type { MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowDown, ArrowRight, Play } from 'lucide-react';
import {
  CRAFT_TABLE_OBJECTS,
  getCraftObjectById,
  type CraftTableObject,
  type WashiTone,
} from '../../utils/craftTable';
import { getDemoRouteForCraftObject } from '../../utils/demoGifts';
import { CraftTableIllustration } from './CraftTableIllustrations';
import { WaxSealOrnament } from '../BrandMark';

const WASHI_CLASS_BY_TONE: Record<WashiTone, string> = {
  rose: 'washi-rose',
  sage: 'washi-sage',
  gold: 'washi-gold',
  teal: 'washi-teal',
};

interface TapedCraftCardProps {
  item: CraftTableObject;
  prefersReducedMotion: boolean;
  className?: string;
}

function TapedCraftCard({
  item,
  prefersReducedMotion,
  className = '',
}: TapedCraftCardProps) {
  const demoRoute = getDemoRouteForCraftObject(item.id);
  const isComingSoon = item.status === 'coming-soon';

  return (
    <motion.article
      data-testid={`craft-object-${item.id}`}
      whileHover={
        prefersReducedMotion
          ? undefined
          : { y: -5, rotate: 0, scale: 1.02 }
      }
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className={`scrapbook-card-shadow relative flex flex-col items-center rounded-2xl border px-3 pb-3.5 pt-5 text-center transition-colors sm:px-4 sm:pb-4 sm:pt-6 ${
        isComingSoon
          ? 'border-dashed border-hairline/95 bg-ivory/82'
          : 'card-paper border-hairline'
      } ${item.mobileTiltClass} ${item.desktopTiltClass} ${className}`}
    >
      {/* Translucent pastel washi tape strip pinning object to the craft desk */}
      <span
        aria-hidden="true"
        className={`washi-strip pointer-events-none absolute -top-2.5 left-1/2 h-5 w-16 -translate-x-1/2 -rotate-2 sm:w-20 ${
          WASHI_CLASS_BY_TONE[item.washiTone]
        }`}
      />

      <div className={`w-full flex justify-center ${isComingSoon ? 'opacity-82' : ''}`}>
        <CraftTableIllustration id={item.id} />
      </div>

      <h2 className="mt-2 font-serif text-lg font-semibold leading-tight text-ink sm:text-xl">
        {item.title}
      </h2>

      <p className="mt-0.5 text-[11px] leading-snug text-ink-muted sm:text-xs">
        {item.caption}
      </p>

      {/* Action / Status tags */}
      <div className="mt-3 flex w-full flex-wrap items-center justify-center gap-1.5">
        {isComingSoon ? (
          <span className="inline-flex items-center font-hand text-base font-medium text-ink-subtle sm:text-lg">
            Coming Soon
          </span>
        ) : (
          <>
            <Link
              to={demoRoute}
              data-testid={`craft-try-demo-${item.id}`}
              aria-label={`Try Demo for ${item.title}`}
              className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-full border border-hairline bg-ivory px-3 py-1.5 text-[11px] font-semibold text-ink transition-colors hover:border-gold/80 hover:bg-parchment whitespace-nowrap shrink-0 sm:text-xs"
            >
              <Play className="h-3 w-3 text-rose-deep" aria-hidden="true" />
              <span>Try Demo</span>
            </Link>

            {item.createHref && (
              <Link
                to={item.createHref}
                aria-label={`${item.primaryTagLabel ?? 'Make One'} — ${item.title}`}
                className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-full bg-teal px-3 py-1.5 text-[11px] font-semibold text-ivory transition-colors hover:bg-teal-dark whitespace-nowrap shrink-0 sm:text-xs"
              >
                <span>{item.primaryTagLabel ?? 'Make One'}</span>
              </Link>
            )}
          </>
        )}
      </div>
    </motion.article>
  );
}

export function ScrapbookCraftTableHero() {
  const prefersReducedMotion = Boolean(useReducedMotion());

  const letters = getCraftObjectById('letters');
  const bouquets = getCraftObjectById('bouquets');
  const surprises = getCraftObjectById('surprises');
  const polaroids = getCraftObjectById('polaroids');
  const soundtrack = getCraftObjectById('soundtrack');
  const doodles = getCraftObjectById('doodles');

  const handleExploreTemplates = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    const section = document.getElementById('templates');
    if (section) {
      section.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    }
  };

  return (
    <section
      aria-labelledby="craft-table-heading"
      className="craft-desk-dots relative overflow-x-clip border-b border-hairline/90 pb-14 pt-8 sm:pb-20 sm:pt-12 lg:pb-24 lg:pt-14"
    >
      {/* Delicate torn-paper corner scraps pinned to the desk */}
      <svg
        aria-hidden="true"
        viewBox="0 0 180 140"
        fill="none"
        className="pointer-events-none absolute -left-3 -top-2 h-24 w-32 opacity-80 sm:h-32 sm:w-44"
      >
        <path
          d="M0 0H168L154 14L162 28L138 40L144 54L114 68L118 82L84 96L76 112L38 122L0 136V0Z"
          fill="#FAF7F0"
          stroke="#D8C39E"
          strokeWidth="1.2"
        />
        <rect
          x="74"
          y="36"
          width="54"
          height="13"
          rx="2"
          transform="rotate(-24 74 36)"
          fill="#C4A468"
          fillOpacity="0.34"
        />
      </svg>

      <svg
        aria-hidden="true"
        viewBox="0 0 180 140"
        fill="none"
        className="pointer-events-none absolute -bottom-2 -right-3 h-24 w-32 opacity-80 sm:h-32 sm:w-44"
      >
        <path
          d="M180 140H14L28 124L20 110L48 96L42 82L74 68L68 54L104 42L116 26L150 16L180 4V140Z"
          fill="#F5F0E6"
          stroke="#D8C39E"
          strokeWidth="1.2"
        />
        <rect
          x="62"
          y="88"
          width="54"
          height="13"
          rx="2"
          transform="rotate(-28 62 88)"
          fill="#C4A468"
          fillOpacity="0.3"
        />
      </svg>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Desktop Organic Craft-Desk Composition (lg+) */}
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-6">
          {/* Left Craft Desk Wing (Desktop only) */}
          <div className="hidden lg:col-span-3 lg:flex lg:flex-col lg:gap-7 lg:pt-3">
            <TapedCraftCard
              item={letters}
              prefersReducedMotion={prefersReducedMotion}
            />
            <TapedCraftCard
              item={polaroids}
              prefersReducedMotion={prefersReducedMotion}
              className="lg:translate-x-3"
            />
          </div>

          {/* Centerpiece + Bottom Flanking Desk Row */}
          <div className="lg:col-span-6 lg:flex lg:flex-col lg:items-center">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="relative mx-auto max-w-xl px-2 pt-2 text-center sm:pt-4 lg:pt-8"
            >
              {/* Tiny antique gold wax seal desk pin */}
              <div className="mx-auto mb-4 flex items-center justify-center gap-3">
                <span className="h-px w-10 bg-[#233329]/30" aria-hidden="true" />
                <WaxSealOrnament tone="gold" size="sm" />
                <span className="h-px w-10 bg-[#233329]/30" aria-hidden="true" />
              </div>

              <h1
                id="craft-table-heading"
                className="font-serif text-[clamp(2.55rem,5vw,4.25rem)] font-semibold leading-[1.04] tracking-tight text-ink text-balance"
              >
                <span>Made with love.</span>
                <span className="mt-1 block font-hand text-[clamp(2.65rem,5.2vw,4.35rem)] font-semibold leading-[1.02] text-rose-deep">
                  Made for you.
                </span>
              </h1>

              {/* Editorial keepsake subtitle */}
              <p
                data-testid="hero-editorial-subtitle"
                className="mx-auto mt-5 max-w-lg text-sm leading-relaxed text-[#233329]/85 sm:text-base"
              >
                Craft a tactile digital keepsake&mdash;seal a letter, wrap a watercolor bouquet, arrange framed Polaroids, and send a private link they unwrap by hand.
              </p>

              {/* Two clean pill CTAs */}
              <div className="mt-7 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
                <Link
                  to="/create"
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-teal px-7 py-3 text-sm font-semibold text-ivory shadow-sm transition-all duration-200 hover:bg-teal-dark active:scale-[0.98] whitespace-nowrap shrink-0"
                >
                  <span>Start Crafting</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>

                <a
                  href="#templates"
                  onClick={handleExploreTemplates}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-[#D8C39E] bg-[#FCF9F2] px-7 py-3 text-sm font-semibold text-ink shadow-xs transition-all duration-200 hover:border-teal/65 hover:bg-ivory active:scale-[0.98] whitespace-nowrap shrink-0"
                >
                  <span>Explore Templates</span>
                  <ArrowDown className="h-4 w-4 text-gold-deep" aria-hidden="true" />
                </a>
              </div>
            </motion.div>

            {/* Desktop Bottom-Center Desk Objects */}
            <div className="mt-11 hidden w-full grid-cols-2 gap-5 lg:grid">
              <TapedCraftCard
                item={surprises}
                prefersReducedMotion={prefersReducedMotion}
              />
              <TapedCraftCard
                item={soundtrack}
                prefersReducedMotion={prefersReducedMotion}
              />
            </div>
          </div>

          {/* Right Craft Desk Wing (Desktop only) */}
          <div className="hidden lg:col-span-3 lg:flex lg:flex-col lg:gap-7 lg:pt-3">
            <TapedCraftCard
              item={bouquets}
              prefersReducedMotion={prefersReducedMotion}
            />
            <TapedCraftCard
              item={doodles}
              prefersReducedMotion={prefersReducedMotion}
              className="lg:-translate-x-3"
            />
          </div>
        </div>

        {/* Mobile & Tablet Clean 2-Column Tactile Scrapbook Grid (< lg) */}
        <div
          data-testid="mobile-craft-grid"
          className="mt-10 grid grid-cols-2 gap-4 sm:gap-5 lg:hidden"
        >
          {CRAFT_TABLE_OBJECTS.map((item) => (
            <TapedCraftCard
              key={item.id}
              item={item}
              prefersReducedMotion={prefersReducedMotion}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
