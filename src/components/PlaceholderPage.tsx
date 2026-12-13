import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { WaxSealOrnament } from './BrandMark';

interface PlaceholderPageProps {
  handwrittenLabel: string;
  title: string;
  description: string;
  metaText?: string;
  sealTone?: 'rose' | 'gold' | 'teal';
  extraActions?: ReactNode;
}

/**
 * Shared vintage stationery card layout for upcoming routes (/create, /dashboard, /gift/:id).
 */
export function PlaceholderPage({
  handwrittenLabel,
  title,
  description,
  metaText,
  sealTone = 'rose',
  extraActions,
}: PlaceholderPageProps) {
  return (
    <section className="mx-auto flex max-w-4xl flex-col items-center justify-center px-4 py-14 sm:px-6 sm:py-24 lg:px-8">
      <div className="card-paper relative w-full max-w-2xl overflow-hidden rounded-3xl border border-hairline px-6 py-12 text-center shadow-[var(--shadow-card)] sm:px-12 sm:py-16">
        {/* Subtle gold ribbon hairline across top */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-gold/25 via-rose/65 to-gold/25"
          aria-hidden="true"
        />

        <div className="mx-auto flex items-center justify-center gap-3">
          <span className="h-px w-10 bg-gold/50" aria-hidden="true" />
          <WaxSealOrnament tone={sealTone} size="md" />
          <span className="h-px w-10 bg-gold/50" aria-hidden="true" />
        </div>

        <p className="mt-5 font-hand text-2xl font-medium text-rose-deep">
          {handwrittenLabel}
        </p>

        <h1 className="mt-2 font-serif text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
          {title}
        </h1>

        {metaText && (
          <p className="mt-3 text-xs font-medium tracking-wide text-ink-subtle">
            {metaText}
          </p>
        )}

        <p className="mx-auto mt-5 max-w-lg text-base leading-relaxed text-ink-muted sm:text-lg">
          {description}
        </p>

        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            to="/"
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-hairline bg-ivory px-6 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-gold/70 hover:bg-parchment whitespace-nowrap"
          >
            <ArrowLeft className="h-4 w-4 text-teal" aria-hidden="true" />
            <span>Back to Home</span>
          </Link>
          {extraActions}
        </div>
      </div>
    </section>
  );
}
