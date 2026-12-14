import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  DEFAULT_SCRATCH_COVER_PROMPT,
  SCRATCH_COVER_PROMPT_MAX_CHARS,
  SCRATCH_MESSAGE_MAX_CHARS,
  clampScratchCoverPrompt,
  clampScratchMessage,
  type ScratchCardChapterData,
} from '../../utils/scratchMath';
import { FoilScratchCard } from './FoilScratchCard';

interface ScratchCardStudioCanvasProps {
  data: ScratchCardChapterData;
  onUpdateScratchCard: (
    updater: (prev: ScratchCardChapterData) => ScratchCardChapterData
  ) => void;
}

export function ScratchCardStudioCanvas({
  data,
  onUpdateScratchCard,
}: ScratchCardStudioCanvasProps) {
  const [previewResetSeed, setPreviewResetSeed] = useState(0);
  const [previewRevealed, setPreviewRevealed] = useState(false);

  const remainingChars = Math.max(
    0,
    SCRATCH_MESSAGE_MAX_CHARS - data.secretMessage.length
  );

  return (
    <div
      data-testid="scratch-card-studio-canvas"
      className="mx-auto w-full max-w-5xl px-4 py-4 sm:px-6 sm:py-6"
    >
      <div className="mb-6 text-center">
        <p className="font-hand text-2xl font-medium text-rose-deep">
          Antique gold foil keepsake
        </p>
        <h1 className="mt-0.5 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Interactive Foil Scratch Card
        </h1>
        <p className="mx-auto mt-1 max-w-xl text-xs text-ink-muted sm:text-sm">
          Tuck a hidden message beneath brushed champagne-gold foil. Your recipient scratches it away with their finger or cursor to unveil your note.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left: Creator Inputs */}
        <div className="rounded-3xl border border-[#D8C39E] bg-[#FAF7F0] p-5 shadow-[var(--shadow-card)] sm:p-6 lg:col-span-6">
          <div className="space-y-5">
            {/* Secret Reveal Message */}
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <label
                  htmlFor="scratch-secret-message-input"
                  className="text-xs font-semibold uppercase tracking-[0.12em] text-[#233329]"
                >
                  Secret Reveal Message
                </label>
                <span
                  data-testid="scratch-message-counter"
                  className={`text-xs font-medium tabular-nums ${
                    remainingChars <= 20 ? 'text-rose-deep' : 'text-ink-subtle'
                  }`}
                >
                  {data.secretMessage.length} / {SCRATCH_MESSAGE_MAX_CHARS}
                </span>
              </div>

              <textarea
                id="scratch-secret-message-input"
                data-testid="scratch-secret-message-input"
                rows={4}
                maxLength={SCRATCH_MESSAGE_MAX_CHARS}
                value={data.secretMessage}
                onChange={(e) => {
                  const next = clampScratchMessage(e.target.value);
                  onUpdateScratchCard((prev) => ({
                    ...prev,
                    secretMessage: next,
                  }));
                }}
                placeholder="Write the secret note hidden underneath the antique-gold foil..."
                className="mt-2 w-full resize-none rounded-2xl border border-[#D8C39E] bg-[#FFFDF8] px-4 py-3 font-serif text-lg leading-relaxed text-[#233329] placeholder:text-ink-subtle/70 focus:border-[#233329] focus:outline-none"
              />
              <p className="mt-1.5 text-[11px] text-ink-muted">
                Printed in warm Deep Forest serif ink on textured Botanical Linen paper.
              </p>
            </div>

            {/* Optional Cover Prompt */}
            <div className="border-t border-[#D8C39E]/55 pt-4">
              <div className="flex items-baseline justify-between gap-2">
                <label
                  htmlFor="scratch-cover-prompt-input"
                  className="text-xs font-semibold uppercase tracking-[0.12em] text-[#233329]"
                >
                  Cover Prompt (Optional)
                </label>
                <span className="text-[11px] text-ink-subtle tabular-nums">
                  {data.coverPrompt.length} / {SCRATCH_COVER_PROMPT_MAX_CHARS}
                </span>
              </div>

              <input
                id="scratch-cover-prompt-input"
                data-testid="scratch-cover-prompt-input"
                type="text"
                maxLength={SCRATCH_COVER_PROMPT_MAX_CHARS}
                value={data.coverPrompt}
                onChange={(e) => {
                  const next = clampScratchCoverPrompt(e.target.value);
                  onUpdateScratchCard((prev) => ({
                    ...prev,
                    coverPrompt: next,
                  }));
                }}
                placeholder={DEFAULT_SCRATCH_COVER_PROMPT}
                className="mt-2 min-h-[44px] w-full rounded-xl border border-[#D8C39E] bg-[#FFFDF8] px-3.5 py-2 text-sm text-[#233329] placeholder:text-ink-subtle/70 focus:border-[#233329] focus:outline-none"
              />
              <p className="mt-1.5 text-[11px] text-ink-muted">
                Embossed onto the metallic foil cover. Leave blank to use &ldquo;{DEFAULT_SCRATCH_COVER_PROMPT}&rdquo;.
              </p>
            </div>
          </div>
        </div>

        {/* Right: Live Interactive Foil Preview */}
        <div className="rounded-3xl border border-[#D8C39E] bg-[#FAF7F0]/90 p-5 shadow-[var(--shadow-card)] sm:p-6 lg:col-span-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-subtle">
                Live Interactive Preview
              </p>
              <p className="text-xs text-ink-muted">
                {previewRevealed
                  ? 'Foil dissolved cleanly at 55% — reset to test again'
                  : 'Try scratching across the gold foil below'}
              </p>
            </div>

            <button
              type="button"
              data-testid="scratch-studio-reset-btn"
              onClick={() => {
                setPreviewRevealed(false);
                setPreviewResetSeed((s) => s + 1);
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#D8C39E] bg-[#FFFDF8] px-3.5 py-1.5 text-xs font-semibold text-[#233329] transition-colors hover:border-[#233329]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Foil</span>
            </button>
          </div>

          <FoilScratchCard
            secretMessage={data.secretMessage}
            coverPrompt={data.coverPrompt}
            resetSeed={previewResetSeed}
            onRevealedChange={setPreviewRevealed}
          />
        </div>
      </div>
    </div>
  );
}
