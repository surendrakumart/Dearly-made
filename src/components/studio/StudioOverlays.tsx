import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Clock,
  Cloud,
  Copy,
  ExternalLink,
  HardDrive,
  Loader2,
  Lock,
  LogIn,
  Music2,
  QrCode,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import {
  GIFT_EXPIRY_DAYS,
  computeGiftExpiryIso,
  formatGiftExpiryDate,
  getDaysUntilGiftExpiry,
  isGiftExpired,
  isGiftFinalised,
  type GiftProject,
} from '../../utils/giftProject';
import {
  STATUS_SAVED_TO_CLOUD,
  STATUS_SIGN_IN_TO_SHARE,
  getInitialSaveStatusText,
  saveGiftToCloudOrLocal,
  type GiftSaveErrorCode,
  type GiftSaveSource,
} from '../../lib/giftStorage';
import {
  retryAllFailedMediaUploads,
  retrySingleFailedMediaUpload,
  syncLocalMediaToCloudinaryDetailed,
  type FailedMediaUploadItem,
} from '../../lib/mediaRecovery';
import { clearDraftRecoverySnapshot } from '../../utils/draftRecovery';
import { isSupabaseConfigured } from '../../lib/supabase';
import { GiftExperience } from '../gift/GiftExperience';
import { WaxSealOrnament } from '../BrandMark';
import { useAuth } from '../../lib/auth';
import { logGiftPublishError, logPaymentError } from '../../lib/monitoring';
import { applyRouteSeoToDocument } from '../../utils/seo';
import { calculateGiftPricing } from '../../utils/giftPricing';
import {
  readLocalBillingState,
  requestInitiatePayuPayment,
  submitPayuHostedCheckoutForm,
  writeLocalBillingState,
} from '../../lib/payments';

interface StudioPreviewOverlayProps {
  open: boolean;
  mode: 'unwrap' | 'fullscreen';
  project: GiftProject;
  backLabel?: string;
  onClose: () => void;
}

