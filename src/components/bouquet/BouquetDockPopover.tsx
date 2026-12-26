import { useState } from 'react';
import { Minus, Plus, RotateCcw, Sparkles, X } from 'lucide-react';
import {
  BOUQUET_WRAP_STYLES,
  addBouquetStem,
  clearBouquetStems,
  countStemsForItem,
  removeLastBouquetStem,
  resolveStemAsset,
  updateStemColor,
  updateStemMemoryNote,
  type BotanicalCatalogItem,
  type BouquetChapterData,
  type FlowersManifest,
} from '../../utils/bouquet';
import { BotanicalImage } from './BotanicalWatercolorSvg';

type BouquetSubTab = 'flowers' | 'fillers' | 'finish' | 'notes';

interface BouquetDockPopoverProps {
  data: BouquetChapterData;
  manifest: FlowersManifest | null;
  loading: boolean;
  selectedStemUid: string | null;
  onSelectStemUid: (uid: string | null) => void;
  onUpdateBouquet: (updater: (prev: BouquetChapterData) => BouquetChapterData) => void;
  onStemAdded: () => void;
  onClose?: () => void;
  inline?: boolean;
}

export function BouquetDockPopover({
  data,
  manifest,
  loading,
  selectedStemUid,
  onSelectStemUid,
  onUpdateBouquet,
  onStemAdded,
  onClose,
  inline = false,
}: BouquetDockPopoverProps) {
  const [subTab, setSubTab] = useState<BouquetSubTab>('flowers');
  const [activeColors, setActiveColors] = useState<Record<string, string>>({});

  const effectiveTab: BouquetSubTab =
    subTab === 'notes' && data.mode !== 'memory' ? 'flowers' : subTab;

  const getActiveColorId = (item: BotanicalCatalogItem): string => {
    return activeColors[item.id] ?? item.colors[0]?.id ?? '';
  };

  const handleSelectColorDot = (
    kind: 'flower' | 'filler',
    item: BotanicalCatalogItem,
    colorId: string
  ) => {
    setActiveColors((prev) => ({ ...prev, [item.id]: colorId }));

    // If a stem of this exact flower is currently selected on the canvas, update its color too
    if (selectedStemUid) {
      const selected = data.items.find((s) => s.uid === selectedStemUid);
      if (selected && selected.kind === kind && selected.itemId === item.id) {
        onUpdateBouquet((prev) => updateStemColor(prev, selectedStemUid, colorId));
      }
    }
  };

  const handleAdd = (kind: 'flower' | 'filler', item: BotanicalCatalogItem) => {
    const colorId = getActiveColorId(item);
    onUpdateBouquet((prev) => addBouquetStem(prev, kind, item.id, colorId));
    onStemAdded();
  };

  const handleRemove = (kind: 'flower' | 'filler', item: BotanicalCatalogItem) => {
    const colorId = getActiveColorId(item);
    onUpdateBouquet((prev) =>
      removeLastBouquetStem(prev, kind, item.id, colorId)
    );
  };

  const renderBotanicalGrid = (
    kind: 'flower' | 'filler',
    items: BotanicalCatalogItem[]
  ) => {
    if (loading && items.length === 0) {
      return (
        <p className="py-6 text-center text-xs text-ink-muted">
          Loading botanical catalog...
        </p>
      );
    }

    return (
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {items.map((item) => {
          const activeColorId = getActiveColorId(item);
          const activeColor =
            item.colors.find((c) => c.id === activeColorId) ?? item.colors[0];
          const count = countStemsForItem(data.items, kind, item.id);

          return (
            <div
              key={item.id}
              data-testid={`picker-botanical-${item.id}`}
              className={`flex flex-col items-center justify-between rounded-2xl border p-2.5 text-center transition-colors ${
                count > 0
                  ? 'border-teal/55 bg-teal-soft/35'
                  : 'border-hairline bg-parchment/45'
              }`}
            >
              {/* Watercolor PNG Thumbnail */}
              <div className="flex h-16 w-full items-center justify-center">
                {activeColor && (
                  <BotanicalImage
                    src={activeColor.src}
                    alt={`${activeColor.label} ${item.name}`}
                    kind={kind}
                    itemId={item.id}
                    hex={activeColor.hex}
                    className="h-16 w-12 object-contain"
                  />
                )}
              </div>

              <p className="mt-1 font-serif text-sm font-semibold leading-tight text-ink">
                {item.name}
              </p>
              <p className="mt-0.5 line-clamp-1 text-xs text-ink-subtle">
                {item.meaning}
              </p>

              {/* Clickable Color Dots Beneath Each Flower */}
              <div
                className="mt-2 flex flex-wrap items-center justify-center gap-1.5"
                role="group"
                aria-label={`${item.name} colors`}
              >
                {item.colors.map((color) => {
                  const isCurrent = color.id === activeColor?.id;
                  return (
                    <button
                      key={color.id}
                      type="button"
                      aria-pressed={isCurrent}
                      aria-label={`${item.name} — ${color.label}`}
                      title={color.label}
                      onClick={() => handleSelectColorDot(kind, item, color.id)}
                      className={`flex h-5 w-5 items-center justify-center rounded-full border transition-transform ${
                        isCurrent
                          ? 'scale-115 border-ink ring-2 ring-teal/45'
                          : 'border-ink/20 hover:scale-105'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full"
                        style={{ backgroundColor: color.hex }}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>

              {/* - / count / + Quantity Controls */}
              <div className="mt-2.5 flex w-full items-center justify-between gap-1 rounded-full border border-hairline bg-ivory px-1 py-0.5">
                <button
                  type="button"
                  disabled={count === 0}
                  aria-label={`Remove one ${item.name}`}
                  onClick={() => handleRemove(kind, item)}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full text-ink transition-colors hover:bg-parchment disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <span
                  data-testid={`botanical-count-${item.id}`}
                  className="min-w-[18px] text-center text-xs font-semibold text-ink tabular-nums"
                >
                  {count}
                </span>
                <button
                  type="button"
                  aria-label={`Add one ${activeColor?.label ?? ''} ${item.name}`}
                  onClick={() => handleAdd(kind, item)}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-teal text-ivory transition-colors hover:bg-teal-dark"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-3.5">
      {/* Header + Sub-tabs */}
      <div className="flex items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Bouquet studio sections"
          className="flex flex-wrap items-center gap-1"
        >
          {(
            [
              { id: 'flowers', label: 'Flowers' },
              { id: 'fillers', label: 'Fillers' },
              { id: 'finish', label: 'Wrap & Tag' },
              ...(data.mode === 'memory'
                ? [{ id: 'notes' as const, label: 'Memory Notes' }]
                : []),
            ] as { id: BouquetSubTab; label: string }[]
          ).map((tab) => {
            const active = effectiveTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSubTab(tab.id)}
                className={`min-h-[34px] rounded-full px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-teal text-ivory'
                    : 'bg-parchment/70 text-ink-muted hover:text-ink'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {(data.items.length > 0 || data.greeneryId !== 'none') && (
            <button
              type="button"
              onClick={() => {
                onSelectStemUid(null);
                onUpdateBouquet((prev) => clearBouquetStems(prev));
              }}
              aria-label="Clear all stems"
              title="Clear all stems"
              className="inline-flex h-9 items-center gap-1 rounded-full px-3 text-xs font-semibold text-ink-muted hover:bg-parchment hover:text-crimson"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          )}
          {!inline && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Bouquet picker"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-parchment hover:text-ink"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Sub-tab 1: Flowers */}
      {effectiveTab === 'flowers' &&
        renderBotanicalGrid('flower', manifest?.flowers ?? [])}

      {/* Sub-tab 2: Fillers */}
      {effectiveTab === 'fillers' &&
        renderBotanicalGrid('filler', manifest?.fillers ?? [])}

      {/* Sub-tab 3: Finish (Paper Wrap + Ribbon) + Optional Short Bouquet Card Note */}
      {effectiveTab === 'finish' && (
        <div className="space-y-4">
          <div>
            <p className="mb-2 text-[11px] font-semibold text-ink-subtle">
              Florist Paper Wrap Cone
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {BOUQUET_WRAP_STYLES.map((wrap) => {
                const active =
                  data.wrapEnabled !== false &&
                  (data.wrapStyle ?? 'warm_kraft') === wrap.id;
                return (
                  <button
                    key={wrap.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      onUpdateBouquet((prev) => ({
                        ...prev,
                        wrapEnabled: true,
                        wrapStyle: wrap.id,
                      }))
                    }
                    className={`flex items-center gap-2 rounded-2xl border-2 px-2.5 py-2 text-left transition-colors ${
                      active
                        ? 'border-teal bg-teal-soft/45'
                        : 'border-hairline bg-parchment/40 hover:border-gold/80'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="h-6 w-6 shrink-0 rounded-full border border-black/15"
                      style={{
                        background: `linear-gradient(135deg, ${wrap.paperLight}, ${wrap.paperDark})`,
                      }}
                    />
                    <span className="text-xs font-semibold leading-tight text-ink">
                      {wrap.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Short Florist Card Note */}
          <div className="border-t border-hairline/75 pt-3">
            <p className="mb-2 text-[11px] font-semibold text-ink-subtle">
              Optional Florist Gift Tag
            </p>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                aria-label="Bouquet tag To"
                value={data.cardNote?.to ?? ''}
                onChange={(e) =>
                  onUpdateBouquet((prev) => ({
                    ...prev,
                    cardNote: {
                      to: e.target.value,
                      message: prev.cardNote?.message ?? '',
                      from: prev.cardNote?.from ?? '',
                    },
                  }))
                }
                placeholder="To: Clara"
                className="min-h-[38px] rounded-xl border border-hairline bg-parchment/45 px-3 py-1.5 text-xs text-ink focus:border-teal focus:bg-ivory focus:outline-none"
              />
              <input
                type="text"
                aria-label="Bouquet tag From"
                value={data.cardNote?.from ?? ''}
                onChange={(e) =>
                  onUpdateBouquet((prev) => ({
                    ...prev,
                    cardNote: {
                      to: prev.cardNote?.to ?? '',
                      message: prev.cardNote?.message ?? '',
                      from: e.target.value,
                    },
                  }))
                }
                placeholder="From: Theo"
                className="min-h-[38px] rounded-xl border border-hairline bg-parchment/45 px-3 py-1.5 text-xs text-ink focus:border-teal focus:bg-ivory focus:outline-none"
              />
            </div>
            <input
              type="text"
              aria-label="Bouquet tag short note"
              value={data.cardNote?.message ?? ''}
              onChange={(e) =>
                onUpdateBouquet((prev) => ({
                  ...prev,
                  cardNote: {
                    to: prev.cardNote?.to ?? '',
                    message: e.target.value,
                    from: prev.cardNote?.from ?? '',
                  },
                }))
              }
              placeholder="Short bouquet card message (e.g., Picked just for you ♥)"
              className="mt-2 min-h-[38px] w-full rounded-xl border border-hairline bg-parchment/45 px-3 py-1.5 text-xs text-ink focus:border-teal focus:bg-ivory focus:outline-none"
            />
          </div>
        </div>
      )}

      {/* Sub-tab 4: Memory Notes (visible only in Memory Bouquet mode) */}
      {effectiveTab === 'notes' && data.mode === 'memory' && (
        <div className="space-y-2.5">
          {data.items.length === 0 ? (
            <p className="py-5 text-center text-xs text-ink-muted">
              Add blooms in the Flowers or Fillers tab first, then tuck a hidden note into each one.
            </p>
          ) : (
            <div className="space-y-2">
              {data.items.map((stem, idx) => {
                const asset = resolveStemAsset(manifest, stem);
                const isSelected = selectedStemUid === stem.uid;
                return (
                  <div
                    key={stem.uid}
                    onClick={() => onSelectStemUid(stem.uid)}
                    className={`flex items-center gap-2.5 rounded-2xl border p-2 transition-colors ${
                      isSelected
                        ? 'border-teal bg-teal-soft/40'
                        : 'border-hairline bg-parchment/45'
                    }`}
                  >
                    <img
                      src={asset.src}
                      alt=""
                      aria-hidden="true"
                      width={28}
                      height={40}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="h-10 w-7 shrink-0 object-contain"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-xs font-semibold text-ink">
                          {idx + 1}. {asset.colorLabel} {asset.name}
                        </span>
                        {stem.memoryNote?.trim() && (
                          <Sparkles
                            className="h-3 w-3 shrink-0 text-rose-deep"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      <input
                        type="text"
                        aria-label={`Memory note for bloom ${idx + 1}: ${asset.colorLabel} ${asset.name}`}
                        value={stem.memoryNote ?? ''}
                        onChange={(e) =>
                          onUpdateBouquet((prev) =>
                            updateStemMemoryNote(prev, stem.uid, e.target.value)
                          )
                        }
                        placeholder="Write a hidden note for this bloom..."
                        className="mt-1 min-h-[34px] w-full rounded-lg border border-hairline bg-ivory px-2.5 py-1 text-xs text-ink focus:border-teal focus:outline-none"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
