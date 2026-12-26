import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Camera,
  Check,
  Crop,
  RotateCcw,
  Sparkles,
  ZoomIn,
} from 'lucide-react';
import {
  DEFAULT_PHOTO_CROP,
  MAX_POLAROIDS,
  MAX_PHOTO_ZOOM,
  MIN_PHOTO_ZOOM,
  POLAROID_FRAME_OPTIONS,
  addPolaroidPhoto,
  applyFrameStyleToAllPhotos,
  clampPhotoCrop,
  getClotheslineSwaySpec,
  getGalleryFrameVariant,
  isDefaultPhotoCrop,
  normalizePolaroidFrameStyle,
  normalizePolaroidLayoutStyle,
  updatePolaroidPhoto,
  type PhotoCrop,
  type PolaroidFrameStyle,
  type PolaroidPhotoItem,
  type PolaroidsChapterData,
  type PolaroidWashiTone,
} from '../../utils/chaptersMedia';
import { prepareLocalImageMedia } from '../../lib/mediaUpload';
import { KeepsakeGoldLocket } from './KeepsakeGoldLocket';
import {
  ClotheslineStrandSegment,
  CroppedPhotoViewport,
  GalleryWallFrame,
  PhotoStyledFrameSurface,
  WoodenClothespin,
  isDarkPhotoFrame,
} from './PolaroidFrameParts';
import { PolaroidLayoutSelector } from './PolaroidLayoutSelector';
import { PolaroidsDockPopover } from './PolaroidsDockPopover';
import { PhotoBoothFilmStrip } from './PhotoBoothFilmStrip';
import { CutoutScrapbookTitle } from '../stationery/CutoutScrapbookTitle';
import { MemoryUniverseStudioPanel } from '../studio/MemoryUniverseStudioPanel';
import { AdvancedOptionsAccordion } from '../studio/AdvancedOptionsAccordion';
import type { MemoryUniverseConfig } from '../../utils/memoryUniverse';

interface PolaroidsStudioCanvasProps {
  data: PolaroidsChapterData;
  memoryUniverse?: MemoryUniverseConfig;
  onUpdateMemoryUniverse?: (
    updater:
      | Partial<MemoryUniverseConfig>
      | ((prev: MemoryUniverseConfig) => MemoryUniverseConfig)
  ) => void;
  onUpdatePolaroids: (
    updater: (prev: PolaroidsChapterData) => PolaroidsChapterData
  ) => void;
  onAdjustingChange?: (adjusting: boolean) => void;
}

const WASHI_CLASS: Record<PolaroidWashiTone, string> = {
  rose: 'washi-rose',
  sage: 'washi-sage',
  gold: 'washi-gold',
  teal: 'washi-teal',
};

