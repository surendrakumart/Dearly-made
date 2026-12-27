import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertCircle, ArrowLeft, Check, Crown, Trash2, X } from 'lucide-react';
import {
  PREMIUM_PASS_TAGLINE,
  PRICING_TIERS,
  getTierById,
  getTierOverflowCount,
  type PricingTierId,
} from '../../utils/giftPricing';
import {
  STUDIO_PICKER_ITEMS,
  isContentCanvasTab,
  sortSelectedItems,
  type SelectableStudioItemId,
} from '../../utils/studioPicker';

interface PlanChangeModalProps {
  open: boolean;
  currentTier: PricingTierId;
  selectedItems: SelectableStudioItemId[];
  onConfirm: (nextTier: PricingTierId, nextItems: SelectableStudioItemId[]) => void;
  onClose: () => void;
}

export function PlanChangeModal({
  open,
  currentTier,
  selectedItems,
  onConfirm,
  onClose,
}: PlanChangeModalProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [pendingTier, setPendingTier] = useState<PricingTierId | null>(null);
  const [itemsToRemove, setItemsToRemove] = useState<SelectableStudioItemId[]>([]);

  const selectedContentItems = sortSelectedItems(selectedItems).filter((id) =>
    isContentCanvasTab(id)
  );

  useEffect(() => {
    if (!open) {
      setPendingTier(null);
      setItemsToRemove([]);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const targetTierMeta = pendingTier ? getTierById(pendingTier) : null;
  const requiredRemovalCount = pendingTier
    ? getTierOverflowCount(pendingTier, selectedContentItems.length)
    : 0;
  const remainingAfterRemoval = selectedContentItems.length - itemsToRemove.length;
  const stillToRemove = targetTierMeta?.maxItems !== null && targetTierMeta
    ? Math.max(0, remainingAfterRemoval - targetTierMeta.maxItems)
    : 0;

  const handleSelectPlan = (tierId: PricingTierId) => {
    if (tierId === currentTier) {
      onClose();
      return;
    }
    const overflow = getTierOverflowCount(tierId, selectedContentItems.length);
    if (overflow === 0) {
      onConfirm(tierId, selectedItems);
      return;
    }
    setPendingTier(tierId);
    setItemsToRemove([]);
  };

  const toggleRemoveItem = (id: SelectableStudioItemId) => {
    setItemsToRemove((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleConfirmDowngrade = () => {
    if (!pendingTier || !targetTierMeta || stillToRemove > 0) return;
    const removeSet = new Set(itemsToRemove);
    const nextItems = selectedItems.filter((id) => !removeSet.has(id));
    onConfirm(pendingTier, sortSelectedItems(nextItems));
  };

  return createPortal(
    <AnimatePresence>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="plan-change-modal-heading"
        data-testid="plan-change-modal"
        className="fixed inset-0 z-[90] flex items-center justify-center p-4 sm:p-6"
      >
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.16 }}
          onClick={onClose}
          className="fixed inset-0 bg-[#19271E]/50 backdrop-blur-[2px]"
          aria-hidden="true"
        />

        <motion.div
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 6 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="card-paper relative z-10 max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#D8C39E] bg-[#FAF7F0] p-5 shadow-2xl sm:p-7"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-hand text-xl font-medium text-rose-deep">
                {pendingTier ? 'Trim keepsake items' : 'Switch your plan'}
              </p>
              <h2
                id="plan-change-modal-heading"
                className="mt-0.5 font-serif text-2xl font-semibold text-ink sm:text-3xl"
              >
                {pendingTier && targetTierMeta
                  ? `Switch to ${targetTierMeta.priceLabel} plan`
                  : 'Change plan'}
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close change plan modal"
              data-testid="plan-change-close-btn"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-hairline bg-ivory text-ink-muted transition-colors hover:border-gold/80 hover:text-ink"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {!pendingTier ? (
            <>
              <p className="mt-2 text-sm text-ink-muted">
                You currently have{' '}
                <strong className="font-semibold text-ink">
                  {selectedContentItems.length}{' '}
                  {selectedContentItems.length === 1 ? 'gift item' : 'gift items'}
                </strong>{' '}
                selected. If you pick a smaller plan, we&rsquo;ll let you choose which items to remove.
              </p>

              <div className="mt-5 space-y-2.5">
                {PRICING_TIERS.map((tier) => {
                  const isCurrent = tier.id === currentTier;
                  const overflow = getTierOverflowCount(
                    tier.id,
                    selectedContentItems.length
                  );
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      data-testid={`plan-option-${tier.id}`}
                      onClick={() => handleSelectPlan(tier.id)}
                      className={`flex w-full items-center justify-between gap-3 rounded-2xl border-2 p-4 text-left transition-all ${
                        isCurrent
                          ? 'border-teal bg-teal-soft/45'
                          : 'border-hairline bg-ivory hover:border-gold/80'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-serif text-2xl font-semibold text-ink tabular-nums">
                            {tier.priceLabel}
                          </span>
                          <span className="rounded-full bg-teal-soft/75 px-2.5 py-0.5 text-xs font-semibold text-teal-dark">
                            {tier.itemRangeLabel}
                          </span>
                          {isCurrent && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-teal px-2.5 py-0.5 text-[11px] font-semibold text-ivory">
                              <Check className="h-3 w-3" strokeWidth={2.5} aria-hidden="true" />
                              Current
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-ink-muted">
                          {overflow > 0
                            ? `Remove ${overflow} ${overflow === 1 ? 'item' : 'items'} to switch to this plan.`
                            : tier.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-xs font-medium text-ink-muted">
                <Crown className="h-3.5 w-3.5 shrink-0 text-gold-deep" aria-hidden="true" />
                <span>{PREMIUM_PASS_TAGLINE}</span>
              </p>
            </>
          ) : targetTierMeta ? (
            <div data-testid="plan-downgrade-step" className="mt-3">
              <div className="flex items-start gap-2.5 rounded-2xl border border-gold/80 bg-gold-soft/50 px-3.5 py-3 text-sm text-ink">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-gold-deep" aria-hidden="true" />
                <span>
                  The <strong className="font-semibold">{targetTierMeta.priceLabel}</strong> plan includes up to{' '}
                  <strong className="font-semibold">{targetTierMeta.maxItems}</strong> gifts.
                  {stillToRemove > 0
                    ? ` Choose ${stillToRemove} more ${stillToRemove === 1 ? 'gift' : 'gifts'} to remove.`
                    : ` Ready to switch! (${remainingAfterRemoval}/${targetTierMeta.maxItems} kept).`}
                </span>
              </div>

              <div className="mt-4 space-y-2">
                {selectedContentItems.map((id) => {
                  const meta = STUDIO_PICKER_ITEMS.find((item) => item.id === id);
                  const markedForRemoval = itemsToRemove.includes(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={markedForRemoval}
                      data-testid={`downgrade-item-${id}`}
                      onClick={() => toggleRemoveItem(id)}
                      className={`flex w-full items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3 text-left transition-colors ${
                        markedForRemoval
                          ? 'border-rose-deep/70 bg-rose-soft/55 text-crimson-deep'
                          : 'border-hairline bg-ivory text-ink hover:border-gold/80'
                      }`}
                    >
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-semibold ${
                            markedForRemoval ? 'line-through' : ''
                          }`}
                        >
                          {meta?.title ?? id}
                        </p>
                        <p className="truncate text-xs opacity-80">
                          {markedForRemoval ? 'Will be removed' : 'Keep in gift'}
                        </p>
                      </div>
                      <span
                        className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${
                          markedForRemoval
                            ? 'border-rose-deep bg-rose-deep text-ivory'
                            : 'border-hairline bg-parchment/60 text-ink-subtle'
                        }`}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-hairline/75 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setPendingTier(null);
                    setItemsToRemove([]);
                  }}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-hairline bg-ivory px-4 py-2 text-xs font-semibold text-ink hover:bg-parchment"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  disabled={stillToRemove > 0}
                  data-testid="plan-downgrade-confirm-btn"
                  onClick={handleConfirmDowngrade}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-teal px-5 py-2 text-xs font-semibold text-ivory shadow-xs transition-colors hover:bg-teal-dark disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <span>
                    {stillToRemove > 0
                      ? `Remove ${requiredRemovalCount - itemsToRemove.length} more`
                      : `Switch to ${targetTierMeta.priceLabel}`}
                  </span>
                </button>
              </div>
            </div>
          ) : null}
        </motion.div>
      </div>
    </AnimatePresence>,
    document.body
  );
}
