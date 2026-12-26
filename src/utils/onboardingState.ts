export const ONBOARDING_STORAGE_KEY = 'dearly_made_onboarding_v1';

export interface OnboardingState {
  welcomeSeen: boolean;
  studioCompleted: boolean;
  dashboardCompleted: boolean;
  dismissedHints: string[];
}

export const DEFAULT_ONBOARDING_STATE: OnboardingState = {
  welcomeSeen: false,
  studioCompleted: false,
  dashboardCompleted: false,
  dismissedHints: [],
};

export interface RectBox {
  top: number;
  left: number;
  width: number;
  height: number;
}

export interface ViewportSize {
  width: number;
  height: number;
}

export type TooltipPlacement = 'top' | 'bottom' | 'left' | 'right' | 'center';

export interface ComputedTooltipLayout {
  top: number;
  left: number;
  width: number;
  resolvedPlacement: TooltipPlacement;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

function getSafeStorage(storage?: StorageLike | null): StorageLike | null {
  if (storage !== undefined) return storage;
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function normalizeOnboardingState(raw: unknown): OnboardingState {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_ONBOARDING_STATE, dismissedHints: [] };
  }
  const obj = raw as Record<string, unknown>;
  const dismissedHints = Array.isArray(obj.dismissedHints)
    ? Array.from(
        new Set(
          obj.dismissedHints.filter(
            (item): item is string => typeof item === 'string' && item.trim().length > 0
          )
        )
      )
    : [];

  return {
    welcomeSeen: Boolean(obj.welcomeSeen),
    studioCompleted: Boolean(obj.studioCompleted),
    dashboardCompleted: Boolean(obj.dashboardCompleted),
    dismissedHints,
  };
}

export function loadOnboardingState(storage?: StorageLike | null): OnboardingState {
  const store = getSafeStorage(storage);
  if (!store) return { ...DEFAULT_ONBOARDING_STATE, dismissedHints: [] };
  try {
    const raw = store.getItem(ONBOARDING_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_ONBOARDING_STATE, dismissedHints: [] };
    return normalizeOnboardingState(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_ONBOARDING_STATE, dismissedHints: [] };
  }
}

export function saveOnboardingState(
  state: OnboardingState,
  storage?: StorageLike | null
): OnboardingState {
  const normalized = normalizeOnboardingState(state);
  const store = getSafeStorage(storage);
  if (store) {
    try {
      store.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // Ignore storage quota / private-mode write errors
    }
  }
  return normalized;
}

export function dismissOnboardingHint(
  state: OnboardingState,
  hintId: string
): OnboardingState {
  if (!hintId || state.dismissedHints.includes(hintId)) {
    return state;
  }
  return {
    ...state,
    dismissedHints: [...state.dismissedHints, hintId],
  };
}

/**
 * Strictly exclude recipient gift viewing/unwrapping routes, preview overlays,
 * login, and PayU payment return screens from any onboarding modal, tour, hint, or Help UI.
 */
export function isOnboardingExcludedRoute(
  pathname: string,
  search = ''
): boolean {
  const normalizedPath = (pathname || '/').split('?')[0];

  if (
    normalizedPath === '/gift' ||
    normalizedPath.startsWith('/gift/') ||
    normalizedPath === '/preview' ||
    normalizedPath.startsWith('/preview/') ||
    normalizedPath === '/login' ||
    normalizedPath.startsWith('/login/')
  ) {
    return true;
  }

  if (search) {
    const cleanSearch = search.startsWith('?') ? search.slice(1) : search;
    const params = new URLSearchParams(cleanSearch);
    const paymentState = params.get('payment');
    if (paymentState && paymentState.trim().length > 0) {
      return true;
    }
  }

  return false;
}

export function resolvePostTutorialRedirectPath(): string {
  return '/';
}

export function resolveAvailableStepIndex<T extends { id: string }>(
  steps: readonly T[],
  startIndex: number,
  direction: 1 | -1,
  isAvailable: (step: T, index: number) => boolean
): number | null {
  if (!steps.length) return null;
  let idx = Math.max(0, Math.min(steps.length - 1, startIndex));
  while (idx >= 0 && idx < steps.length) {
    if (isAvailable(steps[idx], idx)) {
      return idx;
    }
    idx += direction;
  }
  return null;
}

