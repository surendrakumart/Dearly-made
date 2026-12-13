import { Link } from 'react-router-dom';
import { ArrowRight, Gift, LockKeyhole, PenTool, QrCode } from 'lucide-react';
import { CRAFT_POSTCARD_STEPS, type PostcardStep } from '../../utils/craftTable';
import { WaxSealOrnament } from '../BrandMark';

const POSTCARD_ICONS: Record<PostcardStep['title'], typeof Gift> = {
  'Pick What’s Inside': Gift,
  'Craft Live': PenTool,
  'Wrap & Lock': LockKeyhole,
  'Share Link or QR': QrCode,
};

export function HowItWorksSection() {
  return (
    <>
      {/* 4-Step Vintage Postcard Strip */}
      <section
        aria-labelledby="how-it-works-heading"
        className="border-t border-[#B0BFB1]/80 bg-[#BCC9BD]/65 py-14 sm:py-20"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="font-hand text-2xl font-medium text-ink">
              Four quiet steps at the desk
            </p>
            <h2
              id="how-it-works-heading"
              className="mt-1 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl"
            >
              How it works
            </h2>
          </div>

          <ol className="relative mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {CRAFT_POSTCARD_STEPS.map((step, index) => {
              const Icon = POSTCARD_ICONS[step.title];
              return (
                <li
                  key={step.number}
                  className="card-paper relative flex flex-col justify-between rounded-2xl border border-[#D8C39E]/75 p-5 shadow-[var(--shadow-card)]"
                >
                  {/* Vintage postcard top hairline & postage stamp corner */}
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-teal-soft text-teal">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>

                      <div
                        aria-hidden="true"
                        className="flex flex-col items-center justify-center rounded-md border border-dashed border-gold/75 bg-gold-soft/70 px-2 py-1 text-[10px] font-semibold tracking-wider text-gold-deep tabular-nums"
                      >
                        <span>{step.number}</span>
                        <span className="text-[8px] font-medium opacity-80">
                          {step.stampLabel}
                        </span>
                      </div>
                    </div>

                    <h3 className="mt-4 font-serif text-xl font-semibold text-ink sm:text-[1.35rem]">
                      {step.title}
                    </h3>

                    <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                      {step.description}
                    </p>
                  </div>

                  {/* Subtle vintage postcard divider lines */}
                  <div
                    aria-hidden="true"
                    className="mt-4 flex items-center justify-between border-t border-dashed border-hairline/90 pt-2.5 text-[11px] font-hand text-ink-subtle"
                  >
                    <span>Postcard {step.number}</span>
                    {index < CRAFT_POSTCARD_STEPS.length - 1 ? (
                      <ArrowRight className="h-3.5 w-3.5 text-gold-deep/75" />
                    ) : (
                      <span className="text-rose-deep">Sealed ♥</span>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* Final Craft Desk Call-to-Action */}
      <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        <div className="card-paper relative overflow-hidden rounded-3xl border border-hairline px-6 py-11 text-center shadow-[var(--shadow-card)] sm:px-12 sm:py-14">
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-gold/30 via-rose/70 to-teal/45"
            aria-hidden="true"
          />

          <div className="mx-auto flex items-center justify-center gap-3">
            <span className="h-px w-10 bg-gold/55" aria-hidden="true" />
            <WaxSealOrnament tone="rose" size="md" />
            <span className="h-px w-10 bg-gold/55" aria-hidden="true" />
          </div>

          <p className="mt-4 font-hand text-2xl font-medium text-rose-deep">
            Made with love. Made for you.
          </p>

          <h2 className="mx-auto mt-1.5 max-w-lg font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Your stationery desk is ready
          </h2>

          <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-ink-muted sm:text-base">
            Fold a handwritten note, pick your wrapping reveal, and save automatically as you craft.
          </p>

          <div className="mt-7 flex justify-center">
            <Link
              to="/create"
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-teal px-8 py-3.5 text-sm font-semibold text-ivory shadow-sm transition-all duration-200 hover:bg-teal-dark active:scale-[0.98] whitespace-nowrap"
            >
              <span>Open the Craft Desk</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
