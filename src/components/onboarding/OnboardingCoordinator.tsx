import { HelpButtonAndPanel } from './HelpButtonAndPanel';
import { SpotlightOverlay } from './SpotlightOverlay';
import { WelcomeModal } from './WelcomeModal';

export function OnboardingCoordinator() {
  return (
    <>
      <WelcomeModal />
      <SpotlightOverlay />
      <HelpButtonAndPanel />
    </>
  );
}
