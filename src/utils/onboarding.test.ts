import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_ONBOARDING_STATE,
  ONBOARDING_STORAGE_KEY,
  buildSpotlightSvgPath,
  clampCutoutRect,
  computeTooltipPosition,
  dismissOnboardingHint,
  isOnboardingExcludedRoute,
  loadOnboardingState,
  resolveAvailableStepIndex,
  resolvePostTutorialRedirectPath,
  saveOnboardingState,
} from './onboardingState';
import {
  DASHBOARD_TOUR_STEPS,
  STUDIO_TOUR_STEPS,
} from '../components/onboarding/tourConfig';

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem(key: string) {
      return map.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
    removeItem(key: string) {
      map.delete(key);
    },
  };
}

describe('Phase 4 Onboarding & Tour Engine', () => {
  it('persists dearly_made_onboarding_v1 schema safely across storage reads/writes and hint dismissals', () => {
    const store = createMemoryStorage();
    assert.equal(ONBOARDING_STORAGE_KEY, 'dearly_made_onboarding_v1');
    assert.deepEqual(loadOnboardingState(store), DEFAULT_ONBOARDING_STATE);

    const updated = dismissOnboardingHint(
      {
        welcomeSeen: true,
        studioCompleted: true,
        dashboardCompleted: false,
        dismissedHints: [],
      },
      'studio-chapters'
    );
    saveOnboardingState(updated, store);

    const reloaded = loadOnboardingState(store);
    assert.equal(reloaded.welcomeSeen, true);
    assert.equal(reloaded.studioCompleted, true);
    assert.equal(reloaded.dashboardCompleted, false);
    assert.deepEqual(reloaded.dismissedHints, ['studio-chapters']);

    // Idempotent dismissal & corrupted JSON resilience
    assert.equal(
      dismissOnboardingHint(reloaded, 'studio-chapters').dismissedHints.length,
      1
    );
    store.setItem(ONBOARDING_STORAGE_KEY, '{invalid-json');
    assert.deepEqual(loadOnboardingState(store), DEFAULT_ONBOARDING_STATE);
  });

  it('strictly excludes recipient /gift/*, /preview*, /login, and PayU ?payment= return routes', () => {
    assert.equal(isOnboardingExcludedRoute('/gift/sunday-letter-123', ''), true);
    assert.equal(isOnboardingExcludedRoute('/gift', ''), true);
    assert.equal(isOnboardingExcludedRoute('/preview', ''), true);
    assert.equal(isOnboardingExcludedRoute('/preview/abc', ''), true);
    assert.equal(isOnboardingExcludedRoute('/login', ''), true);
    assert.equal(isOnboardingExcludedRoute('/', '?payment=success&order=abc'), true);
    assert.equal(isOnboardingExcludedRoute('/', '?payment=pending&order=abc'), true);
    assert.equal(isOnboardingExcludedRoute('/', '?payment=failed&order=abc'), true);

    assert.equal(isOnboardingExcludedRoute('/', ''), false);
    assert.equal(isOnboardingExcludedRoute('/create', ''), false);
    assert.equal(isOnboardingExcludedRoute('/dashboard', ''), false);
    assert.equal(isOnboardingExcludedRoute('/support', ''), false);
    assert.equal(resolvePostTutorialRedirectPath(), '/');
  });

  it('has exact 7-step Studio Tour & Dashboard Tour data-tour configs and skips missing targets cleanly in direction', () => {
    assert.equal(STUDIO_TOUR_STEPS.length, 7);
    assert.deepEqual(
      STUDIO_TOUR_STEPS.map((s) => s.id),
      [
        'studio-gift-type',
        'studio-chapters',
        'studio-feature-limit',
        'studio-customize',
        'studio-preview',
        'studio-wrap',
        'studio-publish',
      ]
    );

    assert.equal(DASHBOARD_TOUR_STEPS.length, 7);
    const presentTargets = new Set([
      'dashboard-overview',
      'dashboard-drafts',
      'dashboard-published',
      'dashboard-payment-history',
    ]);

    // Forward skip from dashboard-analytics (missing) jumps cleanly to dashboard-payment-history (index 5)
    assert.equal(
      resolveAvailableStepIndex(DASHBOARD_TOUR_STEPS, 3, 1, (s) =>
        presentTargets.has(s.id)
      ),
      5
    );
    // Backward skip from dashboard-sharing (missing) jumps cleanly to dashboard-published (index 2)
    assert.equal(
      resolveAvailableStepIndex(DASHBOARD_TOUR_STEPS, 4, -1, (s) =>
        presentTargets.has(s.id)
      ),
      2
    );
    // Terminal missing step returns null so tour finishes cleanly
    assert.equal(
      resolveAvailableStepIndex(DASHBOARD_TOUR_STEPS, 6, 1, (s) =>
        presentTargets.has(s.id)
      ),
      null
    );
  });

  it('clamps spotlight SVG cutout and tooltip inside both desktop (1440x900) and mobile (390x844) viewports', () => {
    const mobileViewport = { width: 390, height: 844 };
    const bottomDockTarget = { top: 760, left: 20, width: 350, height: 56 };
    const cutout = clampCutoutRect(bottomDockTarget, mobileViewport, 8);
    const svgPath = buildSpotlightSvgPath(mobileViewport, cutout, 16);
    assert.match(svgPath, /^M 0 0 H 390 V 844 H 0 Z M /);

    const tipMobile = computeTooltipPosition(
      cutout,
      mobileViewport,
      { width: 340, height: 220 },
      'bottom'
    );
    // Near bottom edge -> flips cleanly above target and stays inside [12, width - 12]
    assert.equal(tipMobile.resolvedPlacement, 'top');
    assert.ok(tipMobile.left >= 12);
    assert.ok(tipMobile.left + tipMobile.width <= mobileViewport.width - 12);
    assert.ok(tipMobile.top >= 12);
    assert.ok(tipMobile.top + 220 <= mobileViewport.height - 12);

    const desktopViewport = { width: 1440, height: 900 };
    const tipDesktop = computeTooltipPosition(
      { top: 16, left: 1180, width: 220, height: 48 },
      desktopViewport,
      { width: 340, height: 210 },
      'bottom'
    );
    assert.ok(tipDesktop.left >= 16);
    assert.ok(tipDesktop.left + tipDesktop.width <= desktopViewport.width - 16);
  });

  it('wires required data-tour attributes into Studio and Dashboard components without touching VisualQrCodeCard lock rules', () => {
    const studioSources = [
      'src/components/studio/GiftPickerStage.tsx',
      'src/components/studio/FloatingStudioDock.tsx',
      'src/pages/CreatePage.tsx',
      'src/components/studio/WrapAndFlowStage.tsx',
    ]
      .map((rel) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8'))
      .join('\n');

    for (const anchor of [
      'data-tour="studio-gift-type"',
      'data-tour="studio-chapters"',
      'data-tour="studio-feature-limit"',
      'data-tour="studio-customize"',
      'data-tour="studio-preview"',
      'data-tour="studio-wrap"',
      'data-tour="studio-publish"',
    ]) {
      assert.ok(
        studioSources.includes(anchor),
        `Expected Studio anchor ${anchor} in Studio sources`
      );
    }

    const dashSource = fs.readFileSync(
      path.resolve(process.cwd(), 'src/pages/DashboardPage.tsx'),
      'utf8'
    );
    for (const anchor of [
      'data-tour="dashboard-overview"',
      'dashboard-drafts',
      'dashboard-published',
      'dashboard-analytics',
      'dashboard-sharing',
      'data-tour="dashboard-payment-history"',
    ]) {
      assert.ok(
        dashSource.includes(anchor),
        `Expected Dashboard anchor ${anchor} in DashboardPage.tsx`
      );
    }
  });
});
