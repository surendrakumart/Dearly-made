import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  Check,
  Cloud,
  Copy,
  ExternalLink,
  HardDrive,
  Loader2,
  QrCode,
  X,
} from 'lucide-react';
import type { GiftProject } from '../../utils/giftProject';
import {
  STATUS_SAVED_TO_CLOUD,
  getInitialSaveStatusText,
  saveGiftToCloudOrLocal,
  syncLocalMediaToCloudinary,
  type GiftSaveSource,
} from '../../lib/giftStorage';
import { GiftExperience } from '../gift/GiftExperience';
import { WaxSealOrnament } from '../BrandMark';
import { useAuth } from '../../lib/auth';
import { applyRouteSeoToDocument } from '../../utils/seo';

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
          className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-parchment"
        >
          {/* Clean "<- Back to Edit" Bar */}
          <div className="sticky top-0 z-30 border-b border-hairline bg-ivory/95 px-4 py-3 sm:px-6">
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

          <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center px-4 py-6 sm:px-6 sm:py-8">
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
  onUpdateProject?: (updater: (prev: GiftProject) => GiftProject) => void;
  onSaveStatusChange?: (source: GiftSaveSource, statusText: string) => void;
  onClose: () => void;
}

export function StudioShareModal({
  open,
  project,
  onUpdateProject,
  onSaveStatusChange,
  onClose,
}: StudioShareModalProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const { user } = useAuth();
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveSource, setSaveSource] = useState<GiftSaveSource>('local');
  const [statusText, setStatusText] = useState<string>(() =>
    getInitialSaveStatusText()
  );
  const [sharedSlug, setSharedSlug] = useState<string>(project.id);

  const activeSlug = sharedSlug || project.id;
  const giftPath = `/gift/${activeSlug}`;
  const fullUrl =
    typeof window !== 'undefined' ? `${window.location.origin}${giftPath}` : giftPath;

  const persistLatestGift = useCallback(async (): Promise<string> => {
    setSaving(true);
    try {
      const syncedMediaProject = await syncLocalMediaToCloudinary(project);
      const publishedProject: GiftProject = {
        ...syncedMediaProject,
        status: 'published',
        updatedAt: new Date().toISOString(),
      };

      const result = await saveGiftToCloudOrLocal(publishedProject, {
        userId: user?.id ?? null,
      });
      setSharedSlug(result.slug);
      setSaveSource(result.source);
      setStatusText(result.statusText);
      onSaveStatusChange?.(result.source, result.statusText);

      if (onUpdateProject) {
        onUpdateProject(() => publishedProject);
      }
      return result.slug;
    } finally {
      setSaving(false);
    }
  }, [project, user?.id, onUpdateProject, onSaveStatusChange]);

  useEffect(() => {
    if (!open) {
      setCopied(false);
      return;
    }
    setSharedSlug(project.id);
    void persistLatestGift();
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

  const handleSaveAndCopy = async () => {
    const slug = await persistLatestGift();
    const shareUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}/gift/${slug}`
        : `/gift/${slug}`;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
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
                  Ready to send
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close share modal"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-hairline bg-ivory text-ink-muted transition-colors hover:border-gold/70 hover:text-ink"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <h2
              id="share-modal-heading"
              className="mt-3 font-serif text-2xl font-semibold text-ink sm:text-3xl"
            >
              Share your keepsake
            </h2>

            <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
              Any edits you save later will automatically update this exact link without changing the URL.
            </p>

            {/* Non-blocking Cloud vs Local Save Status Indicator */}
            <div
              data-testid="share-cloud-status"
              data-save-source={saveSource}
              className={`mt-3.5 flex items-center gap-2 rounded-2xl border px-3.5 py-2 text-xs font-medium ${
                saving
                  ? 'border-teal/35 bg-teal-soft/35 text-teal-dark'
                  : isCloudSaved
                    ? 'border-teal/40 bg-teal-soft/45 text-teal-dark'
                    : 'border-gold/55 bg-gold-soft/45 text-gold-deep'
              }`}
            >
              {saving ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />
                  <span>Wrapping &amp; uploading keepsake...</span>
                </>
              ) : isCloudSaved ? (
                <>
                  <Cloud className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{statusText}</span>
                </>
              ) : (
                <>
                  <HardDrive className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{statusText}</span>
                </>
              )}
            </div>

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
                  disabled={saving}
                  onClick={handleSaveAndCopy}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-teal px-4 py-2 text-xs font-semibold text-ivory transition-colors hover:bg-teal-dark disabled:opacity-70 whitespace-nowrap shrink-0"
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
                  Keep Editing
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
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
