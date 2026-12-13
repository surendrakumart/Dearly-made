import { useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { Plus, RotateCw, Trash2 } from 'lucide-react';
import {
  LOVE_NOTES_STYLES,
  LOVE_NOTE_ACCENT_STYLES,
  MAX_LOVE_NOTES,
  MIN_LOVE_NOTES,
  addLoveNote,
  normalizeLoveNotesData,
  removeLoveNote,
  updateLoveNote,
  type LoveNoteAccentColor,
  type LoveNotesChapterData,
} from '../../utils/interactiveSurprises';
import { LoveNoteFlipCard } from './RecipientLoveNotesChapter';

interface LoveNotesStudioCanvasProps {
  data: LoveNotesChapterData;
  onUpdateLoveNotes: (
    updater: (prev: LoveNotesChapterData) => LoveNotesChapterData
  ) => void;
}

const ACCENT_ORDER: LoveNoteAccentColor[] = ['rose', 'teal', 'gold', 'sage'];

export function LoveNotesStudioCanvas({
  data,
  onUpdateLoveNotes,
}: LoveNotesStudioCanvasProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const normalized = normalizeLoveNotesData(data);

  const [selectedNoteId, setSelectedNoteId] = useState<string>(
    normalized.notes[0]?.id ?? ''
  );
  const [flippedPreviewIds, setFlippedPreviewIds] = useState<string[]>([]);

  const activeNote =
    normalized.notes.find((n) => n.id === selectedNoteId) ??
    normalized.notes[0] ??
    null;

  const canAddMore = normalized.notes.length < MAX_LOVE_NOTES;
  const canRemove = normalized.notes.length > MIN_LOVE_NOTES;

  const handleAddNote = () => {
    if (!canAddMore) return;
    const next = addLoveNote(normalized);
    const added = next.notes[next.notes.length - 1];
    onUpdateLoveNotes(() => next);
    if (added) {
      setSelectedNoteId(added.id);
    }
  };

  const handleRemoveSelected = () => {
    if (!activeNote || !canRemove) return;
    const next = removeLoveNote(normalized, activeNote.id);
    onUpdateLoveNotes(() => next);
    setSelectedNoteId(next.notes[0]?.id ?? '');
  };

  const togglePreviewFlip = (noteId: string) => {
    setFlippedPreviewIds((prev) =>
      prev.includes(noteId)
        ? prev.filter((id) => id !== noteId)
        : [...prev, noteId]
    );
  };

  return (
    <div
      data-testid="love-notes-studio-canvas"
      className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 py-3 sm:px-6"
    >
      {/* Top Bar: Card Style Pills + Add Note CTA */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Note card style"
          className="inline-flex flex-wrap items-center gap-1.5 rounded-full border border-hairline bg-ivory p-1 shadow-2xs"
        >
          {LOVE_NOTES_STYLES.map((styleOpt) => {
            const active = normalized.style === styleOpt.id;
            return (
              <button
                key={styleOpt.id}
                type="button"
                data-testid={`love-notes-style-${styleOpt.id}`}
                aria-pressed={active}
                onClick={() =>
                  onUpdateLoveNotes((prev) => ({ ...prev, style: styleOpt.id }))
                }
                className={`min-h-[34px] rounded-full px-3.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-teal text-ivory shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {styleOpt.shortLabel}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          data-testid="love-notes-add-btn"
          disabled={!canAddMore}
          onClick={handleAddNote}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-teal px-4 py-1.5 text-xs font-semibold text-ivory shadow-xs transition-colors hover:bg-teal-dark disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            Add Note ({normalized.notes.length}/{MAX_LOVE_NOTES})
          </span>
        </button>
      </div>

      {/* Main Keepsake Desk Surface */}
      <div className="card-paper rounded-3xl border border-hairline p-5 shadow-[var(--shadow-card)] sm:p-7">
        {/* Editable Serif Title */}
        <div className="mx-auto max-w-xl text-center">
          <p className="font-hand text-xl text-rose-deep">
            Click any card below to edit its front &amp; hidden note
          </p>
          <input
            type="text"
            aria-label="Little Notes Heading"
            data-testid="love-notes-title-input"
            value={data.title}
            onChange={(e) =>
              onUpdateLoveNotes((prev) => ({
                ...prev,
                title: e.target.value,
              }))
            }
            placeholder="Little Things I Adore About You"
            className="mt-1 w-full rounded-xl border border-transparent bg-transparent px-3 py-1.5 text-center font-serif text-2xl font-semibold text-ink transition-colors hover:border-hairline hover:bg-ivory/75 focus:border-teal focus:bg-ivory focus:outline-none sm:text-3xl"
          />
        </div>

        {/* Desk Grid of Interactive Cards */}
        <div className="mt-5 grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-4">
          {normalized.notes.map((note, idx) => {
            const isSelected = activeNote?.id === note.id;
            const isFlipped = flippedPreviewIds.includes(note.id);
            return (
              <div
                key={note.id}
                className={`relative rounded-2xl p-1.5 transition-all ${
                  isSelected
                    ? 'bg-teal-soft/55 ring-2 ring-teal'
                    : 'hover:bg-parchment/60'
                }`}
              >
                <LoveNoteFlipCard
                  note={note}
                  index={idx}
                  styleVariant={normalized.style}
                  isFlipped={isFlipped}
                  onToggleFlip={() => {
                    setSelectedNoteId(note.id);
                  }}
                  prefersReducedMotion={prefersReducedMotion}
                />
                <button
                  type="button"
                  data-testid={`love-note-preview-flip-${idx}`}
                  aria-label={`Preview flip for ${note.frontLabel}`}
                  onClick={() => {
                    setSelectedNoteId(note.id);
                    togglePreviewFlip(note.id);
                  }}
                  className="mt-1.5 inline-flex w-full items-center justify-center gap-1 rounded-lg py-1 text-[11px] font-semibold text-ink-muted hover:bg-ivory hover:text-teal"
                >
                  <RotateCw className="h-3 w-3" aria-hidden="true" />
                  <span>{isFlipped ? 'Show Front' : 'Preview Back'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Note Inline Editor */}
      {activeNote && (
        <div
          data-testid="love-note-editor-panel"
          className="card-paper rounded-3xl border border-hairline p-5 shadow-[var(--shadow-card)] sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline/75 pb-3">
            <p className="font-serif text-lg font-semibold text-ink">
              Editing Card:{' '}
              <span className="text-teal-dark">{activeNote.frontLabel}</span>
            </p>

            <div className="flex items-center gap-2">
              {/* Accent Color Dots */}
              <div className="flex items-center gap-1.5" role="group" aria-label="Card accent color">
                {ACCENT_ORDER.map((colorKey) => {
                  const cfg = LOVE_NOTE_ACCENT_STYLES[colorKey];
                  const active = activeNote.accentColor === colorKey;
                  return (
                    <button
                      key={colorKey}
                      type="button"
                      aria-pressed={active}
                      aria-label={`Card accent: ${cfg.label}`}
                      onClick={() =>
                        onUpdateLoveNotes((prev) =>
                          updateLoveNote(prev, activeNote.id, {
                            accentColor: colorKey,
                          })
                        )
                      }
                      className={`flex h-7 w-7 items-center justify-center rounded-full border transition-transform ${
                        active
                          ? 'scale-110 border-teal ring-2 ring-teal/35'
                          : 'border-hairline hover:scale-105'
                      }`}
                    >
                      <span
                        className="h-4 w-4 rounded-full"
                        style={{ backgroundColor: cfg.dotHex }}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                data-testid="love-note-remove-btn"
                disabled={!canRemove}
                onClick={handleRemoveSelected}
                aria-label="Remove selected note"
                className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-hairline bg-ivory px-3 py-1 text-xs font-semibold text-ink-muted transition-colors hover:border-rose/70 hover:text-crimson disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{canRemove ? 'Remove' : 'Min 3'}</span>
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label
                htmlFor="love-note-front-input"
                className="block text-xs font-semibold text-ink-subtle"
              >
                Front Tease Label
              </label>
              <input
                id="love-note-front-input"
                type="text"
                data-testid="love-note-front-input"
                value={activeNote.frontLabel}
                onChange={(e) =>
                  onUpdateLoveNotes((prev) =>
                    updateLoveNote(prev, activeNote.id, {
                      frontLabel: e.target.value,
                    })
                  )
                }
                placeholder="01 · Your laugh"
                className="mt-1.5 w-full rounded-xl border border-hairline bg-ivory px-3.5 py-2.5 font-serif text-base text-ink focus:border-teal focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="love-note-message-input"
                className="block text-xs font-semibold text-ink-subtle"
              >
                Hidden Inner Message (revealed on flip)
              </label>
              <textarea
                id="love-note-message-input"
                data-testid="love-note-message-input"
                rows={2}
                value={activeNote.message}
                onChange={(e) =>
                  onUpdateLoveNotes((prev) =>
                    updateLoveNote(prev, activeNote.id, {
                      message: e.target.value,
                    })
                  )
                }
                placeholder="Write a warm little note..."
                className="mt-1.5 w-full resize-none rounded-xl border border-hairline bg-ivory px-3.5 py-2 font-hand text-xl text-ink focus:border-teal focus:outline-none"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
