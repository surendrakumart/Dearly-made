import { useEffect, useState, type FormEvent } from 'react';
import { Check, Flag, Loader2, X } from 'lucide-react';
import {
  GIFT_REPORT_REASONS,
  MAX_REPORT_DETAILS_LENGTH,
  submitGiftReport,
  type GiftReportReason,
} from '../../utils/giftTelemetry';

interface ReportGiftModalProps {
  open: boolean;
  giftSlug: string;
  onClose: () => void;
}

export function ReportGiftModal({
  open,
  giftSlug,
  onClose,
}: ReportGiftModalProps) {
  const [reason, setReason] = useState<GiftReportReason>(GIFT_REPORT_REASONS[0]);
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setReason(GIFT_REPORT_REASONS[0]);
    setDetails('');
    setSubmitting(false);
    setSubmitted(false);
    setErrorMessage(null);
  }, [open, giftSlug]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setErrorMessage(null);

    const result = await submitGiftReport({
      giftSlug,
      reason,
      details,
    });

    setSubmitting(false);
    if (!result.ok) {
      setErrorMessage(
        result.errorMessage ||
          'Could not submit your report right now. Please try again.'
      );
      return;
    }

    setSubmitted(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-gift-modal-title"
      data-testid="report-gift-modal"
      className="fixed inset-0 z-[120] flex items-center justify-center bg-[#18241C]/58 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-md rounded-3xl border border-[#D8C39E] bg-[#FAF7F0] p-6 text-[#233329] shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-soft/75 text-crimson-deep">
              <Flag className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="report-gift-modal-title"
                className="font-serif text-xl font-semibold text-[#233329]"
              >
                Report this keepsake
              </h2>
              <p className="text-xs text-ink-muted">
                Help us keep Dearly Made respectful and safe.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close report dialog"
            data-testid="report-modal-close"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#D8C39E]/80 bg-ivory text-ink-muted transition-colors hover:border-[#233529]/50 hover:text-ink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {submitted ? (
          <div
            role="status"
            data-testid="report-gift-confirmation"
            className="mt-5 rounded-2xl border border-[#C5D1C6] bg-[#EEF4EF] p-5 text-center"
          >
            <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-full bg-teal text-ivory">
              <Check className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="mt-3 font-serif text-lg font-semibold text-[#233329]">
              Thank you for letting us know
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              Your report has been recorded for review. We take safety concerns seriously and investigate promptly.
            </p>
            <button
              type="button"
              onClick={onClose}
              data-testid="report-confirmation-done"
              className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#233529] px-6 py-2 text-xs font-semibold text-[#FAF7F0] transition-colors hover:bg-[#19271F]"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-4">
            <fieldset>
              <legend className="text-xs font-semibold text-ink">
                Why are you reporting this gift?
              </legend>
              <div className="mt-2.5 space-y-2">
                {GIFT_REPORT_REASONS.map((option) => {
                  const checked = reason === option;
                  return (
                    <label
                      key={option}
                      className={`flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition-colors ${
                        checked
                          ? 'border-[#233529] bg-[#F3EFE4] font-semibold text-[#233329]'
                          : 'border-[#D8C39E]/80 bg-ivory text-ink-muted hover:border-[#233529]/45'
                      }`}
                    >
                      <input
                        type="radio"
                        name="report-reason"
                        value={option}
                        checked={checked}
                        onChange={() => setReason(option)}
                        className="h-4 w-4 accent-[#233529]"
                      />
                      <span>{option}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div>
              <label
                htmlFor="report-gift-details"
                className="flex items-center justify-between text-xs font-semibold text-ink"
              >
                <span>Additional details (optional)</span>
                <span className="font-normal text-ink-subtle tabular-nums">
                  {details.length}/{MAX_REPORT_DETAILS_LENGTH}
                </span>
              </label>
              <textarea
                id="report-gift-details"
                rows={3}
                maxLength={MAX_REPORT_DETAILS_LENGTH}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Share anything helpful for our review team…"
                className="mt-1.5 w-full rounded-xl border border-[#D8C39E] bg-ivory px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle"
              />
            </div>

            {errorMessage && (
              <p
                role="alert"
                data-testid="report-gift-error"
                className="rounded-xl border border-[#E0B0B7] bg-[#FBF1F2] px-3 py-2 text-xs font-semibold text-[#8B1E24]"
              >
                {errorMessage}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[#D8C39E] bg-ivory px-4 py-2 text-xs font-semibold text-ink transition-colors hover:bg-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                data-testid="report-gift-submit"
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-crimson px-5 py-2 text-xs font-semibold text-ivory shadow-xs transition-colors hover:bg-crimson/90 disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    <span>Sending…</span>
                  </>
                ) : (
                  <span>Submit Report</span>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
