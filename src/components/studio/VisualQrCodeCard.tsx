import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Download, ImagePlus, Loader2, QrCode, Sparkles } from 'lucide-react';
import type { GiftProject } from '../../utils/giftProject';
import {
  saveGiftToCloudOrLocal,
  syncLocalMediaToCloudinary,
} from '../../lib/giftStorage';
import { prepareLocalImageMedia } from '../../lib/mediaUpload';
import { useAuth } from '../../lib/auth';
import {
  DEFAULT_VISUAL_QR_ZOOM_PERCENT,
  MAX_VISUAL_QR_ZOOM_PERCENT,
  MIN_VISUAL_QR_ZOOM_PERCENT,
  VISUAL_QR_CANVAS_SIZE,
  clampVisualQrZoomPercent,
  getVisualQrFilename,
  getVisualQrProjectPhotos,
  loadVisualQrImage,
  renderAutoVisualQrToCanvas,
} from '../../utils/visualQr';

interface VisualQrCodeCardProps {
  project: GiftProject;
  onUpdateProject: (updater: (prev: GiftProject) => GiftProject) => void;
}

/**
 * Simplified Stage 3 Visual QR Code card — Image + Zoom Only.
 * Exposes strictly two user controls:
 *   1. Choose Image (pick a photo already in the gift, upload from device, or Clean Linen default)
 *   2. Zoom Slider (50% to 200%, default 100%)
 * Renders a scan-verified 900×900 high-res PNG bound automatically to the gift link.
 */
