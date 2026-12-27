import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import {
  ChevronDown,
  CreditCard,
  ExternalLink,
  HelpCircle,
  Mail,
  QrCode,
  Sparkles,
  X,
} from 'lucide-react';
import { SUPPORT_EMAIL } from '../../config/legal';
import { HELP_FAQS } from './tourConfig';
import { useOnboarding } from './OnboardingContext';

export function HelpTopBarButton({ className = '' }: { className?: string }) {
  const { excluded, openHelp } = useOnboarding();
  if (excluded) return null;

  return (
    <button
      type="button"
      onClick={openHelp}
      aria-label="Open help & guides"
      title="Help & guides"
      data-testid="topbar-help-btn"
      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#D8C39E] bg-[#FCF9F2] text-sm font-semibold text-[#233529] transition-colors hover:border-[#2B6F71] hover:bg-ivory hover:text-[#2B6F71] sm:h-10 sm:w-10 ${className}`}
    >
      <HelpCircle className="h-4 w-4 text-[#2B6F71]" aria-hidden="true" />
      <span className="sr-only">Help</span>
    </button>
  );
}

export function HelpButtonAndPanel() {
  const {
    excluded,
    helpOpen,
    closeHelp,
  } = useOnboarding();

  const [openFaqId, setOpenFaqId] = useState<string | null>(HELP_FAQS[0]?.id ?? null);

  useEffect(() => {
    if (!helpOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeHelp();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [helpOpen, closeHelp]);

  // Strictly suppressed on excluded routes (recipient /gift/*, /preview*, /login, ?payment=*)
  if (excluded) return null;

  return (
    <>
      {/* Slide-Over Botanical Linen Help Panel */}
      {helpOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            data-testid="help-panel-backdrop"
            className="fixed inset-0 z-[88] flex justify-end bg-[#19271E]/45 backdrop-blur-[2px]"
            onClick={closeHelp}
          >
            <aside
              role="dialog"
              aria-modal="true"
              aria-labelledby="help-panel-heading"
              data-testid="help-panel-drawer"
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-full max-w-md flex-col border-l border-[#D8C39E] bg-[#FAF7F0] text-ink shadow-2xl"
            >
              {/* Header */}
              <div className="flex items-center justify-between gap-3 border-b border-[#D8C39E]/75 bg-[#F4EFE4] px-5 py-4">
                <div>
                  <p className="font-hand text-xl font-medium text-[#2B6F71]">
                    Stationery Guide
                  </p>
                  <h2
                    id="help-panel-heading"
                    className="font-serif text-2xl font-semibold text-ink"
                  >
                    Help &amp; Guides
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={closeHelp}
                  aria-label="Close help drawer"
                  data-testid="help-panel-close-btn"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#D8C39E]/80 bg-ivory text-ink-muted transition-colors hover:bg-parchment hover:text-ink"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {/* Body */}
              <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
                {/* Quick Guides */}
                <section aria-label="Quick Guides" className="space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                    Quick Guides
                  </p>
                  <div className="rounded-2xl border border-[#D8C39E]/80 bg-ivory p-4 text-sm leading-relaxed text-ink-muted">
                    <p className="flex items-center gap-2 font-semibold text-ink">
                      <Sparkles className="h-4 w-4 text-[#2B6F71]" aria-hidden="true" />
                      <span>1. How to create</span>
                    </p>
                    <p className="mt-1">
                      Pick a tier and items in <Link to="/create" onClick={closeHelp} className="font-semibold text-[#2B6F71] underline">Create</Link>, write and customize directly in the Studio, preview the full unwrapping experience, then wrap and send.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#D8C39E]/80 bg-ivory p-4 text-sm leading-relaxed text-ink-muted">
                    <p className="flex items-center gap-2 font-semibold text-ink">
                      <CreditCard className="h-4 w-4 text-[#2B6F71]" aria-hidden="true" />
                      <span>2. Pricing &amp; Adorelet Premium</span>
                    </p>
                    <p className="mt-1">
                      Gifts are priced by how many items you include: ₹10 (1–2 gifts), ₹20 (3–4 gifts), or ₹25 (5+ gifts, unlimited). Checkout works with just your email via PayU—or unlock Adorelet Premium (₹150 for 30 gifts in 30 days) when signed in.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#D8C39E]/80 bg-ivory p-4 text-sm leading-relaxed text-ink-muted">
                    <p className="flex items-center gap-2 font-semibold text-ink">
                      <QrCode className="h-4 w-4 text-[#2B6F71]" aria-hidden="true" />
                      <span>3. Sharing &amp; QR Codes</span>
                    </p>
                    <p className="mt-1">
                      Once payment completes, your keepsake unlocks a 90-day private link plus customizable 900×900 Visual Photo QR and Heart QR downloads.
                    </p>
                  </div>
                </section>

                {/* FAQs */}
                <section aria-label="Frequently Asked Questions">
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                    Frequently Asked Questions
                  </p>
                  <div className="mt-2.5 divide-y divide-[#D8C39E]/70 overflow-hidden rounded-2xl border border-[#D8C39E]/80 bg-ivory">
                    {HELP_FAQS.map((faq) => {
                      const expanded = openFaqId === faq.id;
                      return (
                        <div key={faq.id}>
                          <button
                            type="button"
                            aria-expanded={expanded}
                            onClick={() =>
                              setOpenFaqId(expanded ? null : faq.id)
                            }
                            className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-sm font-semibold text-ink transition-colors hover:bg-parchment/50"
                          >
                            <span>{faq.question}</span>
                            <ChevronDown
                              className={`h-4 w-4 shrink-0 text-ink-muted transition-transform ${
                                expanded ? 'rotate-180' : ''
                              }`}
                              aria-hidden="true"
                            />
                          </button>
                          {expanded && (
                            <p className="px-4 pb-3.5 text-sm leading-relaxed text-ink-muted">
                              {faq.answer}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Contact Support */}
                <section
                  aria-label="Contact Support"
                  className="rounded-2xl border border-[#C5D1C6] bg-[#EEF4EF] p-4"
                >
                  <p className="text-xs font-semibold text-[#233529]">
                    Still need a hand?
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#233529]/85">
                    Reach us anytime at{' '}
                    <a
                      href={`mailto:${SUPPORT_EMAIL}`}
                      className="font-semibold underline"
                    >
                      {SUPPORT_EMAIL}
                    </a>{' '}
                    or open our Support center.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Link
                      to="/contact"
                      onClick={closeHelp}
                      data-testid="help-support-link"
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[#233529] px-3.5 py-1.5 text-xs font-semibold text-[#FAF7F0] transition-colors hover:bg-[#19271E]"
                    >
                      <span>Open Contact &amp; Support</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </Link>
                    <Link
                      to="/dashboard#recover-gift"
                      onClick={closeHelp}
                      data-testid="help-recover-link"
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#D8C39E] bg-ivory px-3.5 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-[#2B6F71] hover:bg-parchment"
                    >
                      <span>Recover Gift Link</span>
                    </Link>
                    <a
                      href={`mailto:${SUPPORT_EMAIL}`}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#D8C39E] bg-ivory px-3.5 py-1.5 text-xs font-semibold text-ink transition-colors hover:bg-parchment"
                    >
                      <Mail className="h-3.5 w-3.5 text-[#2B6F71]" aria-hidden="true" />
                      <span>Email Support</span>
                    </a>
                  </div>
                  <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[#233529]/75">
                    <Link to="/terms" onClick={closeHelp} className="underline hover:text-[#233529]">
                      Terms
                    </Link>
                    <span aria-hidden="true">&middot;</span>
                    <Link to="/privacy" onClick={closeHelp} className="underline hover:text-[#233529]">
                      Privacy
                    </Link>
                    <span aria-hidden="true">&middot;</span>
                    <Link to="/refunds" onClick={closeHelp} className="underline hover:text-[#233529]">
                      Refunds
                    </Link>
                  </p>
                </section>
              </div>
            </aside>
          </div>,
          document.body
        )}
    </>
  );
}
