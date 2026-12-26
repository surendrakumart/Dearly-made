import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Copy,
  HelpCircle,
  Mail,
  Send,
} from 'lucide-react';
import { SITE_NAME, SUPPORT_EMAIL, SUPPORT_RESPONSE_WINDOW } from '../config/legal';
import { WaxSealOrnament } from '../components/BrandMark';

interface SupportFaqItem {
  id: string;
  question: string;
  answer: string;
}

const SUPPORT_FAQS: SupportFaqItem[] = [
  {
    id: 'publishing',
    question: 'How does publishing a keepsake work?',
    answer:
      'You can draft freely in the Craft Studio without signing in—drafts stay private in your browser until you are ready. When you complete the Wrap & Send flow, you can either publish a paid keepsake directly as a guest (we email your live gift link and receipt to you) or sign in to claim your free 1st gift or use an Adorelet Premium pass.',
  },
  {
    id: 'expiry',
    question: 'How long do published keepsake links stay active?',
    answer:
      'Every published keepsake stays live for 90 days from the moment it is sealed. Your My Gifts dashboard shows how many days remain and highlights keepsakes with 7 days or fewer left. If you want to share a fresh link later, use "Duplicate as New Draft" to start a new copy.',
  },
  {
    id: 'readonly',
    question: 'Why can I not edit a keepsake after publishing?',
    answer:
      'Once sealed, published keepsakes become permanently read-only so the gift your recipient unwraps stays exactly as you sent it. If you spot a typo or want to make a new version, open My Gifts and choose "Duplicate as New Draft" to edit a fresh copy.',
  },
  {
    id: 'deletion',
    question: 'How do I delete a keepsake and its uploaded photos?',
    answer:
      'Open My Gifts, click Delete on any draft or published keepsake, and confirm. Removing a published keepsake immediately revokes its share link and removes its associated uploaded media.',
  },
];

const SUPPORT_TOPICS = [
  'Payment, duplicate debit, or refund inquiry',
  'Publishing or share link help',
  '90-day expiry or keepsake access',
  'Account sign-in or My Gifts',
  'Report an issue or abuse',
  'General question',
] as const;

