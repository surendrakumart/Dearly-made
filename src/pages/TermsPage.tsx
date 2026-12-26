import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { COPYRIGHT_YEAR, LAST_UPDATED, SITE_NAME } from '../config/legal';
import { WaxSealOrnament } from '../components/BrandMark';

export function TermsPage() {
  return (
    <div
      data-testid="terms-page"
      className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8"
    >
      <div className="mb-5">
        <Link
          to="/"
          data-testid="terms-back-home"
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
              &copy; {COPYRIGHT_YEAR} {SITE_NAME} &middot; Effective {LAST_UPDATED}
            </p>
            <h1 className="mt-2 font-serif text-4xl font-semibold tracking-tight text-[#233329] sm:text-5xl">
              Terms of Service
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-ink-muted">
              By creating, publishing, or paying for a digital keepsake on {SITE_NAME}, you agree to these clear terms covering free trials, INR pricing, finalisation locks, 90-day expiry, refunds, and acceptable use.
            </p>
          </header>

          <div className="mt-8 space-y-8 text-[15px] leading-relaxed text-[#233329]/90">
            <section aria-labelledby="terms-pricing">
              <h2
                id="terms-pricing"
                className="font-serif text-2xl font-semibold text-[#233329]"
              >
                1. Free 1st Gift Trial &amp; Per-Gift INR Pricing
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
                Browsing templates and drafting keepsakes inside Studio is free and local-first. Paid keepsakes can be published without an account via guest checkout (your gift link and receipt are emailed to the address you provide at PayU checkout), or by signing in to claim your free 1st gift or use Adorelet Premium. Pricing applies in Indian Rupees (INR):
              </p>
              <div className="mt-3.5 overflow-hidden rounded-2xl border border-[#D8C39E]/85 bg-ivory text-xs">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-hairline bg-[#F5F0E6] text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                      <th className="px-4 py-2.5">Keepsake Tier / Pass</th>
                      <th className="px-4 py-2.5 text-right">One-Time Fee (INR)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline/75 text-ink">
                    <tr>
                      <td className="px-4 py-2.5 font-medium">
                        1st Published Gift (Verified Accounts &middot; up to 5 features)
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold text-teal-dark">
                        Free
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5">1 Feature (e.g., Letter only)</td>
                      <td className="px-4 py-2.5 text-right font-semibold tabular-nums">
                        ₹10
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5">2&ndash;3 Features</td>
                      <td className="px-4 py-2.5 text-right font-semibold tabular-nums">
                        ₹15
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5">4&ndash;5 Features (Maximum 5 per keepsake)</td>
                      <td className="px-4 py-2.5 text-right font-semibold tabular-nums">
                        ₹20
                      </td>
                    </tr>
                    <tr className="bg-[#FAF5EB]">
                      <td className="px-4 py-2.5 font-medium">
                        Adorelet Premium Pass (Signed-In Accounts &middot; 30 gifts over 30 days)
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold tabular-nums text-[#233329]">
                        ₹150
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink-muted">
                <li>
                  <strong className="font-semibold text-[#233329]">Guest checkout vs. verified accounts:</strong>{' '}
                  You may pay for and publish individual keepsakes without logging in by providing a valid delivery email address before PayU checkout. Your free first gift and Adorelet Premium passes require signing in with a verified email address (6-digit Email OTP or Google authentication).
                </li>
                <li>
                  <strong className="font-semibold text-[#233329]">One free trial per verified account:</strong>{' '}
                  Your first published keepsake on a verified non-anonymous account is free (₹0, including up to all 5 features). Once claimed, the free trial remains used for your account even if you later delete that first keepsake.
                </li>
                <li>
                  <strong className="font-semibold text-[#233329]">Adorelet Premium 30-day pass:</strong>{' '}
                  A one-time ₹150 PayU payment grants signed-in accounts up to 30 published keepsakes (1&ndash;5 features each) valid for 30 days from activation. Unused gift credits expire when the 30-day window ends and do not roll over.
                </li>
                <li>
                  <strong className="font-semibold text-[#233329]">Server-side payment verification:</strong>{' '}
                  All paid keepsakes and Premium passes are priced server-side and verified cryptographically via PayU SHA-512 hash checks and server-to-server PayU verification before publishing or activation. Receipts are available anytime in{' '}
                  <Link
                    to="/dashboard"
                    className="font-semibold text-[#233329] underline decoration-[#D8C39E] underline-offset-4 hover:text-teal-dark"
                  >
                    My Gifts
                  </Link>
                  .
                </li>
              </ul>
            </section>

            <hr className="border-t border-[#D8C39E]/65" />

            <section aria-labelledby="terms-finalisation">
              <h2
                id="terms-finalisation"
                className="font-serif text-2xl font-semibold text-[#233329]"
              >
                2. Irreversible Finalisation, No-Editing Rule &amp; 90-Day Expiry
              </h2>
              <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink-muted">
                <li>
                  <strong className="font-semibold text-[#233329]">Permanent read-only seal:</strong>{' '}
                  Once you finalise and publish a keepsake, it is permanently locked as read-only so your recipient always experiences the exact gift you crafted. Published keepsakes cannot be edited after finalisation.
                </li>
                <li>
                  <strong className="font-semibold text-[#233329]">Duplicating for changes:</strong>{' '}
                  If you notice a typo or want to create a new variation, you may duplicate any finalised keepsake into a fresh editable draft from{' '}
                  <Link
                    to="/dashboard"
                    className="font-semibold text-[#233329] underline decoration-[#D8C39E] underline-offset-4 hover:text-teal-dark"
                  >
                    My Gifts
                  </Link>
                  . Publishing that new keepsake generates a new link and is priced as a separate gift.
                </li>
                <li>
                  <strong className="font-semibold text-[#233329]">90-day active lifetime:</strong>{' '}
                  Every published keepsake link and its uploaded media remain active for{' '}
                  <strong className="font-semibold text-[#233329]">90 days</strong> from finalisation. After 90 days, the link automatically expires and displays an Expired Keepsake page.
                </li>
                <li>
                  <strong className="font-semibold text-[#233329]">Creator deletion:</strong>{' '}
                  You may delete your own drafts or published keepsakes at any time from My Gifts. Deleting a published keepsake immediately disables its link and does not restore a used free trial or trigger a refund.
                </li>
              </ul>
            </section>

            <hr className="border-t border-[#D8C39E]/65" />

            <section aria-labelledby="terms-refunds">
              <h2
                id="terms-refunds"
                className="font-serif text-2xl font-semibold text-[#233329]"
              >
                3. Cancellation &amp; Refund Policy
              </h2>
              <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink-muted">
                <li>
                  <strong className="font-semibold text-[#233329]">Non-refundable once finalised or activated:</strong>{' '}
                  Because keepsakes and Adorelet Premium passes are digital products provisioned immediately upon verification, payments are{' '}
                  <strong className="font-semibold text-[#233329]">non-refundable and non-cancellable</strong> once a keepsake is finalised or an Adorelet Premium pass is activated. Please test your gift using &ldquo;Play Unwrap&rdquo; and &ldquo;Preview&rdquo; before completing checkout.
                </li>
                <li>
                  <strong className="font-semibold text-[#233329]">Failed, unverified, or duplicate payments:</strong>{' '}
                  If money is debited from your UPI/bank account or card but your keepsake fails to finalise, or if an accidental duplicate charge occurs for the same gift, PayU and your issuing bank typically auto-reverse uncaptured funds within 5&ndash;7 business days. If an erroneous captured charge is not automatically reversed, contact us via{' '}
                  <Link
                    to="/contact"
                    className="font-semibold text-[#233329] underline decoration-[#D8C39E] underline-offset-4 hover:text-teal-dark"
                  >
                    Contact &amp; Support
                  </Link>{' '}
                  with your Gift ID or PayU <code className="rounded bg-[#EFEAE0] px-1 py-0.5 font-mono text-xs text-[#233329]">txnid</code> / Payment ID and we will verify and issue a full refund to the original payment method within 5&ndash;7 business days. See full details in our{' '}
                  <Link
                    to="/refunds"
                    className="font-semibold text-[#233329] underline decoration-[#D8C39E] underline-offset-4 hover:text-teal-dark"
                  >
                    Refund &amp; Cancellation Policy
                  </Link>
                  .
                </li>
              </ul>
            </section>

            <hr className="border-t border-[#D8C39E]/65" />

            <section aria-labelledby="terms-ownership">
              <h2
                id="terms-ownership"
                className="font-serif text-2xl font-semibold text-[#233329]"
              >
                4. Your Content, Prohibited Use &amp; Third-Party Embeds
              </h2>
              <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink-muted">
                <li>
                  <strong className="font-semibold text-[#233329]">Ownership &amp; permissions:</strong>{' '}
                  You retain ownership of all letters, sketches, voice notes, and photos you upload, and confirm you have permission to share them privately with your recipient.
                </li>
                <li>
                  <strong className="font-semibold text-[#233329]">Prohibited content:</strong>{' '}
                  You may not use {SITE_NAME} to create or distribute unlawful, harassing, defamatory, sexually explicit, hateful, infringing, or malicious content. Reported keepsakes that violate these terms may be removed immediately without refund.
                </li>
                <li>
                  <strong className="font-semibold text-[#233329]">Third-party embed limitations:</strong>{' '}
                  Optional Spotify and YouTube embeds rely on external platforms outside {SITE_NAME}&rsquo;s control. Track availability, regional licensing restrictions, autoplay limits, or third-party outages are governed by Spotify and YouTube&rsquo;s terms and do not constitute a service defect.
                </li>
              </ul>
            </section>

            <hr className="border-t border-[#D8C39E]/65" />

            <section aria-labelledby="terms-liability">
              <h2
                id="terms-liability"
                className="font-serif text-2xl font-semibold text-[#233329]"
              >
                5. Best-Effort Hosting &amp; Limitation of Liability
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
                {SITE_NAME} is provided on a best-effort &ldquo;as is&rdquo; basis. Please keep personal backups of cherished photos and letters. To the fullest extent permitted by applicable law, {SITE_NAME}&rsquo;s aggregate liability for any claim arising out of a paid keepsake is limited to the amount you paid for that keepsake.
              </p>
            </section>

            <hr className="border-t border-[#D8C39E]/65" />

            <section aria-labelledby="terms-contact">
              <h2
                id="terms-contact"
                className="font-serif text-2xl font-semibold text-[#233329]"
              >
                6. Questions, Refunds &amp; Privacy
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
                Review our{' '}
                <Link
                  to="/privacy"
                  className="font-semibold text-[#233329] underline decoration-[#D8C39E] underline-offset-4 hover:text-teal-dark"
                >
                  Privacy Policy
                </Link>
                ,{' '}
                <Link
                  to="/refunds"
                  className="font-semibold text-[#233329] underline decoration-[#D8C39E] underline-offset-4 hover:text-teal-dark"
                >
                  Refund &amp; Cancellation Policy
                </Link>
                , or reach our team anytime through{' '}
                <Link
                  to="/contact"
                  className="font-semibold text-[#233329] underline decoration-[#D8C39E] underline-offset-4 hover:text-teal-dark"
                >
                  Contact &amp; Support
                </Link>{' '}
                for billing help, refund requests, or abuse reports.
              </p>
            </section>
          </div>
        </div>
      </article>
    </div>
  );
}