export function VisualQrCodeCard({
  project,
  onUpdateProject,
}: VisualQrCodeCardProps) {
  const { user } = useAuth();
  const projectPhotos = useMemo(
    () => getVisualQrProjectPhotos(project),
    [project]
  );

  // Selected photo state:
  // - 'auto': uses gift's primary photo if present, else Clean Linen
  // - 'none': explicitly Clean Linen (Botanical Linen & Deep Forest)
  // - string URL: specific gift photo or uploaded local data URL
  const [imageSelection, setImageSelection] = useState<string>('auto');
  const [uploadedPhotoUrl, setUploadedPhotoUrl] = useState<string | null>(null);
  const [zoomPercent, setZoomPercent] = useState<number>(
    DEFAULT_VISUAL_QR_ZOOM_PERCENT
  );
  const [loadedImage, setLoadedImage] = useState<HTMLImageElement | null>(null);
  const [scanVerified, setScanVerified] = useState<boolean>(true);
  const [uploadingPhoto, setUploadingPhoto] = useState<boolean>(false);
  const [busy, setBusy] = useState<boolean>(false);
  const [progressLabel, setProgressLabel] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const activePhotoUrl = useMemo(() => {
    if (imageSelection === 'none') return '';
    if (imageSelection === 'auto') {
      return projectPhotos[0]?.url ?? '';
    }
    return imageSelection;
  }, [imageSelection, projectPhotos]);

  const giftUrl = useMemo(() => {
    const origin =
      typeof window !== 'undefined' && window.location.origin
        ? window.location.origin
        : 'https://dearly-made.vercel.app';
    return `${origin}/gift/${project.id}`;
  }, [project.id]);

  // Load the chosen photo (if any) with crossOrigin='anonymous'
  useEffect(() => {
    let cancelled = false;
    if (!activePhotoUrl) {
      setLoadedImage(null);
      return;
    }

    void loadVisualQrImage(activePhotoUrl).then((img) => {
      if (cancelled) return;
      setLoadedImage(img);
    });

    return () => {
      cancelled = true;
    };
  }, [activePhotoUrl]);

  // Render the 900×900 Visual QR code on canvas whenever URL, image, or zoom changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { scan } = renderAutoVisualQrToCanvas({
      canvas,
      url: giftUrl,
      image: loadedImage,
      zoomPercent,
      size: VISUAL_QR_CANVAS_SIZE,
    });
    setScanVerified(scan.ok);
  }, [giftUrl, loadedImage, zoomPercent]);

  const handleUploadCustomPhoto = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploadingPhoto(true);
    setStatusNotice(null);
    try {
      // Keep strictly local in browser memory (never prematurely uploads to Cloudinary)
      const localRes = await prepareLocalImageMedia(file);
      setUploadedPhotoUrl(localRes.url);
      setImageSelection(localRes.url);
      setZoomPercent(DEFAULT_VISUAL_QR_ZOOM_PERCENT);
    } catch (err) {
      setStatusNotice(
        err instanceof Error ? err.message : 'Please choose a valid image file.'
      );
    } finally {
      setUploadingPhoto(false);
      event.target.value = '';
    }
  };

  const handleDownloadVisualQr = async () => {
    const canvas = canvasRef.current;
    if (!canvas || busy) return;

    setBusy(true);
    setStatusNotice(null);

    try {
      // Publish any local photos & persist gift row to cloud only on explicit share/download
      setProgressLabel('Wrapping & uploading keepsake...');
      const syncedMediaProject = await syncLocalMediaToCloudinary(project);
      const publishedProject: GiftProject = {
        ...syncedMediaProject,
        status: 'published',
        updatedAt: new Date().toISOString(),
      };
      const saveRes = await saveGiftToCloudOrLocal(publishedProject, {
        userId: user?.id ?? null,
      });
      const activeSlug = saveRes.slug || project.id;
      onUpdateProject(() => publishedProject);

      const finalUrl =
        typeof window !== 'undefined' && window.location.origin
          ? `${window.location.origin}/gift/${activeSlug}`
          : `https://dearly-made.vercel.app/gift/${activeSlug}`;

      renderAutoVisualQrToCanvas({
        canvas,
        url: finalUrl,
        image: loadedImage,
        zoomPercent,
        size: VISUAL_QR_CANVAS_SIZE,
      });

      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = getVisualQrFilename(activeSlug);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      const message = `Saved ${getVisualQrFilename(activeSlug)}`;
      setStatusNotice(message);
      window.setTimeout(() => {
        setStatusNotice((curr) => (curr === message ? null : curr));
      }, 2800);
    } catch {
      setStatusNotice('Could not export PNG — please try again.');
    } finally {
      setProgressLabel(null);
      setBusy(false);
    }
  };

  const isCleanLinenSelected = !activePhotoUrl;

  return (
    <section
      id="stage3-qr-studio"
      aria-labelledby="visual-qr-studio-heading"
      data-testid="visual-qr-studio-card"
      className="relative overflow-hidden rounded-3xl border border-[#D8C39E] bg-[#FAF7F0] p-5 shadow-[var(--shadow-card)] sm:p-6"
    >
      {/* Subtle inset antique-gold hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-2.5 rounded-[18px] border border-[#D8C39E]/45"
      />

      <div className="relative z-10 flex flex-col items-center">
        <div className="text-center">
          <div className="inline-flex items-center gap-2">
            <QrCode
              className="h-4.5 w-4.5 shrink-0 text-[#233329]"
              aria-hidden="true"
            />
            <h2
              id="visual-qr-studio-heading"
              className="font-serif text-2xl font-semibold text-ink"
            >
              4. Visual QR Code
            </h2>
          </div>

          <p className="mt-1 max-w-md text-xs leading-relaxed text-ink-muted sm:text-sm">
            Pick a photo and set the zoom to create a scan-verified 900&times;900 keepsake QR for printed notes and gift tags.
          </p>
        </div>

        {/* Clean Rendered 900x900 Visual QR Preview */}
        <div
          data-testid="visual-qr-preview-stage"
          data-scan-verified={scanVerified ? 'true' : 'false'}
          data-zoom-percent={zoomPercent}
          className="mt-5 aspect-square w-full max-w-[280px] overflow-hidden rounded-2xl border border-[#D8C39E]/90 bg-white shadow-[0_14px_30px_-18px_rgba(25,39,30,0.3)]"
        >
          <canvas
            ref={canvasRef}
            data-testid="visual-qr-canvas"
            aria-label="Visual QR Code for this keepsake"
            className="block h-full w-full"
          />
        </div>

        {/* Strictly Two User Controls: (1) Choose Image & (2) Zoom Slider */}
        <div className="mt-5 w-full max-w-sm space-y-4">
          {/* Control 1: Choose Image */}
          <div>
            <p className="text-xs font-semibold tracking-wide text-ink">
              Choose Image
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {/* Clean Botanical Linen (No Photo) Option */}
              <button
                type="button"
                data-testid="visual-qr-photo-none"
                aria-pressed={isCleanLinenSelected}
                onClick={() => setImageSelection('none')}
                className={`inline-flex h-12 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-all ${
                  isCleanLinenSelected
                    ? 'border-[#233529] bg-[#233529] text-[#FAF7F0] shadow-xs'
                    : 'border-[#D8C39E] bg-[#FCF9F2] text-ink hover:border-[#233529]/60'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Clean Linen</span>
              </button>

              {/* Existing Gift Photos */}
              {projectPhotos.map((photo, idx) => {
                const selected = activePhotoUrl === photo.url;
                return (
                  <button
                    key={photo.id}
                    type="button"
                    data-testid={`visual-qr-gift-photo-${idx}`}
                    aria-label={`Use gift photo ${idx + 1}`}
                    aria-pressed={selected}
                    onClick={() => setImageSelection(photo.url)}
                    className={`relative h-12 w-12 overflow-hidden rounded-xl border-2 transition-all ${
                      selected
                        ? 'border-[#233529] ring-2 ring-[#233529]/25'
                        : 'border-[#D8C39E]/80 opacity-85 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={photo.url}
                      alt={photo.label}
                      className="h-full w-full object-cover"
                    />
                  </button>
                );
              })}

              {/* Device-Uploaded Custom Photo Thumbnail (when present) */}
              {uploadedPhotoUrl && (
                <button
                  type="button"
                  data-testid="visual-qr-uploaded-photo"
                  aria-label="Use uploaded photo"
                  aria-pressed={activePhotoUrl === uploadedPhotoUrl}
                  onClick={() => setImageSelection(uploadedPhotoUrl)}
                  className={`relative h-12 w-12 overflow-hidden rounded-xl border-2 transition-all ${
                    activePhotoUrl === uploadedPhotoUrl
                      ? 'border-[#233529] ring-2 ring-[#233529]/25'
                      : 'border-[#D8C39E]/80 opacity-85 hover:opacity-100'
                  }`}
                >
                  <img
                    src={uploadedPhotoUrl}
                    alt="Uploaded QR photo"
                    className="h-full w-full object-cover"
                  />
                </button>
              )}

              {/* Direct Native Upload Photo Overlay */}
              <div
                data-testid="visual-qr-upload-trigger"
                className="relative inline-flex h-12 cursor-pointer items-center gap-1.5 overflow-hidden rounded-xl border border-dashed border-[#233529]/45 bg-[#FCF9F2] px-3 text-xs font-semibold text-ink transition-colors hover:border-[#233529] hover:bg-white"
              >
                {uploadingPhoto ? (
                  <Loader2
                    className="h-3.5 w-3.5 animate-spin text-[#233529]"
                    aria-hidden="true"
                  />
                ) : (
                  <ImagePlus
                    className="h-3.5 w-3.5 text-[#233529]"
                    aria-hidden="true"
                  />
                )}
                <span>{uploadingPhoto ? 'Adding…' : 'Upload Photo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  aria-label="Upload photo for Visual QR Code"
                  data-testid="visual-qr-upload-input"
                  disabled={uploadingPhoto}
                  onChange={(e) => void handleUploadCustomPhoto(e)}
                  className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
                />
              </div>
            </div>
          </div>

          {/* Control 2: Zoom Slider (50% to 200%, default 100%) */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="visual-qr-zoom-slider"
                className="text-xs font-semibold tracking-wide text-ink"
              >
                Photo Zoom
              </label>
              <span
                data-testid="visual-qr-zoom-value"
                className="text-xs font-semibold tabular-nums text-ink-muted"
              >
                {zoomPercent}%
              </span>
            </div>
            <input
              id="visual-qr-zoom-slider"
              data-testid="visual-qr-zoom-slider"
              type="range"
              min={MIN_VISUAL_QR_ZOOM_PERCENT}
              max={MAX_VISUAL_QR_ZOOM_PERCENT}
              step={5}
              value={zoomPercent}
              disabled={isCleanLinenSelected}
              onChange={(e) =>
                setZoomPercent(clampVisualQrZoomPercent(Number(e.target.value)))
              }
              className="mt-2 h-2 w-full cursor-pointer accent-[#233529] disabled:cursor-not-allowed disabled:opacity-45"
            />
          </div>

          {/* Single Download Button */}
          <div className="flex flex-col items-center gap-2 pt-1">
            <button
              type="button"
              data-testid="visual-qr-download-btn"
              disabled={busy}
              onClick={() => void handleDownloadVisualQr()}
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#233529] px-5 py-2.5 text-sm font-semibold text-[#FAF7F0] shadow-xs transition-colors hover:bg-[#19271E] disabled:opacity-70 whitespace-nowrap"
            >
              {busy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>{progressLabel ?? 'Preparing PNG...'}</span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Download Visual QR PNG</span>
                </>
              )}
            </button>

            {statusNotice && (
              <p
                role="status"
                aria-live="polite"
                data-testid="visual-qr-status-notice"
                className="text-center text-xs font-medium text-teal-dark"
              >
                {statusNotice}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
