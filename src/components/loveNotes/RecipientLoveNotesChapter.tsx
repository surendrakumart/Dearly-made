import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Heart, Sparkles } from 'lucide-react';
import {
  LOVE_NOTE_ACCENT_STYLES,
  formatNotesDiscoveredText,
  getLoveNoteTiltDeg,
  normalizeLoveNotesData,
  type LoveNoteItem,
  type LoveNotesChapterData,
  type LoveNotesStyleId,
} from '../../utils/interactiveSurprises';

interface RecipientLoveNotesChapterProps {
  data: LoveNotesChapterData;
  chapterIndex?: number;
  previewMode?: boolean;
  compact?: boolean;
}

export function LoveNoteFlipCard({
  note,
  index,
  styleVariant,
  isFlipped,
  onToggleFlip,
  prefersReducedMotion,
  cardHeightClass = 'h-[168px] sm:h-[176px]',
}: {
  note: LoveNoteItem;
  index: number;
  styleVariant: LoveNotesStyleId;
  isFlipped: boolean;
  onToggleFlip: () => void;
  prefersReducedMotion: boolean;
  cardHeightClass?: string;
}) {
  const accent = LOVE_NOTE_ACCENT_STYLES[note.accentColor];
  const tiltDeg = getLoveNoteTiltDeg(index);

  const frontSurfaceClass =
    styleVariant === 'postage_stamps'
      ? 'border-2 border-dashed bg-[#FFFDF8] p-2.5 shadow-[0_8px_18px_rgba(44,38,39,0.08)]'
      : styleVariant === 'polaroid_mini'
        ? 'border bg-[#FFFDF8] p-2.5 pb-4 shadow-[0_10px_20px_rgba(44,38,39,0.09)]'
        : 'border bg-[#FBF6EB] p-3 shadow-[0_10px_22px_rgba(44,38,39,0.08)]';

  return (
    <div
      style={{
        perspective: 950,
        transform: `rotate(${tiltDeg}deg)`,
      }}
      className={`${cardHeightClass} w-full`}
    >
      <motion.button
        type="button"
        data-testid={`love-note-card-${index}`}
        aria-pressed={isFlipped}
        aria-label={`${note.frontLabel}. ${isFlipped ? `Message: ${note.message}. Tap to flip back.` : 'Tap to flip and read note.'}`}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          onToggleFlip();
        }}
        animate={
          prefersReducedMotion
            ? { rotateY: 0 }
            : { rotateY: isFlipped ? 180 : 0 }
        }
        whileHover={prefersReducedMotion ? undefined : { y: -3 }}
        transition={{
          type: 'spring',
          stiffness: 225,
          damping: 23,
        }}
        style={{ transformStyle: 'preserve-3d' }}
        className="relative h-full w-full cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-teal rounded-2xl"
      >
        {/* FRONT FACE */}
        <div
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'rotateY(0deg)',
            borderColor: accent.borderHex,
          }}
          className={`absolute inset-0 flex flex-col justify-between rounded-2xl transition-opacity ${frontSurfaceClass} ${
            prefersReducedMotion && isFlipped ? 'pointer-events-none opacity-0' : 'opacity-100'
          }`}
        >
          {styleVariant === 'wax_cards' && (
            <>
              <div className="flex items-center justify-between">
                <span
                  className="text-[10px] font-semibold tracking-wider uppercase text-ink-subtle"
                >
                  Note {String(index + 1).padStart(2, '0')}
                </span>
                {/* Tiny sculpted wax seal */}
                <span
                  aria-hidden="true"
                  className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[10px] text-[#FCEAD0] shadow-xs"
                  style={{
                    backgroundColor: accent.sealBg,
                    boxShadow:
                      'inset 0 1px 2px rgba(255,255,255,0.28), 0 2px 5px rgba(44,38,39,0.18)',
                  }}
                >
                  ♥
                </span>
              </div>

              <div className="my-auto text-center px-1">
                <p className="line-clamp-2 font-serif text-lg font-semibold leading-snug text-ink sm:text-xl">
                  {note.frontLabel}
                </p>
              </div>

              <p className="text-center text-[10px] font-medium text-ink-subtle">
                Tap to unseal
              </p>
            </>
          )}

          {styleVariant === 'postage_stamps' && (
            <div
              className="flex h-full flex-col justify-between rounded-lg border p-2"
              style={{
                borderColor: accent.borderHex,
                backgroundColor: accent.tintBg,
              }}
            >
              <div className="flex items-center justify-between text-[9px] font-semibold uppercase tracking-widest text-ink-subtle">
                <span>Postage</span>
                <span
                  aria-hidden="true"
                  className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-dashed text-[10px]"
                  style={{ borderColor: accent.dotHex, color: accent.sealBg }}
                >
                  ✦
                </span>
              </div>

              <p className="my-auto line-clamp-2 text-center font-serif text-base font-semibold leading-snug text-ink sm:text-lg">
                {note.frontLabel}
              </p>

              <p className="text-center text-[10px] font-medium text-ink-subtle">
                Tap stamp to read
              </p>
            </div>
          )}

          {styleVariant === 'polaroid_mini' && (
            <>
              <div
                className="flex flex-1 flex-col items-center justify-center rounded-lg border px-2 text-center"
                style={{
                  backgroundColor: accent.tintBg,
                  borderColor: accent.borderHex,
                }}
              >
                <span
                  aria-hidden="true"
                  className="mb-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full text-xs"
                  style={{ color: accent.sealBg }}
                >
                  ♥
                </span>
                <p className="line-clamp-2 font-hand text-xl font-semibold leading-tight text-ink">
                  {note.frontLabel}
                </p>
              </div>

              <p className="mt-1.5 text-center text-[10px] font-medium text-ink-subtle">
                Tap slip to flip
              </p>
            </>
          )}
        </div>

        {/* BACK FACE (Rotated 180deg) */}
        <div
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: prefersReducedMotion ? 'rotateY(0deg)' : 'rotateY(180deg)',
            borderColor: accent.borderHex,
            backgroundColor: '#FFFDF8',
          }}
          className={`absolute inset-0 flex flex-col justify-between overflow-hidden rounded-2xl border p-3 shadow-[0_12px_24px_rgba(44,38,39,0.1)] ${
            prefersReducedMotion && !isFlipped ? 'pointer-events-none opacity-0' : 'opacity-100'
          }`}
        >
          <div className="flex shrink-0 items-center justify-between gap-1 border-b border-hairline/75 pb-1">
            <span className="truncate text-[10px] font-semibold text-ink-subtle">
              {note.frontLabel}
            </span>
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: accent.dotHex }}
              aria-hidden="true"
            />
          </div>

          <div className="min-h-0 flex-1 overflow-hidden px-0.5 py-1">
            <p className="line-clamp-4 font-hand text-[clamp(0.9rem,2.1vh,1.12rem)] leading-snug text-ink">
              {note.message}
            </p>
          </div>

          <p className="shrink-0 pt-1 text-right text-[10px] font-medium text-ink-subtle">
            Tap to flip back
          </p>
        </div>
      </motion.button>
    </div>
  );
}

