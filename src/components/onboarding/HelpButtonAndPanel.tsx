import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import {
  ChevronDown,
  Compass,
  CreditCard,
  ExternalLink,
  HelpCircle,
  LayoutDashboard,
  Mail,
  QrCode,
  Sparkles,
  X,
} from 'lucide-react';
import { SUPPORT_EMAIL } from '../../config/legal';
import { HELP_FAQS } from './tourConfig';
import { useOnboarding } from './OnboardingContext';

export function HelpButtonAndPanel() {
  const { pathname } = useLocation();
  const {
    excluded,
    welcomeOpen,
    activeTour,
    helpOpen,
    openHelp,
    closeHelp,
    startTour,
    openWelcomeModal,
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

  const isStudioRoute = pathname === '/create';
  const hideFloatingTrigger = welcomeOpen || Boolean(activeTour) || helpOpen;

  return (
    <>
      {/* Persistent Floating ? Help Button (positioned above bottom Studio/Picker docks on mobile) */}
      {!hideFloatingTrigger && (
        <button
          type="button"
          onClick={openHelp}
          aria-label="Open help & guided tours"
          data-testid="floating-help-btn"
          className={`fixed z-40 inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#D8C39E] bg-[#FAF7F0]/95 px-3.5 py-2 text-xs font-semibold text-[#233529] shadow-lg backdrop-blur-xs transition-all hover:border-[#2B6F71] hover:bg-ivory ${
            isStudioRoute
              ? 'bottom-[calc(86px+env(safe-area-inset-bottom))] right-3 sm:bottom-5 sm:right-5'
              : 'bottom-[calc(1.25rem+env(safe-area-inset-bottom))] right-4 sm:bottom-6 sm:right-6'
          }`}
        >
          <HelpCircle className="h-4 w-4 text-[#2B6F71]" aria-hidden="true" />
          <span>Help</span>
        </button>
      )}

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
                    Help &amp; Quick Tours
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
                {/* Replay Tours */}
                <section aria-label="Interactive Tours">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                    Interactive Walkthroughs
                  </p>
                  <div className="mt-2.5 grid grid-cols-1 gap-2.5">
                    <button
                      type="button"
                      onClick={() => startTour('studio')}
                      data-testid="help-replay-studio-tour"
                      className="flex items-center justify-between gap-3 rounded-2xl border border-[#D8C39E] bg-ivory px-4 py-3 text-left transition-colors hover:border-[#2B6F71] hover:bg-teal-soft/30"
                    >
                      <div className="flex items-center gap-3">
                        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EEF4EF] text-[#2B6F71]">
                          <Compass className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-ink">
                            Replay Studio Tour
                          </p>
                          <p className="text-xs text-ink-muted">
                            7-step guide from gift picker to sealing &amp; QR codes
                          </p>
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => startTour('dashboard')}
                      data-testid="help-replay-dashboard-tour"
                      className="flex items-center justify-between gap-3 rounded-2xl border border-[#D8C39E] bg-ivory px-4 py-3 text-left transition-colors hover:border-[#2B6F71] hover:bg-teal-soft/30"
                    >
                      <div className="flex items-center gap-3">
                        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F2ECDF] text-[#233529]">
                          <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-ink">
                            Replay Dashboard Tour
                          </p>
                          <p className="text-xs text-ink-muted">
                            Drafts, 90-day expiry tracking, analytics &amp; receipts
                          </p>
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={openWelcomeModal}
                      data-testid="help-show-welcome-btn"
                      className="flex items-center gap-2 self-start rounded-full border border-[#D8C39E] bg-[#F5F0E6] px-3.5 py-1.5 text-xs font-semibold text-ink transition-colors hover:bg-ivory"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[#2B6F71]" aria-hidden="true" />
                      <span>Show Welcome Overview</span>
                    </button>
                  </div>
                </section>

                {/* Quick Guides */}
                <section aria-label="Quick Guides" className="space-y-2.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                    Quick Guides
                  </p>
                  <div className="rounded-2xl border border-[#D8C39E]/80 bg-ivory p-4 text-xs leading-relaxed text-ink-muted">
                    <p className="flex items-center gap-2 font-semibold text-ink">
                      <Sparkles className="h-3.5 w-3.5 text-[#2B6F71]" aria-hidden="true" />
                      <span>1. How to create</span>
                    </p>
                    <p className="mt-1">
                      Pick your contents in <Link to="/create" onClick={closeHelp} className="font-semibold text-[#2B6F71] underline">Create</Link>, write and customize directly in the Studio, preview the full unwrapping ritual, then tune wrapping paper, music, and passcode in Wrap &amp; Style.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#D8C39E]/80 bg-ivory p-4 text-xs leading-relaxed text-ink-muted">
                    <p className="flex items-center gap-2 font-semibold text-ink">
                      <CreditCard className="h-3.5 w-3.5 text-[#2B6F71]" aria-hidden="true" />
                      <span>2. Payments &amp; Free 1st Gift</span>
                    </p>
                    <p className="mt-1">
                      Email-verified accounts receive 1 free keepsake (all 5 features, ₹0). Paid gifts (₹10 / ₹15 / ₹20) can also be published without logging in—or unlock Adorelet Premium (₹150 for 30 gifts over 30 days) once signed in.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#D8C39E]/80 bg-ivory p-4 text-xs leading-relaxed text-ink-muted">
                    <p className="flex items-center gap-2 font-semibold text-ink">
                      <QrCode className="h-3.5 w-3.5 text-[#2B6F71]" aria-hidden="true" />
                      <span>3. Sharing &amp; QR Codes</span>
                    </p>
                    <p className="mt-1">
                      Once sealed, every keepsake receives a 90-day private link plus customizable 900×900 Visual Photo QR &amp; Heart QR downloads from Wrap Step 3 or My Gifts.
                    </p>
                  </div>
                </section>

                {/* FAQs */}
                <section aria-label="Frequently Asked Questions">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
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
                            className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-xs font-semibold text-ink transition-colors hover:bg-parchment/50"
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
                            <p className="px-4 pb-3.5 text-xs leading-relaxed text-ink-muted">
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
