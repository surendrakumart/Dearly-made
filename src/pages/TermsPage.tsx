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
              &copy; {COPYRIGHT_YEAR} {SITE_NAME} &middot; Last updated {LAST_UPDATED}
            </p>
            <h1 className="mt-2 font-serif text-4xl font-semibold tracking-tight text-[#233329] sm:text-5xl">
              Terms of Use
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-ink-muted">
              By creating, saving, or sharing a digital keepsake on {SITE_NAME}, you agree to these straightforward terms designed to keep the studio respectful and dependable for everyone.
            </p>
          </header>

          <div className="mt-8 space-y-8 text-[15px] leading-relaxed text-[#233329]/90">
            <section aria-labelledby="terms-ownership">
              <h2
                id="terms-ownership"
                className="font-serif text-2xl font-semibold text-[#233329]"
              >
                1. Your Content &amp; Permissions
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
                You retain full ownership of every letter, sketch, voice recording, and photograph you upload to {SITE_NAME}. By uploading or sharing media through the studio, you confirm that you own the rights to that content or have permission from the people and creators depicted to share it privately with your intended recipient. You grant {SITE_NAME} a limited license solely to host, optimize, and display your keepsake to people who hold its link.
              </p>
            </section>

            <hr className="border-t border-[#D8C39E]/65" />

            <section aria-labelledby="terms-prohibited">
              <h2
                id="terms-prohibited"
                className="font-serif text-2xl font-semibold text-[#233329]"
              >
                2. Prohibited Content &amp; Respectful Use
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
                {SITE_NAME} is built for personal celebration and kindness. You may not use the service to upload, generate, or distribute unlawful, harassing, defamatory, sexually explicit, hateful, infringing, or malicious content, nor attempt to disrupt or scrape the platform. We reserve the right to remove keepsakes or suspend accounts that violate these rules.
              </p>
            </section>

            <hr className="border-t border-[#D8C39E]/65" />

            <section aria-labelledby="terms-availability">
              <h2
                id="terms-availability"
                className="font-serif text-2xl font-semibold text-[#233329]"
              >
                3. Best-Effort Hosting &amp; Availability
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
                We strive to keep your saved keepsakes and shared links available around the clock, but {SITE_NAME} is provided on an &ldquo;as is&rdquo; and best-effort basis. We recommend keeping your own personal backups of cherished photos and letters, as we cannot guarantee uninterrupted uptime or indefinite archival storage.
              </p>
            </section>

            <hr className="border-t border-[#D8C39E]/65" />

            <section aria-labelledby="terms-liability">
              <h2
                id="terms-liability"
                className="font-serif text-2xl font-semibold text-[#233329]"
              >
                4. Limitation of Liability
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
                To the fullest extent permitted by law, {SITE_NAME} and its creators are not liable for any indirect, incidental, special, or consequential damages, or any loss of data, arising from your use of the service or from anyone accessing a shared gift link.
              </p>
            </section>

            <hr className="border-t border-[#D8C39E]/65" />

            <section aria-labelledby="terms-contact">
              <h2
                id="terms-contact"
                className="font-serif text-2xl font-semibold text-[#233329]"
              >
                5. Questions &amp; Privacy
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
                To learn how we handle your account and keepsake data—or to reach our support team—please review our{' '}
                <Link
                  to="/privacy"
                  className="font-semibold text-[#233329] underline decoration-[#D8C39E] underline-offset-4 hover:text-teal-dark"
                >
                  Privacy Policy
                </Link>{' '}
                or visit the{' '}
                <Link
                  to="/privacy#contact"
                  className="font-semibold text-[#233329] underline decoration-[#D8C39E] underline-offset-4 hover:text-teal-dark"
                >
                  Contact section
                </Link>
                .
              </p>
            </section>
          </div>
        </div>
      </article>
    </div>
  );
}
