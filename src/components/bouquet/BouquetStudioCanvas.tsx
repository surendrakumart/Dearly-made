import { useEffect, useState, type ChangeEvent } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ImagePlus,
  Leaf,
  Loader2,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  BOUQUET_WRAP_STYLES,
  GREENERY_LABELS,
  MAX_PHOTO_PETAL_PHOTOS,
  createStarterBouquetItems,
  getArrangementMeta,
  getNextArrangement,
  getNextBouquetSeed,
  getNextGreenery,
  getTotalVisualStemCount,
  resolveStemAsset,
  updateStemMemoryNote,
  type BouquetChapterData,
  type BouquetMode,
  type BouquetStemItem,
  type BouquetStyle,
  type FlowersManifest,
} from '../../utils/bouquet';
import { prepareLocalImageMedia } from '../../lib/mediaUpload';
import { scheduleBouquetAssetPreload } from '../../utils/preloadAssets';
import { BouquetStage } from './BouquetStage';
import { BotanicalImage } from './BotanicalWatercolorSvg';
import { PhotoPetalBouquetView } from './PhotoPetalBouquetView';
import { AdvancedOptionsAccordion } from '../studio/AdvancedOptionsAccordion';

interface BouquetStudioCanvasProps {
  data: BouquetChapterData;
  manifest: FlowersManifest | null;
  selectedStemUid: string | null;
  lastAddedTick: number;
  onSelectStemUid: (uid: string | null) => void;
  onUpdateBouquet: (updater: (prev: BouquetChapterData) => BouquetChapterData) => void;
  onOpenFlowersPicker: () => void;
}

