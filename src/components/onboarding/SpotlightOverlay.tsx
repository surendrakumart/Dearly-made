import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, Check, Sparkles, X } from 'lucide-react';
import {
  buildSpotlightSvgPath,
  clampCutoutRect,
  computeTooltipPosition,
  type RectBox,
  type ViewportSize,
} from '../../utils/onboardingState';
import { useOnboarding } from './OnboardingContext';

const DEFAULT_TOOLTIP_WIDTH = 340;
const DEFAULT_TOOLTIP_HEIGHT = 210;

export function SpotlightOverlay() {
  const {
    excluded,
    activeTour,
    activeSteps,
    stepIndex,
    currentStep,
    hasPreviousVisibleStep,
    nextStep,
    prevStep,
    skipTour,
    finishTour,
  } = useOnboarding();

  const [viewport, setViewport] = useState<ViewportSize>(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));
  const [targetRect, setTargetRect] = useState<RectBox | null>(null);
  const [tooltipSize, setTooltipSize] = useState({
    width: DEFAULT_TOOLTIP_WIDTH,
    height: DEFAULT_TOOLTIP_HEIGHT,
  });

  const tooltipRef = useRef<HTMLDivElement | null>(null);
  const primaryBtnRef = useRef<HTMLButtonElement | null>(null);
  const prevFocusedRef = useRef<HTMLElement | null>(null);

  const isOpen = !excluded && Boolean(activeTour && currentStep);
  const isLastStep = stepIndex >= activeSteps.length - 1;

  // Save & restore focus cleanly across Spotlight lifecycle
  useEffect(() => {
    if (!isOpen) return;
    prevFocusedRef.current = document.activeElement as HTMLElement | null;
    const focusTimer = window.setTimeout(() => {
      primaryBtnRef.current?.focus({ preventScroll: true });
    }, 60);
    return () => {
      window.clearTimeout(focusTimer);
      prevFocusedRef.current?.focus?.({ preventScroll: true });
    };
  }, [isOpen]);

  // Smooth scroll current target into comfortable view on step change
  useEffect(() => {
    if (!isOpen || !currentStep) return;
    const el = document.querySelector(currentStep.selector) as HTMLElement | null;
    if (!el) return;
    try {
      el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
    } catch {
      el.scrollIntoView();
    }
  }, [isOpen, currentStep]);

  // Track target geometry using ResizeObserver + scroll + window resize
  useLayoutEffect(() => {
    if (!isOpen || !currentStep) {
      setTargetRect(null);
      return;
    }

    const measure = () => {
      setViewport({
        width: window.innerWidth,
        height: window.innerHeight,
      });
      const targetEl = document.querySelector(
        currentStep.selector
      ) as HTMLElement | null;
      if (!targetEl) {
        setTargetRect(null);
        return;
      }
      const r = targetEl.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) {
        setTargetRect(null);
        return;
      }
      setTargetRect({
        top: r.top,
        left: r.left,
        width: r.width,
        height: r.height,
      });

      if (tooltipRef.current) {
        const tipRect = tooltipRef.current.getBoundingClientRect();
        if (tipRect.width > 0 && tipRect.height > 0) {
          setTooltipSize({
            width: Math.round(tipRect.width),
            height: Math.round(tipRect.height),
          });
        }
      }
    };

    measure();
    const rafId = window.requestAnimationFrame(measure);
    const settleTimer = window.setTimeout(measure, 180);

    const targetEl = document.querySelector(
      currentStep.selector
    ) as HTMLElement | null;
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(measure);
      if (targetEl) observer.observe(targetEl);
      if (tooltipRef.current) observer.observe(tooltipRef.current);
      observer.observe(document.documentElement);
    }

    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, { capture: true, passive: true });

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(settleTimer);
      observer?.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, { capture: true });
    };
  }, [isOpen, currentStep, stepIndex]);

  // Keyboard shortcuts & focus containment inside the spotlight card
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        skipTour();
        return;
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        if (isLastStep) {
          finishTour();
        } else {
          nextStep();
        }
        return;
      }
      if (event.key === 'ArrowLeft' && hasPreviousVisibleStep) {
        event.preventDefault();
        prevStep();
        return;
      }
      if (event.key === 'Tab' && tooltipRef.current) {
        const focusable = Array.from(
          tooltipRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    isOpen,
    isLastStep,
    hasPreviousVisibleStep,
    skipTour,
    finishTour,
    nextStep,
    prevStep,
  ]);

  if (!isOpen || !currentStep || typeof document === 'undefined') {
    return null;
  }

  const cutout = targetRect ? clampCutoutRect(targetRect, viewport, 8) : null;
  const svgPath = buildSpotlightSvgPath(viewport, cutout, 16);
  const tooltipLayout = computeTooltipPosition(
    cutout,
    viewport,
    {
      width: Math.min(340, Math.max(260, viewport.width - 24)),
      height: tooltipSize.height || DEFAULT_TOOLTIP_HEIGHT,
    },
    currentStep.placement ?? 'bottom'
  );

  return createPortal(
    <div
      data-testid="onboarding-spotlight-portal"
      data-tour-id={activeTour}
      data-step-id={currentStep.id}
      className="fixed inset-0 z-[90]"
    >
      {/* Single SVG Path Cutout Backdrop */}
      <svg
        aria-hidden="true"
        className="fixed inset-0 h-full w-full"
        width={viewport.width}
        height={viewport.height}
        viewBox={`0 0 ${viewport.width} ${viewport.height}`}
        onClick={skipTour}
      >
        <path
          d={svgPath}
          fillRule="evenodd"
          clipRule="evenodd"
          fill="rgba(25, 39, 30, 0.58)"
        />
      </svg>

      {/* Antique Gold Cutout Highlight Ring */}
      {cutout && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed rounded-2xl border-2 border-[#D8C39E] shadow-[0_0_0_4px_rgba(250,247,240,0.22)] transition-all duration-200"
          style={{
            top: cutout.top,
            left: cutout.left,
            width: cutout.width,
            height: cutout.height,
          }}
        />
      )}

      {/* Botanical Linen Spotlight Tooltip Card */}
      <div
        ref={tooltipRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="spotlight-step-title"
        aria-describedby="spotlight-step-desc"
        data-testid="spotlight-tooltip-card"
        style={{
          top: tooltipLayout.top,
          left: tooltipLayout.left,
          width: tooltipLayout.width,
        }}
        className="fixed z-[92] rounded-3xl border border-[#D8C39E] bg-[#FAF7F0] p-4 text-ink shadow-[0_24px_56px_-18px_rgba(25,39,30,0.45)] transition-all duration-200 sm:p-5"
      >
        <div className="flex items-start justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D8C39E]/80 bg-[#F2ECDF] px-2.5 py-0.5 text-[11px] font-semibold text-[#233529] tabular-nums">
            <Sparkles className="h-3 w-3 text-[#2B6F71]" aria-hidden="true" />
            <span>
              Step {stepIndex + 1} of {activeSteps.length}
            </span>
          </span>

          <button
            type="button"
            onClick={skipTour}
            aria-label="Skip guided tour"
            data-testid="spotlight-close-btn"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-parchment hover:text-ink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <h2
          id="spotlight-step-title"
          className="mt-2.5 font-serif text-xl font-semibold leading-snug text-ink sm:text-2xl"
        >
          {currentStep.title}
        </h2>
        <p
          id="spotlight-step-desc"
          className="mt-1.5 text-xs leading-relaxed text-ink-muted sm:text-[13px]"
        >
          {currentStep.description}
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#D8C39E]/65 pt-3">
          <button
            type="button"
            onClick={skipTour}
            data-testid="spotlight-skip-btn"
            className="text-xs font-semibold text-ink-subtle transition-colors hover:text-ink"
          >
            Skip tour
          </button>

          <div className="flex items-center gap-2">
            {hasPreviousVisibleStep && (
              <button
                type="button"
                onClick={prevStep}
                data-testid="spotlight-back-btn"
                className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[#D8C39E] bg-ivory px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:bg-parchment"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Back</span>
              </button>
            )}

            <button
              ref={primaryBtnRef}
              type="button"
              onClick={isLastStep ? finishTour : nextStep}
              data-testid="spotlight-next-btn"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[#2B6F71] px-4 py-1.5 text-xs font-semibold text-[#FAF7F0] shadow-xs transition-colors hover:bg-[#22585A]"
            >
              <span>{isLastStep ? 'Finish' : 'Next'}</span>
              {isLastStep ? (
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