export function RecipientLoveNotesChapter({
  data,
  chapterIndex = 0,
  previewMode = false,
  compact = false,
}: RecipientLoveNotesChapterProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const normalized = normalizeLoveNotesData(data);

  const [flippedIds, setFlippedIds] = useState<string[]>([]);
  const [discoveredIds, setDiscoveredIds] = useState<string[]>([]);

  const validNoteIds = new Set(normalized.notes.map((n) => n.id));
  const activeDiscoveredCount = discoveredIds.filter((id) =>
    validNoteIds.has(id)
  ).length;
  const allDiscovered =
    normalized.notes.length > 0 &&
    activeDiscoveredCount === normalized.notes.length;

  const handleToggleFlip = (noteId: string) => {
    setFlippedIds((prev) =>
      prev.includes(noteId)
        ? prev.filter((id) => id !== noteId)
        : [...prev, noteId]
    );
    setDiscoveredIds((prev) => (prev.includes(noteId) ? prev : [...prev, noteId]));
  };

  const compactCardHeightClass =
    normalized.notes.length > 4
      ? 'h-[108px] sm:h-[120px]'
      : 'h-[132px] sm:h-[148px]';

  return (
    <section
      data-testid="recipient-love-notes-chapter"
      data-chapter-index={chapterIndex}
      className={`card-paper relative overflow-hidden rounded-3xl border border-hairline ${
        compact
          ? 'px-3 py-3.5 sm:px-5 sm:py-4'
          : `px-4 pt-6 sm:px-7 sm:pt-7 ${previewMode ? 'pb-6' : 'pb-10'}`
      }`}
    >
      <div className="text-center">
        <p className={`font-hand text-rose-deep ${compact ? 'text-lg' : 'text-xl'}`}>
          Keep flipping each card
        </p>
        <h2
          className={`mt-0.5 font-serif font-semibold text-ink ${
            compact ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'
          }`}
        >
          {normalized.title}
        </h2>
      </div>

      {/* Container-responsive grid */}
      <div
        data-testid="love-notes-grid"
        className={
          compact
            ? `mt-2.5 grid ${
                normalized.notes.length > 4
                  ? 'grid-cols-2 sm:grid-cols-3'
                  : 'grid-cols-2'
              } gap-2 px-0.5 py-1`
            : 'mt-5 grid grid-cols-[repeat(auto-fit,minmax(136px,1fr))] gap-3 px-1 py-2 sm:gap-3.5'
        }
      >
        {normalized.notes.map((note, idx) => (
          <LoveNoteFlipCard
            key={note.id}
            note={note}
            index={idx}
            styleVariant={normalized.style}
            isFlipped={flippedIds.includes(note.id)}
            onToggleFlip={() => handleToggleFlip(note.id)}
            prefersReducedMotion={prefersReducedMotion}
            cardHeightClass={compact ? compactCardHeightClass : undefined}
          />
        ))}
      </div>

      {/* Progress Whisper & All-Discovered Golden Heart Flourish */}
      <div
        className={`flex flex-col items-center justify-center gap-1 text-center ${
          compact ? 'mt-2' : 'mt-4 gap-1.5'
        }`}
      >
        <p
          data-testid="love-notes-progress"
          className="text-xs font-medium text-ink-muted tabular-nums"
        >
          {formatNotesDiscoveredText(
            activeDiscoveredCount,
            normalized.notes.length
          )}
        </p>

        <AnimatePresence>
          {allDiscovered && (
            <motion.div
              data-testid="love-notes-all-discovered-flourish"
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.35 }}
              className="inline-flex items-center gap-1.5 font-hand text-xl text-gold-deep"
            >
              <Sparkles className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
              <span>Every little note opened</span>
              <Heart
                className="h-3.5 w-3.5 fill-gold text-gold-deep"
                aria-hidden="true"
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
