import { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  BALLOON_PALETTE_LIST,
  normalizeBalloonsData,
  splitMessageIntoBalloonChunks,
  type BalloonsChapterData,
} from '../../utils/interactiveSurprises';
import { RecipientBalloonsChapter } from './RecipientBalloonsChapter';

interface BalloonsStudioCanvasProps {
  data: BalloonsChapterData;
  onUpdateBalloons: (
    updater: (prev: BalloonsChapterData) => BalloonsChapterData
  ) => void;
}

export function BalloonsStudioCanvas({
  data,
  onUpdateBalloons,
}: BalloonsStudioCanvasProps) {
  const normalized = normalizeBalloonsData(data);
  const [previewResetKey, setPreviewResetKey] = useState(0);

  const chunks = useMemo(
    () => splitMessageIntoBalloonChunks(normalized.hiddenMessage),
    [normalized.hiddenMessage]
  );

  return (
    <div
      data-testid="balloons-studio-canvas"
      className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-3 sm:px-6"
    >
      {/* Live Interactive Balloon Stage */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div>
            <p className="font-hand text-xl text-rose-deep">
              Live Pop Preview — tap balloons to test
            </p>
          </div>
          <button
            type="button"
            data-testid="studio-balloons-reset"
            onClick={() => setPreviewResetKey((k) => k + 1)}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-hairline bg-ivory px-3.5 py-1.5 text-xs font-semibold text-ink shadow-2xs transition-colors hover:border-teal/60 hover:text-teal whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5 text-teal" aria-hidden="true" />
            <span>Test Pop / Reset</span>
          </button>
        </div>

        <RecipientBalloonsChapter
          key={previewResetKey}
          data={normalized}
          previewMode
        />
      </div>

      {/* Inline Craft Controls Card */}
      <div className="card-paper rounded-3xl border border-hairline p-5 shadow-[var(--shadow-card)] sm:p-6">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {/* Heading + Secret Message */}
          <div className="space-y-4">
            <div>
              <label
                htmlFor="balloons-heading-input"
                className="block text-xs font-semibold text-ink-subtle"
              >
                Prompt Heading
              </label>
              <input
                id="balloons-heading-input"
                type="text"
                data-testid="balloons-heading-input"
                value={data.heading}
                onChange={(e) =>
                  onUpdateBalloons((prev) => ({
                    ...prev,
                    heading: e.target.value,
                  }))
                }
                placeholder="Pop each balloon to uncover a secret"
                className="mt-1.5 w-full rounded-xl border border-hairline bg-ivory px-3.5 py-2.5 text-sm text-ink focus:border-teal focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="balloons-message-input"
                  className="block text-xs font-semibold text-ink-subtle"
                >
                  Secret Message (revealed word by word)
                </label>
                <span
                  data-testid="balloons-chunk-count"
                  className="text-[11px] font-semibold text-teal-dark tabular-nums"
                >
                  {chunks.length} balloons
                </span>
              </div>
              <textarea
                id="balloons-message-input"
                data-testid="balloons-message-input"
                rows={2}
                value={data.hiddenMessage}
                onChange={(e) =>
                  onUpdateBalloons((prev) => ({
                    ...prev,
                    hiddenMessage: e.target.value,
                  }))
                }
                placeholder="You make every ordinary day feel like magic ♥"
                className="mt-1.5 w-full resize-none rounded-xl border border-hairline bg-ivory px-3.5 py-2.5 font-serif text-base text-ink focus:border-teal focus:outline-none"
              />
              <p className="mt-1 text-[11px] text-ink-muted">
                Splits automatically across 4 to 8 floating balloons.
              </p>
            </div>
          </div>

          {/* Palette Selector + Optional Closing Note */}
          <div className="space-y-4">
            <div>
              <p className="text-xs font-semibold text-ink-subtle">
                Balloon Color Palette
              </p>
              <div className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                {BALLOON_PALETTE_LIST.map((pal) => {
                  const active = normalized.palette === pal.id;
                  return (
                    <button
                      key={pal.id}
                      type="button"
                      data-testid={`balloons-palette-${pal.id}`}
                      aria-pressed={active}
                      onClick={() =>
                        onUpdateBalloons((prev) => ({
                          ...prev,
                          palette: pal.id,
                        }))
                      }
                      className={`flex flex-col items-start gap-1.5 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                        active
                          ? 'border-teal bg-teal-soft/55 text-ink'
                          : 'border-hairline bg-ivory text-ink-muted hover:border-gold/80 hover:text-ink'
                      }`}
                    >
                      <div className="flex items-center gap-1" aria-hidden="true">
                        {pal.tones.slice(0, 4).map((t, idx) => (
                          <span
                            key={idx}
                            className="h-3.5 w-3.5 rounded-full border border-ink/10"
                            style={{ backgroundColor: t.fill }}
                          />
                        ))}
                      </div>
                      <span className="text-xs font-semibold text-ink">
                        {pal.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="balloons-closing-input"
                className="block text-xs font-semibold text-ink-subtle"
              >
                Bonus Handwritten Line (fades in after final pop)
              </label>
              <input
                id="balloons-closing-input"
                type="text"
                data-testid="balloons-closing-input"
                value={data.closingNote ?? ''}
                onChange={(e) =>
                  onUpdateBalloons((prev) => ({
                    ...prev,
                    closingNote: e.target.value,
                  }))
                }
                placeholder="And that's just one of a hundred reasons."
                className="mt-1.5 w-full rounded-xl border border-hairline bg-ivory px-3.5 py-2.5 font-hand text-xl text-ink focus:border-teal focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