function stripHeaderNewlines(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

export function SupportPage() {
  const [openFaqId, setOpenFaqId] = useState<string | null>(SUPPORT_FAQS[0].id);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState<string>(SUPPORT_TOPICS[0]);
  const [message, setMessage] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [preparedMailto, setPreparedMailto] = useState<{
    href: string;
    plainText: string;
  } | null>(null);
  const [copiedMessage, setCopiedMessage] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2400);
    } catch {
      // Fallback: email text is directly visible and selectable
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanName = stripHeaderNewlines(name).slice(0, 80);
    const cleanEmail = stripHeaderNewlines(email).slice(0, 160);
    const cleanTopic = stripHeaderNewlines(topic).slice(0, 100);
    const cleanMessage = message.trim().slice(0, 2000);

    if (!cleanName) {
      setFormError('Please enter your name so we know how to address you.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setFormError('Please enter a valid email address so we can reply.');
      return;
    }
    if (cleanMessage.length < 10) {
      setFormError('Please add a few more details (at least 10 characters).');
      return;
    }

    setFormError(null);
    const subject = `[${SITE_NAME} Support] ${cleanTopic}`;
    const body = [
      `Name: ${cleanName}`,
      `Reply Email: ${cleanEmail}`,
      `Topic: ${cleanTopic}`,
      '',
      cleanMessage,
    ].join('\n');

    const href = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(body)}`;

    setPreparedMailto({ href, plainText: `${subject}\n\n${body}` });
  };

  const handleCopyPreparedMessage = async () => {
    if (!preparedMailto) return;
    try {
      await navigator.clipboard.writeText(preparedMailto.plainText);
      setCopiedMessage(true);
      window.setTimeout(() => setCopiedMessage(false), 2400);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  return (
    <div
      data-testid="support-page"
      className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/"
          data-testid="support-back-home"
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#D8C39E]/85 bg-[#FAF7F0]/95 px-4 py-2 text-xs font-semibold text-ink shadow-2xs transition-colors hover:border-[#233529] hover:bg-[#FCF9F2] whitespace-nowrap sm:text-sm"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to {SITE_NAME}</span>
        </Link>

        <Link
          to="/dashboard"
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#D8C39E]/85 bg-[#FAF7F0]/95 px-4 py-2 text-xs font-semibold text-ink shadow-2xs transition-colors hover:border-[#233529] hover:bg-[#FCF9F2] whitespace-nowrap sm:text-sm"
        >
          <span>My Gifts</span>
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
            <p className="font-hand text-2xl text-teal-dark">
              Stationery desk help
            </p>
            <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight text-[#233329] sm:text-5xl">
              Support &amp; Contact
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-ink-muted">
              Questions about sealing a keepsake, 90-day share links, or your account? Browse quick answers below or reach us directly by email.
            </p>
          </header>

          {/* Direct Support Email Card */}
          <section
            aria-labelledby="support-direct-email"
            className="mt-8 rounded-2xl border border-[#D8C39E]/85 bg-[#F5F0E6]/85 p-5 sm:p-6"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p
                  id="support-direct-email"
                  className="text-xs font-semibold uppercase tracking-wider text-ink-subtle"
                >
                  Direct Support Email
                </p>
                <p
                  data-testid="support-email-address"
                  className="mt-1 font-serif text-xl font-semibold text-[#233329] break-all sm:text-2xl"
                >
                  {SUPPORT_EMAIL}
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  Expected response: {SUPPORT_RESPONSE_WINDOW}. For payment or refund questions, please include your{' '}
                  <strong className="font-semibold text-ink">Gift ID / slug</strong> or{' '}
                  <strong className="font-semibold text-ink">PayU Transaction ID (<code className="font-mono">txnid</code>)</strong> so we can look it up right away.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <a
                  href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
                    `[${SITE_NAME}] Support Request`
                  )}`}
                  data-testid="support-direct-mailto"
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-[#233529] px-4 py-2 text-xs font-semibold text-[#FAF7F0] shadow-xs transition-colors hover:bg-[#19271F] whitespace-nowrap"
                >
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Email Us</span>
                </a>
                <button
                  type="button"
                  data-testid="support-copy-email"
                  onClick={() => void handleCopyEmail()}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-[#D8C39E] bg-[#FAF7F0] px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-[#233529]/50 hover:bg-white whitespace-nowrap"
                >
                  {copiedEmail ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-teal" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                      <span>Copy Email</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </section>

          {/* Quick FAQs */}
          <section aria-labelledby="support-faqs-heading" className="mt-9">
            <div className="flex items-center gap-2">
              <HelpCircle className="h-5 w-5 text-teal" aria-hidden="true" />
              <h2
                id="support-faqs-heading"
                className="font-serif text-2xl font-semibold text-[#233329]"
              >
                Quick FAQs
              </h2>
            </div>

            <div className="mt-4 divide-y divide-[#D8C39E]/65 overflow-hidden rounded-2xl border border-[#D8C39E]/85 bg-ivory/85">
              {SUPPORT_FAQS.map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div key={faq.id} data-testid={`support-faq-${faq.id}`}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={`faq-panel-${faq.id}`}
                      onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                      className="flex min-h-[52px] w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-sm font-semibold text-[#233329] transition-colors hover:bg-[#F5F0E6]/70 sm:px-5"
                    >
                      <span>{faq.question}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-ink-muted transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-teal' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <div
                        id={`faq-panel-${faq.id}`}
                        className="border-t border-[#D8C39E]/45 bg-[#FCF9F2] px-4 py-3.5 text-sm leading-relaxed text-ink-muted sm:px-5"
                      >
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <hr className="my-9 border-t border-[#D8C39E]/65" />

          {/* Contact Form */}
          <section aria-labelledby="support-form-heading">
            <h2
              id="support-form-heading"
              className="font-serif text-2xl font-semibold text-[#233329]"
            >
              Send a Note to Support
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Fill out the details below and we will prepare your message ready to send to{' '}
              <span className="font-medium text-ink">{SUPPORT_EMAIL}</span>.
            </p>

            {preparedMailto ? (
              <div
                role="status"
                data-testid="support-form-success"
                className="mt-5 rounded-2xl border border-[#C5D1C6] bg-[#EEF4EF] p-5 text-sm text-[#233329]"
              >
                <div className="flex items-start gap-3">
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal text-ivory">
                    <Check className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-serif text-lg font-semibold text-[#233329]">
                      Your support note is ready to send
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                      Open it directly in your mail app, or copy the formatted message and send it to{' '}
                      <span className="font-semibold text-ink">{SUPPORT_EMAIL}</span>.
                    </p>
                    <div className="mt-4 flex flex-wrap items-center gap-2.5">
                      <a
                        href={preparedMailto.href}
                        data-testid="support-open-mail-app"
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-[#233529] px-5 py-2 text-xs font-semibold text-[#FAF7F0] shadow-xs transition-colors hover:bg-[#19271F]"
                      >
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Open in Mail App</span>
                      </a>
                      <button
                        type="button"
                        data-testid="support-copy-message"
                        onClick={() => void handleCopyPreparedMessage()}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-[#D8C39E] bg-[#FAF7F0] px-4 py-2 text-xs font-semibold text-ink transition-colors hover:bg-white"
                      >
                        {copiedMessage ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-teal" aria-hidden="true" />
                            <span>Message Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                            <span>Copy Message</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreparedMailto(null)}
                        className="inline-flex min-h-[44px] items-center justify-center rounded-full px-3 py-2 text-xs font-semibold text-ink-muted hover:text-ink"
                      >
                        Edit Note
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                noValidate
                data-testid="support-contact-form"
                className="mt-5 space-y-4"
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="support-name"
                      className="block text-xs font-semibold text-ink"
                    >
                      Your Name
                    </label>
                    <input
                      id="support-name"
                      name="name"
                      type="text"
                      required
                      maxLength={80}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g., Maya Lin"
                      className="mt-1.5 w-full min-h-[44px] rounded-xl border border-[#D8C39E] bg-ivory px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="support-email"
                      className="block text-xs font-semibold text-ink"
                    >
                      Your Email
                    </label>
                    <input
                      id="support-email"
                      name="email"
                      type="email"
                      required
                      maxLength={160}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="mt-1.5 w-full min-h-[44px] rounded-xl border border-[#D8C39E] bg-ivory px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="support-topic"
                    className="block text-xs font-semibold text-ink"
                  >
                    Topic
                  </label>
                  <select
                    id="support-topic"
                    name="topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="mt-1.5 w-full min-h-[44px] rounded-xl border border-[#D8C39E] bg-ivory px-3.5 py-2.5 text-sm text-ink"
                  >
                    {SUPPORT_TOPICS.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="support-message"
                    className="block text-xs font-semibold text-ink"
                  >
                    How can we help?
                  </label>
                    <textarea
                      id="support-message"
                      name="message"
                      required
                      rows={4}
                      maxLength={2000}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Include your Gift ID / share link or PayU Transaction ID (txnid) for payment issues, and describe how we can help…"
                      className="mt-1.5 w-full rounded-xl border border-[#D8C39E] bg-ivory px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle"
                    />
                  </div>

                  {formError && (
                    <p
                      role="alert"
                      data-testid="support-form-error"
                      className="rounded-xl border border-[#E0B0B7] bg-[#FBF1F2] px-3.5 py-2 text-xs font-semibold text-[#8B1E24]"
                    >
                      {formError}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <p className="text-xs text-ink-subtle">
                      Policies:{' '}
                      <Link
                        to="/terms"
                        className="font-semibold text-teal underline underline-offset-2 hover:text-teal-dark"
                      >
                        Terms of Service
                      </Link>{' '}
                      &middot;{' '}
                      <Link
                        to="/privacy"
                        className="font-semibold text-teal underline underline-offset-2 hover:text-teal-dark"
                      >
                        Privacy Policy
                      </Link>{' '}
                      &middot;{' '}
                      <Link
                        to="/refunds"
                        className="font-semibold text-teal underline underline-offset-2 hover:text-teal-dark"
                      >
                        Refund Policy
                      </Link>
                    </p>
                  <button
                    type="submit"
                    data-testid="support-form-submit"
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#233529] px-6 py-2.5 text-sm font-semibold text-[#FAF7F0] shadow-xs transition-colors hover:bg-[#19271F]"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                    <span>Prepare Support Email</span>
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>
      </article>
    </div>
  );
}