export function PolaroidsStudioCanvas({
  data,
  memoryUniverse,
  onUpdateMemoryUniverse,
  onUpdatePolaroids,
  onAdjustingChange,
}: PolaroidsStudioCanvasProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const layoutStyle = normalizePolaroidLayoutStyle(data.layoutStyle);

  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(
    data.photos[0]?.id ?? null
  );
  const [adjustingPhotoId, setAdjustingPhotoId] = useState<string | null>(null);
  const [applyToAllFrames, setApplyToAllFrames] = useState(false);
  const [polaroidUploading, setPolaroidUploading] = useState(false);
  const [polaroidStatusNotice, setPolaroidStatusNotice] = useState<string | null>(null);
  const [polaroidError, setPolaroidError] = useState<string | null>(null);
  const adjustToolbarRef = useRef<HTMLDivElement | null>(null);

  const handlePolaroidFilesChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const fileList = event.target.files;
    if (!fileList || fileList.length === 0) return;

    const remaining = Math.max(0, MAX_POLAROIDS - data.photos.length);
    const files = Array.from(fileList).slice(0, remaining);
    if (files.length === 0) {
      event.target.value = '';
      return;
    }

    setPolaroidError(null);
    setPolaroidUploading(true);
    try {
      for (const file of files) {
        const result = await prepareLocalImageMedia(file);
        onUpdatePolaroids((prev) =>
          addPolaroidPhoto(prev, result.url, {
            uploadMode: result.mode,
          })
        );
      }
      setPolaroidStatusNotice(null);
    } catch (err) {
      setPolaroidError(
        err instanceof Error ? err.message : 'Could not process that photo.'
      );
    } finally {
      setPolaroidUploading(false);
      event.target.value = '';
    }
  };

  const handleLocketFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setPolaroidError(null);
    setPolaroidUploading(true);
    try {
      const result = await prepareLocalImageMedia(file);
      onUpdatePolaroids((prev) => ({
        ...prev,
        locket: {
          ...prev.locket,
          enabled: true,
          photoUrl: result.url,
        },
      }));
      setPolaroidStatusNotice(null);
    } catch (err) {
      setPolaroidError(
        err instanceof Error ? err.message : 'Could not load locket photo.'
      );
    } finally {
      setPolaroidUploading(false);
      event.target.value = '';
    }
  };

  // Sync adjusting state to parent (so floating studio dock yields clean space while adjusting)
  useEffect(() => {
    const active = adjustingPhotoId !== null;
    onAdjustingChange?.(active);
    if (active) {
      const raf = window.requestAnimationFrame(() => {
        adjustToolbarRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
        });
      });
      return () => window.cancelAnimationFrame(raf);
    }
    return undefined;
  }, [adjustingPhotoId, onAdjustingChange]);

  // Always restore dock on unmount
  useEffect(() => {
    return () => {
      onAdjustingChange?.(false);
    };
  }, [onAdjustingChange]);

  // Keep selected & adjusting photo IDs valid as photos are added or removed
  useEffect(() => {
    if (data.photos.length === 0) {
      setSelectedPhotoId(null);
      setAdjustingPhotoId(null);
      return;
    }
    if (!selectedPhotoId || !data.photos.some((p) => p.id === selectedPhotoId)) {
      setSelectedPhotoId(data.photos[0].id);
    }
    if (adjustingPhotoId && !data.photos.some((p) => p.id === adjustingPhotoId)) {
      setAdjustingPhotoId(null);
    }
  }, [data.photos, selectedPhotoId, adjustingPhotoId]);

  const activePhoto: PolaroidPhotoItem | null =
    data.photos.find((p) => p.id === selectedPhotoId) ?? data.photos[0] ?? null;
  const activePhotoIndex = activePhoto
    ? data.photos.findIndex((p) => p.id === activePhoto.id)
    : -1;
  const activeFrameStyle = normalizePolaroidFrameStyle(activePhoto?.frameStyle);

  const handleSelectFrameStyle = (frameStyle: PolaroidFrameStyle) => {
    if (!activePhoto) return;
    if (applyToAllFrames) {
      onUpdatePolaroids((prev) => applyFrameStyleToAllPhotos(prev, frameStyle));
    } else {
      onUpdatePolaroids((prev) =>
        updatePolaroidPhoto(prev, activePhoto.id, { frameStyle })
      );
    }
  };

  const handleToggleApplyToAll = () => {
    const next = !applyToAllFrames;
    setApplyToAllFrames(next);
    if (next && activePhoto) {
      onUpdatePolaroids((prev) =>
        applyFrameStyleToAllPhotos(prev, activeFrameStyle)
      );
    }
  };

  const handleUpdateCrop = (photoId: string, nextCrop: PhotoCrop) => {
    onUpdatePolaroids((prev) =>
      updatePolaroidPhoto(prev, photoId, { crop: clampPhotoCrop(nextCrop) })
    );
  };

  const renderAdjustButton = (photo: PolaroidPhotoItem, index: number) => {
    const isAdjusting = adjustingPhotoId === photo.id;
    const hasCustomCrop = !isDefaultPhotoCrop(photo.crop);

    return (
      <button
        type="button"
        aria-pressed={isAdjusting}
        data-testid={`adjust-photo-btn-${index}`}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          setSelectedPhotoId(photo.id);
          setAdjustingPhotoId((prev) => (prev === photo.id ? null : photo.id));
        }}
        className={`absolute right-2 top-2 z-30 inline-flex min-h-[30px] items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold shadow-xs backdrop-blur-xs transition-all ${
          isAdjusting
            ? 'border-teal bg-teal text-ivory hover:bg-teal-dark'
            : hasCustomCrop
              ? 'border-teal/65 bg-teal/90 text-ivory hover:bg-teal-dark'
              : 'border-ivory/70 bg-ink/65 text-ivory hover:bg-ink/85'
        }`}
      >
        {isAdjusting ? (
          <>
            <Check className="h-3 w-3" aria-hidden="true" />
            <span>Done</span>
          </>
        ) : (
          <>
            <Crop className="h-3 w-3" aria-hidden="true" />
            <span>Adjust Photo</span>
          </>
        )}
      </button>
    );
  };

  const renderAdjustToolbar = (photo: PolaroidPhotoItem) => {
    if (adjustingPhotoId !== photo.id) return null;
    const safeCrop = clampPhotoCrop(photo.crop);

    return (
      <div
        ref={adjustToolbarRef}
        data-testid="photo-adjust-controls"
        onClick={(e) => e.stopPropagation()}
        className="mt-2.5 w-full rounded-2xl border border-teal/45 bg-ivory/95 px-3 py-2.5 shadow-sm"
      >
        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-ink">
          <span className="inline-flex items-center gap-1 text-teal-dark">
            <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Zoom</span>
          </span>
          <span
            data-testid="photo-zoom-readout"
            className="font-mono text-[11px] text-ink-muted tabular-nums"
          >
            {safeCrop.scale.toFixed(2)}&times;
          </span>
        </div>

        <input
          type="range"
          data-testid="photo-zoom-slider"
          aria-label="Photo zoom level"
          min={MIN_PHOTO_ZOOM}
          max={MAX_PHOTO_ZOOM}
          step={0.02}
          value={safeCrop.scale}
          onChange={(e) => {
            const nextScale = Number.parseFloat(e.target.value);
            handleUpdateCrop(photo.id, {
              posX: safeCrop.posX,
              posY: safeCrop.posY,
              scale: nextScale,
            });
          }}
          className="mt-1.5 h-2 w-full cursor-pointer appearance-none rounded-full bg-parchment accent-teal"
        />

        <div className="mt-2.5 flex items-center justify-between gap-2">
          <button
            type="button"
            data-testid="photo-crop-reset-btn"
            disabled={isDefaultPhotoCrop(safeCrop)}
            onClick={() => handleUpdateCrop(photo.id, DEFAULT_PHOTO_CROP)}
            className="inline-flex min-h-[32px] items-center gap-1 rounded-full border border-hairline bg-parchment/70 px-2.5 py-1 text-[11px] font-semibold text-ink-muted transition-colors hover:text-ink disabled:cursor-not-allowed disabled:opacity-45"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            data-testid="photo-crop-done-btn"
            onClick={() => setAdjustingPhotoId(null)}
            className="inline-flex min-h-[32px] items-center gap-1 rounded-full bg-teal px-3.5 py-1 text-[11px] font-semibold text-ivory shadow-2xs transition-colors hover:bg-teal-dark"
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Done</span>
          </button>
        </div>
      </div>
    );
  };

  const renderEditableCaption = (
    photo: PolaroidPhotoItem,
    index: number,
    options: { compact?: boolean; forceLight?: boolean } = {}
  ) => {
    const { compact = false, forceLight = false } = options;
    const dark = !forceLight && isDarkPhotoFrame(photo.frameStyle);

    return (
      <div className={compact ? 'mt-1.5 space-y-0.5' : 'mt-2.5 space-y-0.5'}>
        <textarea
          rows={2}
          aria-label={`Caption for Polaroid ${index + 1}`}
          value={photo.caption}
          onFocus={() => setSelectedPhotoId(photo.id)}
          onChange={(e) =>
            onUpdatePolaroids((prev) =>
              updatePolaroidPhoto(prev, photo.id, {
                caption: e.target.value,
              })
            )
          }
          placeholder="Write a caption..."
          className={`w-full resize-none rounded-md border border-transparent bg-transparent px-1.5 py-0.5 text-center font-hand font-medium focus:outline-none ${
            compact ? 'text-base leading-tight' : 'text-lg leading-tight'
          } ${
            dark
              ? 'text-[#F7F1E5] placeholder:text-[#C8B9A6]/60 focus:border-[#E4A857]/60 focus:bg-white/5'
              : 'text-ink placeholder:text-ink-subtle/65 focus:border-teal/50 focus:bg-parchment/45'
          }`}
        />
        <input
          type="text"
          aria-label={`Date for Polaroid ${index + 1}`}
          value={photo.date}
          onFocus={() => setSelectedPhotoId(photo.id)}
          onChange={(e) =>
            onUpdatePolaroids((prev) =>
              updatePolaroidPhoto(prev, photo.id, {
                date: e.target.value,
              })
            )
          }
          placeholder="Optional date (e.g. Oct 14)"
          className={`w-full rounded-md border border-transparent bg-transparent px-1.5 py-0.5 text-center text-[11px] font-medium tracking-wide focus:outline-none ${
            dark
              ? 'text-[#D6C5AE] placeholder:text-[#B9A791]/50 focus:border-[#E4A857]/50 focus:bg-white/5'
              : 'text-ink-subtle placeholder:text-ink-subtle/50 focus:border-teal/40 focus:bg-parchment/45'
          }`}
        />
      </div>
    );
  };

  return (
    <div
      data-testid="polaroids-studio-canvas"
      data-layout-style={layoutStyle}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center px-4 pb-24 pt-3 sm:px-6"
    >
      {/* Subtle Wall Header + Compact Layout Switcher Bar */}
      <div className="mb-5 flex w-full flex-col items-center gap-3 text-center">
        <div>
          <p className="font-hand text-2xl font-medium text-rose-deep">
            Photos
          </p>
          <p className="mt-0.5 text-sm text-ink-muted">
            {data.photos.length} of {MAX_POLAROIDS} snapshots &middot; Select a photo to style its frame or adjust framing
          </p>
        </div>

        <div data-testid="polaroids-canvas-layout-bar" className="flex flex-col items-center gap-2">
          <PolaroidLayoutSelector
            variant="compact"
            testIdPrefix="canvas-polaroid-layout"
            value={layoutStyle}
            photoCount={data.photos.length}
            onChange={(nextStyle) =>
              onUpdatePolaroids((prev) => ({
                ...prev,
                layoutStyle: nextStyle,
              }))
            }
          />
          {data.photos.length === 0 ? (
            <p className="text-[11px] text-ink-subtle">
              Upload at least 1 photo to enable Memory Universe (3D Galaxy).
            </p>
          ) : layoutStyle === 'memory_universe' ? (
            <span
              data-testid="polaroids-universe-locked-badge"
              className="inline-flex items-center gap-1.5 rounded-full border border-gold/60 bg-gold-soft/55 px-3 py-1 text-[11px] font-semibold text-gold-deep"
            >
              🔒 Always shown last after all other keepsakes
            </span>
          ) : null}
        </div>

        {/* Secondary Frame Style Chips + "Apply to all" tucked inside Advanced options */}
        {data.photos.length > 0 && activePhoto && layoutStyle !== 'memory_universe' && (
          <div className="w-full max-w-4xl">
            <AdvancedOptionsAccordion
              testId="polaroids-advanced-options"
              label="Advanced options"
              summary={`Frame: ${
                POLAROID_FRAME_OPTIONS.find((opt) => opt.id === activeFrameStyle)
                  ?.label ?? 'Classic'
              }`}
            >
              <div data-testid="photo-frame-selector-bar">
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 px-0.5">
                  <span className="text-[11px] font-semibold text-ink-muted">
                    Frame Style{' '}
                    <span className="font-normal text-ink-subtle">
                      &middot;{' '}
                      {applyToAllFrames
                        ? `All ${data.photos.length} photos`
                        : `Photo ${activePhotoIndex + 1}`}
                    </span>
                  </span>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={applyToAllFrames}
                    data-testid="apply-frame-all-toggle"
                    onClick={handleToggleApplyToAll}
                    className={`inline-flex min-h-[28px] items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                      applyToAllFrames
                        ? 'border-teal bg-teal text-ivory'
                        : 'border-hairline bg-parchment/70 text-ink-muted hover:border-teal/45 hover:text-ink'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`inline-block h-2 w-2 rounded-full ${
                        applyToAllFrames ? 'bg-ivory' : 'bg-ink-subtle/45'
                      }`}
                    />
                    <span>Apply to all</span>
                  </button>
                </div>

                <div
                  role="radiogroup"
                  aria-label="Photo frame style"
                  className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:justify-center [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                >
                  {POLAROID_FRAME_OPTIONS.map((option) => {
                    const isSelected = activeFrameStyle === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        data-testid={`frame-style-chip-${option.id}`}
                        onClick={() => handleSelectFrameStyle(option.id)}
                        className={`inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap transition-all sm:text-xs ${
                          isSelected
                            ? 'border-teal bg-teal-soft/75 text-teal-dark shadow-2xs'
                            : 'border-hairline bg-parchment/55 text-ink-muted hover:border-gold/80 hover:text-ink'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[3px] border"
                          style={{
                            backgroundColor: option.swatchBg,
                            borderColor: option.swatchBorder,
                          }}
                        >
                          {option.swatchAccent && (
                            <span
                              className="h-1.5 w-1.5 rounded-[1px]"
                              style={{ backgroundColor: option.swatchAccent }}
                            />
                          )}
                        </span>
                        <span>{option.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </AdvancedOptionsAccordion>
          </div>
        )}
      </div>

      {/* Empty State when no photos uploaded yet */}
      {data.photos.length === 0 ? (
        <div
          data-testid="polaroids-empty-state"
          className="card-paper my-4 flex w-full max-w-md flex-col items-center rounded-3xl border border-dashed border-hairline px-6 py-8 text-center"
        >
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gold-soft/75 text-gold-deep">
            <Camera className="h-7 w-7" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-serif text-2xl font-semibold text-ink">
            Pin your favorite photos
          </h2>
          <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-ink-muted">
            Add 1–8 photos below to display them with pastel washi tape, on a clothesline, a gallery wall, or 3D galaxy.
          </p>
        </div>
      ) : layoutStyle === 'memory_universe' ? (
        /* LAYOUT: MEMORY UNIVERSE (3D GALAXY) INSIDE IMAGES */
        <div
          data-testid="polaroids-memory-universe-layout"
          className="w-full max-w-4xl space-y-6"
        >
          {onUpdateMemoryUniverse && (
            <MemoryUniverseStudioPanel
              config={memoryUniverse}
              photoCount={data.photos.length}
              onChange={onUpdateMemoryUniverse}
            />
          )}

          <div className="rounded-3xl border border-hairline/85 bg-ivory/88 p-4 shadow-2xs sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-ink-muted">
                Galaxy Photo Orbs ({data.photos.length}) &middot; Edit captions &amp; dates shown when tapped
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
              {data.photos.map((photo, index) => {
                const isAdjusting = adjustingPhotoId === photo.id;
                return (
                  <div
                    key={photo.id}
                    data-testid={`studio-galaxy-photo-${index}`}
                    className="flex flex-col rounded-2xl border border-hairline bg-parchment/45 p-3"
                  >
                    <div className="relative">
                      {renderAdjustButton(photo, index)}
                      <CroppedPhotoViewport
                        src={photo.imageUrl}
                        alt={photo.caption || `Galaxy memory ${index + 1}`}
                        crop={photo.crop}
                        adjusting={isAdjusting}
                        onChangeCrop={(next) => handleUpdateCrop(photo.id, next)}
                        testId={`studio-photo-viewport-${index}`}
                      />
                    </div>
                    {renderAdjustToolbar(photo)}
                    {renderEditableCaption(photo, index, {
                      compact: true,
                      forceLight: true,
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : layoutStyle === 'scattered_wall' ? (
        /* LAYOUT: SCATTERED POLAROID WALL + OPTIONAL CUTOUT SCRAPBOOK TITLE */
        <div
          data-testid="polaroids-scattered-wall-layout"
          className="flex w-full flex-col items-center gap-5"
        >
          <div className="flex w-full max-w-2xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D8C39E] bg-[#FAF7F0] px-4 py-3 shadow-2xs">
            <div className="flex-1 min-w-[200px]">
              <label
                htmlFor="scrapbook-headline-input"
                className="block text-[11px] font-semibold text-[#2C2627]"
              >
                Cutout Scrapbook Title
              </label>
              <input
                id="scrapbook-headline-input"
                type="text"
                maxLength={44}
                value={data.scrapbookHeadline ?? ''}
                onChange={(e) =>
                  onUpdatePolaroids((prev) => ({
                    ...prev,
                    scrapbookHeadline: e.target.value,
                    cutoutHeadlineEnabled: true,
                  }))
                }
                placeholder="e.g. OUR FAVORITE DAYS"
                className="mt-1 w-full rounded-xl border border-[#D8C39E] bg-white px-3 py-1.5 text-xs text-[#2C2627] focus:border-[#2C3B31] focus:outline-none"
              />
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={Boolean(data.cutoutHeadlineEnabled)}
              onClick={() =>
                onUpdatePolaroids((prev) => ({
                  ...prev,
                  cutoutHeadlineEnabled: !prev.cutoutHeadlineEnabled,
                  scrapbookHeadline:
                    prev.scrapbookHeadline?.trim() || 'OUR MEMORIES',
                }))
              }
              className={`min-h-[34px] rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                data.cutoutHeadlineEnabled
                  ? 'border-[#2C3B31] bg-[#2C3B31] text-[#FAF7F0]'
                  : 'border-[#D8C39E] bg-white text-[#5C534E]'
              }`}
            >
              {data.cutoutHeadlineEnabled ? 'Cutout Title On' : 'Show Cutout Title'}
            </button>
          </div>

          {data.cutoutHeadlineEnabled && (data.scrapbookHeadline || '').trim() && (
            <CutoutScrapbookTitle title={data.scrapbookHeadline || ''} size="md" />
          )}

          <div className="relative flex w-full flex-wrap items-center justify-center px-3 py-4">
            {data.photos.map((photo, index) => {
              const isSelected = activePhoto?.id === photo.id;
              const isAdjusting = adjustingPhotoId === photo.id;
              const scatterAngles = [-7.5, 6.2, -4.8, 8.1, -6.4, 5.1, -8.2, 4.4];
              const scatterOffsets = [0, 18, -10, 22, -6, 14, -12, 10];
              const angle = scatterAngles[index % scatterAngles.length];
              const yOffset = scatterOffsets[index % scatterOffsets.length];

              return (
                <div
                  key={photo.id}
                  style={{
                    marginTop: isAdjusting ? 0 : yOffset,
                  }}
                  className="relative -mx-2 my-2 flex w-full max-w-[248px] flex-col items-center sm:-mx-4"
                >
                  <article
                    data-testid={`studio-polaroid-${index}`}
                    onClick={() => setSelectedPhotoId(photo.id)}
                    style={{
                      transform: isAdjusting ? 'rotate(0deg)' : `rotate(${angle}deg)`,
                    }}
                    className={`relative w-full cursor-pointer transition-all duration-200 ${
                      isAdjusting
                        ? 'z-40'
                        : isSelected
                          ? 'z-30 shadow-xl'
                          : 'z-10 hover:z-30 hover:rotate-0 hover:scale-[1.03]'
                    }`}
                  >
                    <PhotoStyledFrameSurface
                      frameStyle={photo.frameStyle}
                      index={index}
                      selected={isSelected}
                      topDecoration={
                        <span
                          aria-hidden="true"
                          className={`washi-strip pointer-events-none absolute -top-2.5 left-1/2 z-30 h-5 w-16 -translate-x-1/2 ${
                            index % 2 === 0 ? '-rotate-6' : 'rotate-6'
                          } ${WASHI_CLASS[photo.washiTone]}`}
                        />
                      }
                      imageSlot={
                        <div className="relative">
                          {renderAdjustButton(photo, index)}
                          <CroppedPhotoViewport
                            src={photo.imageUrl}
                            alt={photo.caption || `Polaroid memory ${index + 1}`}
                            crop={photo.crop}
                            adjusting={isAdjusting}
                            onChangeCrop={(next) => handleUpdateCrop(photo.id, next)}
                            testId={`studio-photo-viewport-${index}`}
                          />
                        </div>
                      }
                      captionSlot={renderEditableCaption(photo, index)}
                    />
                  </article>

                  {renderAdjustToolbar(photo)}
                </div>
              );
            })}
          </div>
        </div>
      ) : layoutStyle === 'photo_booth_strip' ? (
        /* LAYOUT 4: ANIMATED PHOTO-BOOTH FILM STRIP DISPENSER */
        <div
          data-testid="polaroids-film-strip-layout"
          className="flex w-full flex-col items-center gap-4"
        >
          <div className="grid w-full max-w-xl gap-2.5 rounded-2xl border border-[#D8C39E] bg-[#FAF7F0] p-3.5 shadow-2xs sm:grid-cols-2">
            <div>
              <label
                htmlFor="film-strip-caption-input"
                className="block text-[11px] font-semibold text-ink"
              >
                Film Strip Bottom Caption
              </label>
              <input
                id="film-strip-caption-input"
                data-testid="film-strip-caption-input"
                type="text"
                maxLength={64}
                value={data.stripCaption ?? ''}
                onChange={(e) =>
                  onUpdatePolaroids((prev) => ({
                    ...prev,
                    stripCaption: e.target.value,
                  }))
                }
                placeholder="Captured moments, kept forever"
                className="mt-1 w-full rounded-xl border border-[#D8C39E] bg-white px-3 py-1.5 text-xs text-ink focus:border-[#233529] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="film-strip-date-input"
                className="block text-[11px] font-semibold text-ink"
              >
                Date Stamp
              </label>
              <input
                id="film-strip-date-input"
                data-testid="film-strip-date-input"
                type="text"
                maxLength={32}
                value={data.stripDate ?? ''}
                onChange={(e) =>
                  onUpdatePolaroids((prev) => ({
                    ...prev,
                    stripDate: e.target.value,
                  }))
                }
                placeholder="e.g. OCT 14, 2026"
                className="mt-1 w-full rounded-xl border border-[#D8C39E] bg-white px-3 py-1.5 text-xs text-ink focus:border-[#233529] focus:outline-none"
              />
            </div>
          </div>

          <PhotoBoothFilmStrip
            photos={data.photos}
            stripCaption={data.stripCaption}
            stripDate={data.stripDate}
            interactiveMode="studio"
            onSelectPhoto={(photo) => setSelectedPhotoId(photo.id)}
          />
        </div>
      ) : layoutStyle === 'clothesline' ? (
        /* LAYOUT 2: FAIRY-LIGHT CLOTHESLINE STRING */
        <div
          data-testid="polaroids-clothesline-layout"
          className="flex w-full flex-wrap items-start justify-center gap-x-8 gap-y-10 overflow-x-clip px-2 py-4"
        >
          {data.photos.map((photo, index) => {
            const sway = getClotheslineSwaySpec(index);
            const isSelected = activePhoto?.id === photo.id;
            const isAdjusting = adjustingPhotoId === photo.id;

            return (
              <div
                key={photo.id}
                className="relative flex w-full max-w-[248px] flex-col items-center pt-5"
              >
                <ClotheslineStrandSegment index={index} />

                <motion.article
                  data-testid={`studio-polaroid-${index}`}
                  onClick={() => setSelectedPhotoId(photo.id)}
                  style={{
                    transformOrigin: 'top center',
                    marginTop: isAdjusting ? 0 : sway.dropPx,
                  }}
                  animate={
                    prefersReducedMotion || isAdjusting
                      ? { rotate: 0 }
                      : { rotate: [sway.swayFromDeg, sway.swayToDeg] }
                  }
                  transition={
                    prefersReducedMotion || isAdjusting
                      ? { duration: 0.2 }
                      : {
                          duration: sway.durationSec,
                          repeat: Infinity,
                          repeatType: 'reverse',
                          ease: 'easeInOut',
                        }
                  }
                  whileHover={
                    prefersReducedMotion || isAdjusting
                      ? undefined
                      : { rotate: index % 2 === 0 ? 2.8 : -2.8, scale: 1.02 }
                  }
                  className="relative z-20 w-full cursor-pointer"
                >
                  <PhotoStyledFrameSurface
                    frameStyle={photo.frameStyle}
                    index={index}
                    selected={isSelected}
                    topDecoration={
                      <div className="pointer-events-none absolute -top-5 left-1/2 z-30 -translate-x-1/2">
                        <WoodenClothespin />
                      </div>
                    }
                    imageSlot={
                      <div className="relative mt-0.5">
                        {renderAdjustButton(photo, index)}
                        <CroppedPhotoViewport
                          src={photo.imageUrl}
                          alt={photo.caption || `Polaroid memory ${index + 1}`}
                          crop={photo.crop}
                          adjusting={isAdjusting}
                          onChangeCrop={(next) => handleUpdateCrop(photo.id, next)}
                          testId={`studio-photo-viewport-${index}`}
                        />
                      </div>
                    }
                    captionSlot={renderEditableCaption(photo, index)}
                  />
                </motion.article>

                {renderAdjustToolbar(photo)}
              </div>
            );
          })}
        </div>
      ) : layoutStyle === 'gallery_wall' ? (
        /* LAYOUT 3: VINTAGE FRAMED GALLERY WALL */
        <div
          data-testid="polaroids-gallery-wall-layout"
          className="w-full rounded-[2rem] border border-[#E4D8C3] bg-[#F5F0E8] px-5 py-8 shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] sm:px-8"
        >
          <div className="grid grid-cols-1 items-start justify-items-center gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {data.photos.map((photo, index) => {
              const variant = getGalleryFrameVariant(index);
              const salonStagger = index % 2 === 1 ? 'sm:mt-6' : 'sm:mt-0';
              const isSelected = activePhoto?.id === photo.id;
              const isAdjusting = adjustingPhotoId === photo.id;

              return (
                <article
                  key={photo.id}
                  data-testid={`studio-polaroid-${index}`}
                  onClick={() => setSelectedPhotoId(photo.id)}
                  className={`flex w-full max-w-[264px] cursor-pointer flex-col items-center ${salonStagger}`}
                >
                  <div className="relative w-full">
                    <GalleryWallFrame
                      variant={variant}
                      frameStyle={photo.frameStyle}
                      index={index}
                      selected={isSelected}
                    >
                      <div className="relative h-full w-full">
                        {renderAdjustButton(photo, index)}
                        <CroppedPhotoViewport
                          src={photo.imageUrl}
                          alt={photo.caption || `Memory ${index + 1}`}
                          crop={photo.crop}
                          aspectClassName="h-full"
                          adjusting={isAdjusting}
                          onChangeCrop={(next) => handleUpdateCrop(photo.id, next)}
                          testId={`studio-photo-viewport-${index}`}
                        />
                      </div>
                    </GalleryWallFrame>
                  </div>

                  {renderAdjustToolbar(photo)}

                  {/* Small Museum / Keepsake Plaque underneath */}
                  <div className="mt-3 w-full max-w-[232px] rounded-lg border border-[#D7C5A3] bg-[#FFFDF7] px-2.5 py-1.5 shadow-[0_4px_10px_-6px_rgba(44,38,39,0.22)]">
                    {renderEditableCaption(photo, index, {
                      compact: true,
                      forceLight: true,
                    })}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      ) : (
        /* LAYOUT 1 (DEFAULT): WASHI-TAPED POLAROIDS */
        <div
          data-testid="polaroid-wall-grid"
          className="flex w-full flex-wrap items-start justify-center gap-7"
        >
          {data.photos.map((photo, index) => {
            const isSelected = activePhoto?.id === photo.id;
            const isAdjusting = adjustingPhotoId === photo.id;

            return (
              <div
                key={photo.id}
                className="flex w-full max-w-[272px] flex-col items-center"
              >
                <article
                  data-testid={`studio-polaroid-${index}`}
                  onClick={() => setSelectedPhotoId(photo.id)}
                  style={{
                    transform: isAdjusting
                      ? 'rotate(0deg)'
                      : `rotate(${photo.tiltDeg}deg)`,
                  }}
                  className={`relative w-full cursor-pointer transition-transform duration-200 ${
                    isAdjusting ? 'z-20' : 'hover:z-10 hover:rotate-0'
                  }`}
                >
                  <PhotoStyledFrameSurface
                    frameStyle={photo.frameStyle}
                    index={index}
                    selected={isSelected}
                    topDecoration={
                      <span
                        aria-hidden="true"
                        className={`washi-strip pointer-events-none absolute -top-2.5 left-1/2 z-30 h-5 w-16 -translate-x-1/2 -rotate-2 ${
                          WASHI_CLASS[photo.washiTone]
                        }`}
                      />
                    }
                    imageSlot={
                      <div className="relative">
                        {renderAdjustButton(photo, index)}
                        <CroppedPhotoViewport
                          src={photo.imageUrl}
                          alt={photo.caption || `Polaroid memory ${index + 1}`}
                          crop={photo.crop}
                          adjusting={isAdjusting}
                          onChangeCrop={(next) => handleUpdateCrop(photo.id, next)}
                          testId={`studio-photo-viewport-${index}`}
                        />
                      </div>
                    }
                    captionSlot={renderEditableCaption(photo, index)}
                  />
                </article>

                {renderAdjustToolbar(photo)}
              </div>
            );
          })}
        </div>
      )}

      {/* Optional Keepsake Gold Locket Live Preview */}
      {data.locket.enabled && (
        <div className="mt-8 flex w-full max-w-md flex-col items-center rounded-3xl border border-gold/50 bg-ivory/90 px-6 py-6 text-center shadow-xs">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-deep">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Keepsake Gold Locket Included</span>
          </div>
          <KeepsakeGoldLocket locket={data.locket} />
        </div>
      )}

      {/* Inline Photo Upload, Reorder & Gold Locket Controls directly below preview */}
      <section
        aria-label="Manage photos and locket"
        data-testid="polaroids-inline-controls"
        className="mt-6 w-full max-w-2xl rounded-3xl border border-[#D8C39E] bg-[#FAF7F0] p-4 shadow-[var(--shadow-card)] sm:p-5"
      >
        <PolaroidsDockPopover
          inline
          data={data}
          uploading={polaroidUploading}
          statusNotice={polaroidStatusNotice}
          errorMsg={polaroidError}
          onPolaroidFilesChange={handlePolaroidFilesChange}
          onLocketFileChange={handleLocketFileChange}
          onUpdatePolaroids={onUpdatePolaroids}
        />
      </section>
    </div>
  );
}
