import { useCallback, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Loader2, Sparkles } from 'lucide-react';
import {
  computeGreeneryPlacements,
  computeStemPlacements,
  getBouquetWrapAssets,
  getWatercolorBlobs,
  resolveStemAsset,
  type BouquetChapterData,
  type BouquetStemItem,
  type FlowersManifest,
} from '../../utils/bouquet';
import { BotanicalImage } from './BotanicalWatercolorSvg';
import { WrapPicture } from './WrapPicture';

interface BouquetStageProps {
  data: BouquetChapterData;
  manifest: FlowersManifest | null;
  interactiveMode: 'studio' | 'recipient';
  selectedStemUid?: string | null;
  openedNoteUids?: Set<string>;
  onSelectStem?: (stem: BouquetStemItem) => void;
  compact?: boolean;
}

/**
 * 3-Layer Pixel-Aligned Watercolor Bouquet Geometry (inside 3:4 stage matching 1752x2336 wrap PNGs):
 * - Back wrap PNG (`z-10`) defines open paper pocket roughly top: 10%..56%, left: 16%..84%.
 * - Flowers & greenery (`z-20`, isolated stacking context) scale cleanly to ~37%–44% height
 *   so 5–8 blooms layer naturally in an asymmetric dome inside the pocket while lower stems
 *   tuck down cleanly behind the front wrap V-lip (top: 40%..52%) and silk bow (top: 60%..66%).
 * - Front wrap PNG + silk bow (`z-30`) sits seamlessly in front of the gathered stems.
 */
const GREENERY_HEIGHT_PERCENT = 44;
const GREENERY_BOTTOM_PERCENT = 40;

const ROLE_HEIGHT_PERCENT: Record<'filler' | 'medium' | 'focal', number> = {
  filler: 40,
  medium: 38,
  focal: 39,
};

const ROLE_BOTTOM_PERCENT: Record<'filler' | 'medium' | 'focal', number> = {
  filler: 39,
  medium: 37,
  focal: 34,
};

