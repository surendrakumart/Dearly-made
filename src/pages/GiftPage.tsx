import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { GiftExperience } from '../components/gift/GiftExperience';
import { PlaceholderPage } from '../components/PlaceholderPage';
import { WaxSealOrnament } from '../components/BrandMark';
import {
  loadDraftFromStorage,
  loadGiftByIdFromStorage,
  type GiftProject,
} from '../utils/giftProject';
import { findDemoGiftById } from '../utils/demoGifts';
import { findGiftTemplateById } from '../utils/templates';
import { formatGiftTitle } from '../utils/giftSlug';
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

  const matchedTemplate = findGiftTemplateById(id);
  const activeDraft = loadDraftFromStorage();
  const displayTitle = matchedTemplate
    ? matchedTemplate.title
    : formatGiftTitle(id);

  return (
    <PlaceholderPage
      handwrittenLabel="Envelope not found"
      title={displayTitle}
      metaText={id ? `Gift ID: ${id}` : 'Keepsake Viewer'}
      description="We could not find a saved gift with this link yet. Create and share a keepsake in the Studio to open it across devices."
      sealTone="rose"
      extraActions={
        <>
          <Link
            to={matchedTemplate ? `/create?template=${matchedTemplate.id}` : '/create'}
            className="inline-flex min-h-[46px] items-center justify-center rounded-full bg-teal px-6 py-2.5 text-sm font-semibold text-ivory transition-colors hover:bg-teal-dark whitespace-nowrap"
          >
            {matchedTemplate ? 'Create This Template' : 'Create a Gift'}
          </Link>
          {activeDraft && (
            <Link
              to={`/gift/${activeDraft.id}`}
              className="inline-flex min-h-[46px] items-center justify-center rounded-full border border-hairline bg-ivory px-6 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-gold/70 hover:bg-parchment whitespace-nowrap"
            >
              Open My Saved Draft
            </Link>
          )}
        </>
      }
    />
  );
}