export function StudioPreviewOverlay({
  open,
  mode,
  project,
  backLabel = 'Back to Edit',
  onClose,
}: StudioPreviewOverlayProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());

  useEffect(() => {
    if (!open) return;
    applyRouteSeoToDocument('/preview', { forceNoIndex: true });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (typeof window !== 'undefined') {
        applyRouteSeoToDocument(window.location.pathname);
      }
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={mode === 'unwrap' ? 'Play Unwrap Preview' : 'Full-Screen Gift Preview'}
          data-testid="studio-preview-overlay"
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
          className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-transparent"
        >
          {/* Clean "<- Back to Edit" Bar */}
          <div className="sticky top-0 z-40 border-b border-hairline/75 bg-ivory/90 px-4 py-3 backdrop-blur-md sm:px-6">
            <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-hairline bg-ivory px-4 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-teal/60 hover:text-teal whitespace-nowrap sm:text-sm"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>{backLabel}</span>
              </button>

              <p className="hidden font-hand text-xl text-rose-deep sm:block">
                {mode === 'unwrap' ? 'Testing unwrap experience' : 'Recipient Preview'}
              </p>

              <Link
                to={`/gift/${project.id}`}
                onClick={onClose}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-hairline bg-ivory px-4 py-1.5 text-xs font-semibold text-teal transition-colors hover:border-teal/60 hover:bg-teal-soft/35 whitespace-nowrap"
              >
                <span>Open Gift Link</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="relative flex w-full flex-1 flex-col bg-transparent">
            <GiftExperience project={project} mode="preview" />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface StudioShareModalProps {
  open: boolean;
  project: GiftProject;
  freeGiftUsed?: boolean;
  onFreeGiftUsedChange?: () => void;
  onUpdateProject?: (updater: (prev: GiftProject) => GiftProject) => void;
  onSaveStatusChange?: (
    source: GiftSaveSource,
    statusText: string,
    errorCode?: GiftSaveErrorCode
  ) => void;
  onClose: () => void;
}

export function StudioShareModal({
  open,
  project,
  freeGiftUsed = false,
  onFreeGiftUsedChange,
  onUpdateProject,
  onSaveStatusChange,
  onClose,
}: StudioShareModalProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const { user, session } = useAuth();
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [checkoutPhase, setCheckoutPhase] = useState<string>('');
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [buyerFirstname, setBuyerFirstname] = useState<string>('');
  const [buyerEmail, setBuyerEmail] = useState<string>('');
  const [buyerPhone, setBuyerPhone] = useState<string>('');
  const [saveSource, setSaveSource] = useState<GiftSaveSource>('local');
  const [saveErrorCode, setSaveErrorCode] = useState<GiftSaveErrorCode | undefined>(
    undefined
  );
  const [statusText, setStatusText] = useState<string>(() =>
    getInitialSaveStatusText()
  );
  const [sharedSlug, setSharedSlug] = useState<string>(project.id);
  const [failedMedia, setFailedMedia] = useState<FailedMediaUploadItem[]>([]);
  const [retryingMediaId, setRetryingMediaId] = useState<string | null>(null);
  const [retryingAllMedia, setRetryingAllMedia] = useState(false);

  const alreadyFinalised = isGiftFinalised(project);
  const expired = isGiftExpired(project);
  const expiryLabel = formatGiftExpiryDate(project.expiresAt);
  const daysRemaining = getDaysUntilGiftExpiry(project);
  const supabaseReady = isSupabaseConfigured();
  const requiresSignInForCloud = supabaseReady && !user;
  const hasFailedUploads = failedMedia.length > 0;
  const pricing = calculateGiftPricing(project, { freeGiftUsed });

  const activeSlug = sharedSlug || project.id;
  const giftPath = `/gift/${activeSlug}`;
  const loginReturnHref = `/login?next=${encodeURIComponent(`/create?draft=${project.id}`)}`;
  const fullUrl =
    typeof window !== 'undefined' ? `${window.location.origin}${giftPath}` : giftPath;

  const handleRetrySingleMedia = useCallback(
    async (item: FailedMediaUploadItem) => {
      setRetryingMediaId(item.id);
      try {
        const res = await retrySingleFailedMediaUpload(project, item);
        if (onUpdateProject) {
          onUpdateProject(() => res.project);
        }
        if (res.ok) {
          setFailedMedia((prev) => prev.filter((f) => f.id !== item.id));
        } else {
          setFailedMedia((prev) =>
            prev.map((f) =>
              f.id === item.id
                ? { ...f, errorMessage: res.errorMessage || f.errorMessage }
                : f
            )
          );
        }
      } finally {
        setRetryingMediaId(null);
      }
    },
    [project, onUpdateProject]
  );

  const handleRetryAllMedia = useCallback(async () => {
    if (failedMedia.length === 0) return;
    setRetryingAllMedia(true);
    try {
      const res = await retryAllFailedMediaUploads(project, failedMedia);
      if (onUpdateProject) {
        onUpdateProject(() => res.project);
      }
      setFailedMedia(res.remainingFailures);
    } finally {
      setRetryingAllMedia(false);
    }
  }, [project, failedMedia, onUpdateProject]);

  const finaliseAndPublishGift = useCallback(async (): Promise<string> => {
    if (isGiftFinalised(project)) {
      return project.id;
    }

    setSaving(true);
    setPaymentError(null);
    setSaveErrorCode(undefined);
    setCheckoutPhase('Uploading keepsake media…');
    try {
      const mediaSync = await syncLocalMediaToCloudinaryDetailed(project);
      if (mediaSync.failedItems.length > 0) {
        setFailedMedia(mediaSync.failedItems);
        if (onUpdateProject) {
          onUpdateProject(() => mediaSync.project);
        }
        const msg = `${mediaSync.failedItems.length} media ${
          mediaSync.failedItems.length === 1 ? 'file' : 'files'
        } failed to upload. Retry before finalising.`;
        setStatusText(msg);
        onSaveStatusChange?.('local', msg, 'network_error');
        return project.id;
      }

      setFailedMedia([]);
      const syncedMediaProject = mediaSync.project;
      const nowIso = new Date().toISOString();

      // === CLOUD + PAYU HOSTED CHECKOUT FLOW ===
      if (supabaseReady && user && session?.access_token) {
        setCheckoutPhase('Saving draft before checkout…');
        const draftToSave: GiftProject = {
          ...syncedMediaProject,
          status: 'draft',
          updatedAt: nowIso,
        };

        const draftSaveResult = await saveGiftToCloudOrLocal(draftToSave, {
          userId: user.id,
        });

        if (draftSaveResult.source !== 'cloud') {
          const errMsg =
            draftSaveResult.errorMessage ||
            'Could not sync your draft to the server before checkout. Please retry.';
          setPaymentError(errMsg);
          setSaveErrorCode(draftSaveResult.errorCode ?? 'network_error');
          setStatusText(errMsg);
          onSaveStatusChange?.(
            'local',
            errMsg,
            draftSaveResult.errorCode ?? 'network_error'
          );
          setSaving(false);
          setCheckoutPhase('');
          return project.id;
        }

        const effectiveEmail = (buyerEmail || user.email || '').trim();
        const effectiveFirstname =
          buyerFirstname.trim() ||
          (effectiveEmail ? effectiveEmail.split('@')[0] : '') ||
          'Creator';

        setCheckoutPhase(
          pricing.isFreeTrial
            ? 'Applying your free 1st gift…'
            : 'Preparing PayU secure checkout…'
        );

        const initiateRes = await requestInitiatePayuPayment({
          orderId: draftSaveResult.slug,
          firstname: effectiveFirstname,
          email: effectiveEmail,
          phone: buyerPhone.trim(),
          accessToken: session.access_token,
        });

        if (!initiateRes.free) {
          setCheckoutPhase('Redirecting to PayU checkout…');
          // Keep saving=true (button disabled) while browser submits hidden POST form to PayU
          submitPayuHostedCheckoutForm(
            initiateRes.actionUrl,
            initiateRes.params
          );
          return draftSaveResult.slug;
        }

        const serverFinalisedAt = initiateRes.gift.finalised_at ?? nowIso;
        const serverExpiresAt =
          initiateRes.gift.expires_at ?? computeGiftExpiryIso(serverFinalisedAt);
        onFreeGiftUsedChange?.();

        const finalisedProject: GiftProject = {
          ...syncedMediaProject,
          status: 'finalised',
          finalisedAt: serverFinalisedAt,
          expiresAt: serverExpiresAt,
          updatedAt: serverFinalisedAt,
          ...(draftSaveResult.mediaPublicIds
            ? { mediaPublicIds: draftSaveResult.mediaPublicIds }
            : {}),
        };

        // Keep local cache in sync without attempting another Supabase write
        await saveGiftToCloudOrLocal(finalisedProject, {
          userId: user.id,
          client: null,
        });

        clearDraftRecoverySnapshot();
        setSharedSlug(draftSaveResult.slug);
        setSaveSource('cloud');
        setSaveErrorCode(undefined);
        setStatusText(STATUS_SAVED_TO_CLOUD);
        onSaveStatusChange?.('cloud', STATUS_SAVED_TO_CLOUD);

        if (onUpdateProject) {
          onUpdateProject(() => finalisedProject);
        }
        setSaving(false);
        setCheckoutPhase('');
        return draftSaveResult.slug;
      }

      // === LOCAL / OFFLINE PREVIEW FINALISE FALLBACK ===
      const finalisedAt = syncedMediaProject.finalisedAt || nowIso;
      const expiresAt =
        syncedMediaProject.expiresAt || computeGiftExpiryIso(finalisedAt);

      const finalisedProject: GiftProject = {
        ...syncedMediaProject,
        status: 'finalised',
        finalisedAt,
        expiresAt,
        updatedAt: nowIso,
      };

      const result = await saveGiftToCloudOrLocal(finalisedProject, {
        userId: user?.id ?? null,
        ...(requiresSignInForCloud ? { client: null } : {}),
      });

      const resolvedStatusText = requiresSignInForCloud
        ? STATUS_SIGN_IN_TO_SHARE
        : result.statusText;
      const resolvedErrorCode = requiresSignInForCloud
        ? 'rls_auth_required'
        : result.errorCode;

      const resolvedProject: GiftProject = {
        ...finalisedProject,
        finalisedAt: result.finalisedAt ?? finalisedAt,
        expiresAt: result.expiresAt ?? expiresAt,
        ...(result.mediaPublicIds
          ? { mediaPublicIds: result.mediaPublicIds }
          : {}),
      };

      if (!supabaseReady) {
        const localBilling = readLocalBillingState();
        if (!localBilling.freeGiftUsed) {
          writeLocalBillingState({
            ...localBilling,
            freeGiftUsed: true,
          });
          onFreeGiftUsedChange?.();
        }
      }

      clearDraftRecoverySnapshot();
      setSharedSlug(result.slug);
      setSaveSource(result.source);
      setSaveErrorCode(resolvedErrorCode);
      setStatusText(resolvedStatusText);
      onSaveStatusChange?.(result.source, resolvedStatusText, resolvedErrorCode);

      if (resolvedErrorCode && resolvedErrorCode !== 'rls_auth_required') {
        logGiftPublishError(result.errorMessage ?? resolvedErrorCode, {
          slug: result.slug,
          errorCode: resolvedErrorCode,
        });
      }

      if (onUpdateProject) {
        onUpdateProject(() => resolvedProject);
      }
      return result.slug;
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Could not complete checkout right now. Please try again.';
      setPaymentError(message);
      logPaymentError(err, { slug: project.id, stage: 'finalise_checkout_modal' });
      onSaveStatusChange?.('local', message, 'network_error');
      setSaving(false);
      setCheckoutPhase('');
      return project.id;
    } finally {
      setSaving(false);
      setCheckoutPhase('');
    }
  }, [
    project,
    user,
    session?.access_token,
    supabaseReady,
    requiresSignInForCloud,
    pricing.isFreeTrial,
    buyerFirstname,
    buyerEmail,
    buyerPhone,
    onFreeGiftUsedChange,
    onUpdateProject,
    onSaveStatusChange,
  ]);

  useEffect(() => {
    if (!open) {
      setCopied(false);
      setFailedMedia([]);
      setPaymentError(null);
      setCheckoutPhase('');
      return;
    }
    setSharedSlug(project.id);
    if (!buyerEmail && user?.email) {
      setBuyerEmail(user.email);
    }
    if (!buyerFirstname) {
      const letterChapter = project.chapters.find((ch) => ch.type === 'letter');
      const letterSig =
        letterChapter?.type === 'letter'
          ? letterChapter.data.signature?.trim()
          : '';
      const emailPrefix = user?.email ? user.email.split('@')[0] : '';
      const senderPrefill = letterSig || emailPrefix || '';
      if (senderPrefill) {
        setBuyerFirstname(senderPrefill.slice(0, 60));
      }
    }
    if (isGiftFinalised(project)) {
      if (supabaseReady && user) {
        setSaveSource('cloud');
        setStatusText(STATUS_SAVED_TO_CLOUD);
        setSaveErrorCode(undefined);
      } else if (supabaseReady && !user) {
        setSaveSource('local');
        setStatusText(STATUS_SIGN_IN_TO_SHARE);
        setSaveErrorCode('rls_auth_required');
      } else {
        setSaveSource('local');
        setStatusText(getInitialSaveStatusText());
        setSaveErrorCode(undefined);
      }
    }
    // Only initialize status when modal opens (do not clobber result after finaliseAndPublishGift)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const handleCopyExistingLink = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(fullUrl);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    }
  };

  const isCloudSaved = saveSource === 'cloud' && statusText === STATUS_SAVED_TO_CLOUD;

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="share-modal-heading"
          data-testid="studio-share-modal"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-ink/45"
            aria-hidden="true"
          />

          <motion.div
            initial={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 0, scale: 0.96, y: 10 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.96, y: 6 }
            }
            transition={{ duration: prefersReducedMotion ? 0 : 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="card-paper relative z-10 w-full max-w-md rounded-3xl border border-hairline p-6 shadow-2xl sm:p-7"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <WaxSealOrnament tone="rose" size="sm" />
                <p className="font-hand text-xl font-medium text-rose-deep">
                  {alreadyFinalised
                    ? expired
                      ? 'Keepsake expired'
                      : 'Sealed & ready to send'
                    : 'Seal your keepsake'}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close share modal"
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-hairline bg-ivory text-ink-muted transition-colors hover:border-gold/70 hover:text-ink"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {!alreadyFinalised ? (
              /* === PRE-FINALISATION CONFIRMATION STEP === */
              <>
                <h2
                  id="share-modal-heading"
                  className="mt-3 font-serif text-2xl font-semibold text-ink sm:text-3xl"
                >
                  Finalise &amp; create share link
                </h2>

                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  Review your included chapters and price before sealing this keepsake into a permanent read-only link active for{' '}
                  <strong className="font-semibold text-ink">
                    {GIFT_EXPIRY_DAYS} days
                  </strong>
                  .
                </p>

                {/* Feature Breakdown & Exact Tier Price Summary */}
                <div
                  data-testid="share-pricing-breakdown"
                  className="mt-4 rounded-2xl border border-[#D8C39E] bg-[#FAF7F0] p-4 text-xs text-ink"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-hairline/80 pb-2.5">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                        Included Features ({pricing.featureCount})
                      </p>
                      <p className="mt-0.5 text-[11px] text-ink-muted">
                        {pricing.isFreeTrial
                          ? '1st gift trial — any number of features'
                          : 'One-time INR fee via PayU Hosted Checkout'}
                      </p>
                    </div>
                    <span
                      data-testid="share-modal-price-label"
                      className={`inline-flex shrink-0 items-center rounded-full px-3 py-1 text-xs font-bold tabular-nums ${
                        pricing.isFreeTrial
                          ? 'bg-teal-soft/80 text-teal-dark'
                          : 'bg-[#233529] text-[#FAF7F0]'
                      }`}
                    >
                      {pricing.isFreeTrial ? 'Free · 1st Gift' : pricing.priceLabel}
                    </span>
                  </div>

                  {pricing.features.length > 0 && (
                    <ul className="mt-2.5 flex flex-wrap gap-1.5">
                      {pricing.features.map((feat) => (
                        <li
                          key={feat.id}
                          className="rounded-full border border-hairline bg-ivory px-2.5 py-0.5 text-[11px] font-medium text-ink"
                        >
                          {feat.label}
                        </li>
                      ))}
                    </ul>
                  )}

                  {!pricing.isFreeTrial && !requiresSignInForCloud && (
                    <div className="mt-3 grid grid-cols-1 gap-2 border-t border-hairline/80 pt-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="payu-buyer-firstname"
                          className="block text-[10px] font-semibold uppercase tracking-wider text-ink-subtle"
                        >
                          Your Name
                        </label>
                        <input
                          id="payu-buyer-firstname"
                          data-testid="payu-buyer-firstname"
                          type="text"
                          value={buyerFirstname}
                          disabled={saving}
                          onChange={(e) => setBuyerFirstname(e.target.value)}
                          placeholder="Creator"
                          className="mt-1 min-h-[36px] w-full rounded-xl border border-hairline bg-ivory px-3 py-1 text-xs text-ink focus:border-teal focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="payu-buyer-phone"
                          className="block text-[10px] font-semibold uppercase tracking-wider text-ink-subtle"
                        >
                          Phone (Optional)
                        </label>
                        <input
                          id="payu-buyer-phone"
                          data-testid="payu-buyer-phone"
                          type="tel"
                          inputMode="tel"
                          value={buyerPhone}
                          disabled={saving}
                          onChange={(e) => setBuyerPhone(e.target.value)}
                          placeholder="10-digit mobile"
                          className="mt-1 min-h-[36px] w-full rounded-xl border border-hairline bg-ivory px-3 py-1 text-xs text-ink focus:border-teal focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  <div className="mt-3 space-y-2 border-t border-hairline/80 pt-2.5 text-[11px] text-ink-muted">
                    <div className="flex items-start gap-2">
                      <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal" aria-hidden="true" />
                      <span>
                        <strong className="font-semibold text-ink">
                          Permanent no-editing rule:
                        </strong>{' '}
                        Once finalised, this link cannot be edited and payments are non-refundable. You can duplicate it later into a new draft from My Gifts.
                      </span>
                    </div>
                    <div className="flex items-start gap-2">
                      <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal" aria-hidden="true" />
                      <span>
                        <strong className="font-semibold text-ink">
                          Active for {GIFT_EXPIRY_DAYS} days:
                        </strong>{' '}
                        Photos and voice notes stay available for the full 90-day window.
                      </span>
                    </div>
                  </div>
                </div>

                {paymentError && (
                  <div
                    role="alert"
                    data-testid="share-payment-error"
                    className="mt-3.5 flex items-start gap-2 rounded-2xl border border-crimson/40 bg-rose-soft/65 px-3.5 py-2.5 text-xs text-crimson-deep"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{paymentError}</span>
                  </div>
                )}

                {requiresSignInForCloud && (
                  <div
                    data-testid="share-signin-prompt"
                    className="mt-3.5 rounded-2xl border border-gold/65 bg-gold-soft/45 p-3.5 text-xs text-gold-deep"
                  >
                    <p className="font-semibold text-ink">
                      Sign in required before publishing your link
                    </p>
                    <p className="mt-1 leading-relaxed text-ink-muted">
                      Your draft stays safely in this browser. Sign in with your email to claim your free 1st gift or complete PayU checkout and publish a 90-day link.
                    </p>
                  </div>
                )}

                {hasFailedUploads && (
                  <div
                    role="alert"
                    data-testid="share-failed-media-recovery"
                    className="mt-4 space-y-3 rounded-2xl border border-crimson/40 bg-rose-soft/65 p-3.5 text-xs text-crimson-deep"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="font-semibold">
                          {failedMedia.length}{' '}
                          {failedMedia.length === 1 ? 'upload' : 'uploads'} failed — retry before sealing
                        </span>
                      </div>
                      <button
                        type="button"
                        data-testid="share-retry-all-media-btn"
                        disabled={retryingAllMedia || Boolean(retryingMediaId)}
                        onClick={() => void handleRetryAllMedia()}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-crimson px-3 py-1 text-[11px] font-semibold text-ivory transition-colors hover:bg-crimson-deep disabled:opacity-60 whitespace-nowrap"
                      >
                        <RefreshCw
                          className={`h-3 w-3 ${retryingAllMedia ? 'animate-spin' : ''}`}
                          aria-hidden="true"
                        />
                        <span>{retryingAllMedia ? 'Retrying…' : 'Retry All Failed'}</span>
                      </button>
                    </div>

                    <ul className="max-h-48 space-y-2 overflow-y-auto pr-0.5">
                      {failedMedia.map((item) => {
                        const isRetrying = retryingMediaId === item.id;
                        return (
                          <li
                            key={item.id}
                            data-testid={`share-failed-media-item-${item.id}`}
                            className="flex items-center gap-2.5 rounded-xl border border-crimson/25 bg-[#FAF7F0] p-2"
                          >
                            {item.isAudio ? (
                              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-rose-soft text-crimson">
                                <Music2 className="h-5 w-5" aria-hidden="true" />
                              </div>
                            ) : (
                              <img
                                src={item.previewUrl}
                                alt={item.label}
                                className="h-11 w-11 shrink-0 rounded-lg object-cover"
                              />
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <p className="truncate font-semibold text-ink">
                                  {item.label}
                                </p>
                                <span className="shrink-0 rounded-full bg-crimson px-1.5 py-0.5 text-[10px] font-semibold text-ivory">
                                  Failed
                                </span>
                              </div>
                              <p className="truncate text-[11px] text-crimson-deep/85">
                                {item.errorMessage}
                              </p>
                            </div>
                            <button
                              type="button"
                              data-testid={`share-retry-media-btn-${item.id}`}
                              disabled={isRetrying || retryingAllMedia}
                              onClick={() => void handleRetrySingleMedia(item)}
                              className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-full border border-crimson/40 bg-white px-3 py-1 text-[11px] font-semibold text-crimson-deep transition-colors hover:bg-rose-soft/60 disabled:opacity-60 whitespace-nowrap"
                            >
                              <RefreshCw
                                className={`h-3 w-3 ${isRetrying ? 'animate-spin' : ''}`}
                                aria-hidden="true"
                              />
                              <span>{isRetrying ? 'Retrying…' : 'Retry Upload'}</span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}

                <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={saving}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-hairline bg-ivory px-4 py-2 text-xs font-semibold text-ink transition-colors hover:bg-parchment whitespace-nowrap"
                  >
                    Keep Editing
                  </button>
                  {requiresSignInForCloud ? (
                    <Link
                      to={loginReturnHref}
                      data-testid="share-signin-to-publish-btn"
                      onClick={onClose}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#233529] px-5 py-2 text-xs font-semibold text-[#FAF7F0] shadow-xs transition-colors hover:bg-[#19271E] whitespace-nowrap"
                    >
                      <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Sign in to Publish</span>
                    </Link>
                  ) : (
                    <button
                      type="button"
                      data-testid="confirm-finalise-share-btn"
                      disabled={saving || hasFailedUploads || retryingAllMedia || Boolean(retryingMediaId)}
                      onClick={() => void finaliseAndPublishGift()}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-teal px-5 py-2 text-xs font-semibold text-ivory shadow-xs transition-colors hover:bg-teal-dark disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap"
                    >
                      {saving ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          <span>{checkoutPhase || 'Sealing & uploading…'}</span>
                        </>
                      ) : hasFailedUploads ? (
                        <>
                          <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Retry failed uploads first</span>
                        </>
                      ) : pricing.isFreeTrial ? (
                        <>
                          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Finalise &amp; Publish (Free)</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Pay {pricing.priceLabel} &amp; Publish</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </>
            ) : (
              /* === FINALISED & LIVE SHARE VIEW === */
              <>
                <h2
                  id="share-modal-heading"
                  className="mt-3 font-serif text-2xl font-semibold text-ink sm:text-3xl"
                >
                  {expired ? 'This keepsake has expired' : 'Share your keepsake'}
                </h2>

                <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                  {expired
                    ? 'This sealed link has passed its 90-day window. Duplicate this keepsake from My Gifts to create a fresh shareable link.'
                    : 'This keepsake is finalised and read-only so your recipient always sees it just as you sealed it.'}
                </p>

                {/* Active Expiry & Storage Status Pill */}
                <div
                  data-testid="share-cloud-status"
                  data-save-source={saveSource}
                  className={`mt-3.5 flex flex-col gap-1 rounded-2xl border px-3.5 py-2.5 text-xs font-medium ${
                    expired
                      ? 'border-rose-deep/40 bg-rose-soft/45 text-crimson-deep'
                      : isCloudSaved
                        ? 'border-teal/40 bg-teal-soft/45 text-teal-dark'
                        : 'border-gold/55 bg-gold-soft/45 text-gold-deep'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {isCloudSaved ? (
                      <Cloud className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <HardDrive className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span>{statusText}</span>
                  </div>
                  {expiryLabel && (
                    <div
                      data-testid="share-expiry-meta"
                      className="flex items-center gap-1.5 text-[11px] opacity-90"
                    >
                      <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>
                        {expired
                          ? `Expired on ${expiryLabel}`
                          : `Active until ${expiryLabel}${
                              daysRemaining !== null
                                ? ` · ${daysRemaining} ${
                                    daysRemaining === 1 ? 'day' : 'days'
                                  } left`
                                : ''
                            }`}
                      </span>
                    </div>
                  )}
                </div>

                {saveErrorCode === 'rls_auth_required' && (
                  <div className="mt-3 rounded-2xl border border-gold/60 bg-ivory px-3.5 py-2.5 text-xs text-ink-muted">
                    <Link
                      to={loginReturnHref}
                      onClick={onClose}
                      className="font-semibold text-teal underline underline-offset-2 hover:text-teal-dark"
                    >
                      Sign in
                    </Link>{' '}
                    and duplicate this draft to publish a public cloud link across devices.
                  </div>
                )}

                {/* Copyable Share Link Field */}
                <div className="mt-4">
                  <label
                    htmlFor="share-gift-link-input"
                    className="block text-xs font-semibold text-ink-subtle"
                  >
                    Gift Link
                  </label>
                  <div className="mt-1.5 flex items-center gap-2">
                    <input
                      id="share-gift-link-input"
                      data-testid="share-gift-link-input"
                      type="text"
                      readOnly
                      value={fullUrl}
                      onFocus={(e) => e.currentTarget.select()}
                      className="min-h-[44px] flex-1 truncate rounded-xl border border-hairline bg-parchment/60 px-3.5 py-2 text-xs font-medium text-ink focus:border-teal focus:outline-none"
                    />
                    <button
                      type="button"
                      data-testid="copy-share-link-btn"
                      disabled={expired}
                      onClick={() => void handleCopyExistingLink()}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-teal px-4 py-2 text-xs font-semibold text-ivory transition-colors hover:bg-teal-dark disabled:opacity-55 whitespace-nowrap shrink-0"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Copy Link</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-2.5">
                  <button
                    type="button"
                    data-testid="share-modal-qr-jump-btn"
                    onClick={() => {
                      onClose();
                      window.setTimeout(() => {
                        document
                          .getElementById('stage3-qr-studio')
                          ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      }, 120);
                    }}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-[#D8C39E] bg-[#FCF9F2] px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-teal/65 hover:bg-ivory whitespace-nowrap"
                  >
                    <QrCode className="h-3.5 w-3.5 text-teal" aria-hidden="true" />
                    <span>Create QR Code</span>
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={onClose}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-hairline bg-ivory px-4 py-2 text-xs font-semibold text-ink transition-colors hover:bg-parchment whitespace-nowrap"
                    >
                      Done
                    </button>
                    <Link
                      to={giftPath}
                      onClick={onClose}
                      data-testid="open-gift-page-link"
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-teal px-5 py-2 text-xs font-semibold text-ivory transition-colors hover:bg-teal-dark whitespace-nowrap"
                    >
                      <span>Open Gift Page</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
