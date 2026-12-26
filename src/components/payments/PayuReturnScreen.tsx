import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Crown,
  Download,
  ExternalLink,
  Loader2,
  QrCode,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../../lib/auth';
import {
  fetchUserBillingSummary,
  requestVerifyPayuPayment,
} from '../../lib/payments';
import { logPaymentError } from '../../lib/monitoring';
import { clearDraftRecoverySnapshot } from '../../utils/draftRecovery';
import {
  PREMIUM_PASS_GIFTS,
  type PremiumPassSummary,
} from '../../utils/giftPricing';
import { formatGiftExpiryDate } from '../../utils/giftProject';
import {
  getQrExportFilename,
  renderKeepsakeQrToCanvas,
} from '../../utils/qrStudio';
import { WaxSealOrnament } from '../BrandMark';

export type PayuReturnState = 'success' | 'pending' | 'failed';

interface PayuReturnScreenProps {
  initialState: PayuReturnState;
  orderId: string | null;
  initialType?: string | null;
  onDismiss: () => void;
}

function formatFriendlyPayuError(raw: string): string {
  const lower = raw.toLowerCase();
  if (lower.includes('expired') || lower.includes('token') || lower.includes('401')) {
    return 'Your sign-in session expired while verifying payment. Please sign in again or check status from My Gifts.';
  }
  if (lower.includes('network') || lower.includes('failed to fetch') || lower.includes('timeout')) {
    return 'We couldn’t reach the verification server right now. Please check your connection and try again.';
  }
  return raw;
}

