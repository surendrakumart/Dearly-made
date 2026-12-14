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
              {SITE_NAME} &middot; Last updated {LAST_UPDATED}
            </p>
            <h1 className="mt-2 font-serif text-4xl font-semibold tracking-tight text-[#233329] sm:text-5xl">
              Privacy Policy
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-ink-muted">
              Your letters, sketches, and photographs are personal. Here is a clear, plain-language explanation of what {SITE_NAME} collects, where it lives, and how you stay in control.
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
              <p className="mt-2.5">
                When you sign in or create a keepsake on {SITE_NAME}, we collect only the information required to craft and save your gifts:
              </p>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink-muted">
                <li>
                  <strong className="font-semibold text-[#233329]">Account details:</strong>{' '}
                  Your email address and display name when you sign in using Supabase Authentication or Google Sign-In.
                </li>
                <li>
                  <strong className="font-semibold text-[#233329]">Keepsake content:</strong>{' '}
                  Letters, recipient names, bouquet choices, audio voice notes, handwritten sketches, and photographs you choose to include in a gift.
                </li>
                <li>
                  <strong className="font-semibold text-[#233329]">Essential session cookies &amp; local storage:</strong>{' '}
                  Browser storage used strictly to keep you signed in and autosave your in-progress drafts on your device.
                </li>
              </ul>
            </section>

            <hr className="border-t border-[#D8C39E]/65" />

            <section aria-labelledby="privacy-storage">
              <h2
                id="privacy-storage"
                className="font-serif text-2xl font-semibold text-[#233329]"
              >
                2. How Data &amp; Photos Are Stored
              </h2>
              <p className="mt-2.5">
                We rely on established infrastructure partners to keep your keepsakes fast and reliable:
              </p>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink-muted">
                <li>
                  <strong className="font-semibold text-[#233329]">Cloudinary:</strong>{' '}
                  Hosts uploaded photos, sketches, and audio clips attached to your gifts.
                </li>
                <li>
                  <strong className="font-semibold text-[#233329]">Supabase (PostgreSQL):</strong>{' '}
                  Stores gift letters, bouquet selections, keepsake settings, and user profiles.
                </li>
                <li>
                  <strong className="font-semibold text-[#233329]">Brevo:</strong>{' '}
                  Delivers transactional account verification and password-reset emails.
                </li>
              </ul>
              <p className="mt-3 text-sm leading-relaxed text-[#233329]/90">
                Your personal information and private keepsakes are used solely to create, display, and share your gifts. We never sell your data or share your keepsakes for third-party advertising.
              </p>
            </section>

            <hr className="border-t border-[#D8C39E]/65" />

            <section aria-labelledby="privacy-sharing">
              <h2
                id="privacy-sharing"
                className="font-serif text-2xl font-semibold text-[#233329]"
              >
                3. Private Link Sharing
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
                Each shared keepsake generates a unique URL (<code className="rounded bg-[#EFEAE0] px-1.5 py-0.5 font-mono text-xs text-[#233329]">/gift/:slug</code>) that is excluded from search engine indexing via <code className="rounded bg-[#EFEAE0] px-1.5 py-0.5 font-mono text-xs text-[#233329]">noindex, nofollow</code> meta tags and <code className="rounded bg-[#EFEAE0] px-1.5 py-0.5 font-mono text-xs text-[#233329]">robots.txt</code>. However, anyone who receives that link (or scans its QR code) can open the keepsake unless you add a Passcode Gate in Stage 3.
              </p>
            </section>

            <hr className="border-t border-[#D8C39E]/65" />

            <section aria-labelledby="privacy-rights">
              <h2
                id="privacy-rights"
                className="font-serif text-2xl font-semibold text-[#233329]"
              >
                4. Your Rights &amp; Data Deletion
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
                Signed-in creators can delete any saved keepsake at any time from{' '}
                <Link
                  to="/dashboard"
                  className="font-semibold text-[#233329] underline decoration-[#D8C39E] underline-offset-4 hover:text-teal-dark"
                >
                  My Gifts
                </Link>
                , which removes the saved gift record immediately. You may also request complete deletion of your account and associated records at any time by contacting support below.
              </p>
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
                5. Contact &amp; Privacy Requests
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
                Have a privacy question, takedown notice, or account deletion request? Reveal or copy our support address below to reach our team directly.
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
