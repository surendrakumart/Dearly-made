import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, Check, Copy, Eye, Mail } from 'lucide-react';
import { LAST_UPDATED, SITE_NAME, SUPPORT_EMAIL } from '../config/legal';
import { WaxSealOrnament } from '../components/BrandMark';

export function PrivacyPage() {
  const { hash } = useLocation();
  const [emailRevealed, setEmailRevealed] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (hash === '#contact') {
      const target = document.getElementById('contact');
      target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [hash]);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setEmailRevealed(true);
    }
  };

  return (
    <div
      data-testid="privacy-page"
      className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8"
    >
      <div className="mb-5">
        <Link
          to="/"
          data-testid="privacy-back-home"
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
              {SITE_NAME} &middot; Effective {LAST_UPDATED}
            </p>
            <h1 className="mt-2 font-serif text-4xl font-semibold tracking-tight text-[#233329] sm:text-5xl">
              Privacy Policy
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-ink-muted">
              Your letters, sketches, voice notes, and photographs are deeply personal. This policy explains what {SITE_NAME} collects, which trusted infrastructure partners process it, how long keepsakes remain active, and how you can delete your data at any time.
            </p>
          </header>

          <div className="mt-8 space-y-8 text-[15px] leading-relaxed text-[#233329]/90">
            <section aria-labelledby="privacy-collect">
              <h2
                id="privacy-collect"
                className="font-serif text-2xl font-semibold text-[#233329]"
              >
                1. Information We Collect
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
                We collect only the information needed to let you craft, publish, pay for, and share keepsakes:
              </p>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink-muted">
                <li>
                  <strong className="font-semibold text-[#233329]">Account &amp; guest checkout data:</strong>{' '}
                  Your email address when you sign in via 6-digit Email OTP or Google, or the email address you enter during guest PayU checkout so we can send your published gift link and receipt, plus your free-gift trial status (<code className="rounded bg-[#EFEAE0] px-1 py-0.5 font-mono text-xs text-[#233329]">free_gift_used</code>) and Adorelet Premium pass balance.
                </li>
                <li>
                  <strong className="font-semibold text-[#233329]">Keepsake content &amp; media:</strong>{' '}
                  Letters, &ldquo;Open When&rdquo; notes, recipient/sender names, bouquet choices, 3D Memory Universe captions, handwritten sketches, voice notes, and photographs you attach to a gift.
                </li>
                <li>
                  <strong className="font-semibold text-[#233329]">Payment records:</strong>{' '}
                  For paid keepsakes and Adorelet Premium passes, we store transaction metadata (amount in INR, feature count, Transaction ID, PayU Payment ID, payment mode, timestamp, and status) so we can verify purchases and provide receipts in{' '}
                  <Link
                    to="/dashboard"
                    className="font-semibold text-[#233329] underline decoration-[#D8C39E] underline-offset-4 hover:text-teal-dark"
                  >
                    My Gifts
                  </Link>
                  . We never see or store your UPI PIN, bank login, or full card number.
                </li>
                <li>
                  <strong className="font-semibold text-[#233329]">Browser storage &amp; session cookies:</strong>{' '}
                  Local storage is used strictly for local-first draft autosaving and crash recovery before you publish. Session storage prevents duplicate gift view counts within a single recipient visit.
                </li>
              </ul>
            </section>

            <hr className="border-t border-[#D8C39E]/65" />

            <section aria-labelledby="privacy-partners">
              <h2
                id="privacy-partners"
                className="font-serif text-2xl font-semibold text-[#233329]"
              >
                2. Infrastructure &amp; Third-Party Processors
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
                {SITE_NAME} partners with established service providers strictly to run the service:
              </p>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-ink-muted">
                <li>
                  <strong className="font-semibold text-[#233329]">Supabase (PostgreSQL &amp; Auth):</strong>{' '}
                  Stores user accounts, Row-Level Security (RLS) ownership rules, keepsake text/configuration, view counts, payment receipts, and abuse reports.
                </li>
                <li>
                  <strong className="font-semibold text-[#233329]">Cloudinary:</strong>{' '}
                  Stores and delivers uploaded keepsake photos, sketches, and audio clips only once you choose to publish. We track Cloudinary asset IDs so deleted or expired keepsakes can be cleaned up cleanly.
                </li>
                <li>
                  <strong className="font-semibold text-[#233329]">Brevo (when enabled):</strong>{' '}
                  Delivers transactional 6-digit Email OTP login codes, essential account security alerts, and paid keepsake confirmation receipts.
                </li>
                <li>
                  <strong className="font-semibold text-[#233329]">PayU:</strong>{' '}
                  Processes one-time INR payments (UPI, cards, netbanking, and wallets) through PayU Hosted Checkout under PCI-DSS security standards. PayU receives your transaction reference, keepsake or pass summary, amount, email address, and optional buyer name or phone number solely to process payment and handle bank or UPI refunds. {SITE_NAME} never stores your UPI PIN, bank credentials, or full card details.
                </li>
                <li>
                  <strong className="font-semibold text-[#233329]">Sentry &amp; Vercel Analytics (when enabled):</strong>{' '}
                  Captures sanitized crash diagnostics and aggregate page-view metrics to keep the studio reliable. Personal email addresses, tokens, PayU hashes, and sensitive checkout query parameters are scrubbed before telemetry leaves your browser or server.
                </li>
              </ul>
              <p className="mt-3 text-sm leading-relaxed text-[#233329]/90">
                We never sell your personal information, never display third-party ads inside keepsakes, and never use your private letters or photos to train AI models.
              </p>
            </section>

            <hr className="border-t border-[#D8C39E]/65" />

            <section aria-labelledby="privacy-embeds">
              <h2
                id="privacy-embeds"
                className="font-serif text-2xl font-semibold text-[#233329]"
              >
                3. Spotify &amp; YouTube Embeds
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
                If a creator includes a Spotify track or YouTube video inside a keepsake, opening or playing that chapter loads an official embed player directly from{' '}
                <strong className="font-semibold text-[#233329]">Spotify</strong> or{' '}
                <strong className="font-semibold text-[#233329]">Google / YouTube</strong>. Those third-party players may set their own cookies, read playback state, or collect IP/device data according to Spotify&rsquo;s and Google&rsquo;s respective privacy policies. If you prefer not to trigger third-party media embeds, you can choose built-in ambient instrumental audio or a silent keepsake in Studio.
              </p>
            </section>

            <hr className="border-t border-[#D8C39E]/65" />

            <section aria-labelledby="privacy-retention">
              <h2
                id="privacy-retention"
                className="font-serif text-2xl font-semibold text-[#233329]"
              >
                4. 90-Day Gift &amp; Media Retention and Private Links
              </h2>
              <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink-muted">
                <li>
                  <strong className="font-semibold text-[#233329]">90-day active window:</strong>{' '}
                  Published keepsakes and their attached Cloudinary photos/audio remain active for{' '}
                  <strong className="font-semibold text-[#233329]">90 days</strong> from finalisation. Once a gift expires, its public link stops rendering gift content and displays an Expired Keepsake notice, and expired media is eligible for scheduled permanent removal.
                </li>
                <li>
                  <strong className="font-semibold text-[#233329]">Unlisted private URLs without exposing sender details:</strong>{' '}
                  Every published link (<code className="rounded bg-[#EFEAE0] px-1.5 py-0.5 font-mono text-xs text-[#233329]">/gift/:slug</code>) is marked <code className="rounded bg-[#EFEAE0] px-1.5 py-0.5 font-mono text-xs text-[#233329]">noindex, nofollow</code> and blocked in <code className="rounded bg-[#EFEAE0] px-1.5 py-0.5 font-mono text-xs text-[#233329]">robots.txt</code>. Anyone holding the link can unwrap the keepsake (unless you enable a Passcode Lock in Wrap &amp; Style), and recipient views never expose your account email address, user ID, or PayU payment details publicly.
                </li>
                <li>
                  <strong className="font-semibold text-[#233329]">Payment receipt retention:</strong>{' '}
                  Basic transaction logs (order ID, payment ID, INR amount, date) may be retained as required for accounting, tax, fraud prevention, and refund reconciliation even after a keepsake expires or is deleted.
                </li>
              </ul>
            </section>

            <hr className="border-t border-[#D8C39E]/65" />

            <section aria-labelledby="privacy-age">
              <h2
                id="privacy-age"
                className="font-serif text-2xl font-semibold text-[#233329]"
              >
                5. Minimum Age Requirement
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
                {SITE_NAME} is not intended for children under{' '}
                <strong className="font-semibold text-[#233329]">13 years of age</strong> (or the minimum digital consent age required in your country, such as 16 in certain EEA regions or 18 without parental/guardian consent for payment transactions in India). By creating an account or completing a payment, you confirm that you meet the applicable age requirement or have verifiable parent/guardian consent. If we learn that a child has provided personal data without required consent, we will promptly delete it.
              </p>
            </section>

            <hr className="border-t border-[#D8C39E]/65" />

            <section aria-labelledby="privacy-rights">
              <h2
                id="privacy-rights"
                className="font-serif text-2xl font-semibold text-[#233329]"
              >
                6. Your Rights &amp; How to Request Account or Data Deletion
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
                You remain in control of your keepsakes and account data:
              </p>
              <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink-muted">
                <li>
                  <strong className="font-semibold text-[#233329]">Delete individual gifts immediately:</strong>{' '}
                  Signed-in creators can delete any draft or published keepsake at any time from{' '}
                  <Link
                    to="/dashboard"
                    className="font-semibold text-[#233329] underline decoration-[#D8C39E] underline-offset-4 hover:text-teal-dark"
                  >
                    My Gifts
                  </Link>
                  , immediately revoking access to its link.
                </li>
                <li>
                  <strong className="font-semibold text-[#233329]">Request full account &amp; data deletion:</strong>{' '}
                  Email our support team from the address associated with your account (or submit a request via our{' '}
                  <Link
                    to="/contact"
                    className="font-semibold text-[#233329] underline decoration-[#D8C39E] underline-offset-4 hover:text-teal-dark"
                  >
                    Contact &amp; Support page
                  </Link>
                  ) with the subject &ldquo;Account Deletion Request&rdquo;. We verify ownership and permanently erase your profile, active gifts, and uploaded media within 7 business days (except minimal legally mandated payment records).
                </li>
              </ul>
            </section>

            <hr className="border-t border-[#D8C39E]/65" />

            <section
              id="contact"
              aria-labelledby="privacy-contact"
              className="scroll-mt-24"
            >
              <h2
                id="privacy-contact"
                className="font-serif text-2xl font-semibold text-[#233329]"
              >
                7. Contact &amp; Privacy Requests
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
                Have a privacy question, takedown notice, refund inquiry, or account deletion request? Reveal or copy our support address below, visit our{' '}
                <Link
                  to="/contact"
                  className="font-semibold text-[#233329] underline decoration-[#D8C39E] underline-offset-4 hover:text-teal-dark"
                >
                  Contact &amp; Support page
                </Link>
                , or review our{' '}
                <Link
                  to="/refunds"
                  className="font-semibold text-[#233329] underline decoration-[#D8C39E] underline-offset-4 hover:text-teal-dark"
                >
                  Refund &amp; Cancellation Policy
                </Link>
                .
              </p>

              <div className="mt-4 rounded-2xl border border-[#D8C39E]/80 bg-[#FCF9F2] p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#D8C39E] bg-[#FAF7F0] text-[#233329]">
                      <Mail className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-[#233329]">
                        {SITE_NAME} Support
                      </p>
                      <p
                        data-testid="privacy-support-email-display"
                        className="mt-0.5 font-mono text-xs text-ink-muted"
                      >
                        {emailRevealed
                          ? SUPPORT_EMAIL
                          : 'Click "Reveal Support Email" to view address'}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      data-testid="privacy-reveal-email-btn"
                      onClick={() => setEmailRevealed((prev) => !prev)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#D8C39E] bg-[#FAF7F0] px-4 py-1.5 text-xs font-semibold text-[#233329] transition-colors hover:border-[#233529] hover:bg-[#E5EDE6] whitespace-nowrap"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {emailRevealed ? 'Hide Email' : 'Reveal Support Email'}
                      </span>
                    </button>

                    <button
                      type="button"
                      data-testid="privacy-copy-email-btn"
                      onClick={() => void handleCopyEmail()}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#233529] px-4 py-1.5 text-xs font-semibold text-[#FAF7F0] transition-colors hover:bg-[#19271E] whitespace-nowrap"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Email Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Copy Email</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>
      </article>
    </div>
  );
}
