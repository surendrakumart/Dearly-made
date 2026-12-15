import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Sparkles, X } from 'lucide-react';
import {
  getArrangementMeta,
  getTotalVisualStemCount,
  resolveStemAsset,
  type BouquetChapterData,
  type BouquetStemItem,
} from '../../utils/bouquet';
import { useFlowersManifest } from '../../hooks/useFlowersManifest';
import { scheduleBouquetAssetPreload } from '../../utils/preloadAssets';
import { BouquetStage } from './BouquetStage';
import { BotanicalImage } from './BotanicalWatercolorSvg';
import { PhotoPetalBouquetView } from './PhotoPetalBouquetView';

interface RecipientBouquetChapterProps {
  data: BouquetChapterData;
  chapterIndex: number;
  compact?: boolean;
}

export function RecipientBouquetChapter({
  data,
  chapterIndex,
  compact = false,
}: RecipientBouquetChapterProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const { manifest } = useFlowersManifest(data.bouquetStyle !== 'photo_petal');

  useEffect(() => {
    if (data.bouquetStyle === 'photo_petal') return;
    return scheduleBouquetAssetPreload();
  }, [data.bouquetStyle]);

  const [openedUids, setOpenedUids] = useState<Set<string>>(() => new Set());
  const [activeNoteStem, setActiveNoteStem] = useState<BouquetStemItem | null>(null);

  const notedStems = data.items.filter((item) => Boolean(item.memoryNote?.trim()));
  const isMemoryWithNotes = data.mode === 'memory' && notedStems.length > 0;
  const openedCount = notedStems.filter((item) => openedUids.has(item.uid)).length;

  const arrangementMeta = getArrangementMeta(data.arrangement);
  const hasCardNote = Boolean(
    data.cardNote &&
      (data.cardNote.to.trim() ||
        data.cardNote.message.trim() ||
        data.cardNote.from.trim())
  );

  const handleSelectBloom = (stem: BouquetStemItem) => {
    if (!stem.memoryNote?.trim()) return;
    setOpenedUids((prev) => {
      if (prev.has(stem.uid)) return prev;
      const next = new Set(prev);
      next.add(stem.uid);
      return next;
    });
    setActiveNoteStem((prev) => (prev?.uid === stem.uid ? null : stem));
  };

  const activeNoteAsset = activeNoteStem
    ? resolveStemAsset(manifest, activeNoteStem)
    : null;

  return (
    <motion.section
      data-testid="recipient-bouquet-chapter"
      data-bouquet-mode={data.mode}
      initial={
        prefersReducedMotion
          ? { opacity: 1 }
          : { opacity: 0, scale: 0.96, y: 16 }
      }
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{
        duration: prefersReducedMotion ? 0 : 0.55,
        ease: [0.16, 1, 0.3, 1],
      }}
      className={`card-paper relative overflow-hidden rounded-[2rem] border border-hairline ${
        compact ? 'px-3 py-3 sm:px-5 sm:py-4' : 'px-3 py-6 sm:px-8 sm:py-9'
      }`}
    >
      {/* Subtle chapter eyebrow */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 sm:px-0">
        <div>
          <p className={`font-hand text-rose-deep ${compact ? 'text-lg' : 'text-xl'}`}>
            Chapter 0{chapterIndex + 1} &middot;{' '}
            {data.bouquetStyle === 'photo_petal'
              ? 'Photo-Petal Bouquet'
              : data.mode === 'memory'
                ? 'Memory Bouquet'
                : 'Fresh Bouquet'}
          </p>
          <p className="text-xs text-ink-subtle">
            {data.bouquetStyle === 'photo_petal' ? (
              <>
                Hand-arranged ceramic vase &middot;{' '}
                {(data.photoPetals?.length ?? 0) > 0
                  ? `${data.photoPetals?.length} photo blooms`
                  : 'Botanical keepsake'}
              </>
            ) : (
              <>
                {arrangementMeta.label}
                {getTotalVisualStemCount(data) > 0 && (
                  <>
                    {' '}
                    &middot; {getTotalVisualStemCount(data)}{' '}
                    {getTotalVisualStemCount(data) === 1 ? 'stem' : 'stems'}
                  </>
                )}
              </>
            )}
          </p>
        </div>

        {/* Memory Bouquet Discovery Counter */}
        {data.bouquetStyle !== 'photo_petal' && isMemoryWithNotes && (
          <div
            data-testid="recipient-blooms-counter"
            className="inline-flex items-center gap-1.5 rounded-full border border-rose/45 bg-rose-soft/45 px-3 py-1 text-xs font-semibold text-ink tabular-nums"
          >
            <Sparkles className="h-3.5 w-3.5 text-rose-deep" aria-hidden="true" />
            <span>
              {openedCount} of {notedStems.length} blooms opened
            </span>
          </div>
        )}
      </div>

      {/* Gentle prompt for Memory Bouquet */}
      {data.bouquetStyle !== 'photo_petal' && isMemoryWithNotes && (
        <p className={`${compact ? 'mt-1 text-[11px]' : 'mt-2 text-xs'} text-ink-muted`}>
          Tap the sparkling blooms to reveal the hidden messages tucked inside.
        </p>
      )}

      {/* Bouquet Visual Stage */}
      <div className={`relative ${compact ? 'mt-1' : 'mt-2'}`}>
        {data.bouquetStyle === 'photo_petal' ? (
          <PhotoPetalBouquetView
            photos={data.photoPetals ?? []}
            vaseLabel={data.vaseLabel}
            compact={compact}
          />
        ) : (
          <BouquetStage
            data={data}
            manifest={manifest}
            interactiveMode="recipient"
            selectedStemUid={activeNoteStem?.uid ?? null}
            openedNoteUids={openedUids}
            onSelectStem={handleSelectBloom}
            compact={compact}
          />
        )}

        {/* Delicate Vintage Note Popover when a Memory Bloom is tapped */}
        <AnimatePresence>
          {activeNoteStem && activeNoteAsset && activeNoteStem.memoryNote?.trim() && (
            <motion.div
              key={activeNoteStem.uid}
              role="dialog"
              aria-label={`Memory note on ${activeNoteAsset.colorLabel} ${activeNoteAsset.name}`}
              data-testid="recipient-bloom-note-popover"
              initial={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { opacity: 0, y: 10, scale: 0.96 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: 8, scale: 0.96 }
              }
              transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
              className="relative z-[70] mx-auto -mt-4 max-w-md rounded-2xl border border-gold/65 bg-ivory/98 p-4 shadow-lg"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-11 w-9 shrink-0 items-center justify-center rounded-xl bg-parchment/80 p-1">
                    <BotanicalImage
                      src={activeNoteAsset.src}
                      alt={`${activeNoteAsset.colorLabel} ${activeNoteAsset.name}`}
                      kind={activeNoteStem.kind}
                      itemId={activeNoteStem.itemId}
                      hex={activeNoteAsset.hex}
                      className="h-full w-full object-contain"
                    />
                  </span>
                  <div>
                    <p className="font-serif text-base font-semibold leading-tight text-ink">
                      {activeNoteAsset.colorLabel} {activeNoteAsset.name}
                    </p>
                    <p className="text-[11px] font-medium text-rose-deep">
                      Tucked-in memory
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveNoteStem(null)}
                  aria-label="Close bloom memory note"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-parchment hover:text-ink"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <p
                data-testid="recipient-bloom-note-text"
                className="mt-3 rounded-xl border border-hairline/70 bg-parchment/55 px-3.5 py-3 font-hand text-xl leading-snug text-ink"
              >
                &ldquo;{activeNoteStem.memoryNote}&rdquo;
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Optional Miniature Vintage Florist Gift Tag */}
      {hasCardNote && data.cardNote && (
        <div
          data-testid="recipient-bouquet-card-note"
          className={`mx-auto rounded-2xl border border-gold/55 bg-parchment/75 text-center shadow-xs ${
            compact ? 'mt-2 max-w-xs px-3.5 py-2' : 'mt-5 max-w-sm px-5 py-4'
          }`}
        >
          {!compact && (
            <span
              aria-hidden="true"
              className="mx-auto mb-2 block h-2.5 w-2.5 rounded-full bg-rose/80 ring-4 ring-ivory"
            />
          )}
          {data.cardNote.to.trim() && (
            <p className="font-serif text-xs font-semibold text-ink-muted sm:text-sm">
              {data.cardNote.to}
            </p>
          )}
          {data.cardNote.message.trim() && (
            <p
              className={`font-hand leading-snug text-ink ${
                compact ? 'mt-0.5 line-clamp-2 text-lg sm:text-xl' : 'mt-1 text-2xl'
              }`}
            >
              {data.cardNote.message}
            </p>
          )}
          {data.cardNote.from.trim() && (
            <p
              className={`font-serif text-xs font-medium italic text-ink-subtle ${
                compact ? 'mt-0.5' : 'mt-1.5'
              }`}
            >
              {data.cardNote.from}
            </p>
          )}
        </div>
      )}
    </motion.section>
  );
}
