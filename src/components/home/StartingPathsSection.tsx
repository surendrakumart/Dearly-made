import type { MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import {
  ArrowDown,
  ArrowRight,
  FolderHeart,
  Layers,
  LayoutGrid,
  Play,
} from 'lucide-react';
import { useSavedGiftsCount } from '../../hooks/useSavedGiftsCount';

const MICRO_GUIDE_STEPS = [
  {
    number: '1',
    title: 'Choose a Vessel',
    detail: 'Wax seal, keepsake box, 3D book, or tear mailer',
  },
  {
    number: '2',
    title: 'Mix & Match Chapters',
    detail: 'Letter, watercolor bouquet, Polaroids & doodles',
  },
  {
    number: '3',
    title: 'Send a Private Link',
    detail: 'Unwrapped by hand on any phone or desktop',
  },
] as const;

export function StartingPathsSection() {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const savedCount = useSavedGiftsCount();

  const handleScrollToTemplates = (event: MouseEvent<HTMLAnchorElement>) => {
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
      aria-labelledby="starting-paths-heading"
      className="border-b border-[#B0BFB1]/80 bg-[#BCC9BD]/55 py-12 sm:py-16"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Compact Tactile 3-Step Micro-Guide Strip */}
        <ol
          data-testid="home-micro-guide"
          aria-label="Three simple steps to craft a keepsake"
          className="card-paper grid grid-cols-1 divide-y divide-hairline/80 rounded-2xl border border-[#D8C39E]/80 shadow-[var(--shadow-card)] md:grid-cols-3 md:divide-x md:divide-y-0"
        >
          {MICRO_GUIDE_STEPS.map((step, index) => (
            <li
              key={step.number}
              className="relative flex items-start gap-3.5 px-5 py-4 sm:px-6 sm:py-5"
            >
              <span
                aria-hidden="true"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#D8C39E] bg-teal-soft font-serif text-base font-semibold text-teal tabular-nums"
              >
                {step.number}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-serif text-lg font-semibold leading-snug text-ink">
                    {step.title}
                  </p>
                  {index < MICRO_GUIDE_STEPS.length - 1 && (
                    <ArrowRight
                      aria-hidden="true"
                      className="hidden h-4 w-4 shrink-0 text-gold-deep/70 md:block"
                    />
                  )}
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
                  {step.detail}
                </p>
              </div>
            </li>
          ))}
        </ol>

        {/* Section Intro for the 4 Starting Paths */}
        <div className="mt-11 flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p className="font-hand text-2xl font-medium text-ink">
              Pick your starting point
            </p>
            <h2
              id="starting-paths-heading"
              className="mt-0.5 font-serif text-3xl font-semibold tracking-tight text-ink text-balance sm:text-4xl"
            >
              Four ways to begin at the craft desk
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-ink/85">
            Build from scratch, customize a handcrafted template, revisit your saved gifts, or unwrap a live demo first.
          </p>
        </div>

        {/* 4 Distinct Tactile Starting Path Cards */}
        <div
          data-testid="home-starting-paths"
          className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {/* 1. Create & Mix-and-Match (Custom Studio) */}
          <Link
            to="/create"
            data-testid="start-path-custom"
            className="card-paper group relative flex flex-col justify-between rounded-2xl border border-[#D8C39E]/80 p-5 shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-0.5 hover:border-teal/65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal"
          >
            <span
              aria-hidden="true"
              className="washi-strip washi-teal pointer-events-none absolute -top-2 right-6 h-4 w-14 rotate-2"
            />
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-teal-soft text-teal">
                  <Layers className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="text-xs font-medium text-ink-subtle tabular-nums">
                  01 &middot; Custom Studio
                </span>
              </div>

              <h3 className="mt-4 font-serif text-xl font-semibold leading-snug text-ink group-hover:text-teal-dark">
                Create &amp; Mix-and-Match
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                Combine a sealed letter, framed Polaroids, wrapped bouquet, doodles, and flip notes in any vessel.
              </p>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-hairline/75 pt-3.5 text-xs font-semibold text-teal-dark">
              <span className="whitespace-nowrap">Open Custom Studio</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </div>
          </Link>

          {/* 2. Start From a Template */}
          <a
            href="#templates"
            onClick={handleScrollToTemplates}
            data-testid="start-path-templates"
            className="card-paper group relative flex flex-col justify-between rounded-2xl border border-[#D8C39E]/80 p-5 shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-0.5 hover:border-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal"
          >
            <span
              aria-hidden="true"
              className="washi-strip washi-rose pointer-events-none absolute -top-2 right-6 h-4 w-14 -rotate-2"
            />
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-rose-soft text-rose-deep">
                  <LayoutGrid className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="text-xs font-medium text-ink-subtle tabular-nums">
                  02 &middot; Curated Gallery
                </span>
              </div>

              <h3 className="mt-4 font-serif text-xl font-semibold leading-snug text-ink group-hover:text-rose-deep">
                Start From a Template
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                Pick a ready-made theme—Wax-Sealed Letter, Keepsake Box, Midnight Starlight, or Memory Scrapbook.
              </p>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-hairline/75 pt-3.5 text-xs font-semibold text-rose-deep">
              <span className="whitespace-nowrap">Browse Templates</span>
              <ArrowDown
                className="h-4 w-4 transition-transform duration-150 group-hover:translate-y-0.5"
                aria-hidden="true"
              />
            </div>
          </a>

          {/* 3. My Gifts Dashboard */}
          <Link
            to="/dashboard"
            data-testid="start-path-dashboard"
            className="card-paper group relative flex flex-col justify-between rounded-2xl border border-[#D8C39E]/80 p-5 shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-0.5 hover:border-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal"
          >
            <span
              aria-hidden="true"
              className="washi-strip washi-gold pointer-events-none absolute -top-2 right-6 h-4 w-14 rotate-2"
            />
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gold-soft text-gold-deep">
                  <FolderHeart className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="text-xs font-medium text-ink-subtle tabular-nums">
                  03 &middot;{' '}
                  {savedCount > 0
                    ? `${savedCount} saved`
                    : 'Saved Keepsakes'}
                </span>
              </div>

              <h3 className="mt-4 font-serif text-xl font-semibold leading-snug text-ink group-hover:text-teal-dark">
                My Gifts Dashboard
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                Reopen saved drafts, preview recipient unwraps, and copy private links to every gift you&rsquo;ve crafted.
              </p>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-hairline/75 pt-3.5 text-xs font-semibold text-ink group-hover:text-teal-dark">
              <span className="whitespace-nowrap">Open My Gifts</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </div>
          </Link>

          {/* 4. Experience an Unwrap (Live Demo) */}
          <Link
            to="/gift/demo-sunday-letter"
            data-testid="start-path-demo"
            className="card-paper group relative flex flex-col justify-between rounded-2xl border border-[#D8C39E]/80 p-5 shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-0.5 hover:border-teal/65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal"
          >
            <span
              aria-hidden="true"
              className="washi-strip washi-sage pointer-events-none absolute -top-2 right-6 h-4 w-14 -rotate-2"
            />
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-teal-soft text-teal">
                  <Play className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="text-xs font-medium text-ink-subtle tabular-nums">
                  04 &middot; Live Demo
                </span>
              </div>

              <h3 className="mt-4 font-serif text-xl font-semibold leading-snug text-ink group-hover:text-teal-dark">
                Experience an Unwrap
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                Feel a finished keepsake box opening, wrapped watercolor bouquet reveal, and wax-sealed letter firsthand.
              </p>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-hairline/75 pt-3.5 text-xs font-semibold text-teal-dark">
              <span className="whitespace-nowrap">Unwrap Sample Gift</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </div>
          </Link>
        </div>
      </div>
    </section>
  );
}
