import { useEffect } from 'react';
import { CheckCircle2, Clock3, AlertCircle, Printer, Receipt, X } from 'lucide-react';
import type { UserPaymentRecord } from '../../lib/payments';
import { formatInrFromPaise } from '../../utils/giftPricing';
import { WaxSealOrnament } from '../BrandMark';

interface PaymentReceiptModalProps {
  payment: UserPaymentRecord | null;
  accountEmail?: string | null;
  onClose: () => void;
}

function formatReceiptDateTime(iso?: string | null): string {
  if (!iso) return '—';
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(parsed));
}

function resolveReceiptAmountDisplay(payment: UserPaymentRecord): string {
  if (typeof payment.amount_paise === 'number' && payment.amount_paise > 0) {
    return formatInrFromPaise(payment.amount_paise);
  }
  const numericAmount = Number(payment.payment_amount);
  if (Number.isFinite(numericAmount) && numericAmount > 0) {
    return formatInrFromPaise(Math.round(numericAmount * 100));
  }
  return '₹0';
}

export function PaymentReceiptModal({
  payment,
  accountEmail,
  onClose,
}: PaymentReceiptModalProps) {
  useEffect(() => {
    if (!payment) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [payment, onClose]);

  if (!payment) return null;

  const effectiveStatus = payment.payment_status || payment.status;
  const isPremiumPurchase = payment.payment_type === 'premium_pass';
  const amountDisplay = resolveReceiptAmountDisplay(payment);
  const receiptDate = formatReceiptDateTime(payment.paid_at || payment.created_at);
  const featureLabel = isPremiumPurchase
    ? '30 gifts · 30-day pass'
    : `${payment.feature_count} ${
        payment.feature_count === 1 ? 'feature' : 'features'
      }`;

  const statusText =
    effectiveStatus === 'paid'
      ? 'Paid & Verified via PayU'
      : effectiveStatus === 'failed'
        ? 'Payment Failed'
        : 'Payment Pending';

  const statusBannerStyle =
    effectiveStatus === 'paid'
      ? 'border-teal/35 bg-teal-soft/45 text-teal-dark'
      : effectiveStatus === 'failed'
        ? 'border-rose/50 bg-rose-soft/35 text-crimson'
        : 'border-gold/50 bg-[#F5F0E6] text-ink';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-receipt-heading"
      data-testid="payment-receipt-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-ink/50 print:hidden"
      />

      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-[26px] border border-[#D8C39E] bg-[#FAF7F0] p-6 shadow-2xl sm:p-7 print:max-w-none print:border-0 print:shadow-none">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-2.5 rounded-[18px] border border-[#D8C39E]/55 print:hidden"
        />

        <div className="relative z-10">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <WaxSealOrnament tone="gold" size="sm" />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-subtle">
                  Adorelet Receipt
                </p>
                <h2
                  id="payment-receipt-heading"
                  className="font-serif text-2xl font-semibold text-ink"
                >
                  Payment Confirmation
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close payment receipt"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-hairline bg-ivory text-ink-muted transition-colors hover:border-gold/70 hover:text-ink print:hidden"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div
            className={`mt-5 flex items-center justify-between rounded-2xl border px-4 py-3 ${statusBannerStyle}`}
          >
            <div className="flex items-center gap-2 text-xs font-semibold">
              {effectiveStatus === 'paid' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : effectiveStatus === 'failed' ? (
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <Clock3 className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>{statusText}</span>
            </div>
            <span className="font-serif text-2xl font-bold text-ink tabular-nums">
              {amountDisplay}
            </span>
          </div>

          <dl className="mt-5 divide-y divide-hairline/75 rounded-2xl border border-[#D8C39E]/80 bg-ivory px-4 text-xs">
            <div className="flex items-center justify-between gap-3 py-3">
              <dt className="text-ink-muted">
                {isPremiumPurchase ? 'Pass Plan' : 'Gift Keepsake'}
              </dt>
              <dd className="max-w-[60%] truncate text-right font-semibold text-ink">
                {payment.gift_title ||
                  (isPremiumPurchase ? 'Adorelet Premium (30-Day Pass)' : payment.gift_id)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-3">
              <dt className="text-ink-muted">Pricing Tier</dt>
              <dd className="font-semibold text-ink">
                {featureLabel} ({amountDisplay} INR)
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-3">
              <dt className="text-ink-muted">Date &amp; Time</dt>
              <dd className="font-medium text-ink tabular-nums">{receiptDate}</dd>
            </div>
            {accountEmail && (
              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="text-ink-muted">Account</dt>
                <dd className="max-w-[62%] truncate font-medium text-ink">
                  {accountEmail}
                </dd>
              </div>
            )}
            <div className="flex items-center justify-between gap-3 py-3">
              <dt className="text-ink-muted">Payment Mode</dt>
              <dd className="font-semibold text-ink">
                {payment.payment_mode ||
                  (payment.payment_provider === 'adorelet_premium'
                    ? 'Adorelet Premium'
                    : payment.payment_provider === 'free_first_gift'
                      ? 'Free 1st Gift'
                      : 'PayU Hosted Checkout')}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-3">
              <dt className="text-ink-muted">PayU Payment ID</dt>
              <dd
                data-testid="receipt-payment-id"
                className="max-w-[58%] truncate font-mono text-[11px] font-semibold text-ink"
              >
                {payment.payu_mihpayid || 'Pending'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-3">
              <dt className="text-ink-muted">Transaction ID (txnid)</dt>
              <dd
                data-testid="receipt-txnid"
                className="max-w-[58%] truncate font-mono text-[11px] text-ink-muted"
              >
                {payment.txnid || '—'}
              </dd>
            </div>
          </dl>

          <p className="mt-4 flex items-start gap-2 text-[11px] leading-relaxed text-ink-muted">
            <Receipt className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal" aria-hidden="true" />
            <span>
              One-time keepsake publishing fee for a 90-day private link. Finalised keepsakes are read-only and non-refundable; contact support with your Transaction ID or PayU Payment ID for any duplicate or failed-charge inquiries.
            </span>
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5 print:hidden">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[42px] items-center justify-center rounded-full border border-hairline bg-ivory px-4 py-2 text-xs font-semibold text-ink transition-colors hover:bg-parchment"
            >
              Close
            </button>
            <button
              type="button"
              data-testid="print-receipt-btn"
              onClick={() => window.print()}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full bg-teal px-5 py-2 text-xs font-semibold text-ivory shadow-xs transition-colors hover:bg-teal-dark"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Print Receipt</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
