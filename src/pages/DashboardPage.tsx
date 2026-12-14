import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Camera,
  Check,
  Cloud,
  Copy,
  Eye,
  FilePenLine,
  Flower2,
  Heart,
  Loader2,
  Mail,
  MailOpen,
  Music2,
  Pencil,
  Play,
  Plus,
  Sparkles,
  StickyNote,
  Ticket,
  Trash2,
} from 'lucide-react';
import {
  GIFTS_UPDATED_EVENT,
  formatRelativeEditedTime,
  getOpeningVariantMeta,
  getRecipientSummary,
  listSavedGiftsFromStorage,
  saveDraftToStorage,
  setActiveDraftFromStorage,
  type ChapterType,
  type GiftProject,
} from '../utils/giftProject';
import {
  deleteGiftUnified,
  listAllGiftsUnified,
  mergeLocalAndCloudGifts,
  type UnifiedGiftRecord,
} from '../lib/giftStorage';
import { isSupabaseConfigured } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { WaxSealOrnament } from '../components/BrandMark';
import { StudioPreviewOverlay } from '../components/studio/StudioOverlays';

const CHAPTER_ICON_META: Record<
  ChapterType,
  { label: string; icon: typeof Mail }
> = {
  letter: { label: 'Letter', icon: Mail },
  open_when: { label: 'Open When', icon: MailOpen },
  bouquet: { label: 'Bouquet', icon: Flower2 },
  polaroids: { label: 'Polaroids', icon: Camera },
  spotify_songs: { label: 'Music', icon: Music2 },
  drawing: { label: 'Doodles', icon: Pencil },
  balloons: { label: 'Pop Balloons', icon: Sparkles },
  love_notes: { label: 'Little Notes', icon: StickyNote },
  scratch_card: { label: 'Scratch Card', icon: Ticket },
  finale: { label: 'Finale', icon: Heart },
};

function formatVesselBadgeLabel(variant: GiftProject['openingVariant']): string {
  switch (variant) {
    case 'gift_box_3tap':
      return 'Keepsake Box';
    case 'embossed_seal':
      return 'Wax Seal';
    case 'vintage_mailer':
      return 'Vintage Mailer';
    case 'keepsake_book':
      return 'Keepsake Book';
    default:
      return getOpeningVariantMeta(variant).shortLabel;
  }
}

function formatLastUpdatedDate(iso?: string): string {
  if (!iso) return 'Recently updated';
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) return 'Recently updated';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(parsed));
}