export function BouquetStudioCanvas({
  data,
  manifest,
  selectedStemUid,
  lastAddedTick,
  onSelectStemUid,
  onUpdateBouquet,
  onOpenFlowersPicker,
}: BouquetStudioCanvasProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [uploadingPetals, setUploadingPetals] = useState(false);
  const [petalUploadError, setPetalUploadError] = useState<string | null>(null);

  useEffect(() => scheduleBouquetAssetPreload(), []);

  const bouquetStyle: BouquetStyle =
    data.bouquetStyle === 'photo_petal' ? 'photo_petal' : 'watercolor';
  const photoPetals = data.photoPetals ?? [];
  const activeArrangement = getArrangementMeta(data.arrangement);
  const activeGreeneryLabel = GREENERY_LABELS[data.greeneryId];

  const selectedStem: BouquetStemItem | null =
    selectedStemUid
      ? data.items.find((item) => item.uid === selectedStemUid) ?? null
      : null;

  const selectedStemAsset = selectedStem
    ? resolveStemAsset(manifest, selectedStem)
    : null;

  // If an older saved Quick Florist draft has no stems yet (and wasn't manually cleared), initialize the balanced 8-stem starter
  useEffect(() => {
    if (
      data.mode === 'quick' &&
      data.items.length === 0 &&
      !data.userCleared
    ) {
      onUpdateBouquet((prev) => {
        if (prev.items.length > 0 || prev.userCleared) return prev;
        return {
          ...prev,
          greeneryId: prev.greeneryId === 'none' ? 'eucalyptus' : prev.greeneryId,
          tie:
            prev.tie.type === 'none'
              ? { type: 'bow', id: 'dusty-pink' }
              : prev.tie,
          wrapEnabled: true,
          wrapStyle: prev.wrapStyle ?? 'warm_kraft',
          items: createStarterBouquetItems(),
        };
      });
    }
  }, [data.mode, data.items.length, data.userCleared, onUpdateBouquet]);

  const handleStyleSwitch = (nextStyle: BouquetStyle) => {
    onUpdateBouquet((prev) => ({
      ...prev,
      bouquetStyle: nextStyle,
    }));
  };

  const handleUploadPhotoPetals = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) return;

    const remainingSlots = Math.max(0, MAX_PHOTO_PETAL_PHOTOS - photoPetals.length);
    if (remainingSlots === 0) return;

    setUploadingPetals(true);
    setPetalUploadError(null);
    try {
      const addedUrls: string[] = [];
      for (const file of files.slice(0, remainingSlots)) {
        // Strictly local-first data URL until sender clicks Create Share Link
        const localRes = await prepareLocalImageMedia(file);
        addedUrls.push(localRes.url);
      }
      if (addedUrls.length > 0) {
        onUpdateBouquet((prev) => ({
          ...prev,
          bouquetStyle: 'photo_petal',
          photoPetals: [...(prev.photoPetals ?? []), ...addedUrls].slice(
            0,
            MAX_PHOTO_PETAL_PHOTOS
          ),
        }));
      }
    } catch (err) {
      setPetalUploadError(
        err instanceof Error ? err.message : 'Please select valid image files.'
      );
    } finally {
      setUploadingPetals(false);
      event.target.value = '';
    }
  };

  const handleRemovePhotoPetal = (index: number) => {
    onUpdateBouquet((prev) => ({
      ...prev,
      photoPetals: (prev.photoPetals ?? []).filter((_, idx) => idx !== index),
    }));
  };

  const handleModeSwitch = (mode: BouquetMode) => {
    onUpdateBouquet((prev) => ({ ...prev, mode }));
    if (mode === 'quick') {
      onSelectStemUid(null);
    }
  };

  const handleCycleArrangement = () => {
    onUpdateBouquet((prev) => ({
      ...prev,
      arrangement: getNextArrangement(prev.arrangement),
      seed: getNextBouquetSeed(prev.seed),
    }));
  };

  const handleCycleGreenery = () => {
    onUpdateBouquet((prev) => ({
      ...prev,
      greeneryId: getNextGreenery(prev.greeneryId),
    }));
  };

  const notedCount = data.items.filter((i) => Boolean(i.memoryNote?.trim())).length;
  const totalVisualStems = getTotalVisualStemCount(data);

  return (
    <div
      data-testid="bouquet-studio-canvas"
      data-bouquet-style={bouquetStyle}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center px-3 pb-4 pt-2 sm:px-6"
    >
      {/* Bouquet Style Switcher: 3-Layer Watercolor Bouquet vs Photo-Petal Bouquet */}
      <div
        role="radiogroup"
        aria-label="Bouquet style"
        className="mb-3 inline-flex items-center gap-1 rounded-full border border-[#D8C39E] bg-[#FAF7F0] p-1 shadow-xs"
      >
        <button
          type="button"
          role="radio"
          aria-checked={bouquetStyle === 'watercolor'}
          data-testid="bouquet-style-watercolor"
          onClick={() => handleStyleSwitch('watercolor')}
          className={`min-h-[34px] rounded-full px-3.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
            bouquetStyle === 'watercolor'
              ? 'bg-[#233529] text-[#FAF7F0]'
              : 'text-ink-muted hover:text-ink'
          }`}
        >
          Watercolor Bouquet
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={bouquetStyle === 'photo_petal'}
          data-testid="bouquet-style-photo-petal"
          onClick={() => handleStyleSwitch('photo_petal')}
          className={`min-h-[34px] rounded-full px-3.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
            bouquetStyle === 'photo_petal'
              ? 'bg-[#233529] text-[#FAF7F0]'
              : 'text-ink-muted hover:text-ink'
          }`}
        >
          Photo-Petal Bouquet
        </button>
      </div>

      {bouquetStyle === 'photo_petal' ? (
        <div
          data-testid="photo-petal-studio-panel"
          className="mt-2 grid w-full max-w-4xl items-start gap-6 lg:grid-cols-[1fr_0.95fr]"
        >
          <div className="flex flex-col items-center rounded-3xl border border-[#D8C39E] bg-[#FAF7F0] p-5 shadow-[var(--shadow-card)]">
            <PhotoPetalBouquetView
              photos={photoPetals}
              vaseLabel={data.vaseLabel}
              compact
            />
          </div>

          <div className="space-y-4 rounded-3xl border border-[#D8C39E] bg-[#FAF7F0] p-5 shadow-[var(--shadow-card)] sm:p-6">
            <div>
              <h3 className="font-serif text-xl font-semibold text-ink">
                Photo-Petal Flower Bouquet
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                Mask up to {MAX_PHOTO_PETAL_PHOTOS} favorite photos inside blooming flower centers arranged in an heirloom ceramic vase.
              </p>
            </div>

            {/* Custom Vase Label */}
            <div>
              <label
                htmlFor="photo-petal-vase-label-input"
                className="block text-xs font-semibold text-ink"
              >
                Vase Label Text
              </label>
              <input
                id="photo-petal-vase-label-input"
                data-testid="photo-petal-vase-label-input"
                type="text"
                maxLength={26}
                value={data.vaseLabel ?? ''}
                onChange={(e) =>
                  onUpdateBouquet((prev) => ({
                    ...prev,
                    vaseLabel: e.target.value,
                  }))
                }
                placeholder="Picked with love"
                className="mt-1.5 w-full rounded-xl border border-[#D8C39E] bg-white px-3.5 py-2 text-sm text-ink focus:border-[#233529] focus:outline-none"
              />
            </div>

            {/* Photo Slots (Up to 5) */}
            <div>
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-ink">
                  Flower Center Photos ({photoPetals.length}/{MAX_PHOTO_PETAL_PHOTOS})
                </p>
                {photoPetals.length < MAX_PHOTO_PETAL_PHOTOS && (
                  <div className="relative inline-flex cursor-pointer items-center gap-1.5 overflow-hidden rounded-full bg-[#233529] px-3.5 py-1.5 text-xs font-semibold text-[#FAF7F0] transition-colors hover:bg-[#19271E]">
                    {uploadingPetals ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{uploadingPetals ? 'Adding…' : 'Add Photos'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      aria-label="Upload photos for Photo-Petal Bouquet"
                      data-testid="photo-petal-upload-input"
                      disabled={uploadingPetals}
                      onChange={(e) => void handleUploadPhotoPetals(e)}
                      className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
                    />
                  </div>
                )}
              </div>

              {petalUploadError && (
                <p className="mt-2 text-xs text-rose-700">{petalUploadError}</p>
              )}

              <div className="mt-3 grid grid-cols-5 gap-2">
                {Array.from({ length: MAX_PHOTO_PETAL_PHOTOS }).map((_, idx) => {
                  const url = photoPetals[idx];
                  return (
                    <div
                      key={`slot-${idx}`}
                      className="relative aspect-square overflow-hidden rounded-2xl border border-[#D8C39E] bg-white"
                    >
                      {url ? (
                        <>
                          <img
                            src={url}
                            alt={`Flower petal photo ${idx + 1}`}
                            className="h-full w-full object-cover"
                          />
                          <button
                            type="button"
                            aria-label={`Remove petal photo ${idx + 1}`}
                            onClick={() => handleRemovePhotoPetal(idx)}
                            className="absolute right-1 top-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-black/65 text-white hover:bg-black"
                          >
                            <Trash2 className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </>
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[11px] font-semibold text-ink-subtle">
                          #{idx + 1}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              <p className="mt-2 text-[11px] text-ink-muted">
                Photos stay saved locally in your browser until you click Create Share Link.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <>
      {/* Top Studio Mode Toggle: Quick vs Memory Bouquet + subtle stem counter tick */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <div
          role="group"
          aria-label="Bouquet mode"
          className="inline-flex items-center gap-1 rounded-full border border-hairline bg-ivory/95 p-1 shadow-xs"
        >
          <button
            type="button"
            aria-pressed={data.mode === 'quick'}
            onClick={() => handleModeSwitch('quick')}
            className={`min-h-[34px] rounded-full px-3.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
              data.mode === 'quick'
                ? 'bg-teal text-ivory'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            Quick Florist
          </button>
          <button
            type="button"
            aria-pressed={data.mode === 'memory'}
            onClick={() => handleModeSwitch('memory')}
            className={`inline-flex min-h-[34px] items-center gap-1 rounded-full px-3.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
              data.mode === 'memory'
                ? 'bg-teal text-ivory'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            <span>Memory Bouquet</span>
          </button>
        </div>

        {/* Subtle tick/pop counter whenever a flower is added */}
        <motion.div
          key={lastAddedTick}
          initial={prefersReducedMotion ? false : { scale: 1.12 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.18 }}
          className="text-xs font-medium text-ink-subtle tabular-nums"
        >
          <span data-testid="bouquet-stem-counter">
            {totalVisualStems} {totalVisualStems === 1 ? 'stem' : 'stems'}
          </span>
          {data.mode === 'memory' && data.items.length > 0 && (
            <>
              <span aria-hidden="true"> &middot; </span>
              <span>
                {notedCount} {notedCount === 1 ? 'note' : 'notes'} tucked
              </span>
            </>
          )}
        </motion.div>
      </div>

      {/* Live 2D Botanical Watercolor Bouquet Stage */}
      <div className="relative mt-2 w-full">
        <BouquetStage
          data={data}
          manifest={manifest}
          interactiveMode="studio"
          selectedStemUid={data.mode === 'memory' ? selectedStemUid : null}
          onSelectStem={(stem) => {
            if (data.mode === 'memory') {
              onSelectStemUid(stem.uid === selectedStemUid ? null : stem.uid);
            }
          }}
        />

        {/* Quick-access trigger when empty */}
        {data.items.length === 0 && (
          <div className="-mt-4 flex justify-center">
            <button
              type="button"
              onClick={onOpenFlowersPicker}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-teal px-5 py-2 text-xs font-semibold text-ivory shadow-xs transition-colors hover:bg-teal-dark whitespace-nowrap"
            >
              <span>Browse Flowers & Fillers</span>
            </button>
          </div>
        )}
      </div>

      {/* Inline Memory Note Editor when a bloom is tapped directly on the live bouquet */}
      {data.mode === 'memory' && data.items.length > 0 && (
        <div className="mt-2 w-full max-w-md">
          {selectedStem && selectedStemAsset ? (
            <div
              data-testid="inline-memory-note-editor"
              className="card-paper rounded-2xl border border-teal/45 p-3.5 shadow-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BotanicalImage
                    src={selectedStemAsset.src}
                    alt={`${selectedStemAsset.colorLabel} ${selectedStemAsset.name}`}
                    kind={selectedStem.kind}
                    itemId={selectedStem.itemId}
                    hex={selectedStemAsset.hex}
                    className="h-8 w-6 object-contain"
                  />
                  <div>
                    <p className="text-xs font-semibold text-ink">
                      {selectedStemAsset.colorLabel} {selectedStemAsset.name}
                    </p>
                    <p className="text-[11px] text-ink-subtle">
                      Hidden note revealed when recipient taps this bloom
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectStemUid(null)}
                  aria-label="Close bloom note editor"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-muted hover:bg-parchment hover:text-ink"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <input
                type="text"
                aria-label="Hidden bloom memory note"
                value={selectedStem.memoryNote ?? ''}
                onChange={(e) =>
                  onUpdateBouquet((prev) =>
                    updateStemMemoryNote(prev, selectedStem.uid, e.target.value)
                  )
                }
                placeholder="Write a secret memory tucked into this bloom..."
                className="mt-2.5 min-h-[40px] w-full rounded-xl border border-hairline bg-parchment/50 px-3 py-2 text-xs text-ink focus:border-teal focus:bg-ivory focus:outline-none sm:text-sm"
              />
            </div>
          ) : (
            <p className="text-center text-xs text-ink-subtle">
              Tap any bloom on the bouquet (or open Memory Notes below) to tuck a hidden message
            </p>
          )}
        </div>
      )}

      {/* Primary Bouquet Action + Collapsible Greenery & Paper Wrap Controls */}
      <div className="mt-5 flex w-full max-w-2xl flex-col items-center gap-3.5">
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            data-testid="try-new-arrangement-btn"
            onClick={handleCycleArrangement}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-teal/35 bg-teal px-4 py-2 text-xs font-semibold text-ivory shadow-xs transition-all hover:bg-teal-dark active:scale-[0.98] whitespace-nowrap"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Shuffle Arrangement</span>
            <span
              data-testid="active-arrangement-label"
              className="rounded-full bg-ivory/15 px-2 py-0.5 text-[11px] font-medium text-ivory/95"
            >
              {activeArrangement.label}
            </span>
          </button>
        </div>

        <AdvancedOptionsAccordion
          testId="bouquet-advanced-options"
          label="Advanced options"
          summary={`${activeGreeneryLabel} · ${
            BOUQUET_WRAP_STYLES.find(
              (wrap) => wrap.id === (data.wrapStyle ?? 'warm_kraft')
            )?.label ?? 'Warm Kraft'
          }`}
        >
          <div className="flex flex-col items-center gap-3.5">
            <button
              type="button"
              data-testid="change-greenery-btn"
              onClick={handleCycleGreenery}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-hairline bg-white px-4 py-1.5 text-xs font-semibold text-ink shadow-2xs transition-all hover:border-teal/55 hover:text-teal active:scale-[0.98] whitespace-nowrap"
            >
              <Leaf className="h-3.5 w-3.5 text-botanical-teal" aria-hidden="true" />
              <span>Greenery:</span>
              <span
                data-testid="active-greenery-label"
                className="font-medium text-ink-muted"
              >
                {activeGreeneryLabel}
              </span>
            </button>

            {/* 4 Tapered Florist Wrap Paper Styles */}
            <div className="w-full text-center">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-subtle">
                Florist Wrap Paper
              </p>
              <div
                role="group"
                aria-label="Florist paper wrap style"
                className="flex flex-wrap items-center justify-center gap-1.5"
              >
                {BOUQUET_WRAP_STYLES.map((wrap) => {
                  const active =
                    data.wrapEnabled !== false &&
                    (data.wrapStyle ?? 'warm_kraft') === wrap.id;
                  return (
                    <button
                      key={wrap.id}
                      type="button"
                      aria-pressed={active}
                      data-testid={`bouquet-wrap-${wrap.id}`}
                      onClick={() =>
                        onUpdateBouquet((prev) => ({
                          ...prev,
                          wrapEnabled: true,
                          wrapStyle: wrap.id,
                        }))
                      }
                      className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                        active
                          ? 'border-teal bg-teal-soft/70 text-teal-dark'
                          : 'border-hairline bg-white text-ink-muted hover:border-gold/80 hover:text-ink'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="h-3 w-3 rounded-full border border-black/15"
                        style={{ backgroundColor: wrap.paperMid }}
                      />
                      <span>{wrap.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </AdvancedOptionsAccordion>
      </div>
        </>
      )}
    </div>
  );
}
