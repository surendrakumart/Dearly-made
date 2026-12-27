import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  AlertTriangle,
  Camera,
  Check,
  Clock,
  Cloud,
  Copy,
  CopyPlus,
  Crown,
  ExternalLink,
  Eye,
  FilePenLine,
  Flower2,
  Heart,
  HelpCircle,
  Loader2,
  Lock,
  Mail,
  MailOpen,
  Music2,
  Pencil,
  Plus,
  QrCode,
  Receipt,
  Sparkles,
  StickyNote,
  Ticket,
  Trash2,
} from 'lucide-react';
import {
  GIFTS_UPDATED_EVENT,
  cloneGiftAsNewDraft,
  formatGiftExpiryDate,
  formatRelativeEditedTime,
  getDaysUntilGiftExpiry,
  getOpeningVariantMeta,
  getRecipientSummary,
  listSavedGiftsFromStorage,
  saveDraftToStorage,
  setActiveDraftFromStorage,
  type ChapterType,
  type GiftProject,
} from '../utils/giftProject';
import {
  computeDashboardTabCounts,
  filterDashboardRecords,
  type DashboardFilterTab,
} from '../utils/dashboardFilter';
import {
  deleteGiftUnified,
  listAllGiftsUnified,
  mergeLocalAndCloudGifts,
  type UnifiedGiftRecord,
} from '../lib/giftStorage';
import { isSupabaseConfigured } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { logGiftDeleteError } from '../lib/monitoring';
import {
  formatOpenedStatus,
  getExpiryReminderInfo,
} from '../utils/giftTelemetry';
import { WaxSealOrnament } from '../components/BrandMark';
import { StudioPreviewOverlay } from '../components/studio/StudioOverlays';
import { DashboardQrModal } from '../components/dashboard/DashboardQrModal';
import { PaymentReceiptModal } from '../components/dashboard/PaymentReceiptModal';
import {
  fetchUserBillingSummary,
  requestInitiatePremiumPassPayment,
  requestRecoverGiftsByEmail,
  submitPayuHostedCheckoutForm,
  type RecoveredGiftOrder,
  type UserPaymentRecord,
} from '../lib/payments';
import {
  PREMIUM_PASS_DAYS,
  PREMIUM_PASS_GIFTS,
  PREMIUM_PASS_PRICE_INR,
  formatInrFromPaise,
  type PremiumPassSummary,
} from '../utils/giftPricing';

const CHAPTER_ICON_META: Record<
  ChapterType,
  { label: string; icon: typeof Mail }
