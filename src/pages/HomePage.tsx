import { useSearchParams } from 'react-router-dom';
import { ScrapbookCraftTableHero } from '../components/home/ScrapbookCraftTableHero';
import { StartingPathsSection } from '../components/home/StartingPathsSection';
import { GiftGallerySection } from '../components/home/GiftGallerySection';
import {
  PayuReturnScreen,
  type PayuReturnState,
} from '../components/payments/PayuReturnScreen';

function parsePaymentReturnState(raw: string | null): PayuReturnState | null {
  if (raw === 'success' || raw === 'pending' || raw === 'failed') {
    return raw;
  }
  return null;
}

export function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const paymentState = parsePaymentReturnState(searchParams.get('payment'));
  const orderId = searchParams.get('order');

  if (paymentState) {
    return (
      <PayuReturnScreen
        initialState={paymentState}
        orderId={orderId}
        onDismiss={() => setSearchParams({}, { replace: true })}
      />
    );
  }

  return (
    <>
      <ScrapbookCraftTableHero />
      <StartingPathsSection />
      <GiftGallerySection />
    </>
  );
}
