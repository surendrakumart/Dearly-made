import { Link } from 'react-router-dom';
import {
  ArrowRight,
  FolderHeart,
  Layers,
  Play,
} from 'lucide-react';
import { useSavedGiftsCount } from '../../hooks/useSavedGiftsCount';

const CRAFT_STEPS = [
  {
    number: '01',
    title: 'Choose contents & style',
    detail: 'Pick what goes inside, choose an unwrapping vessel, and set the mood.',
  },
  {
    number: '02',
    title: 'Craft live on your desk',
    detail: 'Personalise each page directly on the canvas with instant local autosave.',
  },
  {
    number: '03',
    title: 'Seal & send one link',
    detail: 'Publish a 90-day private link or custom QR code they unwrap on any screen.',
  },
] as const;

export function StartingPathsSection() {
  const savedCount = useSavedGiftsCount();

  return (
    <section
      aria-labelledby="how-it-works-heading"
      data-testid="home-merged-guide-section"
      className="border-b border-[#B0BFB1]/80 bg-[#BCC9BD]/55 py-12 sm:py-16"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p className="font-hand text-2xl font-medium text-ink">
              How it works
            </p>
            <h2
              id="how-it-works-heading"
              className="mt-0.5 font-serif text-3xl font-semibold tracking-tight text-ink text-balance sm:text-4xl"
            >
              Three quiet steps from desk to unwrap
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-ink/85">
            Draft freely in your browser, preview the full unwrapping sequence, and seal when ready.
          </p>
        </div>

        {/* Merged Scannable 3-Step Flow */}
        <ol
          data-testid="home-micro-guide"
          aria-label="Three steps to craft a keepsake"
          className="card-paper mt-7 grid grid-cols-1 divide-y divide-hairline/80 rounded-2xl border border-[#D8C39E]/80 shadow-[var(--shadow-card)] md:grid-cols-3 md:divide-x md:divide-y-0"
        >
          {CRAFT_STEPS.map((step) => (
            <li
              key={step.number}
              className="flex items-start gap-3.5 px-5 py-5 sm:px-6"
            >
              <span
                aria-hidden="true"
                className="font-serif text-xl font-semibold leading-none text-gold-deep tabular-nums pt-0.5"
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

        {/* Compact Quick-Entry Bar (Replaces redundant 4-card section) */}
        <div
          data-testid="home-starting-paths"
          className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3"
        >
          <Link
            to="/create"
            data-testid="start-path-custom"
            className="card-paper group flex min-h-[58px] items-center justify-between gap-3 rounded-2xl border border-[#D8C39E]/80 px-4 py-3 transition-colors hover:border-teal/65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-soft text-teal">
                <Layers className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink group-hover:text-teal-dark">
                  Build From Scratch
                </p>
                <p className="truncate text-xs text-ink-muted">
                  Open the custom gift picker
                </p>
              </div>
            </div>
            <ArrowRight
              className="h-4 w-4 shrink-0 text-ink-subtle transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-teal"
              aria-hidden="true"
            />
          </Link>

          <Link
            to="/gift/demo-sunday-letter"
            data-testid="start-path-demo"
            className="card-paper group flex min-h-[58px] items-center justify-between gap-3 rounded-2xl border border-[#D8C39E]/80 px-4 py-3 transition-colors hover:border-teal/65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-soft text-rose-deep">
                <Play className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink group-hover:text-teal-dark">
                  Unwrap a Sample
                </p>
                <p className="truncate text-xs text-ink-muted">
                  Experience the recipient view live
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
            className="card-paper group flex min-h-[58px] items-center justify-between gap-3 rounded-2xl border border-[#D8C39E]/80 px-4 py-3 transition-colors hover:border-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gold-soft text-gold-deep">
                <FolderHeart className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink group-hover:text-teal-dark">
                  My Gifts
                  {savedCount > 0 ? (
                    <span className="ml-1.5 text-xs font-medium text-ink-subtle tabular-nums">
                      ({savedCount})
                    </span>
                  ) : null}
                </p>
                <p className="truncate text-xs text-ink-muted">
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
