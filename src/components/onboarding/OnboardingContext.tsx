import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  DEFAULT_ONBOARDING_STATE,
  dismissOnboardingHint,
  isOnboardingExcludedRoute,
  loadOnboardingState,
  resolveAvailableStepIndex,
  resolvePostTutorialRedirectPath,
  saveOnboardingState,
  type OnboardingState,
} from '../../utils/onboardingState';
import {
  DASHBOARD_TOUR_STEPS,
  STUDIO_TOUR_STEPS,
  type StudioTourRequiredView,
  type TourId,
  type TourStepConfig,
} from './tourConfig';

export interface CreateTourBridge {
  prepareView: (view: StudioTourRequiredView) => void;
}

interface OnboardingContextValue {
  state: OnboardingState;
  excluded: boolean;
  welcomeOpen: boolean;
  helpOpen: boolean;
  activeTour: TourId | null;
  activeSteps: TourStepConfig[];
  stepIndex: number;
  currentStep: TourStepConfig | null;
  hasPreviousVisibleStep: boolean;
  openWelcomeModal: () => void;
  closeWelcomeModal: () => void;
  startFromWelcome: () => void;
  openHelp: () => void;
  closeHelp: () => void;
  startTour: (tourId: TourId) => void;
  nextStep: () => void;
  prevStep: () => void;
  skipTour: () => void;
  finishTour: () => void;
  dismissHint: (hintId: string) => void;
  isHintDismissed: (hintId: string) => boolean;
  resetOnboarding: () => void;
  registerCreateTourBridge: (bridge: CreateTourBridge | null) => void;
}

const OnboardingContext = createContext<OnboardingContextValue | null>(null);

function isElementVisible(selector: string): boolean {
  if (typeof document === 'undefined') return false;
  const el = document.querySelector(selector) as HTMLElement | null;
  if (!el) return false;
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
    return false;
  }
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

