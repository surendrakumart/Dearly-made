import { Link } from 'react-router-dom';
import { ArrowRight, Home } from 'lucide-react';
import { WaxSealOrnament } from '../components/BrandMark';

interface NotFoundPageProps {
  missingSlug?: string;
  secondaryHref?: string;
  secondaryLabel?: string;
}

/**
 * Custom Botanical 404 Stationery Card shown for any unknown route or missing gift slug.
 */
export function NotFoundPage({
  missingSlug,
  secondaryHref = '/',
  secondaryLabel = 'Return Home',
}: NotFoundPageProps) {
  return (
    <div
      data-testid="not-found-page"
      className="mx-auto flex min-h-[72vh] max-w-2xl items-center justify-center px-4 py-14 sm:px-6"
    >
      <section className="relative w-full overflow-hidden rounded-[26px] border border-[#D8C39E] bg-[#FAF7F0] px-7 py-12 text-center shadow-[var(--shadow-card)] sm:px-12 sm:py-14">
        {/* Inset antique-gold hairline border */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-3 rounded-[18px] border border-[#D8C39E]/60"
        />

        <div className="relative z-10 flex flex-col items-center">
          <WaxSealOrnament tone="gold" size="md" />

          <p className="mt-4 font-hand text-2xl font-medium text-gold-deep">
            Envelope unsealed or moved
          </p>

          <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[#233329] sm:text-4xl">
            This keepsake couldn&rsquo;t be found
          </h1>

          <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-muted">
            The link may have been mistyped, removed by its creator, or never sealed. You can craft a brand-new keepsake in just a few moments.
          </p>

          {missingSlug && (
            <p className="mt-2 text-xs text-ink-subtle">
              Link checked: <span className="font-mono">{missingSlug}</span>
            </p>
          )}

          <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <Link
              to="/create"
              data-testid="not-found-create-btn"
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-[#233529] px-7 py-2.5 text-sm font-semibold text-[#FAF7F0] shadow-xs transition-colors hover:bg-[#19271E] whitespace-nowrap"
            >
              <span>Create a Keepsake</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>

            <Link
              to={secondaryHref}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-[#D8C39E] bg-[#FCF9F2] px-6 py-2.5 text-sm font-semibold text-[#233329] transition-colors hover:border-[#233529] hover:bg-[#E5EDE6] whitespace-nowrap"
            >
              <Home className="h-4 w-4 text-ink-muted" aria-hidden="true" />
              <span>{secondaryLabel}</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
