import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Clock, Loader2 } from 'lucide-react';
import { GiftExperience } from '../components/gift/GiftExperience';
import { NotFoundPage } from './NotFoundPage';
import { WaxSealOrnament } from '../components/BrandMark';
import {
  formatGiftExpiryDate,
  isGiftExpired,
  loadDraftFromStorage,
  loadGiftByIdFromStorage,
  type GiftProject,
} from '../utils/giftProject';
import { findDemoGiftById } from '../utils/demoGifts';
import { loadGiftBySlug } from '../lib/giftStorage';
import { isSupabaseConfigured } from '../lib/supabase';
import { applyGiftSeoToDocument } from '../utils/seo';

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
  const [isExpired, setIsExpired] = useState<boolean>(
    Boolean(syncLocal && isGiftExpired(syncLocal))
  );
  const [loading, setLoading] = useState<boolean>(
    Boolean(id && !syncDemo && isSupabaseConfigured())
  );

  useEffect(() => {
    if (!id) {
      setLoadedGift(null);
      setIsExpired(false);
      setLoading(false);
      return;
    }

    const demo = findDemoGiftById(id);
    if (demo) {
      setLoadedGift(demo);
      setIsExpired(false);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    (async () => {
      const result = await loadGiftBySlug(id);
      if (cancelled) return;
      setLoadedGift(result.project);
      setIsExpired(Boolean(result.isExpired));
      setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [id]);

  // Dynamically update document title, description, OG, and Twitter preview tags per gift
  useEffect(() => {
    if (!loadedGift) return;
    applyGiftSeoToDocument(loadedGift, { isExpired });
  }, [loadedGift, isExpired]);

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

  if (loadedGift && isExpired) {
    const expiredOn = formatGiftExpiryDate(loadedGift.expiresAt);
    return (
      <div
        data-testid="gift-expired-state"
        className="paper-texture flex min-h-screen flex-col items-center justify-center px-5 py-12 text-center text-ink"
      >
        <div className="card-paper mx-auto w-full max-w-md rounded-3xl border border-[#D8C39E] bg-[#FAF7F0] p-7 shadow-[var(--shadow-card)] sm:p-9">
          <div className="flex justify-center">
            <WaxSealOrnament tone="gold" size="md" />
          </div>
          <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-rose-soft/75 px-3 py-1 text-xs font-semibold text-crimson-deep">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {expiredOn ? `Expired ${expiredOn}` : '90-Day Window Ended'}
            </span>
          </p>
          <h1 className="mt-3 font-serif text-3xl font-semibold text-ink">
            This keepsake has expired after 90 days
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
            Shared keepsakes stay open for 90 days before their private link and uploaded media are retired to keep every gift personal and tidy.
          </p>
          <div className="mt-6 flex flex-col items-stretch justify-center gap-2.5 sm:flex-row">
            <Link
              to="/"
              data-testid="expired-create-own-btn"
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-[#233529] px-6 py-2.5 text-sm font-semibold text-[#FAF7F0] transition-colors hover:bg-[#19271E] whitespace-nowrap"
            >
              <span>Create Your Own Gift</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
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
