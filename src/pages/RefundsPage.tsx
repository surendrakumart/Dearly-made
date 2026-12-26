import { Link } from 'react-router-dom';
import { ArrowLeft, Mail } from 'lucide-react';
import {
  COPYRIGHT_YEAR,
  EFFECTIVE_DATE,
  SITE_NAME,
  SUPPORT_EMAIL,
  SUPPORT_RESPONSE_WINDOW,
} from '../config/legal';
import { WaxSealOrnament } from '../components/BrandMark';

export function RefundsPage() {
  return (
    <div
      data-testid="refunds-page"
      className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8"
    >
      <div className="mb-5">
        <Link
          to="/"
          data-testid="refunds-back-home"
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#D8C39E]/85 bg-[#FAF7F0]/95 px-4 py-1.5 text-xs font-semibold text-ink shadow-2xs transition-colors hover:border-[#233529] hover:bg-[#FCF9F2] whitespace-nowrap sm:text-sm"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to {SITE_NAME}</span>
        </Link>
      </div>

      <article className="relative overflow-hidden rounded-[26px] border border-[#D8C39E] bg-[#FAF7F0] px-6 py-9 shadow-[var(--shadow-card)] sm:px-11 sm:py-12">
        {/* Inset antique-gold hairline border */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-3 rounded-[18px] border border-[#D8C39E]/55"
        />

        <div className="relative z-10">
          <header className="border-b border-[#D8C39E]/75 pb-7 text-center">
            <div className="mb-3 flex justify-center">
              <WaxSealOrnament tone="gold" size="sm" />
            </div>
            <p className="text-xs font-medium tracking-wide text-ink-muted">
              &copy; {COPYRIGHT_YEAR} {SITE_NAME} &middot; Effective {EFFECTIVE_DATE}
            </p>
            <h1 className="mt-2 font-serif text-4xl font-semibold tracking-tight text-[#233329] sm:text-5xl">
              Refund &amp; Cancellation Policy
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-ink-muted">
              Transparent cancellation and refund guidelines for digital keepsakes published on {SITE_NAME} via PayU Hosted Checkout.
            </p>
          </header>

          <div className="mt-8 space-y-8 text-[15px] leading-relaxed text-[#233329]/90">
            <section aria-labelledby="refunds-digital-delivery">
              <h2
                id="refunds-digital-delivery"
                className="font-serif text-2xl font-semibold text-[#233329]"
              >
                1. Immediate Digital Delivery &amp; No Post-Publication Cancellations
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
                {SITE_NAME} provides personalized digital keepsakes that are finalized, sealed as read-only, and provisioned as live private share links immediately upon server-side payment verification.
              </p>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink-muted">
                <li>
                  <strong className="font-semibold text-[#233329]">No change-of-mind refunds after publication or pass activation:</strong>{' '}
                  Once payment succeeds and your keepsake link is published (or your Adorelet Premium 30-day pass is activated), the service has been delivered in full. Orders cannot be cancelled or refunded for change of mind, recipient non-opening, unused Premium gift credits after 30 days, or creator typos after sealing.
                </li>
                <li>
                  <strong className="font-semibold text-[#233329]">Preview thoroughly before paying:</strong>{' '}
                  Every keepsake can be drafted locally and tested end-to-end with &ldquo;Play Unwrap&rdquo; and &ldquo;Preview&rdquo; at zero cost before starting PayU checkout. Signed-in verified accounts also receive their first keepsake (up to 5 features) free (₹0).
                </li>
              </ul>
            </section>

            <hr className="border-t border-[#D8C39E]/65" />

            <section aria-labelledby="refunds-failed-duplicate">
              <h2
                id="refunds-failed-duplicate"
                className="font-serif text-2xl font-semibold text-[#233329]"
              >
                2. Failed, Cancelled &amp; Duplicate Debits
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
                We protect every transaction with server-side PayU SHA-512 hash verification and replay checks. If anything goes wrong during payment:
              </p>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink-muted">
                <li>
                  <strong className="font-semibold text-[#233329]">Cancelled or incomplete checkout:</strong>{' '}
                  If you cancel PayU checkout before completing payment, no order is fulfilled and your draft remains saved in your browser and{' '}
                  <Link
                    to="/dashboard"
                    className="font-semibold text-[#233329] underline decoration-[#D8C39E] underline-offset-4 hover:text-teal-dark"
                  >
                    My Gifts
                  </Link>
                  .
                </li>
                <li>
                  <strong className="font-semibold text-[#233329]">Debited without gift publication:</strong>{' '}
                  If money is debited from your UPI app, card, or bank account but your keepsake stays in draft status (for example, due to a network drop during callback), PayU and your bank normally auto-reverse uncaptured funds within{' '}
                  <strong className="font-semibold text-[#233329]">5&ndash;7 business days</strong>.
                </li>
                <li>
                  <strong className="font-semibold text-[#233329]">Duplicate charges or unreversed debits:</strong>{' '}
                  If an erroneous or duplicate charge is confirmed for the same keepsake and was not automatically reversed, we will issue a full refund back to your original payment source per PayU and issuing bank settlement timelines (typically{' '}
                  <strong className="font-semibold text-[#233329]">5&ndash;7 business days</strong>).
                </li>
              </ul>
            </section>

            <hr className="border-t border-[#D8C39E]/65" />

            <section aria-labelledby="refunds-how-to-request">
              <h2
                id="refunds-how-to-request"
                className="font-serif text-2xl font-semibold text-[#233329]"
              >
                3. How to Request a Payment Review or Refund
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
                Please reach out via our{' '}
                <Link
                  to="/contact"
                  className="font-semibold text-[#233329] underline decoration-[#D8C39E] underline-offset-4 hover:text-teal-dark"
                >
                  Contact &amp; Support page
                </Link>{' '}
                or email{' '}
                <a
                  href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
                    `[${SITE_NAME}] Payment / Refund Review`
                  )}`}
                  className="font-semibold text-[#233329] underline decoration-[#D8C39E] underline-offset-4 hover:text-teal-dark"
                >
                  {SUPPORT_EMAIL}
                </a>{' '}
                and include:
              </p>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink-muted">
                <li>Your account email address used in {SITE_NAME}</li>
                <li>
                  Your <strong className="font-semibold text-[#233329]">Gift ID / slug</strong> (if shown) and your{' '}
                  <strong className="font-semibold text-[#233329]">PayU Transaction ID (<code className="rounded bg-[#EFEAE0] px-1 py-0.5 font-mono text-xs text-[#233329]">txnid</code>)</strong> or Payment ID (<code className="rounded bg-[#EFEAE0] px-1 py-0.5 font-mono text-xs text-[#233329]">mihpayid</code>)
                </li>
                <li>The approximate date, INR amount (₹10, ₹15, ₹20, or ₹150 for Adorelet Premium), and screenshot or UPI reference if applicable</li>
              </ul>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D8C39E]/80 bg-[#FCF9F2] p-4 sm:p-5">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#D8C39E] bg-[#FAF7F0] text-[#233329]">
                    <Mail className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-[#233329]">
                      Payment &amp; Refund Support
                    </p>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      Typical response: {SUPPORT_RESPONSE_WINDOW}
                    </p>
                  </div>
                </div>
                <Link
                  to="/contact"
                  data-testid="refunds-contact-cta"
                  className="inline-flex min-h-[40px] items-center justify-center rounded-full bg-[#233529] px-4 py-2 text-xs font-semibold text-[#FAF7F0] transition-colors hover:bg-[#19271E] whitespace-nowrap"
                >
                  Contact Support
                </Link>
              </div>
            </section>

            <hr className="border-t border-[#D8C39E]/65" />

            <section aria-labelledby="refunds-lifecycle-notes">
              <h2
                id="refunds-lifecycle-notes"
                className="font-serif text-2xl font-semibold text-[#233329]"
              >
                4. Gift Deletion, 90-Day Expiry &amp; Free Trial Notes
              </h2>
              <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink-muted">
                <li>
                  Published keepsakes remain live for{' '}
                  <strong className="font-semibold text-[#233329]">90 days</strong> from finalisation. Deleting a published keepsake early from My Gifts disables its link immediately and does not create refund eligibility or reset the one-time free first-gift trial.
                </li>
                <li>
                  For full usage rules and privacy disclosures, please also read our{' '}
                  <Link
                    to="/terms"
                    className="font-semibold text-[#233329] underline decoration-[#D8C39E] underline-offset-4 hover:text-teal-dark"
                  >
                    Terms of Service
                  </Link>{' '}
                  and{' '}
                  <Link
                    to="/privacy"
                    className="font-semibold text-[#233329] underline decoration-[#D8C39E] underline-offset-4 hover:text-teal-dark"
                  >
                    Privacy Policy
                  </Link>
                  .
                </li>
              </ul>
            </section>
          </div>
        </div>
      </article>
    </div>
  );
}
