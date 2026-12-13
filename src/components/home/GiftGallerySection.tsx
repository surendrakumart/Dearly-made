import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Lock, Play } from 'lucide-react';
import {
  GIFT_TEMPLATES,
  filterTemplates,
  type ActiveCategoryId,
} from '../../utils/templates';
import {
  COMING_NEXT_STRIP,
  OCCASION_FILTERS,
  toNullableOccasion,
  type OccasionFilterValue,
} from '../../utils/craftTable';
import { getDemoRouteForTemplate } from '../../utils/demoGifts';
import { TemplateArt } from './TemplateArt';
import { WaxSealOrnament } from '../BrandMark';

const CATEGORY_ACCENT: Record<
  ActiveCategoryId,
  {
    washiClass: string;
    sealTone: 'rose' | 'teal' | 'gold';
    createBtn: string;
    categoryLabel: string;
  }
> = {
  letters: {
    washiClass: 'washi-rose',
    sealTone: 'rose',
    createBtn: 'bg-crimson text-ivory hover:bg-crimson-deep',
    categoryLabel: 'Letters',
  },
  flowers: {
    washiClass: 'washi-sage',
    sealTone: 'teal',
    createBtn: 'bg-botanical-teal text-ivory hover:bg-botanical-teal-dark',
    categoryLabel: 'Flowers',
  },
  'all-in-one': {
    washiClass: 'washi-gold',
    sealTone: 'gold',
    createBtn: 'bg-teal text-ivory hover:bg-teal-dark',
    categoryLabel: 'All-in-One',
  },
};

export function GiftGallerySection() {
  const [selectedFilter, setSelectedFilter] = useState<OccasionFilterValue>('All');

  const filteredTemplates = filterTemplates(
    GIFT_TEMPLATES,
    toNullableOccasion(selectedFilter)
  );

  return (
    <section
      id="templates"
      aria-labelledby="templates-shelf-heading"
      className="relative scroll-mt-20 py-14 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Compact, Airy Shelf Heading */}
        <div className="mx-auto max-w-2xl text-center">
          <p className="font-hand text-2xl font-medium text-rose-deep">
            Ready to personalise
          </p>
          <h2
            id="templates-shelf-heading"
            className="mt-1 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl"
          >
            Templates Shelf
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-ink-muted sm:text-base">
            Pick an occasion to filter our handcrafted stationery keepsakes, or jump straight into the studio.
          </p>
        </div>

        {/* 1-Tap Occasion Filter Pills */}
        <div
          role="group"
          aria-label="Filter templates by occasion"
          className="mt-7 flex flex-wrap items-center justify-center gap-2"
        >
          {OCCASION_FILTERS.map((occasion) => {
            const isSelected = selectedFilter === occasion;
            return (
              <button
                key={occasion}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSelectedFilter(occasion)}
                className={`min-h-[42px] rounded-full border px-4 py-2 text-xs font-semibold transition-all duration-150 whitespace-nowrap shrink-0 sm:min-h-[44px] sm:px-4.5 sm:text-sm ${
                  isSelected
                    ? 'border-teal bg-teal text-ivory shadow-xs'
                    : 'border-hairline bg-ivory text-ink hover:border-gold/80 hover:bg-gold-soft/45'
                }`}
              >
                {occasion}
              </button>
            );
          })}
        </div>

        {/* Active Templates Grid (Warm Stationery Cards with Washi-Tape & Wax-Seal Touches) */}
        <div
          className="mt-9 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
          data-testid="template-cards-region"
        >
          {filteredTemplates.map((template, index) => {
            const accent = CATEGORY_ACCENT[template.categoryId];
            const showWashi = index % 2 === 0;

            return (
              <article
                key={template.id}
                data-testid={`template-card-${template.id}`}
                className="card-paper relative flex flex-col justify-between rounded-2xl border border-hairline p-4 shadow-[var(--shadow-card)] transition-transform duration-200 hover:-translate-y-0.5 sm:p-5"
              >
                {/* Alternating subtle washi-tape corner strip or tiny wax-seal detail */}
                {showWashi ? (
                  <span
                    aria-hidden="true"
                    className={`washi-strip pointer-events-none absolute -top-2 right-6 h-4 w-16 rotate-3 ${accent.washiClass}`}
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-2.5 right-5"
                  >
                    <WaxSealOrnament tone={accent.sealTone} size="sm" />
                  </div>
                )}

                <div>
                  <TemplateArt templateId={template.id} />

                  <div className="mt-4 flex flex-wrap items-center gap-1.5 text-xs font-medium text-ink-subtle">
                    <span>{accent.categoryLabel}</span>
                    <span aria-hidden="true">&middot;</span>
                    <span>{template.subtitle}</span>
                  </div>

                  <h3 className="mt-1.5 font-serif text-2xl font-semibold text-ink">
                    {template.title}
                  </h3>

                  <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                    {template.description}
                  </p>
                </div>

                <div className="mt-5 flex items-center gap-2.5 border-t border-hairline/75 pt-4">
                  <Link
                    to={getDemoRouteForTemplate(template.id)}
                    data-testid={`template-try-demo-${template.id}`}
                    aria-label={`Try Live Demo for ${template.title}`}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full border border-hairline bg-ivory px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:border-gold/80 hover:bg-parchment whitespace-nowrap"
                  >
                    <Play className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Try Live Demo</span>
                  </Link>
                  <Link
                    to={`/create?template=${template.id}`}
                    aria-label={`Create This — ${template.title}`}
                    className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${accent.createBtn}`}
                  >
                    <span>Create This</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>

        {/* Compact Coming Next Strip */}
        <div
          aria-label="Coming next categories"
          className="mt-10 rounded-2xl border border-dashed border-hairline bg-ivory/65 px-4 py-3.5 sm:px-6"
        >
          <div className="flex flex-col items-start justify-between gap-3 md:flex-row md:items-center">
            <div className="flex items-center gap-2 text-xs font-semibold text-ink-subtle whitespace-nowrap shrink-0">
              <Lock className="h-3.5 w-3.5 text-gold-deep" aria-hidden="true" />
              <span>Coming Next</span>
            </div>

            <div className="grid w-full grid-cols-2 gap-2.5 sm:grid-cols-4 md:w-auto md:flex md:flex-wrap md:items-center md:gap-3">
              {COMING_NEXT_STRIP.map((item) => (
                <div
                  key={item.id}
                  aria-disabled="true"
                  className="pointer-events-none select-none flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-hairline/90 bg-parchment/75 px-3.5 py-2 text-xs font-medium text-ink-muted opacity-80 whitespace-nowrap"
                >
                  <span>{item.label}</span>
                  <span aria-hidden="true">{item.emoji}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