export function DashboardPage() {
  const navigate = useNavigate();
  const prefersReducedMotion = Boolean(useReducedMotion());
  const { user } = useAuth();
  const userId = user?.id ?? null;

  const [records, setRecords] = useState<UnifiedGiftRecord[]>(() =>
    mergeLocalAndCloudGifts(listSavedGiftsFromStorage(), [])
  );
  const [syncingCloud, setSyncingCloud] = useState<boolean>(() =>
    Boolean(userId && isSupabaseConfigured())
  );
  const [cloudSynced, setCloudSynced] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [previewGift, setPreviewGift] = useState<GiftProject | null>(null);

  useEffect(() => {
    let active = true;

    const refresh = async () => {
      if (userId && isSupabaseConfigured()) {
        setSyncingCloud(true);
      } else {
        setSyncingCloud(false);
      }
      const result = await listAllGiftsUnified({ userId });
      if (!active) return;
      setRecords(result.items);
      setCloudSynced(result.cloudSynced);
      setSyncingCloud(false);
    };

    void refresh();

    const handleStorageChange = () => {
      void refresh();
    };
    window.addEventListener(GIFTS_UPDATED_EVENT, handleStorageChange);
    window.addEventListener('storage', handleStorageChange);

    return () => {
      active = false;
      window.removeEventListener(GIFTS_UPDATED_EVENT, handleStorageChange);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [userId]);

  const handleEditGift = (record: UnifiedGiftRecord) => {
    // Ensure even cloud-only gifts are cached locally so `/create?draft=...` opens them immediately
    // and re-saves updates to the exact same slug.
    saveDraftToStorage(record.project);
    setActiveDraftFromStorage(record.slug);
    navigate(`/create?draft=${encodeURIComponent(record.slug)}`);
  };

  const handleDeleteGift = async (slug: string) => {
    setDeletingId(slug);
    try {
      await deleteGiftUnified(slug);
      setRecords((prev) => prev.filter((item) => item.slug !== slug));
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  };

  const handleCopyLink = async (record: UnifiedGiftRecord) => {
    const url =
      typeof window !== 'undefined'
        ? `${window.location.origin}/gift/${record.slug}`
        : `/gift/${record.slug}`;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
      }
    } catch {
      // Clipboard fallback still shows toast confirmation
    }

    setCopiedId(record.slug);
    setToastMessage(`Link Copied — ${record.project.title || 'My Handmade Gift'}`);
    window.setTimeout(() => {
      setCopiedId((current) => (current === record.slug ? null : current));
    }, 2400);
    window.setTimeout(() => {
      setToastMessage((current) =>
        current?.startsWith('Link Copied') ? null : current
      );
    }, 2600);
  };

  return (
    <div
      data-testid="creator-dashboard-page"
      className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8"
    >
      {/* Header Row */}
      <header className="flex flex-col justify-between gap-5 border-b border-[#233329]/15 pb-7 sm:flex-row sm:items-end">
        <div>
          <p className="font-hand text-2xl font-medium text-ink">
            Your stationery drawer
          </p>
          <div className="mt-1 flex flex-wrap items-baseline gap-3">
            <h1 className="font-serif text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
              My Gifts
            </h1>
            <span
              data-testid="dashboard-gift-count"
              className="text-sm font-medium text-[#233329]/80 tabular-nums"
            >
              {records.length} {records.length === 1 ? 'keepsake' : 'keepsakes'}
            </span>
            {syncingCloud ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink">
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                <span>Syncing cloud gifts&hellip;</span>
              </span>
            ) : cloudSynced && user ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-ivory/90 px-2.5 py-0.5 text-xs font-medium text-teal-dark border border-[#D8C39E]/75">
                <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Synced to your account</span>
              </span>
            ) : !user ? (
              <Link
                to="/login"
                data-testid="dashboard-guest-sync-prompt"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#D8C39E] bg-[#FAF7F0] px-3 py-1 text-xs font-semibold text-[#233329] transition-colors hover:border-[#233529] hover:bg-white"
              >
                <Cloud className="h-3.5 w-3.5 text-gold-deep" aria-hidden="true" />
                <span>Sign in to sync your saved keepsakes</span>
              </Link>
            ) : null}
          </div>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#233329]/85">
            {user
              ? 'Reopen any draft to edit and update the same link, preview the full unwrap inside the app, copy your private share link, or tidy up old keepsakes.'
              : 'Drafts you create as a guest stay private in this browser. Sign in anytime to sync your keepsakes across devices.'}
          </p>
        </div>

        <Link
          to="/create"
          data-testid="dashboard-new-gift-btn"
          className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-full bg-teal px-6 py-2.5 text-sm font-semibold text-ivory shadow-sm transition-colors hover:bg-teal-dark whitespace-nowrap"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New Gift</span>
        </Link>
      </header>

      {/* Empty State vs Saved Gifts Grid */}
      {records.length === 0 ? (
        <section
          data-testid="dashboard-empty-state"
          aria-label="Empty keepsake drawer"
          className="card-paper mx-auto mt-10 flex max-w-xl flex-col items-center rounded-3xl border border-hairline px-6 py-12 text-center shadow-[var(--shadow-card)] sm:px-10 sm:py-14"
        >
          {/* Vintage Envelope Illustration */}
          <div className="relative flex flex-col items-center">
            <svg
              viewBox="0 0 180 118"
              fill="none"
              aria-hidden="true"
              className="h-28 w-44 drop-shadow-[0_10px_22px_rgba(44,38,39,0.08)]"
            >
              <rect
                x="12"
                y="20"
                width="156"
                height="86"
                rx="10"
                fill="#FFFDF8"
                stroke="#DFD2BE"
                strokeWidth="1.6"
              />
              <path
                d="M14 23L90 73L166 23"
                fill="#FAF2E3"
                stroke="#DFD2BE"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              <path
                d="M14 103L65 61M166 103L115 61"
                stroke="#E5D7C0"
                strokeWidth="1.3"
              />
            </svg>
            <div className="-mt-12 mb-5">
              <WaxSealOrnament tone="rose" size="sm" />
            </div>
          </div>

          <h2 className="font-serif text-2xl font-semibold text-ink sm:text-3xl">
            No keepsakes crafted yet
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-muted">
            Seal a handwritten letter, wrap a watercolor bouquet, or unwrap a live sample gift before starting your own.
          </p>

          <div className="mt-7 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <Link
              to="/create"
              data-testid="dashboard-empty-create-btn"
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-teal px-6 py-2.5 text-sm font-semibold text-ivory shadow-xs transition-colors hover:bg-teal-dark whitespace-nowrap"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Create Your First Gift</span>
            </Link>
            <Link
              to="/gift/demo-sunday-letter"
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-hairline bg-ivory px-6 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-gold/80 hover:bg-parchment whitespace-nowrap"
            >
              <Play className="h-3.5 w-3.5 text-rose-deep" aria-hidden="true" />
              <span>Experience an Unwrap</span>
            </Link>
          </div>
        </section>
      ) : (
        <section aria-label="Saved gifts" className="mt-8">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {records.map((record) => {
              const { project: gift, slug, isShared } = record;
              const vesselLabel = formatVesselBadgeLabel(gift.openingVariant);
              const recipient = getRecipientSummary(gift);
              const isCopied = copiedId === slug;
              const isConfirmingDelete = confirmDeleteId === slug;
              const isDeleting = deletingId === slug;

              const uniqueChapterTypes = Array.from(
                new Set(gift.chapters.map((ch) => ch.type))
              );

              return (
                <article
                  key={slug}
                  data-testid="dashboard-gift-card"
                  data-gift-id={slug}
                  data-gift-status={isShared ? 'shared' : 'draft'}
                  className="card-paper flex flex-col justify-between rounded-2xl border border-[#D8C39E]/80 p-5 shadow-[var(--shadow-card)] transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <div>
                    {/* Top Row: Opening Vessel badge & Shared / Draft status */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold">
                      <span
                        data-testid={`dashboard-vessel-${slug}`}
                        className="rounded-full border border-[#D8C39E]/80 bg-[#F5F0E6] px-2.5 py-0.5 text-ink"
                      >
                        {vesselLabel}
                      </span>

                      <span
                        data-testid={`dashboard-status-${slug}`}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 ${
                          isShared
                            ? 'bg-teal-soft/75 text-teal-dark'
                            : 'bg-gold-soft/70 text-gold-deep'
                        }`}
                      >
                        {isShared ? (
                          <>
                            <Cloud className="h-3 w-3" aria-hidden="true" />
                            <span>Shared</span>
                          </>
                        ) : (
                          <>
                            <FilePenLine className="h-3 w-3" aria-hidden="true" />
                            <span>Draft</span>
                          </>
                        )}
                      </span>
                    </div>

                    {/* Title & Recipient */}
                    <h2 className="mt-3 line-clamp-1 font-serif text-2xl font-semibold text-ink">
                      {gift.title || 'Untitled Gift'}
                    </h2>
                    <p className="mt-0.5 truncate font-hand text-xl text-ink-muted">
                      For {recipient}
                    </p>

                    {/* Included Chapters + Last Updated Date */}
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-hairline/75 pt-3">
                      <div
                        className="flex items-center gap-1.5"
                        aria-label="Included keepsake items"
                      >
                        {uniqueChapterTypes.map((chType) => {
                          const meta = CHAPTER_ICON_META[chType];
                          const Icon = meta.icon;
                          return (
                            <span
                              key={chType}
                              title={meta.label}
                              aria-label={meta.label}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-hairline/80 bg-ivory text-teal"
                            >
                              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                            </span>
                          );
                        })}
                      </div>

                      <span
                        title={formatLastUpdatedDate(gift.updatedAt)}
                        className="text-[11px] font-medium text-ink-subtle tabular-nums"
                      >
                        {formatRelativeEditedTime(gift.updatedAt)}
                      </span>
                    </div>
                  </div>

                  {/* 4 Clean Quick Actions in balanced 2x2 grid (or lightweight Delete confirmation) */}
                  {isConfirmingDelete ? (
                    <div
                      role="group"
                      data-testid={`dashboard-delete-confirm-${slug}`}
                      aria-label={`Delete this keepsake: ${gift.title || 'Untitled Gift'}`}
                      className="mt-4 flex flex-col gap-2.5 rounded-2xl border border-rose-deep/45 bg-rose-soft/65 p-3.5 text-center"
                    >
                      <p className="text-xs font-semibold text-crimson-deep">
                        Delete this keepsake?
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          data-testid={`dashboard-delete-no-${slug}`}
                          onClick={() => setConfirmDeleteId(null)}
                          className="inline-flex min-h-[38px] items-center justify-center rounded-full border border-[#D8C39E] bg-[#FAF7F0] px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:bg-white"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          data-testid={`dashboard-delete-yes-${slug}`}
                          disabled={isDeleting}
                          onClick={() => void handleDeleteGift(slug)}
                          className="inline-flex min-h-[38px] items-center justify-center rounded-full bg-crimson px-3 py-1.5 text-xs font-semibold text-ivory transition-colors hover:bg-crimson/90 disabled:opacity-60"
                        >
                          {isDeleting ? 'Deleting…' : 'Delete'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 grid grid-cols-2 gap-2 border-t border-hairline/75 pt-3.5">
                      <button
                        type="button"
                        data-testid={`dashboard-edit-${slug}`}
                        onClick={() => handleEditGift(record)}
                        aria-label={`Edit ${gift.title || 'Untitled Gift'}`}
                        className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full bg-teal px-3 py-1.5 text-xs font-semibold text-ivory transition-colors hover:bg-teal-dark whitespace-nowrap"
                      >
                        <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Edit</span>
                      </button>

                      <button
                        type="button"
                        data-testid={`dashboard-preview-${slug}`}
                        onClick={() => setPreviewGift(gift)}
                        aria-label={`Preview ${gift.title || 'Untitled Gift'}`}
                        className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-hairline bg-ivory px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-gold/80 hover:bg-parchment whitespace-nowrap"
                      >
                        <Eye className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
                        <span>Preview</span>
                      </button>

                      <button
                        type="button"
                        data-testid={`dashboard-copy-${slug}`}
                        onClick={() => void handleCopyLink(record)}
                        aria-label={`Copy share link for ${gift.title || 'Untitled Gift'}`}
                        className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-hairline bg-ivory px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-teal/60 hover:bg-teal-soft/35 whitespace-nowrap"
                      >
                        {isCopied ? (
                          <>
                            <Check className="h-3.5 w-3.5 shrink-0 text-teal" aria-hidden="true" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
                            <span>Copy Link</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        data-testid={`dashboard-delete-${slug}`}
                        onClick={() => setConfirmDeleteId(slug)}
                        aria-label={`Delete ${gift.title || 'Untitled Gift'}`}
                        className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-hairline bg-ivory px-3 py-1.5 text-xs font-semibold text-ink-muted transition-colors hover:border-rose/70 hover:bg-rose-soft/35 hover:text-crimson whitespace-nowrap"
                      >
                        <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* In-App Recipient Unwrap Preview Overlay */}
      {previewGift && (
        <StudioPreviewOverlay
          open={Boolean(previewGift)}
          mode="unwrap"
          project={previewGift}
          backLabel="Back to My Gifts"
          onClose={() => setPreviewGift(null)}
        />
      )}

      {/* Link Copied Toast Confirmation */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            role="status"
            aria-live="polite"
            data-testid="dashboard-copied-toast"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border border-teal/40 bg-ink px-5 py-2.5 text-xs font-semibold text-ivory shadow-xl sm:text-sm"
          >
            <Check className="h-4 w-4 shrink-0 text-teal-soft" aria-hidden="true" />
            <span className="max-w-[75vw] truncate">{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
