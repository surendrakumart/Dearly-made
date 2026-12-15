import { ScrapbookCraftTableHero } from '../components/home/ScrapbookCraftTableHero';
import { StartingPathsSection } from '../components/home/StartingPathsSection';
import { GiftGallerySection } from '../components/home/GiftGallerySection';

export function HomePage() {
  return (
    <>
      <ScrapbookCraftTableHero />
      <StartingPathsSection />
      <GiftGallerySection />
    </>
  );
}
