import { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { Analytics } from '@vercel/analytics/react';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { AuthProvider } from './lib/auth';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OnboardingProvider } from './components/onboarding/OnboardingContext';
import { OnboardingCoordinator } from './components/onboarding/OnboardingCoordinator';
import { sanitizeAnalyticsEvent } from './lib/monitoring';

const CreatePage = lazy(() =>
  import('./pages/CreatePage').then((m) => ({ default: m.CreatePage }))
);
const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const GiftPage = lazy(() =>
  import('./pages/GiftPage').then((m) => ({ default: m.GiftPage }))
);
const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const PrivacyPage = lazy(() =>
  import('./pages/PrivacyPage').then((m) => ({ default: m.PrivacyPage }))
);
const TermsPage = lazy(() =>
  import('./pages/TermsPage').then((m) => ({ default: m.TermsPage }))
);
const RefundsPage = lazy(() =>
  import('./pages/RefundsPage').then((m) => ({ default: m.RefundsPage }))
);
const SupportPage = lazy(() =>
  import('./pages/SupportPage').then((m) => ({ default: m.SupportPage }))
);

function RouteLoadingFallback() {
  return (
    <div
      data-testid="route-loading-fallback"
      className="flex min-h-[70dvh] w-full items-center justify-center px-4 py-16"
    >
      <div className="flex flex-col items-center rounded-3xl border border-[#D8C39E]/85 bg-[#FAF7F0] px-8 py-6 text-center shadow-[0_18px_40px_-24px_rgba(25,39,30,0.22)]">
        <span
          aria-hidden="true"
          className="h-7 w-7 animate-spin rounded-full border-2 border-[#D8C39E] border-t-[#233529]"
        />
        <p className="mt-3 font-hand text-xl text-[#233329]">
          Opening your stationery desk&hellip;
        </p>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary variant="app" scopeName="app_root">
        <AuthProvider>
          <BrowserRouter>
            <OnboardingProvider>
              <Suspense fallback={<RouteLoadingFallback />}>
                <Routes>
                  <Route element={<Layout />}>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/create" element={<CreatePage />} />
                    <Route path="/dashboard" element={<DashboardPage />} />
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/privacy" element={<PrivacyPage />} />
                    <Route path="/terms" element={<TermsPage />} />
                    <Route path="/refunds" element={<RefundsPage />} />
                    <Route path="/contact" element={<SupportPage />} />
                    <Route path="/support" element={<SupportPage />} />
                    <Route path="/gift/:id" element={<GiftPage />} />
                    <Route path="*" element={<NotFoundPage />} />
                  </Route>
                </Routes>
              </Suspense>
              <OnboardingCoordinator />
            </OnboardingProvider>
          </BrowserRouter>
        </AuthProvider>
      </ErrorBoundary>
      <Analytics beforeSend={sanitizeAnalyticsEvent} />
    </MotionConfig>
  );
}
