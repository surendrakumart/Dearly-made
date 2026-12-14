import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { GiftExperience } from '../components/gift/GiftExperience';
import { NotFoundPage } from './NotFoundPage';
import { WaxSealOrnament } from '../components/BrandMark';
import {
  loadDraftFromStorage,
  loadGiftByIdFromStorage,
  type GiftProject,
} from '../utils/giftProject';
import { findDemoGiftById } from '../utils/demoGifts';
import { loadGiftBySlug } from '../lib/giftStorage';
import { isSupabaseConfigured } from '../lib/supabase';

export function GiftPage() {
  const { id } = useParams<{ id: string }>();

  // Built-in demos resolve synchronously with zero flicker
  const syncDemo = id ? findDemoGiftById(id) : null;
  const syncLocal =
    !syncDemo && id && !isSupabaseConfigured()
      ? loadGiftByIdFromStorage(id)
      : null;

  const [loadedGift, setLoadedGift] = useState<GiftProject | null>(
    syncDemo ?? syncLocal
  );
  const [loading, setLoading] = useState<boolean>(
    Boolean(id && !syncDemo && isSupabaseConfigured())
  );

  useEffect(() => {
    if (!id) {
      setLoadedGift(null);
      setLoading(false);
      return;
    }

    const demo = findDemoGiftById(id);
    if (demo) {
      setLoadedGift(demo);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    (async () => {
      const result = await loadGiftBySlug(id);
      if (cancelled) return;
      setLoadedGift(result.project);
      setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <div
        data-testid="gift-loading-state"
        className="paper-texture flex min-h-screen flex-col items-center justify-center px-6 text-center text-ink"
      >
        <WaxSealOrnament tone="gold" size="md" />
        <p className="mt-4 font-hand text-2xl text-rose-deep">
          Unsealing your keepsake...
        </p>
        <div className="mt-3 inline-flex items-center gap-2 text-xs font-medium text-ink-muted">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-teal" aria-hidden="true" />
          <span>Fetching your gift</span>
        </div>
      </div>
    );
  }

  if (loadedGift) {
    return <GiftExperience project={loadedGift} mode="standalone" />;
  }

  const activeDraft = loadDraftFromStorage();

  return (
    <NotFoundPage
      missingSlug={id}
      secondaryHref={activeDraft ? `/gift/${activeDraft.id}` : '/'}
      secondaryLabel={activeDraft ? 'Open Saved Draft' : 'Return Home'}
    />
  );
}
