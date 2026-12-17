import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, Gift, Heart, Sparkles, X } from 'lucide-react';
import { useOnboarding } from './OnboardingContext';

export function WelcomeModal() {
  const { excluded, welcomeOpen, closeWelcomeModal, startFromWelcome } =
    useOnboarding();
  const primaryBtnRef = useRef<HTMLButtonElement | null>(null);

  const isOpen = !excluded && welcomeOpen;

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => {
      primaryBtnRef.current?.focus();
    }, 50);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeWelcomeModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, closeWelcomeModal]);

  if (!isOpen || typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <div
      data-testid="welcome-onboarding-modal"
      className="fixed inset-0 z-[85] flex items-center justify-center bg-[#19271E]/55 p-4 backdrop-blur-[2px]"
      onClick={closeWelcomeModal}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-modal-heading"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md overflow-hidden rounded-3xl border border-[#D8C39E] bg-[#FAF7F0] p-6 text-ink shadow-[0_28px_60px_-20px_rgba(25,39,30,0.48)] sm:p-7"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-2.5 rounded-[18px] border border-[#D8C39E]/45"
        />

        <button
          type="button"
          onClick={closeWelcomeModal}
          aria-label="Close welcome message"
          data-testid="welcome-close-btn"
          className="absolute right-4 top-4 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-parchment hover:text-ink"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="relative z-10">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C5D1C6] bg-[#EEF4EF] px-3 py-1 text-xs font-semibold text-[#233529]">
            <Sparkles className="h-3.5 w-3.5 text-[#2B6F71]" aria-hidden="true" />
            <span>Your 1st keepsake is free (all 5 features)</span>
          </span>

          <h2
            id="welcome-modal-heading"
            className="mt-4 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-[2rem]"
          >
            Welcome to Dearly Made.
          </h2>
          <p className="mt-1 font-hand text-2xl font-medium text-[#2B6F71]">
            Turn your feelings into something they can unwrap.
          </p>

          <ul className="mt-4 space-y-2.5 text-sm text-ink-muted">
            <li className="flex items-start gap-2.5">
              <Heart
                className="mt-0.5 h-4 w-4 shrink-0 text-[#B85C72]"
                aria-hidden="true"
              />
              <span>
                Combine handwritten letters, flowers, polaroids, voice notes, and playful surprises.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <Gift
                className="mt-0.5 h-4 w-4 shrink-0 text-[#2B6F71]"
                aria-hidden="true"
              />
              <span>
                Design freely with no sign-in required; seal a 90-day link &amp; QR code when ready.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <Sparkles
                className="mt-0.5 h-4 w-4 shrink-0 text-[#C99B53]"
                aria-hidden="true"
              />
              <span>
                Take a quick 7-step tour inside the Studio so you never miss a detail.
              </span>
            </li>
          </ul>

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <button
              ref={primaryBtnRef}
              type="button"
              onClick={startFromWelcome}
              data-testid="welcome-start-exploring-btn"
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full bg-[#2B6F71] px-5 py-2.5 text-sm font-semibold text-[#FAF7F0] shadow-xs transition-colors hover:bg-[#22585A]"
            >
              <span>Start exploring</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={closeWelcomeModal}
              data-testid="welcome-maybe-later-btn"
              className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[#D8C39E] bg-ivory px-4 py-2.5 text-xs font-semibold text-ink-muted transition-colors hover:bg-parchment hover:text-ink sm:text-sm"
            >
              Maybe later
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
