import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, ExternalLink, QrCode, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { UnifiedGiftRecord } from '../../lib/giftStorage';
import {
  getDefaultQrRecipientCaption,
  getQrExportFilename,
  renderKeepsakeQrToCanvas,
} from '../../utils/qrStudio';

interface DashboardQrModalProps {
  record: UnifiedGiftRecord | null;
  onClose: () => void;
  onCopyLink: (record: UnifiedGiftRecord) => Promise<void> | void;
}

export function DashboardQrModal({
  record,
  onClose,
  onCopyLink,
}: DashboardQrModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rendering, setRendering] = useState(false);
  const [copied, setCopied] = useState(false);

  const shareUrl = record
    ? typeof window !== 'undefined'
      ? `${window.location.origin}/gift/${record.slug}`
      : `https://dearly-made.vercel.app/gift/${record.slug}`
    : '';

  useEffect(() => {
    if (!record) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [record, onClose]);

  useEffect(() => {
    if (!record || !canvasRef.current) return;
    let cancelled = false;
    setRendering(true);

    const render = async () => {
      try {
        if (!canvasRef.current) return;
        await renderKeepsakeQrToCanvas(canvasRef.current, {
          url: shareUrl,
          presetId: 'botanical_linen',
          centerMode: 'gold_seal',
          imageShape: 'circle',
          showTagCaption: true,
          recipientName: getDefaultQrRecipientCaption(record.project),
          outputWidth: 720,
        });
      } finally {
        if (!cancelled) {
          setRendering(false);
        }
      }
    };

    void render();
    return () => {
      cancelled = true;
    };
  }, [record, shareUrl]);

  if (!record) return null;

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = getQrExportFilename(record.slug);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      // Ignore canvas export errors in restricted environments
    }
  };

  const handleCopy = async () => {
    await onCopyLink(record);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="dashboard-qr-modal-title"
      data-testid="dashboard-qr-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 px-4 py-6 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="card-paper relative w-full max-w-md rounded-3xl border border-[#D8C39E] p-5 shadow-2xl sm:p-6"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          aria-label="Close QR code modal"
          data-testid="dashboard-qr-modal-close"
          onClick={onClose}
          className="absolute right-3.5 top-3.5 inline-flex h-11 w-11 items-center justify-center rounded-full border border-hairline bg-ivory text-ink-muted transition-colors hover:border-teal/50 hover:text-ink"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="pr-10">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-teal">
            <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Keepsake QR Code</span>
          </div>
          <h2
            id="dashboard-qr-modal-title"
            className="mt-1 font-serif text-2xl font-semibold text-ink line-clamp-1"
          >
            {record.project.title || 'Untitled Gift'}
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            Scan with any phone camera to unseal this published keepsake.
          </p>
        </div>

        <div className="mt-4 flex flex-col items-center rounded-2xl border border-[#D8C39E]/80 bg-[#F5F0E6] p-4">
          <canvas
            ref={canvasRef}
            data-testid="dashboard-qr-canvas"
            className={`h-auto w-full max-w-[240px] rounded-xl shadow-xs transition-opacity ${
              rendering ? 'opacity-60' : 'opacity-100'
            }`}
          />
          <p className="mt-2.5 max-w-full truncate text-[11px] font-medium text-ink-subtle">
            {shareUrl}
          </p>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            data-testid="dashboard-qr-download-btn"
            onClick={handleDownloadPng}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-teal px-4 py-2 text-xs font-semibold text-ivory shadow-xs transition-colors hover:bg-teal-dark"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download PNG</span>
          </button>

          <button
            type="button"
            data-testid="dashboard-qr-copy-btn"
            onClick={() => void handleCopy()}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-hairline bg-ivory px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-teal/60 hover:bg-parchment"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-teal" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                <span>Copy Link</span>
              </>
            )}
          </button>
        </div>

        <div className="mt-3 text-center">
          <Link
            to={`/gift/${record.slug}`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-teal transition-colors hover:text-teal-dark"
          >
            <span>Open published gift</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
