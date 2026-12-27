import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Clock, Loader2 } from 'lucide-react';
import { GiftExperience } from '../components/gift/GiftExperience';
import { NotFoundPage } from './NotFoundPage';
import { WaxSealOrnament } from '../components/BrandMark';
import {
  formatGiftExpiryDate,
  isGiftExpired,
  isGiftFinalised,
  loadGiftByIdFromStorage,
  type GiftProject,
} from '../utils/giftProject';
import { loadGiftBySlug } from '../lib/giftStorage';
import { isSupabaseConfigured } from '../lib/supabase';
import { applyGiftSeoToDocument } from '../utils/seo';

export function GiftPage() {
  const { id } = useParams<{ id: string }>();

  const rawSyncLocal =
    id && !isSupabaseConfigured() ? loadGiftByIdFromStorage(id) : null;
  const syncLocal =
    rawSyncLocal && isGiftFinalised(rawSyncLocal) ? rawSyncLocal : null;
  const syncUnpublished = Boolean(rawSyncLocal && !isGiftFinalised(rawSyncLocal));

  const [loadedGift, setLoadedGift] = useState<GiftProject | null>(syncLocal);
  const [isExpired, setIsExpired] = useState<boolean>(
    Boolean(syncLocal && isGiftExpired(syncLocal))
  );
  const [unpublished, setUnpublished] = useState<boolean>(syncUnpublished);
  const [loading, setLoading] = useState<boolean>(
    Boolean(id && isSupabaseConfigured())
  );

  useEffect(() => {
    if (!id) {
      setLoadedGift(null);
      setIsExpired(false);
      setUnpublished(false);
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
      setUnpublished(Boolean(result.unpublished));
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
        role="status"
        aria-live="polite"
        aria-busy="true"
        data-testid="gift-loading-state"
        className="paper-texture flex min-h-dvh flex-col items-center justify-center px-5 py-10 text-center text-ink"
      >
        <div className="card-paper mx-auto w-full max-w-sm rounded-3xl border border-[#D8C39E] bg-[#FAF7F0] p-7 shadow-[var(--shadow-card)]">
          <div className="flex justify-center">
            <WaxSealOrnament tone="gold" size="md" />
          </div>
          <p className="mt-4 font-hand text-2xl text-rose-deep">
            Unsealing your keepsake&hellip;
          </p>
          <div className="mt-4 space-y-2.5 px-3" aria-hidden="true">
            <div className="skeleton-linen mx-auto h-3 w-3/4 rounded-full" />
            <div className="skeleton-linen mx-auto h-3 w-1/2 rounded-full" />
          </div>
          <div className="mt-5 inline-flex items-center gap-2 text-xs font-medium text-ink-muted">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-teal" aria-hidden="true" />
            <span>Preparing envelope &amp; letters</span>
          </div>
        </div>
      </div>
    );
  }

  if (loadedGift && isExpired) {
    const expiredOn = formatGiftExpiryDate(loadedGift.expiresAt);
    return (
      <div
        data-testid="gift-expired-state"
        className="paper-texture flex min-h-dvh flex-col items-center justify-center px-5 py-12 text-center text-ink"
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
          <div className="mt-6 flex flex-col items-stretch justify-center gap-2.5 sm:flex-row sm:items-center">
            <Link
              to="/create"
              data-testid="expired-create-own-btn"
              className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-full bg-[#233529] px-6 py-2.5 text-sm font-semibold text-[#FAF7F0] transition-colors hover:bg-[#19271E] whitespace-nowrap"
            >
              <span>Create Your Own Gift</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/"
              className="inline-flex min-h-[46px] items-center justify-center rounded-full border border-[#D8C39E] bg-ivory px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-teal/60 hover:bg-parchment whitespace-nowrap"
            >
              Return Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (loadedGift) {
    return <GiftExperience project={loadedGift} mode="standalone" />;
  }

  if (unpublished) {
    return (
      <div
        data-testid="gift-unpublished-state"
        className="paper-texture flex min-h-dvh flex-col items-center justify-center px-5 py-12 text-center text-ink"
      >
        <div className="card-paper mx-auto w-full max-w-md rounded-3xl border border-[#D8C39E] bg-[#FAF7F0] p-7 shadow-[var(--shadow-card)] sm:p-9">
          <div className="flex justify-center">
            <WaxSealOrnament tone="rose" size="md" />
          </div>
          <h1 className="mt-4 font-serif text-3xl font-semibold text-ink">
            This keepsake hasn&rsquo;t been published yet
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
            Private gift links only open after the creator completes wrapping and checkout.
          </p>
          <div className="mt-6 flex flex-col items-stretch justify-center gap-2.5 sm:flex-row sm:items-center">
            <Link
              to="/"
              className="inline-flex min-h-[46px] items-center justify-center rounded-full bg-[#233529] px-6 py-2.5 text-sm font-semibold text-[#FAF7F0] transition-colors hover:bg-[#19271E] whitespace-nowrap"
            >
              Return Home
            </Link>
            <Link
              to="/create"
              className="inline-flex min-h-[46px] items-center justify-center rounded-full border border-[#D8C39E] bg-ivory px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-teal/60 hover:bg-parchment whitespace-nowrap"
            >
              Create a Gift
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <NotFoundPage
      missingSlug={id}
      secondaryHref="/"
      secondaryLabel="Return Home"
    />
  );
}