export function buildSpotlightSvgPath(
  viewport: ViewportSize,
  cutout: RectBox | null,
  radius = 16
): string {
  const vw = Math.max(1, Math.round(viewport.width));
  const vh = Math.max(1, Math.round(viewport.height));
  const outer = `M 0 0 H ${vw} V ${vh} H 0 Z`;

  if (!cutout || cutout.width <= 0 || cutout.height <= 0) {
    return outer;
  }

  const x = Math.max(0, cutout.left);
  const y = Math.max(0, cutout.top);
  const w = Math.max(8, Math.min(vw - x, cutout.width));
  const h = Math.max(8, Math.min(vh - y, cutout.height));
  const r = Math.max(0, Math.min(radius, w / 2, h / 2));

  const inner = [
    `M ${x + r} ${y}`,
    `H ${x + w - r}`,
    `A ${r} ${r} 0 0 1 ${x + w} ${y + r}`,
    `V ${y + h - r}`,
    `A ${r} ${r} 0 0 1 ${x + w - r} ${y + h}`,
    `H ${x + r}`,
    `A ${r} ${r} 0 0 1 ${x} ${y + h - r}`,
    `V ${y + r}`,
    `A ${r} ${r} 0 0 1 ${x + r} ${y}`,
    'Z',
  ].join(' ');

  return `${outer} ${inner}`;
}

export function clampCutoutRect(
  rect: RectBox,
  viewport: ViewportSize,
  padding = 8
): RectBox {
  const left = Math.max(4, rect.left - padding);
  const top = Math.max(4, rect.top - padding);
  const right = Math.min(viewport.width - 4, rect.left + rect.width + padding);
  const bottom = Math.min(viewport.height - 4, rect.top + rect.height + padding);

  return {
    left,
    top,
    width: Math.max(16, right - left),
    height: Math.max(16, bottom - top),
  };
}

export function computeTooltipPosition(
  targetRect: RectBox | null,
  viewport: ViewportSize,
  tooltipSize: { width: number; height: number },
  preferredPlacement: TooltipPlacement = 'bottom'
): ComputedTooltipLayout {
  const edgeMargin = viewport.width < 460 ? 12 : 16;
  const maxAllowedWidth = Math.max(240, viewport.width - edgeMargin * 2);
  const width = Math.min(tooltipSize.width, maxAllowedWidth);
  const height = Math.min(tooltipSize.height, viewport.height - edgeMargin * 2);
  const gap = 14;

  if (!targetRect || preferredPlacement === 'center') {
    return {
      left: Math.round((viewport.width - width) / 2),
      top: Math.max(
        edgeMargin,
        Math.round((viewport.height - height) / 2)
      ),
      width,
      resolvedPlacement: 'center',
    };
  }

  const targetCenterX = targetRect.left + targetRect.width / 2;
  const targetCenterY = targetRect.top + targetRect.height / 2;

  const spaceAbove = targetRect.top - edgeMargin;
  const spaceBelow = viewport.height - (targetRect.top + targetRect.height) - edgeMargin;
  const spaceLeft = targetRect.left - edgeMargin;
  const spaceRight = viewport.width - (targetRect.left + targetRect.width) - edgeMargin;

  let resolved: TooltipPlacement = preferredPlacement;
  if (viewport.width < 640 && (resolved === 'left' || resolved === 'right')) {
    resolved = spaceBelow >= spaceAbove ? 'bottom' : 'top';
  }

  if (resolved === 'bottom' && spaceBelow < height + gap && spaceAbove > spaceBelow) {
    resolved = 'top';
  } else if (resolved === 'top' && spaceAbove < height + gap && spaceBelow > spaceAbove) {
    resolved = 'bottom';
  } else if (resolved === 'right' && spaceRight < width + gap && spaceLeft >= width + gap) {
    resolved = 'left';
  } else if (resolved === 'left' && spaceLeft < width + gap && spaceRight >= width + gap) {
    resolved = 'right';
  }

  let top = 0;
  let left = 0;

  if (resolved === 'top') {
    left = targetCenterX - width / 2;
    top = targetRect.top - gap - height;
  } else if (resolved === 'bottom') {
    left = targetCenterX - width / 2;
    top = targetRect.top + targetRect.height + gap;
  } else if (resolved === 'left') {
    left = targetRect.left - gap - width;
    top = targetCenterY - height / 2;
  } else if (resolved === 'right') {
    left = targetRect.left + targetRect.width + gap;
    top = targetCenterY - height / 2;
  }

  const clampedLeft = Math.max(
    edgeMargin,
    Math.min(viewport.width - width - edgeMargin, Math.round(left))
  );
  const clampedTop = Math.max(
    edgeMargin,
    Math.min(viewport.height - height - edgeMargin, Math.round(top))
  );

  return {
    left: clampedLeft,
    top: clampedTop,
    width,
    resolvedPlacement: resolved,
  };
}
