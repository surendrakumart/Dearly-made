import { useState, type ChangeEvent } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Camera,
  Heart,
  ImagePlus,
  Loader2,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import {
  isCloudinaryConfigured,
  uploadDataUrlImage,
} from '../../lib/mediaUpload';
import {
  MAX_POLAROIDS,
  movePolaroidPhoto,
  removePolaroidPhoto,
  type PolaroidsChapterData,
} from '../../utils/chaptersMedia';
import { PolaroidLayoutSelector } from './PolaroidLayoutSelector';

type PolaroidSubTab = 'photos' | 'locket';

interface PolaroidsDockPopoverProps {
  data: PolaroidsChapterData;
  uploading: boolean;
  statusNotice: string | null;
  errorMsg: string | null;
  onPolaroidFilesChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onLocketFileChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onUpdatePolaroids: (
    updater: (prev: PolaroidsChapterData) => PolaroidsChapterData
  ) => void;
  onClose?: () => void;
  inline?: boolean;
}

export function PolaroidsDockPopover({
  data,
  uploading,
  statusNotice,
  errorMsg,
  onPolaroidFilesChange,
  onLocketFileChange,
  onUpdatePolaroids,
  onClose,
  inline = false,
}: PolaroidsDockPopoverProps) {
  const [subTab, setSubTab] = useState<PolaroidSubTab>('photos');
  const [retryingPhotoId, setRetryingPhotoId] = useState<string | null>(null);
  const [retryingAll, setRetryingAll] = useState(false);

  const cloudinaryReady = isCloudinaryConfigured();
  const remainingSlots = Math.max(0, MAX_POLAROIDS - data.photos.length);
  const uploadDisabled = uploading || remainingSlots === 0;
  const failedPhotos = data.photos.filter(
    (photo) => photo.uploadStatus === 'failed'
  );

  const handleRetryPhotoUpload = async (photoId: string) => {
    const target = data.photos.find((photo) => photo.id === photoId);
    if (!target) return;
    setRetryingPhotoId(photoId);
    try {
      const res = await uploadDataUrlImage(
        target.imageUrl,
        `adorelet-photo-${target.id}.webp`
      );
      if (!res.isLocalFallback && /^https?:\/\//i.test(res.url)) {
        onUpdatePolaroids((prev) => ({
          ...prev,
          photos: prev.photos.map((photo) =>
            photo.id === photoId
              ? {
                  ...photo,
                  imageUrl: res.url,
                  uploadMode: 'cloudinary',
                  uploadStatus: 'ready',
                  uploadError: undefined,
                }
              : photo
          ),
        }));
      } else {
        onUpdatePolaroids((prev) => ({
          ...prev,
          photos: prev.photos.map((photo) =>
            photo.id === photoId
              ? {
                  ...photo,
                  uploadStatus: 'failed',
                  uploadError:
                    res.errorMessage || 'Upload failed — tap Retry Upload.',
                }
              : photo
          ),
        }));
      }
    } catch (err) {
      const reason =
        err instanceof Error && err.message
          ? err.message
          : 'Upload failed — tap Retry Upload.';
      onUpdatePolaroids((prev) => ({
        ...prev,
        photos: prev.photos.map((photo) =>
          photo.id === photoId
            ? { ...photo, uploadStatus: 'failed', uploadError: reason }
            : photo
        ),
      }));
    } finally {
      setRetryingPhotoId(null);
    }
  };

  const handleRetryAllFailed = async () => {
    if (failedPhotos.length === 0) return;
    setRetryingAll(true);
    try {
      for (const photo of failedPhotos) {
        await handleRetryPhotoUpload(photo.id);
      }
    } finally {
      setRetryingAll(false);
    }
  };

  return (
    <div className="space-y-3.5">
      {/* Header + Sub-tabs */}
      <div className="flex items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Polaroids studio sections"
          className="flex flex-wrap items-center gap-1.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'photos'}
            onClick={() => setSubTab('photos')}
            className={`min-h-[34px] rounded-full px-3.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === 'photos'
                ? 'bg-teal text-ivory'
                : 'bg-parchment/70 text-ink-muted hover:text-ink'
            }`}
          >
            Photos ({data.photos.length}/{MAX_POLAROIDS})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'locket'}
            onClick={() => setSubTab('locket')}
            className={`inline-flex min-h-[34px] items-center gap-1 rounded-full px-3.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === 'locket'
                ? 'bg-teal text-ivory'
                : 'bg-parchment/70 text-ink-muted hover:text-ink'
            }`}
          >
            <Heart className="h-3 w-3" aria-hidden="true" />
            <span>Gold Locket</span>
          </button>
        </div>

        {!inline && onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Photos picker"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-parchment hover:text-ink sm:h-9 sm:w-9"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Display Layout Pills */}
      <div className="space-y-1.5 rounded-2xl border border-hairline/80 bg-parchment/40 p-2.5">
        <p className="text-[11px] font-semibold text-ink-subtle">
          Display Layout
        </p>
        <PolaroidLayoutSelector
          variant="popover"
          testIdPrefix="popover-polaroid-layout"
          value={data.layoutStyle}
          photoCount={data.photos.length}
          onChange={(layoutStyle) =>
            onUpdatePolaroids((prev) => ({
              ...prev,
              layoutStyle,
            }))
          }
        />
        {data.photos.length === 0 ? (
          <p className="text-[11px] text-ink-subtle">
            Upload at least 1 photo to unlock Memory Universe (3D Galaxy).
          </p>
        ) : data.layoutStyle === 'memory_universe' ? (
          <p className="text-[11px] font-medium text-teal-dark">
            🔒 Always shown last after all other keepsakes
          </p>
        ) : null}
      </div>

      {/* Status notice: Cloudinary fallback error OR local preview mode */}
      {statusNotice ? (
        <p
          role="status"
          data-testid="polaroids-upload-status"
          className="rounded-xl border border-gold/55 bg-gold-soft/65 px-3 py-1.5 text-[11px] font-medium text-gold-deep"
        >
          {statusNotice}
        </p>
      ) : !cloudinaryReady ? (
        <p
          data-testid="local-media-fallback-note"
          className="rounded-xl border border-gold/40 bg-gold-soft/45 px-3 py-1.5 text-[11px] font-medium text-gold-deep"
        >
          Local preview mode — connect Cloudinary for live sharing
        </p>
      ) : null}

      {errorMsg && (
        <p
          role="alert"
          className="rounded-xl border border-crimson/25 bg-rose-soft/45 px-3 py-1.5 text-xs font-medium text-crimson"
        >
          {errorMsg}
        </p>
      )}

      {/* SUB-TAB 1: PHOTOS UPLOAD & REORDER */}
      {subTab === 'photos' && (
        <div className="space-y-3">
          {/* Direct native <input type="file"> overlay covering the entire button */}
          <div
            data-testid="polaroids-upload-trigger"
            onPointerDown={(e) => e.stopPropagation()}
            className={`relative flex min-h-[48px] w-full items-center justify-center gap-2 overflow-hidden rounded-2xl border-2 border-dashed border-teal/50 bg-teal-soft/30 px-4 py-3 text-xs font-semibold text-teal-dark pointer-events-auto transition-colors sm:text-sm ${
              uploadDisabled
                ? 'cursor-not-allowed opacity-55'
                : 'cursor-pointer hover:border-teal hover:bg-teal-soft/50'
            }`}
          >
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <ImagePlus className="h-4 w-4" aria-hidden="true" />
            )}
            <span>
              {uploading
                ? 'Optimizing & saving photo…'
                : remainingSlots === 0
                  ? `Maximum ${MAX_POLAROIDS} photos reached`
                  : `Add Photos (up to ${remainingSlots} more)`}
            </span>
            <input
              type="file"
              accept="image/*"
              multiple
              disabled={uploadDisabled}
              aria-label="Add Photos"
              data-testid="polaroids-file-input"
              onChange={onPolaroidFilesChange}
              className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
            />
          </div>

          <p
            aria-live="polite"
            className="text-center text-[11px] text-ink-muted"
          >
            {uploading
              ? 'Compressing photo for crisp mobile loading…'
              : 'JPG, PNG, or WebP · Auto-compressed for crisp mobile unwrapping'}
          </p>

          {failedPhotos.length > 0 && (
            <div
              role="alert"
              data-testid="polaroids-failed-banner"
              className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-crimson/35 bg-rose-soft/65 px-3.5 py-2.5 text-xs text-crimson-deep"
            >
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="font-semibold">
                  {failedPhotos.length}{' '}
                  {failedPhotos.length === 1 ? 'photo' : 'photos'} failed to upload. Local previews are kept safely.
                </span>
              </div>
              <button
                type="button"
                data-testid="polaroids-retry-all-btn"
                disabled={retryingAll}
                onClick={() => void handleRetryAllFailed()}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-crimson px-3.5 py-1 text-xs font-semibold text-ivory transition-colors hover:bg-crimson-deep disabled:opacity-60 whitespace-nowrap"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${retryingAll ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>{retryingAll ? 'Retrying…' : 'Retry All Failed'}</span>
              </button>
            </div>
          )}

          {data.photos.length > 0 && (
            <ul className="space-y-2">
              {data.photos.map((photo, idx) => {
                const isFailed = photo.uploadStatus === 'failed';
                const isRetrying = retryingPhotoId === photo.id;
                return (
                <li
                  key={photo.id}
                  data-testid={`polaroid-dock-item-${photo.id}`}
                  className={`flex flex-wrap items-center gap-2.5 rounded-2xl border p-2 ${
                    isFailed
                      ? 'border-crimson/45 bg-rose-soft/45'
                      : 'border-hairline bg-parchment/45'
                  }`}
                >
                  <div className="relative h-12 w-12 shrink-0">
                    <img
                      src={photo.imageUrl}
                      alt={photo.caption.trim() || `Polaroid memory ${idx + 1}`}
                      width={48}
                      height={48}
                      loading="lazy"
                      decoding="async"
                      className="h-12 w-12 rounded-lg object-cover"
                    />
                    {isFailed && (
                      <span
                        aria-hidden="true"
                        className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-crimson text-ivory shadow-xs"
                      >
                        <AlertCircle className="h-3 w-3" />
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="truncate text-xs font-semibold text-ink">
                        {photo.caption.trim() || `Polaroid #${idx + 1}`}
                      </p>
                      {isFailed && (
                        <span
                          data-testid={`polaroid-failed-badge-${photo.id}`}
                          className="inline-flex items-center gap-1 rounded-full bg-crimson px-2 py-0.5 text-[10px] font-semibold text-ivory"
                        >
                          Upload failed
                        </span>
                      )}
                    </div>
                    <p className="truncate text-[11px] text-ink-subtle">
                      {isFailed
                        ? photo.uploadError || 'Could not upload to cloud'
                        : photo.date.trim() || 'Tap print on canvas to edit caption'}
                    </p>
                    {isFailed && (
                      <button
                        type="button"
                        data-testid={`polaroid-retry-btn-${photo.id}`}
                        disabled={isRetrying || retryingAll}
                        onClick={() => void handleRetryPhotoUpload(photo.id)}
                        className="mt-1.5 inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-crimson/40 bg-ivory px-3 py-1 text-[11px] font-semibold text-crimson-deep transition-colors hover:bg-rose-soft/70 disabled:opacity-60"
                      >
                        <RefreshCw
                          className={`h-3 w-3 ${isRetrying ? 'animate-spin' : ''}`}
                          aria-hidden="true"
                        />
                        <span>{isRetrying ? 'Retrying…' : 'Retry Upload'}</span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      aria-label={`Move Polaroid ${idx + 1} up`}
                      onClick={() =>
                        onUpdatePolaroids((prev) =>
                          movePolaroidPhoto(prev, photo.id, 'up')
                        )
                      }
                      className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-hairline bg-ivory text-ink-muted hover:text-ink disabled:opacity-35 sm:h-9 sm:w-9"
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === data.photos.length - 1}
                      aria-label={`Move Polaroid ${idx + 1} down`}
                      onClick={() =>
                        onUpdatePolaroids((prev) =>
                          movePolaroidPhoto(prev, photo.id, 'down')
                        )
                      }
                      className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-hairline bg-ivory text-ink-muted hover:text-ink disabled:opacity-35 sm:h-9 sm:w-9"
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove Polaroid ${idx + 1}`}
                      onClick={() =>
                        onUpdatePolaroids((prev) =>
                          removePolaroidPhoto(prev, photo.id)
                        )
                      }
                      className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-hairline bg-ivory text-crimson hover:bg-rose-soft/60 sm:h-9 sm:w-9"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {/* SUB-TAB 2: KEEPSAKE GOLD LOCKET */}
      {subTab === 'locket' && (
        <div className="space-y-3.5">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-hairline bg-parchment/45 px-3.5 py-2.5">
            <div>
              <p className="text-xs font-semibold text-ink">
                Keepsake Gold Locket
              </p>
              <p className="text-[11px] text-ink-muted">
                Recipient taps the engraved gold oval to swing it open
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={data.locket.enabled}
              aria-label="Enable Keepsake Gold Locket"
              data-testid="toggle-keepsake-locket"
              onClick={() =>
                onUpdatePolaroids((prev) => ({
                  ...prev,
                  locket: {
                    ...prev.locket,
                    enabled: !prev.locket.enabled,
                    photoUrl:
                      prev.locket.photoUrl || prev.photos[0]?.imageUrl || '',
                  },
                }))
              }
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                data.locket.enabled ? 'bg-teal' : 'bg-hairline'
              }`}
            >
              <span
                aria-hidden="true"
                className={`inline-block h-5 w-5 transform rounded-full bg-ivory shadow-xs transition-transform ${
                  data.locket.enabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {data.locket.enabled && (
            <div className="space-y-3">
              <div>
                <label
                  htmlFor="locket-engraving-input"
                  className="block text-[11px] font-semibold text-ink-subtle"
                >
                  Short Engraving
                </label>
                <input
                  id="locket-engraving-input"
                  type="text"
                  maxLength={20}
                  value={data.locket.engraving}
                  onChange={(e) =>
                    onUpdatePolaroids((prev) => ({
                      ...prev,
                      locket: { ...prev.locket, engraving: e.target.value },
                    }))
                  }
                  placeholder="Always"
                  className="mt-1 min-h-[40px] w-full rounded-xl border border-hairline bg-parchment/45 px-3 py-2 font-serif text-sm italic text-ink focus:border-teal focus:bg-ivory focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-ink-subtle">
                    Locket Photo
                  </span>
                  <div
                    data-testid="locket-upload-trigger"
                    onPointerDown={(e) => e.stopPropagation()}
                    className={`relative inline-flex items-center gap-1 overflow-hidden rounded-lg px-2 py-1 text-[11px] font-semibold text-teal pointer-events-auto transition-colors ${
                      uploading
                        ? 'cursor-not-allowed opacity-55'
                        : 'cursor-pointer hover:bg-teal-soft/45 hover:text-teal-dark'
                    }`}
                  >
                    {uploading ? (
                      <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                    ) : (
                      <Camera className="h-3 w-3" aria-hidden="true" />
                    )}
                    <span>{uploading ? 'Uploading...' : 'Upload new photo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploading}
                      aria-label="Upload new locket photo"
                      data-testid="locket-file-input"
                      onChange={onLocketFileChange}
                      className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
                    />
                  </div>
                </div>

                {data.photos.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {data.photos.map((photo, idx) => {
                      const chosen = data.locket.photoUrl === photo.imageUrl;
                      return (
                        <button
                          key={photo.id}
                          type="button"
                          aria-pressed={chosen}
                          aria-label={`Use Polaroid ${idx + 1} inside gold locket`}
                          onClick={() =>
                            onUpdatePolaroids((prev) => ({
                              ...prev,
                              locket: {
                                ...prev.locket,
                                photoUrl: photo.imageUrl,
                              },
                            }))
                          }
                          className={`h-14 w-14 overflow-hidden rounded-xl border-2 transition-transform ${
                            chosen
                              ? 'scale-105 border-teal ring-2 ring-teal/35'
                              : 'border-hairline hover:border-gold'
                          }`}
                        >
                          <img
                            src={photo.imageUrl}
                            alt=""
                            width={56}
                            height={56}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover"
                          />
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-ink-muted">
                    Upload a dedicated photo above or add Polaroids first to pick one for your locket.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
