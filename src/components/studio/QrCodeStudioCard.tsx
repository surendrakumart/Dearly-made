import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Heart,
  ImagePlus,
  Leaf,
  Link2,
  Loader2,
  QrCode,
  Sparkles,
  Tag,
} from 'lucide-react';
import {
  computeGiftExpiryIso,
  isGiftFinalised,
  type GiftProject,
} from '../../utils/giftProject';
import {
  QR_COLOR_PRESETS,
  extractProjectPhotos,
  getDefaultQrRecipientCaption,
  getQrExportFilename,
  normalizeCustomQrUrl,
  renderKeepsakeQrToCanvas,
  resolveQrDestinationUrl,
  type QrCenterMode,
  type QrColorPresetId,
  type QrDestinationMode,
  type QrImageShape,
} from '../../utils/qrStudio';
import {
  saveGiftToCloudOrLocal,
  syncLocalMediaToCloudinary,
} from '../../lib/giftStorage';
import { useAuth } from '../../lib/auth';

interface QrCodeStudioCardProps {
  project: GiftProject;
  onUpdateProject?: (updater: (prev: GiftProject) => GiftProject) => void;
}

export function QrCodeStudioCard({
  project,
  onUpdateProject,
}: QrCodeStudioCardProps) {
  const { user } = useAuth();
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stage2Photos = useMemo(() => extractProjectPhotos(project), [project]);
  const recipientCaption = useMemo(
    () => getDefaultQrRecipientCaption(project),
    [project]
  );

  const [destinationMode, setDestinationMode] =
    useState<QrDestinationMode>('gift_link');
  const [customUrlInput, setCustomUrlInput] = useState('');
  const [centerMode, setCenterMode] = useState<QrCenterMode>('gold_seal');
  const [imageShape, setImageShape] = useState<QrImageShape>('circle');
  const [customImageUrl, setCustomImageUrl] = useState<string | null>(
    () => stage2Photos[0]?.url ?? null
  );
  const [colorPreset, setColorPreset] =
    useState<QrColorPresetId>('botanical_linen');
  const [showTagCaption, setShowTagCaption] = useState(true);

  const [savedSlug, setSavedSlug] = useState(project.id);
  const [savingGift, setSavingGift] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [qrCopied, setQrCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [copyingImage, setCopyingImage] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  useEffect(() => {
    setSavedSlug(project.id);
  }, [project.id]);

  // If Stage 2 photos become available and user hasn't uploaded a custom photo yet
  useEffect(() => {
    if (!customImageUrl && stage2Photos.length > 0) {
      setCustomImageUrl(stage2Photos[0].url);
    }
  }, [customImageUrl, stage2Photos]);

  const origin =
    typeof window !== 'undefined'
      ? window.location.origin
      : 'https://dearly-made.vercel.app';
  const giftUrl = `${origin}/gift/${savedSlug || project.id}`;

  const activeEncodedUrl = useMemo(
    () => resolveQrDestinationUrl(destinationMode, giftUrl, customUrlInput),
    [destinationMode, giftUrl, customUrlInput]
  );

  const ensureGiftSaved = useCallback(async (): Promise<string> => {
    if (isGiftFinalised(project)) {
      setSavedSlug(project.id);
      return project.id;
    }

    setSavingGift(true);
    try {
      const synced = await syncLocalMediaToCloudinary(project);
      const nowIso = new Date().toISOString();
      const finalisedAt = synced.finalisedAt || nowIso;
      const expiresAt = synced.expiresAt || computeGiftExpiryIso(finalisedAt);
      const finalised: GiftProject = {
        ...synced,
        status: 'finalised',
        finalisedAt,
        expiresAt,
        updatedAt: nowIso,
      };
      const result = await saveGiftToCloudOrLocal(finalised, {
        userId: user?.id ?? null,
      });
      setSavedSlug(result.slug);
      if (onUpdateProject) {
        onUpdateProject(() => ({
          ...finalised,
          finalisedAt: result.finalisedAt ?? finalisedAt,
          expiresAt: result.expiresAt ?? expiresAt,
          ...(result.mediaPublicIds
            ? { mediaPublicIds: result.mediaPublicIds }
            : {}),
        }));
      }
      return result.slug;
    } finally {
      setSavingGift(false);
    }
  }, [project, user?.id, onUpdateProject]);

  // Live QR preview canvas render
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    void renderKeepsakeQrToCanvas(canvas, {
      url: activeEncodedUrl,
      presetId: colorPreset,
      centerMode,
      imageShape,
      customImageUrl,
      showTagCaption,
      recipientName: recipientCaption,
      outputWidth: 512,
    }).catch((err) => {
      if (!cancelled) {
        console.error('[Dearly Made] QR preview render failed:', err);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [
    activeEncodedUrl,
    colorPreset,
    centerMode,
    imageShape,
    customImageUrl,
    showTagCaption,
    recipientCaption,
  ]);

  const showTempNotice = (message: string) => {
    setStatusNotice(message);
    window.setTimeout(() => {
      setStatusNotice((prev) => (prev === message ? null : prev));
    }, 2800);
  };

  const handleCopyGiftLink = async () => {
    const slug = await ensureGiftSaved();
    const urlToCopy = `${origin}/gift/${slug}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(urlToCopy);
      }
    } catch {
      // Fallback confirmation still shown cleanly
    }
    setLinkCopied(true);
    window.setTimeout(() => setLinkCopied(false), 2200);
  };

  const handleUploadCenterFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCustomImageUrl(reader.result);
        setCenterMode('custom_image');
      }
    };
    reader.readAsDataURL(file);
  };

  const buildHighResCanvas = async (): Promise<{
    canvas: HTMLCanvasElement;
    slug: string;
  }> => {
    let targetUrl = activeEncodedUrl;
    let slug = savedSlug || project.id;
    if (destinationMode === 'gift_link') {
      slug = await ensureGiftSaved();
      targetUrl = `${origin}/gift/${slug}`;
    }

    const exportCanvas = document.createElement('canvas');
    await renderKeepsakeQrToCanvas(exportCanvas, {
      url: targetUrl,
      presetId: colorPreset,
      centerMode,
      imageShape,
      customImageUrl,
      showTagCaption,
      recipientName: recipientCaption,
      outputWidth: 1024,
    });
    return { canvas: exportCanvas, slug };
  };

  const handleDownloadQrPng = async () => {
    setDownloading(true);
    try {
      const { canvas, slug } = await buildHighResCanvas();
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = getQrExportFilename(slug);
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showTempNotice(`Saved ${getQrExportFilename(slug)}`);
    } catch (err) {
      console.error('[Dearly Made] QR PNG download failed:', err);
      showTempNotice('Could not export QR image — try another photo.');
    } finally {
      setDownloading(false);
    }
  };

  const handleCopyQrImage = async () => {
    setCopyingImage(true);
    try {
      const { canvas } = await buildHighResCanvas();
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png')
      );
      if (
        blob &&
        typeof ClipboardItem !== 'undefined' &&
        navigator.clipboard?.write
      ) {
        await navigator.clipboard.write([
          new ClipboardItem({ 'image/png': blob }),
        ]);
        setQrCopied(true);
        showTempNotice('QR code copied to clipboard');
        window.setTimeout(() => setQrCopied(false), 2200);
      } else {
        await handleDownloadQrPng();
      }
    } catch (err) {
      console.error('[Dearly Made] QR clipboard copy failed:', err);
      showTempNotice('Clipboard image copy unavailable here — use Download QR PNG.');
    } finally {
      setCopyingImage(false);
    }
  };

  const normalizedPreviewCustom = normalizeCustomQrUrl(customUrlInput);

  return (
    <section
      id="qr-code-studio"
      data-testid="qr-code-studio-card"
      className="relative rounded-3xl border border-[#D8C39E] bg-[#FAF7F0] p-5 shadow-[var(--shadow-card)] sm:p-6"
    >
      {/* Delicate inset gold hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-2.5 rounded-[20px] border border-[#D8C39E]/45"
      />

      <div className="relative z-10">
        {/* Header + Quick Copy Link Action side-by-side */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gold-deep">
              4. Share &amp; Printable Keepsake Tag
            </p>
            <h2 className="mt-1 flex items-center gap-2 font-serif text-2xl font-semibold text-ink">
              <QrCode className="h-5 w-5 text-teal" aria-hidden="true" />
              <span>Create QR Code</span>
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Print on a card, tuck inside a bouquet, or share a scannable keepsake tag with any photo in the center.
            </p>
          </div>

          <button
            type="button"
            data-testid="stage3-quick-copy-link-btn"
            disabled={savingGift}
            onClick={() => void handleCopyGiftLink()}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#CFD7CE] bg-[#FCF9F2] px-4 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-[#D8C39E] hover:bg-white disabled:opacity-65 whitespace-nowrap"
          >
            {savingGift ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-teal" aria-hidden="true" />
            ) : linkCopied ? (
              <Check className="h-3.5 w-3.5 text-teal" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
            )}
            <span>{linkCopied ? 'Link Copied' : 'Copy Link'}</span>
          </button>
        </div>

        {/* Main 2-column Studio Body: Live QR Preview + Controls */}
        <div className="mt-5 grid grid-cols-1 items-start gap-6 md:grid-cols-12">
          {/* Left: Crisp Live QR Preview & Download/Copy Buttons */}
          <div className="flex flex-col items-center md:col-span-5">
            <div className="w-full max-w-[248px] overflow-hidden rounded-2xl border border-[#D8C39E]/85 bg-[#FCF9F2] p-2.5 shadow-sm">
              <canvas
                ref={previewCanvasRef}
                data-testid="qr-studio-preview-canvas"
                aria-label="Live custom QR code preview"
                className="block h-auto w-full rounded-xl"
              />
            </div>

            <p className="mt-2 max-w-[248px] truncate text-center text-[11px] font-medium text-ink-subtle">
              {destinationMode === 'custom_link' && normalizedPreviewCustom
                ? normalizedPreviewCustom
                : giftUrl}
            </p>

            {/* Download & Copy Image Buttons */}
            <div className="mt-3.5 flex w-full max-w-[248px] flex-col gap-2">
              <button
                type="button"
                data-testid="qr-download-png-btn"
                disabled={downloading}
                onClick={() => void handleDownloadQrPng()}
                className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-full bg-[#233529] px-4 py-2 text-xs font-semibold text-[#FAF7F0] shadow-xs transition-colors hover:bg-[#19271E] disabled:opacity-65 whitespace-nowrap"
              >
                {downloading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>Download QR PNG</span>
              </button>

              <button
                type="button"
                data-testid="qr-copy-image-btn"
                disabled={copyingImage}
                onClick={() => void handleCopyQrImage()}
                className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-full border border-[#CFD7CE] bg-[#FCF9F2] px-4 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-[#D8C39E] hover:bg-white disabled:opacity-65 whitespace-nowrap"
              >
                {copyingImage ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-teal" aria-hidden="true" />
                ) : qrCopied ? (
                  <Check className="h-3.5 w-3.5 text-teal" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                )}
                <span>{qrCopied ? 'QR Image Copied' : 'Copy QR Image'}</span>
              </button>
            </div>

            {statusNotice && (
              <p
                role="status"
                aria-live="polite"
                data-testid="qr-status-notice"
                className="mt-2 text-center text-[11px] font-medium text-teal-dark"
              >
                {statusNotice}
              </p>
            )}
          </div>

          {/* Right: Destination, Center Image/Emblem, Colors & Tag Toggle */}
          <div className="space-y-4 md:col-span-7">
            {/* 1. Destination Link Selector */}
            <div>
              <p className="text-xs font-semibold text-ink">Destination Link</p>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  data-testid="qr-dest-gift"
                  aria-pressed={destinationMode === 'gift_link'}
                  onClick={() => setDestinationMode('gift_link')}
                  className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                    destinationMode === 'gift_link'
                      ? 'border-[#233529] bg-[#233529] text-[#FAF7F0]'
                      : 'border-[#CFD7CE] bg-[#FCF9F2] text-ink hover:border-[#D8C39E]'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>This Gift Link</span>
                </button>
                <button
                  type="button"
                  data-testid="qr-dest-custom"
                  aria-pressed={destinationMode === 'custom_link'}
                  onClick={() => setDestinationMode('custom_link')}
                  className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                    destinationMode === 'custom_link'
                      ? 'border-[#233529] bg-[#233529] text-[#FAF7F0]'
                      : 'border-[#CFD7CE] bg-[#FCF9F2] text-ink hover:border-[#D8C39E]'
                  }`}
                >
                  <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Custom Link</span>
                </button>
              </div>

              {destinationMode === 'custom_link' && (
                <div className="mt-2">
                  <label htmlFor="qr-custom-url-input" className="sr-only">
                    Custom URL to encode
                  </label>
                  <input
                    id="qr-custom-url-input"
                    data-testid="qr-custom-url-input"
                    type="url"
                    value={customUrlInput}
                    onChange={(e) => setCustomUrlInput(e.target.value)}
                    placeholder="https://open.spotify.com/track/..."
                    className="min-h-[40px] w-full rounded-xl border border-[#CFD7CE] bg-[#FCF9F2] px-3 py-2 text-xs text-ink placeholder:text-ink-subtle/75 focus:border-[#233529] focus:bg-white focus:outline-none"
                  />
                  <p className="mt-1 text-[11px] text-ink-muted">
                    Works with any song, video, album, or website — <code className="font-mono">https://</code> is added automatically.
                  </p>
                </div>
              )}
            </div>

            {/* 2. Center Image / Emblem Picker */}
            <div>
              <p className="text-xs font-semibold text-ink">Center Emblem or Photo</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  data-testid="qr-center-gold_seal"
                  aria-pressed={centerMode === 'gold_seal'}
                  onClick={() => setCenterMode('gold_seal')}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                    centerMode === 'gold_seal'
                      ? 'border-[#C4A468] bg-[#F3ECDC] text-gold-deep'
                      : 'border-[#CFD7CE] bg-[#FCF9F2] text-ink hover:border-[#D8C39E]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#C4A468] font-serif text-[10px] font-bold text-[#FCF9F2]"
                  >
                    D
                  </span>
                  <span>Gold Seal</span>
                </button>

                <button
                  type="button"
                  data-testid="qr-center-custom_image"
                  aria-pressed={centerMode === 'custom_image'}
                  onClick={() => setCenterMode('custom_image')}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                    centerMode === 'custom_image'
                      ? 'border-[#233529] bg-[#E5EDE6] text-ink'
                      : 'border-[#CFD7CE] bg-[#FCF9F2] text-ink hover:border-[#D8C39E]'
                  }`}
                >
                  <ImagePlus className="h-3.5 w-3.5 text-teal" aria-hidden="true" />
                  <span>Photo / Image</span>
                </button>

                <button
                  type="button"
                  data-testid="qr-center-botanical_leaf"
                  aria-pressed={centerMode === 'botanical_leaf'}
                  onClick={() => setCenterMode('botanical_leaf')}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                    centerMode === 'botanical_leaf'
                      ? 'border-[#233529] bg-[#E5EDE6] text-ink'
                      : 'border-[#CFD7CE] bg-[#FCF9F2] text-ink hover:border-[#D8C39E]'
                  }`}
                >
                  <Leaf className="h-3.5 w-3.5 text-teal" aria-hidden="true" />
                  <span>Botanical Leaf</span>
                </button>

                <button
                  type="button"
                  data-testid="qr-center-crimson_heart"
                  aria-pressed={centerMode === 'crimson_heart'}
                  onClick={() => setCenterMode('crimson_heart')}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                    centerMode === 'crimson_heart'
                      ? 'border-[#8B1E24]/55 bg-[#F5E8EB] text-[#8B1E24]'
                      : 'border-[#CFD7CE] bg-[#FCF9F2] text-ink hover:border-[#D8C39E]'
                  }`}
                >
                  <Heart className="h-3.5 w-3.5 text-[#8B1E24]" aria-hidden="true" />
                  <span>Crimson Heart</span>
                </button>

                <button
                  type="button"
                  data-testid="qr-center-plain"
                  aria-pressed={centerMode === 'plain'}
                  onClick={() => setCenterMode('plain')}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                    centerMode === 'plain'
                      ? 'border-[#233529] bg-[#233529] text-[#FAF7F0]'
                      : 'border-[#CFD7CE] bg-[#FCF9F2] text-ink hover:border-[#D8C39E]'
                  }`}
                >
                  <span>Plain</span>
                </button>
              </div>

              {/* Custom Photo Upload + Stage 2 Photo Picker + Shape Toggle */}
              {centerMode === 'custom_image' && (
                <div
                  data-testid="qr-custom-image-panel"
                  className="mt-2.5 space-y-2.5 rounded-2xl border border-[#D8C39E]/75 bg-[#FCF9F2] p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="relative inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full bg-[#233529] px-3.5 py-1.5 text-xs font-semibold text-[#FAF7F0] transition-colors hover:bg-[#19271E]">
                      <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Upload Any Image</span>
                      <input
                        ref={fileInputRef}
                        data-testid="qr-center-file-input"
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          handleUploadCenterFile(e.target.files?.[0]);
                          e.currentTarget.value = '';
                        }}
                        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                      />
                    </label>

                    <div className="inline-flex items-center gap-1 rounded-full border border-[#CFD7CE] bg-[#FAF7F0] p-0.5">
                      <button
                        type="button"
                        data-testid="qr-shape-circle"
                        aria-pressed={imageShape === 'circle'}
                        onClick={() => setImageShape('circle')}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                          imageShape === 'circle'
                            ? 'bg-[#233529] text-[#FAF7F0]'
                            : 'text-ink-muted hover:text-ink'
                        }`}
                      >
                        Circle
                      </button>
                      <button
                        type="button"
                        data-testid="qr-shape-rounded_square"
                        aria-pressed={imageShape === 'rounded_square'}
                        onClick={() => setImageShape('rounded_square')}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                          imageShape === 'rounded_square'
                            ? 'bg-[#233529] text-[#FAF7F0]'
                            : 'text-ink-muted hover:text-ink'
                        }`}
                      >
                        Rounded Square
                      </button>
                    </div>
                  </div>

                  {stage2Photos.length > 0 && (
                    <div>
                      <p className="text-[11px] font-medium text-ink-muted">
                        Or pick a photo from your gift:
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-2">
                        {stage2Photos.map((photo) => {
                          const isSelected = customImageUrl === photo.url;
                          return (
                            <button
                              key={photo.id}
                              type="button"
                              onClick={() => setCustomImageUrl(photo.url)}
                              title={photo.label}
                              className={`h-11 w-11 overflow-hidden rounded-xl border-2 transition-transform hover:scale-105 ${
                                isSelected
                                  ? 'border-[#233529] ring-2 ring-[#D8C39E]'
                                  : 'border-[#CFD7CE]'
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
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 3. QR Color Presets */}
            <div>
              <p className="text-xs font-semibold text-ink">Color Preset</p>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {QR_COLOR_PRESETS.map((preset) => {
                  const selected = colorPreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      data-testid={`qr-preset-${preset.id}`}
                      aria-pressed={selected}
                      onClick={() => setColorPreset(preset.id)}
                      className={`inline-flex min-h-[40px] flex-1 basis-[120px] items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                        selected
                          ? 'border-[#233529] bg-[#E5EDE6] text-ink ring-1 ring-[#233529]/30'
                          : 'border-[#CFD7CE] bg-[#FCF9F2] text-ink-muted hover:border-[#D8C39E] hover:text-ink'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="h-3.5 w-3.5 shrink-0 rounded-full border border-[#233329]/25"
                        style={{ backgroundColor: preset.light }}
                      />
                      <span>{preset.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4. Printable Gift Tag Caption Toggle */}
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-[#CFD7CE] bg-[#FCF9F2] px-3.5 py-2.5">
              <div className="flex items-center gap-2.5">
                <Tag className="h-4 w-4 shrink-0 text-gold-deep" aria-hidden="true" />
                <div>
                  <p className="text-xs font-semibold text-ink">
                    Printable Gift Tag Caption
                  </p>
                  <p className="text-[11px] text-ink-muted">
                    Adds &ldquo;Scan to unseal&rdquo;
                    {recipientCaption ? ` & “For ${recipientCaption}”` : ''} below the QR code
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                data-testid="qr-tag-caption-toggle"
                checked={showTagCaption}
                onChange={(e) => setShowTagCaption(e.target.checked)}
                className="h-4.5 w-4.5 accent-[#233529]"
              />
            </label>
          </div>
        </div>
      </div>
    </section>
  );
}
