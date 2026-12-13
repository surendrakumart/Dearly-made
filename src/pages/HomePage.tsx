import { ScrapbookCraftTableHero } from '../components/home/ScrapbookCraftTableHero';
import { StartingPathsSection } from '../components/home/StartingPathsSection';
import { GiftGallerySection } from '../components/home/GiftGallerySection';
import { HowItWorksSection } from '../components/home/HowItWorksSection';

export function HomePage() {
  return (
    <>
      <ScrapbookCraftTableHero />
      <StartingPathsSection />
      <GiftGallerySection />
      <HowItWorksSection />
    </>
  );
}