> = {
  letter: { label: 'Letter', icon: Mail },
  open_when: { label: 'Open When', icon: MailOpen },
  bouquet: { label: 'Bouquet', icon: Flower2 },
  polaroids: { label: 'Photos', icon: Camera },
  spotify_songs: { label: 'Music', icon: Music2 },
  drawing: { label: 'Doodles', icon: Pencil },
  balloons: { label: 'Pop Balloons', icon: Sparkles },
  love_notes: { label: 'Little Notes', icon: StickyNote },
  scratch_card: { label: 'Scratch Card', icon: Ticket },
  finale: { label: 'Closing Card', icon: Heart },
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
  const [searchParams, setSearchParams] = useSearchParams();
  const prefersReducedMotion = Boolean(useReducedMotion());
  const { user, session, isAnonymous } = useAuth();
  const userId = user?.id ?? null;
  const isSignedInAccount = Boolean(user && !isAnonymous);

  const [records, setRecords] = useState<UnifiedGiftRecord[]>(() =>
    mergeLocalAndCloudGifts(listSavedGiftsFromStorage(), [])
  );
  const [activeFilter, setActiveFilter] = useState<DashboardFilterTab>('all');
  const [syncingCloud, setSyncingCloud] = useState<boolean>(() =>
    Boolean(userId && isSupabaseConfigured())
  );
  const [cloudSynced, setCloudSynced] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    message: string;
    tone: 'success' | 'error';
  } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [previewGift, setPreviewGift] = useState<GiftProject | null>(null);
  const [qrRecord, setQrRecord] = useState<UnifiedGiftRecord | null>(null);
  const [premiumPass, setPremiumPass] = useState<PremiumPassSummary | null>(null);
  const [buyingPremium, setBuyingPremium] = useState(false);
  const [payments, setPayments] = useState<UserPaymentRecord[]>([]);
  const [billingLoaded, setBillingLoaded] = useState(false);
  const [selectedReceipt, setSelectedReceipt] =
    useState<UserPaymentRecord | null>(null);
  const [recoverEmail, setRecoverEmail] = useState<string>('');
  const [recovering, setRecovering] = useState(false);
  const [recoverNotice, setRecoverNotice] = useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);
  const [recoveredOrders, setRecoveredOrders] = useState<RecoveredGiftOrder[]>(
    []
  );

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

  useEffect(() => {
    let active = true;
    void fetchUserBillingSummary(userId, { isAnonymous }).then((summary) => {
      if (!active) return;
      setPremiumPass(summary.premiumPass);
      setPayments(summary.payments);
      setBillingLoaded(summary.loaded);
    });
    return () => {
      active = false;
    };
  }, [userId, isAnonymous, records.length]);

  const qrParam = searchParams.get('qr');
  useEffect(() => {
    if (!qrParam || records.length === 0) return;
    const match = records.find((item) => item.slug === qrParam);
    if (match) {
      setQrRecord(match);
      const next = new URLSearchParams(searchParams);
      next.delete('qr');
      setSearchParams(next, { replace: true });
    }
  }, [qrParam, records, searchParams, setSearchParams]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.location.hash === '#recover-gift') {
      window.setTimeout(() => {
        document
          .getElementById('recover-gift')
          ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 150);
    }
  }, []);

  const tabCounts = useMemo(() => computeDashboardTabCounts(records), [records]);
  const visibleRecords = useMemo(
    () => filterDashboardRecords(records, activeFilter),
    [records, activeFilter]
  );
  const firstPublishedSlug = useMemo(
    () =>
      visibleRecords.find((item) => item.lifecycleStatus !== 'draft')?.slug ?? null,
    [visibleRecords]
  );

  const handleEditGift = (record: UnifiedGiftRecord) => {
    saveDraftToStorage(record.project);
    setActiveDraftFromStorage(record.slug);
    navigate(`/create?draft=${encodeURIComponent(record.slug)}`);
  };

  const handleDuplicateGift = (record: UnifiedGiftRecord) => {
    const draftCopy = cloneGiftAsNewDraft(record.project);
    saveDraftToStorage(draftCopy);
    setActiveDraftFromStorage(draftCopy.id);
    navigate(`/create?draft=${encodeURIComponent(draftCopy.id)}`);
  };

  const showToast = (message: string, tone: 'success' | 'error' = 'success') => {
    setToast({ message, tone });
    window.setTimeout(() => {
      setToast((current) => (current?.message === message ? null : current));
    }, tone === 'error' ? 4200 : 2600);
  };

  const handleDeleteGift = async (record: UnifiedGiftRecord) => {
    setDeletingId(record.slug);
    try {
      const result = await deleteGiftUnified(record.slug, {
        userId,
        isCloudBacked: record.storageOrigin !== 'local',
      });
      if (!result.ok) {
        logGiftDeleteError(result.errorMessage ?? 'Gift delete failed', {
          slug: record.slug,
        });
        showToast(
          result.errorMessage ||
            'Could not delete this keepsake right now. Please try again.',
          'error'
        );
        return;
      }
      setRecords((prev) => prev.filter((item) => item.slug !== record.slug));
      setConfirmDeleteId(null);
      if (qrRecord?.slug === record.slug) {
        setQrRecord(null);
      }
      showToast('Keepsake deleted', 'success');
    } finally {
      setDeletingId(null);
    }
  };

  const handleCopyLink = async (record: UnifiedGiftRecord) => {
    if (record.lifecycleStatus !== 'finalised') return;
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
    showToast(`Link Copied — ${record.project.title || 'My Handmade Gift'}`, 'success');
    window.setTimeout(() => {
      setCopiedId((current) => (current === record.slug ? null : current));
    }, 2400);
  };

  const handleBuyPremiumPass = async () => {
    if (!isSignedInAccount || !session?.access_token) {
      navigate('/login?next=/dashboard');
      return;
    }
    if (!isSupabaseConfigured()) {
      showToast('Adorelet Premium checkout requires cloud configuration.', 'error');
      return;
    }
    setBuyingPremium(true);
    try {
      const email = user?.email || '';
      const firstname = email ? email.split('@')[0] : 'Creator';
      const initiateRes = await requestInitiatePremiumPassPayment({
        firstname,
        email,
        accessToken: session.access_token,
      });
      submitPayuHostedCheckoutForm(initiateRes.actionUrl, initiateRes.params);
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : 'Unable to start Adorelet Premium checkout right now.',
        'error'
      );
      setBuyingPremium(false);
    }
  };

  const handleRecoverGifts = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleaned = recoverEmail.trim();
    if (!cleaned || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      setRecoverNotice({
        tone: 'error',
        message: 'Please enter the valid email address used during checkout.',
      });
      return;
    }

    setRecovering(true);
    setRecoverNotice(null);
    try {
      const res = await requestRecoverGiftsByEmail({
        email: cleaned,
        accessToken: session?.access_token ?? null,
      });
      setRecoverNotice({
        tone: 'success',
        message: res.message,
      });
      setRecoveredOrders(Array.isArray(res.orders) ? res.orders : []);
    } catch (err) {
      setRecoverNotice({
        tone: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Unable to send recovery email right now. Please try again.',
      });
      setRecoveredOrders([]);
    } finally {
      setRecovering(false);
    }
  };

  const hasActivePremiumPass = Boolean(
    isSignedInAccount && premiumPass?.active && premiumPass.giftsRemaining > 0
  );
  const premiumExpiryLabel = formatGiftExpiryDate(premiumPass?.expiresAt);

  const filterTabs: Array<{ id: DashboardFilterTab; label: string; count: number }> = [
    { id: 'all', label: 'All', count: tabCounts.all },
    { id: 'drafts', label: 'Drafts', count: tabCounts.drafts },
    { id: 'published', label: 'Published', count: tabCounts.published },
  ];

  return (
    <div
      data-testid="creator-dashboard-page"
      className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8"
    >
      {/* Header Row */}
      <header
        data-tour="dashboard-overview"
        className="flex flex-col justify-between gap-5 border-b border-[#233329]/15 pb-7 sm:flex-row sm:items-end"
      >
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
              <span
                role="status"
                aria-live="polite"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-ink"
              >
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                <span>Syncing cloud gifts&hellip;</span>
              </span>
            ) : cloudSynced && isSignedInAccount ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-ivory/90 px-2.5 py-0.5 text-xs font-medium text-teal-dark border border-[#D8C39E]/75">
                <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Synced to your account</span>
              </span>
            ) : !isSignedInAccount ? (
              <Link
                to="/login"
                data-testid="dashboard-guest-sync-prompt"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#D8C39E] bg-[#FAF7F0] px-3 py-1 text-xs font-semibold text-[#233329] transition-colors hover:border-[#233529] hover:bg-white"
              >
                <Cloud className="h-3.5 w-3.5 text-gold-deep" aria-hidden="true" />
                <span>Sign in to sync your saved keepsakes</span>
              </Link>
            ) : null}

            {billingLoaded && hasActivePremiumPass && premiumPass && (
              <span
                data-testid="dashboard-premium-badge"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#C4A468]/65 bg-[#F5ECDC] px-2.5 py-0.5 text-xs font-semibold text-[#6F5322] tabular-nums"
              >
                <Crown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  Premium &middot; {premiumPass.giftsRemaining} of {premiumPass.giftsTotal} gifts left
                </span>
              </span>
            )}
          </div>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#233329]/85">
            {isSignedInAccount
              ? 'Keep editing drafts until you publish them. Sent gifts stay active for 90 days with quick links, QR codes, and one-tap duplication.'
              : 'Drafts you create as a guest stay private in this browser, or send paid gifts anytime without logging in. Sign in to sync across devices or unlock Adorelet Premium.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/contact"
            data-testid="dashboard-support-link"
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-full border border-[#D8C39E] bg-[#FAF7F0] px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-[#233529]/55 hover:bg-white whitespace-nowrap sm:text-sm"
          >
            <HelpCircle className="h-4 w-4 text-teal" aria-hidden="true" />
            <span>Support</span>
          </Link>
          <Link
            to="/create"
            data-testid="dashboard-new-gift-btn"
            className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-full bg-teal px-6 py-2.5 text-sm font-semibold text-ivory shadow-sm transition-colors hover:bg-teal-dark whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Gift</span>
          </Link>
        </div>
      </header>

      {/* Adorelet Premium Pass Card */}
      <section
        aria-label="Adorelet Premium Pass"
        data-testid="dashboard-premium-card"
        className="card-paper mt-8 flex flex-col justify-between gap-4 rounded-2xl border border-[#C4A468]/70 bg-[#FAF7F0] p-5 shadow-2xs sm:flex-row sm:items-center sm:p-6"
      >
        {hasActivePremiumPass && premiumPass ? (
          <>
            <div className="flex items-start gap-3">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#C4A468]/60 bg-[#F5ECDC] text-[#7A5B26]">
                <Crown className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-serif text-lg font-semibold text-ink sm:text-xl">
                    Adorelet Premium Active
                  </p>
                  <span
                    data-testid="dashboard-premium-remaining"
                    className="rounded-full bg-teal-soft/80 px-2.5 py-0.5 text-xs font-bold text-teal-dark tabular-nums"
                  >
                    {premiumPass.giftsRemaining} of {premiumPass.giftsTotal} gifts left
                  </span>
                </div>
                <p className="mt-0.5 text-sm text-ink-muted sm:text-xs">
                  Publish gifts with unlimited features at ₹0 extra{premiumExpiryLabel ? ` · Valid until ${premiumExpiryLabel}` : ''}.
                </p>
                <div className="mt-2 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-[#EAE2D2]">
                  <div
                    className="h-full rounded-full bg-teal transition-all"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.max(
                          4,
                          Math.round(
                            (premiumPass.giftsRemaining /
                              Math.max(1, premiumPass.giftsTotal)) *
                              100
                          )
                        )
                      )}%`,
                    }}
                  />
                </div>
              </div>
            </div>
            <Link
              to="/create"
              className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#233529] px-5 py-2 text-sm font-semibold text-[#FAF7F0] transition-colors hover:bg-[#19271E] whitespace-nowrap sm:text-xs"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Craft a Gift</span>
            </Link>
          </>
        ) : (
          <>
            <div className="flex items-start gap-3">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#C4A468]/60 bg-[#F5ECDC] text-[#7A5B26]">
                <Crown className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="font-serif text-lg font-semibold text-ink sm:text-xl">
                  Adorelet Premium &middot; ₹{PREMIUM_PASS_PRICE_INR} for {PREMIUM_PASS_GIFTS} gifts in {PREMIUM_PASS_DAYS} days
                </p>
                <p className="mt-0.5 text-sm leading-relaxed text-ink-muted sm:text-xs">
                  One-time PayU payment for a {PREMIUM_PASS_DAYS}-day pass with up to {PREMIUM_PASS_GIFTS} keepsakes (unlimited features each).{' '}
                  {isSignedInAccount
                    ? 'Ready whenever you send multiple gifts.'
                    : 'Sign in with your account to activate.'}
                </p>
              </div>
            </div>
            {isSignedInAccount ? (
              <button
                type="button"
                data-testid="dashboard-buy-premium-btn"
                disabled={buyingPremium}
                onClick={() => void handleBuyPremiumPass()}
                className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#233529] px-5 py-2 text-xs font-semibold text-[#FAF7F0] shadow-xs transition-colors hover:bg-[#19271E] disabled:opacity-65 whitespace-nowrap"
              >
                {buyingPremium ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    <span>Opening PayU…</span>
                  </>
                ) : (
                  <>
                    <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Get Adorelet Premium &middot; ₹{PREMIUM_PASS_PRICE_INR}</span>
                  </>
                )}
              </button>
            ) : (
              <Link
                to="/login?next=/dashboard"
                data-testid="dashboard-signin-premium-link"
                className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-full border border-[#8E6F3A]/60 bg-[#FAF7F0] px-5 py-2 text-xs font-semibold text-[#233329] transition-colors hover:border-[#233529] hover:bg-white whitespace-nowrap"
              >
                <Crown className="h-3.5 w-3.5 text-[#8E6F3A]" aria-hidden="true" />
                <span>Sign in for Premium (₹{PREMIUM_PASS_PRICE_INR})</span>
              </Link>
            )}
          </>
        )}
      </section>

      {/* Filter Bar: All | Drafts | Published */}
      {records.length > 0 && (
        <div
          role="tablist"
          aria-label="Filter keepsakes by status"
          data-testid="dashboard-filter-tabs"
          className="mt-8 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="inline-flex items-center rounded-full border border-[#D8C39E]/90 bg-[#FAF7F0] p-1 shadow-2xs">
            {filterTabs.map((tab) => {
              const active = activeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`dashboard-filter-${tab.id}`}
                  data-tour={
                    tab.id === 'drafts'
                      ? 'dashboard-drafts'
                      : tab.id === 'published'
                        ? 'dashboard-published'
                        : undefined
                  }
                  onClick={() => setActiveFilter(tab.id)}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-4 py-1 text-sm font-semibold transition-all ${
                    active
                      ? 'bg-[#233529] text-[#FAF7F0] shadow-xs'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${
                      active
                        ? 'bg-[#FAF7F0]/18 text-[#FAF7F0]'
                        : 'bg-[#ECE6D9] text-ink-muted'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <p className="text-sm text-[#233329]/75 sm:text-xs">
            {activeFilter === 'drafts'
              ? 'Drafts remain private until finalised in the Wrap flow.'
              : activeFilter === 'published'
                ? 'Published keepsakes are locked read-only and active for 90 days.'
                : `${tabCounts.drafts} ${tabCounts.drafts === 1 ? 'draft' : 'drafts'} · ${tabCounts.published} published`}
          </p>
        </div>
      )}

      {/* Loading Skeleton vs Empty State vs Saved Gifts Grid */}
      {syncingCloud && records.length === 0 ? (
        <section
          aria-busy="true"
          aria-label="Loading keepsakes"
          data-testid="dashboard-loading-skeleton"
          className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3"
        >
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="card-paper rounded-2xl border border-[#D8C39E]/80 p-5 shadow-[var(--shadow-card)]"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="skeleton-linen h-5 w-24 rounded-full" />
                <div className="skeleton-linen h-5 w-20 rounded-full" />
              </div>
              <div className="skeleton-linen mt-4 h-7 w-3/4 rounded-lg" />
              <div className="skeleton-linen mt-2 h-5 w-1/2 rounded-lg" />
              <div className="mt-6 flex items-center gap-2 border-t border-hairline/75 pt-4">
                <div className="skeleton-linen h-7 w-7 rounded-lg" />
                <div className="skeleton-linen h-7 w-7 rounded-lg" />
                <div className="skeleton-linen ml-auto h-4 w-16 rounded-full" />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <div className="skeleton-linen h-10 rounded-full" />
                <div className="skeleton-linen h-10 rounded-full" />
              </div>
            </div>
          ))}
        </section>
      ) : records.length === 0 ? (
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
            Seal a handwritten letter, wrap a flower bouquet, or add favorite photos before sharing your link.
          </p>

          <div className="mt-7 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <Link
              to="/create"
              data-testid="dashboard-empty-create-btn"
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-teal px-6 py-2.5 text-sm font-semibold text-ivory shadow-xs transition-colors hover:bg-teal-dark whitespace-nowrap"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Create a Gift</span>
            </Link>
          </div>
        </section>
      ) : visibleRecords.length === 0 ? (
        <section
          data-testid="dashboard-filter-empty-state"
          className="card-paper mx-auto mt-8 flex max-w-lg flex-col items-center rounded-3xl border border-[#D8C39E]/80 px-6 py-10 text-center shadow-xs"
        >
          <h2 className="font-serif text-2xl font-semibold text-ink">
            {activeFilter === 'drafts'
              ? 'No unpublished drafts'
              : 'No published keepsakes yet'}
          </h2>
          <p className="mt-1.5 text-sm text-ink-muted">
            {activeFilter === 'drafts'
              ? 'Start a new keepsake or duplicate an existing published gift to craft a fresh draft.'
              : 'Open any draft and complete the Wrap & Send flow to seal a 90-day shareable link.'}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => setActiveFilter('all')}
              className="inline-flex min-h-[40px] items-center rounded-full border border-hairline bg-ivory px-4 py-1.5 text-xs font-semibold text-ink hover:border-teal/55"
            >
              Show All ({tabCounts.all})
            </button>
            <Link
              to="/create"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-teal px-4 py-1.5 text-xs font-semibold text-ivory hover:bg-teal-dark"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>New Gift</span>
            </Link>
          </div>
        </section>
      ) : (
        <section aria-label="Saved gifts" className="mt-8">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {visibleRecords.map((record) => {
              const { project: gift, slug, lifecycleStatus } = record;
              const isFinalised = lifecycleStatus === 'finalised';
              const isExpired = lifecycleStatus === 'expired';
              const isReadOnly = isFinalised || isExpired;
              const vesselLabel = formatVesselBadgeLabel(gift.openingVariant);
              const recipient = getRecipientSummary(gift);
              const expiryDateLabel = formatGiftExpiryDate(gift.expiresAt);
              const daysLeft = getDaysUntilGiftExpiry(gift);
              const openedStatus = formatOpenedStatus(
                record.viewCount ?? gift.viewCount,
                record.firstOpenedAt ?? gift.firstOpenedAt
              );
              const expiryReminder = getExpiryReminderInfo(gift);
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
                  data-gift-status={lifecycleStatus}
                  className="card-paper flex flex-col justify-between rounded-2xl border border-[#D8C39E]/80 p-5 shadow-[var(--shadow-card)] transition-transform duration-200 hover:-translate-y-0.5 sm:p-6"
                >
                  <div>
                    {/* Top Row: Opening Vessel badge & Draft / Published / Expired status */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                      <span
                        data-testid={`dashboard-vessel-${slug}`}
                        className="rounded-full border border-[#D8C39E]/80 bg-[#F5F0E6] px-2.5 py-0.5 text-ink"
                      >
                        {vesselLabel}
                      </span>

                      <span
                        data-testid={`dashboard-status-${slug}`}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 ${
                          isExpired
                            ? 'bg-rose-soft/80 text-crimson-deep'
                            : isFinalised
                              ? 'bg-teal-soft/75 text-teal-dark'
                              : 'bg-gold-soft/70 text-gold-deep'
                        }`}
                      >
                        {isExpired ? (
                          <>
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            <span>Expired</span>
                          </>
                        ) : isFinalised ? (
                          <>
                            <Lock className="h-3 w-3" aria-hidden="true" />
                            <span>Published · Read-only</span>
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

                    {/* Warm Amber Expiring-Soon Reminder Banner (<= 7 days remaining) */}
                    {expiryReminder.isExpiringSoon && expiryReminder.label && (
                      <div
                        role="status"
                        data-testid={`dashboard-expiring-soon-${slug}`}
                        className="mt-2.5 flex items-center gap-2 rounded-xl border border-[#E0B365] bg-[#FDF3DC] px-3 py-2 text-xs font-semibold text-[#7A4B08]"
                      >
                        <AlertTriangle
                          className="h-3.5 w-3.5 shrink-0 text-[#B86E0B]"
                          aria-hidden="true"
                        />
                        <span>{expiryReminder.label}</span>
                      </div>
                    )}

                    {/* Expiry + Opened Status Pills for Published / Expired Keepsakes */}
                    {isReadOnly ? (
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        {!expiryReminder.isExpiringSoon && (
                          <span
                            data-testid={`dashboard-expiry-${slug}`}
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              isExpired
                                ? 'bg-rose-soft/70 text-crimson-deep'
                                : 'bg-teal-soft/55 text-teal-dark'
                            }`}
                          >
                            <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                            <span>
                              {isExpired
                                ? 'Expired after 90 days'
                                : daysLeft !== null
                                  ? `Expires in ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'}`
                                  : expiryDateLabel
                                    ? `Expires ${expiryDateLabel}`
                                    : 'Active for 90 days'}
                            </span>
                          </span>
                        )}

                        <span
                          data-testid={`dashboard-opened-status-${slug}`}
                          data-tour={
                            slug === firstPublishedSlug
                              ? 'dashboard-analytics'
                              : undefined
                          }
                          title={
                            openedStatus.firstOpenedLabel
                              ? `First opened ${openedStatus.firstOpenedLabel}`
                              : 'Waiting for recipient to unwrap'
                          }
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                            openedStatus.opened
                              ? 'border-[#C5D1C6] bg-[#EEF4EF] text-[#233529]'
                              : 'border-[#DFD4C0] bg-[#F7F3EA] text-ink-muted'
                          }`}
                        >
                          {openedStatus.opened ? (
                            <MailOpen className="h-3 w-3 shrink-0 text-teal" aria-hidden="true" />
                          ) : (
                            <Mail className="h-3 w-3 shrink-0 text-ink-subtle" aria-hidden="true" />
                          )}
                          <span>{openedStatus.primaryLabel}</span>
                        </span>

                        {openedStatus.opened && openedStatus.firstOpenedLabel && (
                          <span
                            data-testid={`dashboard-first-opened-${slug}`}
                            className="w-full text-xs font-medium text-ink-subtle"
                          >
                            First opened {openedStatus.firstOpenedLabel}
                          </span>
                        )}
                      </div>
                    ) : (
                      <p
                        data-testid={`dashboard-draft-hint-${slug}`}
                        className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#F5F0E6] px-2.5 py-0.5 text-xs font-medium text-ink-muted"
                      >
                        <Lock className="h-3 w-3 shrink-0 text-gold-deep" aria-hidden="true" />
                        <span>Private draft · Finalise to share</span>
                      </p>
                    )}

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
                        className="text-xs font-medium text-ink-subtle tabular-nums"
                      >
                        {formatRelativeEditedTime(gift.updatedAt)}
                      </span>
                    </div>
                  </div>

                  {/* Card Actions (or inline Delete confirmation) */}
                  {isConfirmingDelete ? (
                    <div
                      role="group"
                      data-testid={`dashboard-delete-confirm-${slug}`}
                      aria-label={`Delete this keepsake: ${gift.title || 'Untitled Gift'}`}
                      className="mt-4 flex flex-col gap-2.5 rounded-2xl border border-rose-deep/45 bg-rose-soft/65 p-3.5 text-center"
                    >
                      <p className="text-xs font-semibold text-crimson-deep">
                        Delete this keepsake permanently?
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
                          onClick={() => void handleDeleteGift(record)}
                          className="inline-flex min-h-[38px] items-center justify-center rounded-full bg-crimson px-3 py-1.5 text-xs font-semibold text-ivory transition-colors hover:bg-crimson/90 disabled:opacity-60"
                        >
                          {isDeleting ? 'Deleting…' : 'Delete'}
                        </button>
                      </div>
                    </div>
                  ) : isReadOnly ? (
                    /* PUBLISHED / FINALISED CARD: Strictly read-only with View, Copy Link, QR Code, Duplicate as New Draft, Delete */
                    <div
                      data-tour={
                        slug === firstPublishedSlug
                          ? 'dashboard-sharing'
                          : undefined
                      }
                      className="mt-4 space-y-2 border-t border-hairline/75 pt-3.5"
                    >
                      <div className="grid grid-cols-2 gap-2">
                        <Link
                          to={`/gift/${slug}`}
                          data-testid={`dashboard-view-${slug}`}
                          aria-label={`View published keepsake ${gift.title || 'Untitled Gift'}`}
                          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-teal px-3 py-1.5 text-xs font-semibold text-ivory transition-colors hover:bg-teal-dark whitespace-nowrap"
                        >
                          <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>View</span>
                        </Link>

                        <button
                          type="button"
                          data-testid={`dashboard-copy-${slug}`}
                          disabled={isExpired}
                          onClick={() => void handleCopyLink(record)}
                          aria-label={
                            isExpired
                              ? `Link expired for ${gift.title || 'Untitled Gift'}`
                              : `Copy share link for ${gift.title || 'Untitled Gift'}`
                          }
                          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-hairline bg-ivory px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-teal/60 hover:bg-teal-soft/35 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
                        >
                          {isExpired ? (
                            <>
                              <Clock className="h-3.5 w-3.5 shrink-0 text-ink-subtle" aria-hidden="true" />
                              <span>Expired</span>
                            </>
                          ) : isCopied ? (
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
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          data-testid={`dashboard-qr-${slug}`}
                          disabled={isExpired}
                          onClick={() => setQrRecord(record)}
                          aria-label={`Show QR code for ${gift.title || 'Untitled Gift'}`}
                          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-hairline bg-ivory px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-teal/60 hover:bg-parchment disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
                        >
                          <QrCode className="h-3.5 w-3.5 shrink-0 text-teal" aria-hidden="true" />
                          <span>QR Code</span>
                        </button>

                        <button
                          type="button"
                          data-testid={`dashboard-delete-${slug}`}
                          onClick={() => setConfirmDeleteId(slug)}
                          aria-label={`Delete ${gift.title || 'Untitled Gift'}`}
                          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-hairline bg-ivory px-3 py-1.5 text-xs font-semibold text-ink-muted transition-colors hover:border-rose/70 hover:bg-rose-soft/35 hover:text-crimson whitespace-nowrap"
                        >
                          <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        data-testid={`dashboard-duplicate-${slug}`}
                        onClick={() => handleDuplicateGift(record)}
                        aria-label={`Duplicate ${gift.title || 'Untitled Gift'} as a new draft`}
                        className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full border border-[#D8C39E] bg-[#F5F0E6] px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-teal/55 hover:bg-ivory whitespace-nowrap"
                      >
                        <CopyPlus className="h-3.5 w-3.5 shrink-0 text-teal" aria-hidden="true" />
                        <span>Duplicate as New Draft</span>
                      </button>
                    </div>
                  ) : (
                    /* DRAFT CARD: Edit, Preview, Disabled Share ("Finalise to share"), Delete */
                    <div className="mt-4 grid grid-cols-2 gap-2 border-t border-hairline/75 pt-3.5">
                      <button
                        type="button"
                        data-testid={`dashboard-edit-${slug}`}
                        onClick={() => handleEditGift(record)}
                        aria-label={`Edit ${gift.title || 'Untitled Gift'}`}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-teal px-3 py-1.5 text-xs font-semibold text-ivory transition-colors hover:bg-teal-dark whitespace-nowrap"
                      >
                        <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Edit</span>
                      </button>

                      <button
                        type="button"
                        data-testid={`dashboard-preview-${slug}`}
                        onClick={() => setPreviewGift(gift)}
                        aria-label={`Preview ${gift.title || 'Untitled Gift'}`}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-hairline bg-ivory px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-gold/80 hover:bg-parchment whitespace-nowrap"
                      >
                        <Eye className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
                        <span>Preview</span>
                      </button>

                      <button
                        type="button"
                        disabled
                        data-testid={`dashboard-copy-${slug}`}
                        title="Open this draft and complete the Wrap & Send flow to publish a share link"
                        aria-label={`Finalise ${gift.title || 'Untitled Gift'} to share`}
                        className="inline-flex min-h-[44px] cursor-not-allowed items-center justify-center gap-1.5 rounded-full border border-dashed border-[#D8C39E] bg-[#F5F0E6]/70 px-2.5 py-1.5 text-[11px] font-semibold text-ink-subtle opacity-85 whitespace-nowrap"
                      >
                        <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>Finalise to share</span>
                      </button>

                      <button
                        type="button"
                        data-testid={`dashboard-delete-${slug}`}
                        onClick={() => setConfirmDeleteId(slug)}
                        aria-label={`Delete ${gift.title || 'Untitled Gift'}`}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-hairline bg-ivory px-3 py-1.5 text-xs font-semibold text-ink-muted transition-colors hover:border-rose/70 hover:bg-rose-soft/35 hover:text-crimson whitespace-nowrap"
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

      {/* Payment History & Receipts Section */}
      <section
        aria-labelledby="payment-history-heading"
        data-testid="dashboard-payment-history"
        data-tour="dashboard-payment-history"
        className="mt-14 border-t border-[#233329]/15 pt-10"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-hand text-2xl font-medium text-ink">
              Billing &amp; receipts
            </p>
            <h2
              id="payment-history-heading"
              className="mt-0.5 font-serif text-2xl font-semibold text-ink sm:text-3xl"
            >
              Payment History &amp; Receipts
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-[#233329]/80">
            <span className="rounded-full border border-[#D8C39E]/85 bg-[#FAF7F0] px-3 py-1 font-medium">
              ₹10 (1–2 gifts) &middot; ₹20 (3–4 gifts) &middot; ₹25 (5+ unlimited) &middot; Premium ₹150 (30 gifts / 30d)
            </span>
          </div>
        </div>

        {payments.length === 0 ? (
          <div className="card-paper mt-5 flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#D8C39E]/80 p-5 sm:flex-row sm:items-center sm:p-6">
            <div className="flex items-start gap-3">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#D8C39E] bg-[#F5F0E6] text-teal">
                <Receipt className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-ink">
                  No paid keepsake receipts yet
                </p>
                <p className="mt-0.5 text-sm leading-relaxed text-ink-muted sm:text-xs">
                  Your verified PayU and Adorelet Premium receipts will appear here whenever you publish a gift (₹10–₹25) or activate a ₹150 Premium pass.
                </p>
              </div>
            </div>
            <Link
              to="/refunds"
              className="inline-flex min-h-[38px] shrink-0 items-center rounded-full border border-[#D8C39E] bg-ivory px-4 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-teal/60 hover:bg-parchment whitespace-nowrap"
            >
              Pricing &amp; Refund Terms
            </Link>
          </div>
        ) : (
          <div className="card-paper mt-5 overflow-hidden rounded-2xl border border-[#D8C39E]/80 shadow-[var(--shadow-card)]">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-hairline bg-[#F5F0E6]/75 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Item / Keepsake</th>
                    <th className="px-4 py-3">Details</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Mode</th>
                    <th className="px-4 py-3">PayU Ref / Txn ID</th>
                    <th className="px-4 py-3 text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline/75">
                  {payments.map((payment) => {
                    const isPremiumPurchase = payment.payment_type === 'premium_pass';
                    return (
                    <tr
                      key={payment.id}
                      data-testid={`payment-history-row-${payment.id}`}
                      className="transition-colors hover:bg-[#FAF7F0]/75"
                    >
                      <td className="px-4 py-3.5 font-medium text-ink-muted whitespace-nowrap tabular-nums">
                        {formatLastUpdatedDate(payment.paid_at || payment.created_at)}
                      </td>
                      <td className="max-w-[200px] truncate px-4 py-3.5 font-semibold text-ink">
                        {payment.gift_title ||
                          (isPremiumPurchase
                            ? 'Adorelet Premium (30-Day Pass)'
                            : payment.gift_id)}
                      </td>
                      <td className="px-4 py-3.5 text-ink-muted whitespace-nowrap tabular-nums">
                        {isPremiumPurchase
                          ? '30 gifts · 30 days'
                          : `${payment.feature_count} ${
                              payment.feature_count === 1 ? 'item' : 'items'
                            }`}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-ink whitespace-nowrap tabular-nums">
                        {formatInrFromPaise(payment.amount_paise)}
                      </td>
                      <td className="px-4 py-3.5 text-ink-muted whitespace-nowrap">
                        {payment.payment_mode ||
                          (payment.payment_provider === 'adorelet_premium'
                            ? 'Adorelet Premium'
                            : payment.payment_provider === 'free_first_gift'
                              ? 'Complimentary Gift'
                              : 'PayU')}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-ink-muted whitespace-nowrap">
                        {payment.payu_mihpayid || payment.txnid || 'Pending'}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          data-testid={`view-receipt-btn-${payment.id}`}
                          onClick={() => setSelectedReceipt(payment)}
                          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[#D8C39E] bg-ivory px-3.5 py-1 text-xs font-semibold text-ink transition-colors hover:border-teal/65 hover:bg-teal-soft/35"
                        >
                          <Receipt className="h-3.5 w-3.5 text-teal" aria-hidden="true" />
                          <span>Receipt</span>
                        </button>
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* Recover Paid Gift Link by Checkout Email */}
      <section
        id="recover-gift"
        aria-labelledby="recover-gift-heading"
        data-testid="dashboard-recover-gift-section"
        className="card-paper mt-8 rounded-2xl border border-[#D8C39E]/85 bg-[#FAF7F0] p-5 shadow-2xs sm:p-6"
      >
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
          <div className="max-w-lg">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#D8C39E] bg-[#F5F0E6] text-teal">
                <Mail className="h-4 w-4" aria-hidden="true" />
              </span>
              <h2
                id="recover-gift-heading"
                className="font-serif text-xl font-semibold text-ink sm:text-2xl"
              >
                Recover a paid gift link
              </h2>
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-muted sm:text-xs">
              Closed the tab after paying or checked out without signing in? Enter the email you used at PayU checkout and we&rsquo;ll resend any active gift links or pending payment status links.
            </p>
          </div>

          <form
            onSubmit={(e) => void handleRecoverGifts(e)}
            noValidate
            className="flex w-full flex-col gap-2 sm:flex-row md:max-w-md"
          >
            <label htmlFor="recover-gift-email" className="sr-only">
              Checkout email address
            </label>
            <input
              id="recover-gift-email"
              data-testid="recover-gift-email-input"
              type="email"
              inputMode="email"
              autoComplete="email"
              value={recoverEmail}
              onChange={(e) => {
                setRecoverEmail(e.target.value);
                if (recoverNotice) setRecoverNotice(null);
              }}
              placeholder="you@example.com"
              className="min-h-[44px] flex-1 rounded-full border border-[#D8C39E] bg-white px-4 py-2 text-sm text-ink placeholder:text-ink-subtle focus:border-teal focus:outline-none sm:text-xs"
            />
            <button
              type="submit"
              data-testid="recover-gift-submit-btn"
              disabled={recovering}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-teal px-5 py-2 text-xs font-semibold text-ivory transition-colors hover:bg-teal-dark disabled:opacity-65 whitespace-nowrap"
            >
              {recovering ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  <span>Checking…</span>
                </>
              ) : (
                <>
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Email My Gift Links</span>
                </>
              )}
            </button>
          </form>
        </div>

        {recoverNotice && (
          <div
            role={recoverNotice.tone === 'error' ? 'alert' : 'status'}
            data-testid="recover-gift-notice"
            className={`mt-4 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
              recoverNotice.tone === 'error'
                ? 'border-rose-deep/40 bg-rose-soft/55 text-crimson-deep'
                : 'border-teal/35 bg-teal-soft/45 text-teal-dark'
            }`}
          >
            {recoverNotice.message}
          </div>
        )}

        {recoveredOrders.length > 0 && (
          <ul
            data-testid="recover-gift-orders-list"
            className="mt-4 divide-y divide-hairline/75 overflow-hidden rounded-xl border border-[#D8C39E]/75 bg-white"
          >
            {recoveredOrders.map((order) => (
              <li
                key={order.orderId}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-ink">
                    {order.giftTitle}
                  </p>
                  <p className="text-[11px] text-ink-muted">
                    {order.status === 'paid'
                      ? 'Paid & published'
                      : 'Payment confirmation pending'}
                    {order.txnid ? ` · Ref ${order.txnid}` : ''}
                  </p>
                </div>
                <a
                  href={order.giftUrl}
                  className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-full border border-teal/40 bg-teal-soft/35 px-3 py-1 text-xs font-semibold text-teal-dark transition-colors hover:bg-teal-soft/65 whitespace-nowrap"
                >
                  <span>
                    {order.status === 'paid' ? 'Open Gift' : 'Check Status'}
                  </span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>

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

      {/* Published Keepsake QR Code Modal */}
      <DashboardQrModal
        record={qrRecord}
        onClose={() => setQrRecord(null)}
        onCopyLink={handleCopyLink}
      />

      {/* Printable Payment Receipt Modal */}
      <PaymentReceiptModal
        payment={selectedReceipt}
        accountEmail={isSignedInAccount ? (user?.email ?? null) : null}
        onClose={() => setSelectedReceipt(null)}
      />

      {/* Toast Confirmation / Error Banner */}
      <AnimatePresence>
        {toast && (
          <motion.div
            role={toast.tone === 'error' ? 'alert' : 'status'}
            aria-live="polite"
            data-testid={
              toast.tone === 'error'
                ? 'dashboard-error-toast'
                : 'dashboard-copied-toast'
            }
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.18, ease: [0.16, 1, 0.3, 1] }}
            className={`fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border px-5 py-2.5 text-xs font-semibold shadow-xl sm:text-sm ${
              toast.tone === 'error'
                ? 'border-rose-deep/50 bg-[#8B1E24] text-[#FAF7F0]'
                : 'border-teal/40 bg-ink text-ivory'
            }`}
          >
            {toast.tone === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0 text-[#F7D7DC]" aria-hidden="true" />
            ) : (
              <Check className="h-4 w-4 shrink-0 text-teal-soft" aria-hidden="true" />
            )}
            <span className="max-w-[75vw] truncate">{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
