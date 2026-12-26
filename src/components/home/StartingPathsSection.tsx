import { Link } from 'react-router-dom';
import {
  ArrowRight,
  FolderHeart,
  Layers,
} from 'lucide-react';
import { useSavedGiftsCount } from '../../hooks/useSavedGiftsCount';

const CRAFT_STEPS = [
  {
    number: '01',
    title: 'Pick what goes inside',
    detail: 'Choose letters, bouquets, photos, music, or fun surprises—for a friend, partner, or family.',
  },
  {
    number: '02',
    title: 'Personalise every page',
    detail: 'Write your own words, upload favorite photos, and see live updates as you craft.',
  },
  {
    number: '03',
    title: 'Wrap & send one link',
    detail: 'Pick a box, add an optional passcode, and share a 90-day private link they unwrap anywhere.',
  },
] as const;

export function StartingPathsSection() {
  const savedCount = useSavedGiftsCount();

  return (
    <section
      aria-labelledby="how-it-works-heading"
      data-testid="home-merged-guide-section"
      className="border-b border-[#B0BFB1]/80 bg-[#BCC9BD]/55 py-16 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p className="font-hand text-2xl font-medium text-ink">
              3 easy steps
            </p>
            <h2
              id="how-it-works-heading"
              className="mt-0.5 font-serif text-3xl font-semibold tracking-tight text-ink text-balance sm:text-4xl"
            >
              Three easy steps from idea to unwrap
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-ink/85 sm:text-base">
            Draft freely in your browser, preview every tap, and get a private link when ready.
          </p>
        </div>

        {/* Merged Scannable 3-Step Flow */}
        <ol
          data-testid="home-micro-guide"
          aria-label="Three easy steps to craft a keepsake"
          className="card-paper mt-10 grid grid-cols-1 divide-y divide-hairline/80 rounded-2xl border border-[#D8C39E]/80 shadow-[var(--shadow-card)] md:grid-cols-3 md:divide-x md:divide-y-0"
        >
          {CRAFT_STEPS.map((step) => (
            <li
              key={step.number}
              className="flex items-start gap-4 px-6 py-7 sm:px-8"
            >
              <span
                aria-hidden="true"
                className="pt-0.5 font-serif text-xl font-semibold leading-none text-gold-deep tabular-nums"
              >
                {step.number}.
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="font-serif text-xl font-semibold leading-snug text-ink">
                  {step.title}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                  {step.detail}
                </p>
              </div>
            </li>
          ))}
        </ol>

        {/* Compact Quick-Entry Bar */}
        <div
          data-testid="home-starting-paths"
          className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2"
        >
          <Link
            to="/create"
            data-testid="start-path-custom"
            className="card-paper group flex min-h-[64px] items-center justify-between gap-3 rounded-2xl border border-[#D8C39E]/80 px-5 py-3.5 transition-colors hover:border-teal/65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-soft text-teal">
                <Layers className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-base font-semibold text-ink group-hover:text-teal-dark sm:text-sm">
                  Build From Scratch
                </p>
                <p className="truncate text-sm text-ink-muted sm:text-xs">
                  Choose a plan &amp; pick your items
                </p>
              </div>
            </div>
            <ArrowRight
              className="h-4 w-4 shrink-0 text-ink-subtle transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-teal"
              aria-hidden="true"
            />
          </Link>

          <Link
            to="/dashboard"
            data-testid="start-path-dashboard"
            className="card-paper group flex min-h-[64px] items-center justify-between gap-3 rounded-2xl border border-[#D8C39E]/80 px-5 py-3.5 transition-colors hover:border-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gold-soft text-gold-deep">
                <FolderHeart className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-base font-semibold text-ink group-hover:text-teal-dark sm:text-sm">
                  My Gifts
                  {savedCount > 0 ? (
                    <span className="ml-1.5 text-sm font-medium text-ink-subtle tabular-nums sm:text-xs">
                      ({savedCount})
                    </span>
                  ) : null}
                </p>
                <p className="truncate text-sm text-ink-muted sm:text-xs">
                  Resume drafts &amp; sealed links
                </p>
              </div>
            </div>
            <ArrowRight
              className="h-4 w-4 shrink-0 text-ink-subtle transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-teal"
              aria-hidden="true"
            />
          </Link>
        </div>
      </div>
    </section>
  );
}