export function BouquetStage({
  data,
  manifest,
  interactiveMode,
  selectedStemUid = null,
  openedNoteUids,
  onSelectStem,
  compact = false,
}: BouquetStageProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());

  const blobs = getWatercolorBlobs(data.arrangement);
  const greeneryPlacements = computeGreeneryPlacements(
    data.greeneryId,
    data.arrangement,
    data.seed
  );
  const stemPlacements = computeStemPlacements(
    data.items,
    data.arrangement,
    data.seed
  );
  const placementByUid = new Map(stemPlacements.map((p) => [p.uid, p]));

  const greeneryAsset =
    data.greeneryId !== 'none'
      ? manifest?.greenery.find((g) => g.id === data.greeneryId) ?? {
          id: data.greeneryId,
          name: data.greeneryId,
          src: `/flowers/greenery/${data.greeneryId}.png`,
        }
      : null;

  const wrapAssets = getBouquetWrapAssets(data.wrapStyle);
  const isEmpty = data.items.length === 0 && greeneryPlacements.length === 0;
  const hasAnyStems = !isEmpty;

  const [settledUrls, setSettledUrls] = useState<Set<string>>(() => new Set());
  const handleAssetSettled = useCallback((url: string) => {
    if (!url) return;
    setSettledUrls((prev) => {
      if (prev.has(url)) return prev;
      const next = new Set(prev);
      next.add(url);
      return next;
    });
  }, []);

  const requiredAssetUrls = useMemo(() => {
    if (!hasAnyStems) return [];
    const urls = new Set<string>();
    urls.add(wrapAssets.backSrc);
    urls.add(wrapAssets.frontSrc);
    if (greeneryAsset && greeneryPlacements.length > 0) {
      urls.add(greeneryAsset.src);
    }
    for (const stem of data.items) {
      if (!placementByUid.has(stem.uid)) continue;
      urls.add(resolveStemAsset(manifest, stem).src);
    }
    return Array.from(urls);
  }, [
    data.items,
    greeneryAsset,
    greeneryPlacements.length,
    hasAnyStems,
    manifest,
    placementByUid,
    wrapAssets.backSrc,
    wrapAssets.frontSrc,
  ]);

  const isBouquetReady =
    !hasAnyStems || requiredAssetUrls.every((url) => settledUrls.has(url));

  return (
    <div
      data-testid="bouquet-stage"
      data-arrangement={data.arrangement}
      data-seed={data.seed}
      data-greenery={data.greeneryId}
      data-wrap-style={data.wrapStyle ?? 'warm_kraft'}
      data-wrap-key={wrapAssets.key}
      data-stem-count={data.items.length}
      data-bouquet-loaded={isBouquetReady ? 'true' : 'false'}
      className={`relative isolate mx-auto select-none overflow-visible ${
        compact
          ? 'aspect-[3/4] h-[37dvh] max-h-[300px] w-auto max-w-[260px] sm:max-w-[285px]'
          : isEmpty
            ? 'flex w-full max-w-[340px] items-center justify-center py-2 sm:max-w-[380px]'
            : 'aspect-[3/4] w-full max-w-[340px] sm:max-w-[380px]'
      }`}
    >
      {/* Layer 0: Soft ambient pastel halo behind the wrapped bouquet */}
      <div
        data-testid="bouquet-pastel-glow"
        style={{ zIndex: 1 }}
        className="pointer-events-none absolute inset-4 overflow-visible"
        aria-hidden="true"
      >
        {blobs.map((blob) => (
          <motion.div
            key={blob.id}
            animate={{
              left: `${blob.leftPercent}%`,
              top: `${blob.topPercent}%`,
              scale: blob.scale,
              rotate: blob.rotateDeg,
            }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { type: 'spring', stiffness: 75, damping: 20, mass: 1.1 }
            }
            style={{
              width: `${blob.widthPercent}%`,
              height: `${blob.heightPercent}%`,
              transform: 'translate(-50%, -50%)',
              background: `radial-gradient(circle, ${blob.color}5E 0%, ${blob.color}20 48%, transparent 72%)`,
              filter: 'blur(12px)',
            }}
            className="absolute rounded-full"
          />
        ))}
      </div>

      {/* Minimal synchronized loader while back wrap, flowers, and front wrap load */}
      {hasAnyStems && !isBouquetReady && (
        <div
          role="status"
          aria-live="polite"
          aria-label="Loading bouquet"
          data-testid="bouquet-loader"
          className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-hairline/85 bg-ivory/92 px-3.5 py-1.5 text-xs font-medium text-ink-muted shadow-xs">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-teal" aria-hidden="true" />
            <span>Arranging bouquet…</span>
          </div>
        </div>
      )}

      <div
        data-testid="bouquet-layers-wrapper"
        aria-busy={hasAnyStems && !isBouquetReady}
        className={`${isEmpty ? 'pointer-events-none absolute inset-0 opacity-0' : 'relative h-full w-full'} ${
          prefersReducedMotion ? '' : 'transition-opacity duration-300 ease-out'
        } ${isBouquetReady ? (isEmpty ? '' : 'opacity-100') : 'pointer-events-none opacity-0'}`}
      >
        {/* Soft grounded shadow right beneath the tapered wrap tip */}
        {hasAnyStems && (
          <div
            data-testid="bouquet-contact-shadow"
            aria-hidden="true"
            style={{
              zIndex: 2,
              background:
                'radial-gradient(ellipse at center, rgba(44, 38, 39, 0.20) 0%, rgba(112, 82, 44, 0.08) 48%, rgba(245, 240, 232, 0) 74%)',
              filter: 'blur(6px)',
            }}
            className="pointer-events-none absolute bottom-[2%] left-1/2 h-[18px] w-[32%] -translate-x-1/2 rounded-full"
          />
        )}

      {/* =====================================================================
          LAYER 1 (z-10): Back Watercolor Florist Paper Wrap WebP
          ===================================================================== */}
      {hasAnyStems && (
        <div
          data-testid="bouquet-wrap-back-layer"
          className="pointer-events-none absolute inset-0 z-10"
        >
          <AnimatePresence mode="sync">
            <motion.div
              key={wrapAssets.backSrc}
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.28, ease: 'easeOut' }}
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              <WrapPicture
                src={wrapAssets.backSrc}
                imgTestId="bouquet-wrap-back-img"
                onAssetSettled={handleAssetSettled}
                className="pointer-events-none block h-full w-full"
                imgClassName="pointer-events-none h-full w-full object-contain"
              />
            </motion.div>
          </AnimatePresence>
        </div>
      )}

      {/* =====================================================================
          LAYER 2 (z-20, isolated): Interactive Flowers, Fillers & Greenery
          Tucked cleanly inside the open paper pocket (top 10%..56%, left 16%..84%)
          with lower stems resting behind Layer 3 front wrap lip.
          ===================================================================== */}
      <div
        data-testid="bouquet-flowers-layer"
        className="pointer-events-none absolute inset-0 z-20 isolate"
      >
        {/* Greenery Sprigs (local z-index: 10–19) */}
        <AnimatePresence>
          {greeneryAsset &&
            greeneryPlacements.map((sprig) => (
              <motion.div
                key={`${greeneryAsset.id}-${sprig.key}`}
                data-testid={`greenery-sprig-${sprig.key}`}
                initial={
                  prefersReducedMotion
                    ? { opacity: 0.94 }
                    : { opacity: 0, scale: 0.78 }
                }
                animate={{
                  opacity: data.items.length === 0 ? 0.65 : 0.96,
                  left: `${sprig.leftPercent + sprig.xOffsetPercent}%`,
                  bottom: `${GREENERY_BOTTOM_PERCENT}%`,
                  y: `${sprig.yOffsetPercent}%`,
                  rotate: sprig.rotateDeg,
                  scale: sprig.scale,
                  x: '-50%',
                }}
                exit={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.78 }
                }
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 165, damping: 21 }
                }
                style={{
                  zIndex: sprig.zIndex,
                  height: `${GREENERY_HEIGHT_PERCENT}%`,
                  transformOrigin: '50% 85%',
                }}
                className="pointer-events-none absolute aspect-[2/3]"
              >
                <BotanicalImage
                  src={greeneryAsset.src}
                  alt={greeneryAsset.name}
                  kind="greenery"
                  itemId={greeneryAsset.id}
                  loading="eager"
                  onAssetSettled={handleAssetSettled}
                  draggable={false}
                  className={`h-full w-full object-contain object-bottom ${
                    sprig.flipX ? '-scale-x-100' : ''
                  }`}
                />
              </motion.div>
            ))}
        </AnimatePresence>

        {/* Fillers (20–29), Medium Blooms (30–39), Focal Blooms (40–49) */}
        <AnimatePresence>
          {data.items.map((stem, index) => {
            const placement = placementByUid.get(stem.uid);
            if (!placement) return null;

            const asset = resolveStemAsset(manifest, stem);
            const hasNote = Boolean(stem.memoryNote?.trim());
            const isSelected = selectedStemUid === stem.uid;
            const isOpened = openedNoteUids?.has(stem.uid) ?? false;

            const canTapStem =
              data.mode === 'memory' &&
              Boolean(onSelectStem) &&
              (interactiveMode === 'studio' || hasNote);

            const swayRange =
              interactiveMode === 'recipient' && !prefersReducedMotion ? 1.2 : 0;

            const stemHeight = ROLE_HEIGHT_PERCENT[placement.role];
            const stemBottom = ROLE_BOTTOM_PERCENT[placement.role];
            const targetLeft = placement.leftPercent + placement.xOffsetPercent;

            return (
              <motion.div
                key={stem.uid}
                data-testid={`bouquet-stem-${stem.itemId}-${stem.colorId}`}
                data-stem-uid={stem.uid}
                data-stem-kind={stem.kind}
                data-stem-role={placement.role}
                initial={
                  prefersReducedMotion
                    ? {
                        opacity: 1,
                        left: `${targetLeft}%`,
                        bottom: `${stemBottom}%`,
                        y: `${placement.yOffsetPercent}%`,
                        rotate: placement.rotateDeg,
                        scale: placement.scale,
                        x: '-50%',
                      }
                    : {
                        opacity: 0,
                        left: `${targetLeft}%`,
                        bottom: `${stemBottom}%`,
                        y: `${placement.yOffsetPercent + 6}%`,
                        rotate: placement.rotateDeg * 0.65,
                        scale: placement.scale * 0.74,
                        x: '-50%',
                      }
                }
                animate={{
                  opacity: 1,
                  left: `${targetLeft}%`,
                  bottom: `${stemBottom}%`,
                  y: `${placement.yOffsetPercent}%`,
                  rotate:
                    swayRange > 0
                      ? [
                          placement.rotateDeg - swayRange,
                          placement.rotateDeg + swayRange,
                          placement.rotateDeg - swayRange,
                        ]
                      : placement.rotateDeg,
                  scale: isSelected ? placement.scale * 1.07 : placement.scale,
                  x: '-50%',
                }}
                exit={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.72, y: '8%' }
                }
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : swayRange > 0
                      ? {
                          left: { type: 'spring', stiffness: 170, damping: 21 },
                          bottom: { type: 'spring', stiffness: 170, damping: 21 },
                          y: { type: 'spring', stiffness: 170, damping: 21 },
                          scale: { type: 'spring', stiffness: 230, damping: 20 },
                          opacity: { duration: 0.35, delay: Math.min(index * 0.05, 0.35) },
                          rotate: {
                            duration: 4.8 + (index % 4) * 0.65,
                            repeat: Infinity,
                            ease: 'easeInOut',
                          },
                        }
                      : {
                          type: 'spring',
                          stiffness: 185,
                          damping: 20,
                        }
                }
                style={{
                  zIndex: isSelected ? 49 : placement.zIndex,
                  height: `${stemHeight}%`,
                  transformOrigin: '50% 85%',
                }}
                className="pointer-events-none absolute aspect-[2/3]"
              >
                <BotanicalImage
                  src={asset.src}
                  alt={`${asset.colorLabel} ${asset.name}`}
                  kind={stem.kind}
                  itemId={stem.itemId}
                  hex={asset.hex}
                  loading="eager"
                  onAssetSettled={handleAssetSettled}
                  draggable={false}
                  className={`h-full w-full object-contain object-bottom transition-transform duration-200 ${
                    isSelected
                      ? 'drop-shadow-[0_0_12px_rgba(43,111,113,0.45)]'
                      : 'drop-shadow-[0_4px_8px_rgba(44,38,39,0.09)]'
                  }`}
                />

                {/* Interactive Bloom Head Hotspot for Memory Bouquet Mode */}
                {canTapStem && (
                  <button
                    type="button"
                    data-testid={`memory-bloom-btn-${stem.uid}`}
                    onClick={() => onSelectStem?.(stem)}
                    aria-label={
                      interactiveMode === 'studio'
                        ? `Attach or edit memory note on ${asset.colorLabel} ${asset.name}`
                        : `Open hidden memory note on ${asset.colorLabel} ${asset.name}`
                    }
                    className="pointer-events-auto absolute left-1/2 top-[8%] flex h-[44%] w-[62%] -translate-x-1/2 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-teal"
                  >
                    {(hasNote || isSelected) && (
                      <motion.span
                        animate={
                          prefersReducedMotion || isOpened
                            ? { scale: 1, opacity: 0.95 }
                            : { scale: [0.92, 1.18, 0.92], opacity: [0.85, 1, 0.85] }
                        }
                        transition={
                          prefersReducedMotion
                            ? { duration: 0 }
                            : { duration: 2.1, repeat: Infinity, ease: 'easeInOut' }
                        }
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-full border shadow-sm ${
                          isSelected
                            ? 'border-ivory bg-teal text-ivory'
                            : isOpened
                              ? 'border-gold/80 bg-ivory/95 text-gold-deep'
                              : 'border-ivory bg-rose-deep text-ivory'
                        }`}
                      >
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                      </motion.span>
                    )}
                  </button>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* =====================================================================
          LAYER 3 (z-30): Front Watercolor Paper Cone + Silk Bow WebP
          ===================================================================== */}
      {hasAnyStems && (
        <div
          data-testid="bouquet-wrap-front-layer"
          className="pointer-events-none absolute inset-0 z-30"
        >
          <AnimatePresence mode="sync">
            <motion.div
              key={wrapAssets.frontSrc}
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.28, ease: 'easeOut' }}
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              <WrapPicture
                src={wrapAssets.frontSrc}
                imgTestId="bouquet-wrap-front-img"
                onAssetSettled={handleAssetSettled}
                className="pointer-events-none block h-full w-full"
                imgClassName="pointer-events-none h-full w-full object-contain"
              />
            </motion.div>
          </AnimatePresence>
        </div>
      )}
      </div>

      {/* Soft Inviting Empty State when user clears all blooms & greenery */}
      {isEmpty && (
        <div
          data-testid="bouquet-empty-state"
          className={
            compact
              ? 'absolute inset-0 z-40 flex items-center justify-center p-4'
              : 'relative z-40 flex w-full items-center justify-center px-4 py-3'
          }
        >
          <div className="flex max-w-xs flex-col items-center rounded-3xl border border-dashed border-hairline/95 bg-ivory/90 px-6 py-8 text-center shadow-xs">
            <svg
              viewBox="0 0 88 88"
              fill="none"
              aria-hidden="true"
              className="h-16 w-16 opacity-75"
            >
              <path
                d="M44 74V34M44 58L28 42M44 54L60 38"
                stroke="#2E6F68"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
              <circle cx="44" cy="27" r="10" stroke="#E68FA3" strokeWidth="1.6" strokeDasharray="3 3" />
              <circle cx="25" cy="39" r="7.5" stroke="#C99B53" strokeWidth="1.4" strokeDasharray="3 3" />
              <circle cx="63" cy="35" r="7.5" stroke="#E68FA3" strokeWidth="1.4" strokeDasharray="3 3" />
            </svg>
            <p className="mt-3 font-hand text-2xl font-medium text-rose-deep">
              Your florist bench is ready
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
              Pick your first bloom below to start arranging
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