function getStepsForTour(tourId: TourId | null): TourStepConfig[] {
  if (tourId === 'studio') return STUDIO_TOUR_STEPS;
  if (tourId === 'dashboard') return DASHBOARD_TOUR_STEPS;
  return [];
}

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const excluded = isOnboardingExcludedRoute(location.pathname, location.search);

  const [state, setState] = useState<OnboardingState>(() => loadOnboardingState());
  const [welcomeOpen, setWelcomeOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [activeTour, setActiveTour] = useState<TourId | null>(null);
  const [stepIndex, setStepIndex] = useState(0);

  const createBridgeRef = useRef<CreateTourBridge | null>(null);
  const transitionTimerRef = useRef<number | null>(null);
  const autoTriggeredStudioRef = useRef(false);
  const autoTriggeredDashboardRef = useRef(false);
  const autoTriggeredWelcomeRef = useRef(false);

  const clearPendingTransition = useCallback(() => {
    if (transitionTimerRef.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = null;
    }
  }, []);

  const persistState = useCallback(
    (updater: (prev: OnboardingState) => OnboardingState) => {
      setState((prev) => {
        const next = updater(prev);
        return saveOnboardingState(next);
      });
    },
    []
  );

  // Immediately close any onboarding UI whenever navigating onto an excluded route
  useEffect(() => {
    if (excluded) {
      clearPendingTransition();
      setWelcomeOpen(false);
      setHelpOpen(false);
      setActiveTour(null);
    }
  }, [excluded, clearPendingTransition]);

  const markTourCompleted = useCallback(
    (tourId: TourId | null) => {
      if (!tourId) return;
      persistState((prev) => ({
        ...prev,
        studioCompleted: tourId === 'studio' ? true : prev.studioCompleted,
        dashboardCompleted:
          tourId === 'dashboard' ? true : prev.dashboardCompleted,
      }));
    },
    [persistState]
  );

  const completeAndRedirectHome = useCallback(
    (tourId: TourId | null) => {
      clearPendingTransition();
      setActiveTour(null);
      markTourCompleted(tourId);
      const target = resolvePostTutorialRedirectPath();
      if (location.pathname !== target) {
        navigate(target);
      }
    },
    [clearPendingTransition, markTourCompleted, location.pathname, navigate]
  );

  const activateStepWithFallback = useCallback(
    (tourId: TourId, candidateIndex: number, direction: 1 | -1) => {
      clearPendingTransition();
      const steps = getStepsForTour(tourId);
      if (candidateIndex < 0 || candidateIndex >= steps.length) {
        completeAndRedirectHome(tourId);
        return;
      }

      const candidate = steps[candidateIndex];
      if (tourId === 'studio' && candidate.requiredView && createBridgeRef.current) {
        createBridgeRef.current.prepareView(candidate.requiredView);
      }

      let attempts = 0;
      const pollForTarget = () => {
        if (isElementVisible(candidate.selector)) {
          setActiveTour(tourId);
          setStepIndex(candidateIndex);
          return;
        }
        attempts += 1;
        if (attempts < 10) {
          transitionTimerRef.current = window.setTimeout(pollForTarget, 45);
          return;
        }

        // Target is absent/hidden in current route state -> skip smoothly in navigation direction
        const nextAvailable = resolveAvailableStepIndex(
          steps,
          candidateIndex + direction,
          direction,
          (step) => {
            if (tourId === 'studio' && step.requiredView) {
              // Bridge-switched views become visible once switched, so consider them candidates
              return true;
            }
            return isElementVisible(step.selector);
          }
        );

        if (nextAvailable === null) {
          completeAndRedirectHome(tourId);
          return;
        }
        activateStepWithFallback(tourId, nextAvailable, direction);
      };

      transitionTimerRef.current = window.setTimeout(pollForTarget, 30);
    },
    [clearPendingTransition, completeAndRedirectHome]
  );

  const startTour = useCallback(
    (tourId: TourId) => {
      if (excluded) return;
      setWelcomeOpen(false);
      setHelpOpen(false);

      if (tourId === 'studio' && location.pathname !== '/create') {
        autoTriggeredStudioRef.current = true;
        navigate('/create');
        clearPendingTransition();
        transitionTimerRef.current = window.setTimeout(() => {
          activateStepWithFallback('studio', 0, 1);
        }, 280);
        return;
      }

      if (tourId === 'dashboard' && location.pathname !== '/dashboard') {
        autoTriggeredDashboardRef.current = true;
        navigate('/dashboard');
        clearPendingTransition();
        transitionTimerRef.current = window.setTimeout(() => {
          activateStepWithFallback('dashboard', 0, 1);
        }, 280);
        return;
      }

      activateStepWithFallback(tourId, 0, 1);
    },
    [
      excluded,
      location.pathname,
      navigate,
      clearPendingTransition,
      activateStepWithFallback,
    ]
  );

  const nextStep = useCallback(() => {
    if (!activeTour) return;
    const steps = getStepsForTour(activeTour);
    if (stepIndex + 1 >= steps.length) {
      completeAndRedirectHome(activeTour);
      return;
    }
    activateStepWithFallback(activeTour, stepIndex + 1, 1);
  }, [activeTour, stepIndex, activateStepWithFallback, completeAndRedirectHome]);

  const prevStep = useCallback(() => {
    if (!activeTour) return;
    if (stepIndex <= 0) return;
    activateStepWithFallback(activeTour, stepIndex - 1, -1);
  }, [activeTour, stepIndex, activateStepWithFallback]);

  const skipTour = useCallback(() => {
    completeAndRedirectHome(activeTour);
  }, [activeTour, completeAndRedirectHome]);

  const finishTour = useCallback(() => {
    completeAndRedirectHome(activeTour);
  }, [activeTour, completeAndRedirectHome]);

  const openWelcomeModal = useCallback(() => {
    if (excluded) return;
    setHelpOpen(false);
    setActiveTour(null);
    setWelcomeOpen(true);
  }, [excluded]);

  const closeWelcomeModal = useCallback(() => {
    setWelcomeOpen(false);
    persistState((prev) => ({ ...prev, welcomeSeen: true }));
    const target = resolvePostTutorialRedirectPath();
    if (location.pathname !== target) {
      navigate(target);
    }
  }, [persistState, location.pathname, navigate]);

  const startFromWelcome = useCallback(() => {
    setWelcomeOpen(false);
    persistState((prev) => ({ ...prev, welcomeSeen: true }));
    startTour('studio');
  }, [persistState, startTour]);

  const openHelp = useCallback(() => {
    if (excluded) return;
    setHelpOpen(true);
  }, [excluded]);

  const closeHelp = useCallback(() => {
    setHelpOpen(false);
  }, []);

  const dismissHint = useCallback(
    (hintId: string) => {
      persistState((prev) => dismissOnboardingHint(prev, hintId));
    },
    [persistState]
  );

  const isHintDismissed = useCallback(
    (hintId: string) => state.dismissedHints.includes(hintId),
    [state.dismissedHints]
  );

  const resetOnboarding = useCallback(() => {
    autoTriggeredWelcomeRef.current = false;
    autoTriggeredStudioRef.current = false;
    autoTriggeredDashboardRef.current = false;
    setState(saveOnboardingState({ ...DEFAULT_ONBOARDING_STATE, dismissedHints: [] }));
  }, []);

  const registerCreateTourBridge = useCallback((bridge: CreateTourBridge | null) => {
    createBridgeRef.current = bridge;
  }, []);

  // Auto-trigger first-visit Welcome Modal on / (never on excluded or ?payment= routes)
  useEffect(() => {
    if (excluded) return;
    if (location.pathname !== '/') return;
    if (state.welcomeSeen || autoTriggeredWelcomeRef.current || activeTour) return;

    autoTriggeredWelcomeRef.current = true;
    const timer = window.setTimeout(() => {
      setWelcomeOpen(true);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [excluded, location.pathname, state.welcomeSeen, activeTour]);

  // Auto-trigger Studio Tour on first Studio visit
  useEffect(() => {
    if (excluded) return;
    if (location.pathname !== '/create') return;
    if (state.studioCompleted || autoTriggeredStudioRef.current || activeTour) return;

    autoTriggeredStudioRef.current = true;
    const timer = window.setTimeout(() => {
      activateStepWithFallback('studio', 0, 1);
    }, 320);
    return () => window.clearTimeout(timer);
  }, [excluded, location.pathname, state.studioCompleted, activeTour, activateStepWithFallback]);

  // Auto-trigger Dashboard Tour on first Dashboard visit
  useEffect(() => {
    if (excluded) return;
    if (location.pathname !== '/dashboard') return;
    if (state.dashboardCompleted || autoTriggeredDashboardRef.current || activeTour) return;

    autoTriggeredDashboardRef.current = true;
    const timer = window.setTimeout(() => {
      activateStepWithFallback('dashboard', 0, 1);
    }, 380);
    return () => window.clearTimeout(timer);
  }, [excluded, location.pathname, state.dashboardCompleted, activeTour, activateStepWithFallback]);

  // Cancel any active tour if user navigates away from the tour's page manually
  useEffect(() => {
    if (!activeTour) return;
    if (activeTour === 'studio' && location.pathname !== '/create') {
      setActiveTour(null);
    } else if (activeTour === 'dashboard' && location.pathname !== '/dashboard') {
      setActiveTour(null);
    }
  }, [activeTour, location.pathname]);

  useEffect(() => clearPendingTransition, [clearPendingTransition]);

  const activeSteps = useMemo(() => getStepsForTour(activeTour), [activeTour]);
  const currentStep =
    activeTour && activeSteps[stepIndex] ? activeSteps[stepIndex] : null;
  const hasPreviousVisibleStep = stepIndex > 0;

  const value = useMemo<OnboardingContextValue>(
    () => ({
      state,
      excluded,
      welcomeOpen,
      helpOpen,
      activeTour,
      activeSteps,
      stepIndex,
      currentStep,
      hasPreviousVisibleStep,
      openWelcomeModal,
      closeWelcomeModal,
      startFromWelcome,
      openHelp,
      closeHelp,
      startTour,
      nextStep,
      prevStep,
      skipTour,
      finishTour,
      dismissHint,
      isHintDismissed,
      resetOnboarding,
      registerCreateTourBridge,
    }),
    [
      state,
      excluded,
      welcomeOpen,
      helpOpen,
      activeTour,
      activeSteps,
      stepIndex,
      currentStep,
      hasPreviousVisibleStep,
      openWelcomeModal,
      closeWelcomeModal,
      startFromWelcome,
      openHelp,
      closeHelp,
      startTour,
      nextStep,
      prevStep,
      skipTour,
      finishTour,
      dismissHint,
      isHintDismissed,
      resetOnboarding,
      registerCreateTourBridge,
    ]
  );

  return (
    <OnboardingContext.Provider value={value}>
      {children}
    </OnboardingContext.Provider>
  );
}

export function useOnboarding() {
  const ctx = useContext(OnboardingContext);
  if (!ctx) {
    throw new Error('useOnboarding must be used inside OnboardingProvider');
  }
  return ctx;
}
