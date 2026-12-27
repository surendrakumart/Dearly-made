import { Suspense, lazy } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ScrapbookCraftTableHero } from '../components/home/ScrapbookCraftTableHero';
import { StartingPathsSection } from '../components/home/StartingPathsSection';
import { GiftGallerySection } from '../components/home/GiftGallerySection';
import type { PayuReturnState } from '../components/payments/PayuReturnScreen';

const PayuReturnScreen = lazy(() =>
  import('../components/payments/PayuReturnScreen').then((m) => ({
    default: m.PayuReturnScreen,
  }))
);

function parsePaymentReturnState(raw: string | null): PayuReturnState | null {
  if (
    raw === 'success' ||
    raw === 'pending' ||
    raw === 'cancelled' ||
    raw === 'failed'
  ) {
    return raw;
  }
  return null;
}

export function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const paymentState = parsePaymentReturnState(searchParams.get('payment'));
  const orderId = searchParams.get('order');
  const paymentType = searchParams.get('type');

  if (paymentState) {
    return (
      <Suspense fallback={null}>
        <PayuReturnScreen
          initialState={paymentState}
          orderId={orderId}
          initialType={paymentType}
          onDismiss={() => setSearchParams({}, { replace: true })}
        />
      </Suspense>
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