export function PayuReturnScreen({
  initialState,
  orderId,
  initialType = null,
  onDismiss,
}: PayuReturnScreenProps) {
  const { user, isAnonymous, session } = useAuth();
  const isInitialPremium =
    initialType === 'premium' || Boolean(orderId?.startsWith('premium-'));
  const [status, setStatus] = useState<PayuReturnState>(initialState);
  const [paymentType, setPaymentType] = useState<'gift' | 'premium_pass'>(
    isInitialPremium ? 'premium_pass' : 'gift'
  );
  const [checking, setChecking] = useState<boolean>(initialState === 'pending');
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [giftTitle, setGiftTitle] = useState<string>(
    isInitialPremium ? 'Adorelet Premium (30-Day Pass)' : 'Your Handmade Keepsake'
  );
  const [paidAmount, setPaidAmount] = useState<string | null>(null);
  const [txnid, setTxnid] = useState<string | null>(null);
  const [premiumPass, setPremiumPass] = useState<PremiumPassSummary | null>(null);
  const [copied, setCopied] = useState(false);
  const [qrReady, setQrReady] = useState(false);

  const autoCheckedRef = useRef(false);
  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const nextIsPremium =
      initialType === 'premium' || Boolean(orderId?.startsWith('premium-'));
    setStatus(initialState);
    setPaymentType(nextIsPremium ? 'premium_pass' : 'gift');
    setGiftTitle(
      nextIsPremium ? 'Adorelet Premium (30-Day Pass)' : 'Your Handmade Keepsake'
    );
    setChecking(initialState === 'pending');
    setVerifyError(null);
    setPremiumPass(null);
    autoCheckedRef.current = false;
  }, [initialState, orderId, initialType]);

  const handleCheckStatus = useCallback(async () => {
    if (!orderId) {
      setChecking(false);
      setVerifyError(
        'Missing payment reference. Open My Gifts to inspect your order.'
      );
      return;
    }

    setChecking(true);
    setVerifyError(null);
    try {
      const res = await requestVerifyPayuPayment({
        orderId,
        accessToken: session?.access_token ?? null,
      });

      if (res.paymentType === 'premium_pass') {
        setPaymentType('premium_pass');
      }
      if (res.giftTitle) setGiftTitle(res.giftTitle);
      if (res.amount) setPaidAmount(res.amount);
      if (res.txnid) setTxnid(res.txnid);
      if (res.premiumPass) setPremiumPass(res.premiumPass);

      if (res.status === 'paid') {
        clearDraftRecoverySnapshot();
        setStatus('success');
      } else if (res.status === 'failed') {
        setStatus('failed');
        if (res.reason) setVerifyError(formatFriendlyPayuError(res.reason));
      } else {
        setStatus('pending');
      }
    } catch (err) {
      const message =
        err instanceof Error
          ? formatFriendlyPayuError(err.message)
          : 'Unable to reach verification server right now. Please try again shortly.';
      setVerifyError(message);
      logPaymentError(err, { slug: orderId, stage: 'payu_return_verify' });
    } finally {
      setChecking(false);
    }
  }, [orderId, session?.access_token]);

  useEffect(() => {
    if (initialState === 'success') {
      clearDraftRecoverySnapshot();
    }
    if (initialState === 'pending' && orderId && !autoCheckedRef.current) {
      autoCheckedRef.current = true;
      void handleCheckStatus();
    }
  }, [initialState, orderId, handleCheckStatus]);

  // Fetch active Premium Pass balance after Premium checkout success if user is signed in
  useEffect(() => {
    if (
      status !== 'success' ||
      paymentType !== 'premium_pass' ||
      premiumPass ||
      !user?.id ||
      isAnonymous
    ) {
      return;
    }
    let active = true;
    void fetchUserBillingSummary(user.id, { isAnonymous: false }).then((summary) => {
      if (active && summary.premiumPass) {
        setPremiumPass(summary.premiumPass);
      }
    });
    return () => {
      active = false;
    };
  }, [status, paymentType, premiumPass, user?.id, isAnonymous]);

  const isPremiumPass = paymentType === 'premium_pass';
  const giftPath = orderId && !isPremiumPass ? `/gift/${encodeURIComponent(orderId)}` : '/dashboard';
  const fullGiftUrl =
    typeof window !== 'undefined' && orderId && !isPremiumPass
      ? `${window.location.origin}/gift/${orderId}`
      : giftPath;
  const retryHref = isPremiumPass
    ? '/dashboard'
    : orderId
      ? `/create?draft=${encodeURIComponent(orderId)}&checkout=1`
      : '/create';

  // Render scannable QR code directly on PayU gift payment success
  useEffect(() => {
    if (status !== 'success' || isPremiumPass || !orderId) {
      setQrReady(false);
      return;
    }
    const canvas = qrCanvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    void renderKeepsakeQrToCanvas(canvas, {
      url: fullGiftUrl,
      presetId: 'botanical_linen',
      centerMode: 'gold_seal',
      imageShape: 'circle',
      showTagCaption: false,
      outputWidth: 512,
    })
      .then(() => {
        if (!cancelled) setQrReady(true);
      })
      .catch(() => {
        if (!cancelled) setQrReady(false);
      });
    return () => {
      cancelled = true;
    };
  }, [status, isPremiumPass, orderId, fullGiftUrl]);

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(fullGiftUrl);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    }
  };

  const handleDownloadQr = () => {
    const canvas = qrCanvasRef.current;
    if (!canvas || !orderId) return;
    try {
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = getQrExportFilename(orderId);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      // Ignore canvas export error gracefully
    }
  };

  const premiumRemaining = premiumPass?.giftsRemaining ?? PREMIUM_PASS_GIFTS;
  const premiumTotal = premiumPass?.giftsTotal ?? PREMIUM_PASS_GIFTS;
  const premiumExpiryLabel = formatGiftExpiryDate(premiumPass?.expiresAt);

  return (
    <section
      data-testid="payu-return-screen"
      data-payment-state={status}
      data-payment-type={paymentType}
      aria-live="polite"
      className="mx-auto flex min-h-[75dvh] max-w-2xl items-center justify-center px-4 py-10 sm:px-6 sm:py-16"
    >
      <div className="card-paper relative w-full overflow-hidden rounded-[28px] border border-[#D8C39E] bg-[#FAF7F0] p-6 shadow-[var(--shadow-card)] sm:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-3 rounded-[20px] border border-[#D8C39E]/55"
        />

        <div className="relative z-10 text-center">
          <div className="flex justify-center">
            <WaxSealOrnament
              tone={status === 'success' ? 'gold' : status === 'pending' ? 'teal' : 'rose'}
              size="md"
            />
          </div>

          {status === 'success' && isPremiumPass && (
            <>
              <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#C4A468]/60 bg-[#F5ECDC] px-3.5 py-1 text-xs font-semibold text-[#6F5322]">
                <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Adorelet Premium Activated</span>
              </div>

              <h1 className="mt-3 font-serif text-3xl font-semibold text-ink sm:text-4xl">
                Your 30-day Premium Pass is ready
              </h1>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-muted">
                You can now publish up to {premiumTotal} keepsakes (1–5 features each) over the next 30 days at no extra per-gift charge.
              </p>

              <div
                data-testid="payu-return-premium-balance"
                className="mx-auto mt-5 max-w-sm rounded-2xl border border-[#D8C39E] bg-ivory p-4 text-center"
              >
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                  Gifts Remaining
                </p>
                <p className="mt-1 font-serif text-2xl font-bold text-teal-dark tabular-nums">
                  {premiumRemaining} of {premiumTotal} gifts left
                </p>
                {premiumExpiryLabel && (
                  <p className="mt-1 text-xs text-ink-muted">
                    Valid until {premiumExpiryLabel}
                  </p>
                )}
              </div>

              {(paidAmount || txnid) && (
                <p className="mt-3 text-xs font-medium text-ink-subtle tabular-nums">
                  {paidAmount ? `Paid ₹${paidAmount.replace(/\.00$/, '')}` : 'Paid ₹150'}
                  {txnid ? ` · Ref: ${txnid}` : ''}
                </p>
              )}

              <div className="mt-6 flex flex-col items-stretch justify-center gap-2.5 sm:flex-row sm:items-center">
                <Link
                  to="/create"
                  data-testid="payu-return-create-gift-btn"
                  className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-full bg-[#233529] px-6 py-2.5 text-sm font-semibold text-[#FAF7F0] shadow-xs transition-colors hover:bg-[#19271E] whitespace-nowrap"
                >
                  <span>Open Craft Studio</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/dashboard"
                  data-testid="payu-return-dashboard-btn"
                  className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-full border border-[#D8C39E] bg-ivory px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-teal/60 hover:bg-parchment whitespace-nowrap"
                >
                  <span>Go to My Gifts</span>
                </Link>
              </div>
            </>
          )}

          {status === 'success' && !isPremiumPass && (
            <>
              <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-teal/40 bg-teal-soft/75 px-3.5 py-1 text-xs font-semibold text-teal-dark">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Payment Verified &amp; Keepsake Sealed</span>
              </div>

              <h1 className="mt-3 font-serif text-3xl font-semibold text-ink sm:text-4xl">
                {giftTitle} is ready to send
              </h1>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-muted">
                Your payment succeeded and your private link is live for 90 days. We also emailed your gift link and confirmation receipt to you.
              </p>

              {(paidAmount || txnid) && (
                <p className="mt-3 text-xs font-medium text-ink-subtle tabular-nums">
                  {paidAmount ? `Paid ₹${paidAmount.replace(/\.00$/, '')}` : ''}
                  {paidAmount && txnid ? ' · ' : ''}
                  {txnid ? `Ref: ${txnid}` : ''}
                </p>
              )}

              {orderId && (
                <div className="mt-5 space-y-4">
                  <div className="rounded-2xl border border-[#D8C39E]/85 bg-ivory p-4 text-left">
                    <label
                      htmlFor="payu-return-gift-url"
                      className="block text-[11px] font-semibold uppercase tracking-wider text-ink-subtle"
                    >
                      Private Shareable Gift Link
                    </label>
                    <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
                      <input
                        id="payu-return-gift-url"
                        data-testid="payu-return-gift-url"
                        type="text"
                        readOnly
                        value={fullGiftUrl}
                        onFocus={(e) => e.currentTarget.select()}
                        className="min-h-[44px] flex-1 truncate rounded-xl border border-hairline bg-parchment/60 px-3.5 py-2 text-xs font-medium text-ink focus:border-teal focus:outline-none"
                      />
                      <button
                        type="button"
                        data-testid="payu-return-copy-btn"
                        onClick={() => void handleCopyLink()}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-teal px-4 py-2 text-xs font-semibold text-ivory transition-colors hover:bg-teal-dark whitespace-nowrap"
                      >
                        {copied ? (
                          <>
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Copy Link</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Direct Scannable QR Code Card */}
                  <div
                    data-testid="payu-return-qr-card"
                    className="flex flex-col items-center gap-4 rounded-2xl border border-[#D8C39E]/85 bg-ivory p-4 sm:flex-row sm:text-left"
                  >
                    <div className="shrink-0 overflow-hidden rounded-2xl border border-[#D8C39E] bg-[#FAF7F0] p-2 shadow-xs">
                      <canvas
                        ref={qrCanvasRef}
                        data-testid="payu-return-qr-canvas"
                        aria-label={`QR code for ${giftTitle}`}
                        className="block h-32 w-32 sm:h-36 sm:w-36"
                      />
                    </div>
                    <div className="flex-1 space-y-2.5 text-center sm:text-left">
                      <div>
                        <p className="font-serif text-xl font-semibold text-ink">
                          Scan or Print Keepsake QR
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
                          Share this QR code on a card, print it, or let your recipient scan to unwrap immediately.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                        <button
                          type="button"
                          data-testid="payu-return-download-qr-btn"
                          disabled={!qrReady}
                          onClick={handleDownloadQr}
                          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full bg-[#233529] px-4 py-1.5 text-xs font-semibold text-[#FAF7F0] transition-colors hover:bg-[#19271E] disabled:opacity-60 whitespace-nowrap"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Download QR PNG</span>
                        </button>
                        <Link
                          to={`/dashboard?qr=${encodeURIComponent(orderId)}`}
                          data-testid="payu-return-qr-dashboard-btn"
                          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-[#D8C39E] bg-[#FAF7F0] px-4 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-teal/60 hover:bg-parchment whitespace-nowrap"
                        >
                          <QrCode className="h-3.5 w-3.5 text-teal" aria-hidden="true" />
                          <span>Custom Photo / Heart QR</span>
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-6 flex flex-col items-stretch justify-center gap-2.5 sm:flex-row sm:items-center">
                <Link
                  to={giftPath}
                  data-testid="payu-return-open-gift-btn"
                  className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-full bg-[#233529] px-6 py-2.5 text-sm font-semibold text-[#FAF7F0] shadow-xs transition-colors hover:bg-[#19271E] whitespace-nowrap"
                >
                  <span>Open Gift Link</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/dashboard"
                  className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-full border border-[#D8C39E] bg-ivory px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-teal/60 hover:bg-parchment whitespace-nowrap"
                >
                  <span>My Gifts</span>
                </Link>
              </div>
            </>
          )}

          {status === 'pending' && (
            <>
              <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-gold/60 bg-gold-soft/60 px-3.5 py-1 text-xs font-semibold text-gold-deep">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Payment Confirmation Pending</span>
              </div>

              <h1 className="mt-3 font-serif text-3xl font-semibold text-ink sm:text-4xl">
                {checking ? 'Checking payment status…' : 'Still waiting for bank confirmation'}
              </h1>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-muted">
                UPI and bank confirmations occasionally take a few extra seconds. Your keepsake details stay safely saved while we confirm with PayU.
              </p>

              {verifyError && (
                <div
                  role="alert"
                  className="mx-auto mt-4 max-w-md rounded-2xl border border-crimson/35 bg-rose-soft/60 px-4 py-2.5 text-xs text-crimson-deep"
                >
                  {verifyError}
                </div>
              )}

              <div className="mt-6 flex flex-col items-stretch justify-center gap-2.5 sm:flex-row sm:items-center">
                <button
                  type="button"
                  data-testid="payu-pending-retry-btn"
                  disabled={checking}
                  aria-busy={checking}
                  onClick={() => void handleCheckStatus()}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-teal px-6 py-2.5 text-sm font-semibold text-ivory shadow-xs transition-colors hover:bg-teal-dark disabled:cursor-not-allowed disabled:opacity-65 whitespace-nowrap"
                >
                  {checking ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Checking payment status…</span>
                    </>
                  ) : (
                    <>
                      <RefreshCw className="h-4 w-4" aria-hidden="true" />
                      <span>Check Status Again</span>
                    </>
                  )}
                </button>
                <Link
                  to="/dashboard"
                  className="inline-flex min-h-[46px] items-center justify-center rounded-full border border-[#D8C39E] bg-ivory px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-parchment whitespace-nowrap"
                >
                  Back to My Gifts
                </Link>
              </div>
            </>
          )}

          {status === 'failed' && (
            <>
              <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-crimson/40 bg-rose-soft/75 px-3.5 py-1 text-xs font-semibold text-crimson-deep">
                <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Payment Not Completed</span>
              </div>

              <h1 className="mt-3 font-serif text-3xl font-semibold text-ink sm:text-4xl">
                We couldn&rsquo;t complete your payment
              </h1>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-muted">
                {verifyError ||
                  'No worries — your customised gift, letters, flowers, and photos are completely intact. You can retry checkout anytime.'}
              </p>

              <div className="mt-6 flex flex-col items-stretch justify-center gap-2.5 sm:flex-row sm:items-center">
                <Link
                  to={retryHref}
                  data-testid="payu-failed-retry-btn"
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-[#233529] px-6 py-2.5 text-sm font-semibold text-[#FAF7F0] shadow-xs transition-colors hover:bg-[#19271E] whitespace-nowrap"
                >
                  <span>Retry Checkout</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/dashboard"
                  className="inline-flex min-h-[46px] items-center justify-center rounded-full border border-[#D8C39E] bg-ivory px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-parchment whitespace-nowrap"
                >
                  Back to My Gifts
                </Link>
              </div>
            </>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-center gap-4 border-t border-hairline/75 pt-4">
            <button
              type="button"
              onClick={onDismiss}
              className="inline-flex min-h-[44px] items-center justify-center px-2 text-xs font-semibold text-ink-muted underline decoration-[#D8C39E] underline-offset-4 transition-colors hover:text-ink"
            >
              Return to Adorelet Home
            </button>
            <Link
              to="/contact"
              className="inline-flex min-h-[44px] items-center justify-center px-2 text-xs font-semibold text-teal underline decoration-[#D8C39E] underline-offset-4 transition-colors hover:text-teal-dark"
            >
              Need help? Contact Support
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
