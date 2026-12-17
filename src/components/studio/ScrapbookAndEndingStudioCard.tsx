import { useRef, useState } from 'react';
import { Camera, Heart, Highlighter, ImagePlus, Sparkles, Trash2 } from 'lucide-react';
import {
  updateDigicamCoverInProject,
  updateGiftEndingInProject,
  updateOpeningQuoteInProject,
  type GiftProject,
  type PopupMascotKind,
} from '../../utils/giftProject';
import {
  FINALE_BANNER_THEMES,
  normalizeDigicamCoverConfig,
  normalizeFinaleBannerTheme,
  normalizeGiftEndingConfig,
  normalizeOpeningQuoteConfig,
} from '../../utils/scrapbookStationery';
import { prepareLocalImageMedia } from '../../lib/mediaUpload';

interface ScrapbookAndEndingStudioCardProps {
  project: GiftProject;
  giftPhotoCandidates: Array<{ id: string; url: string; label: string }>;
  onUpdateProject: (updater: (prev: GiftProject) => GiftProject) => void;
}

export function ScrapbookAndEndingStudioCard({
  project,
  giftPhotoCandidates,
  onUpdateProject,
}: ScrapbookAndEndingStudioCardProps) {
  const digicam = normalizeDigicamCoverConfig(project.digicamCover);
  const quote = normalizeOpeningQuoteConfig(project.openingQuote);
  const ending = normalizeGiftEndingConfig(project.ending);

  const digicamFileRef = useRef<HTMLInputElement | null>(null);
  const stampAvatarRef = useRef<HTMLInputElement | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleDigicamPhotoUpload = async (file: File | null) => {
    if (!file) return;
    setUploadError(null);
    try {
      const prepared = await prepareLocalImageMedia(file);
      onUpdateProject((prev) =>
        updateDigicamCoverInProject(prev, { enabled: true, photoUrl: prepared.url })
      );
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Could not read cover image.'
      );
    }
  };

  const handleStampAvatarUpload = async (file: File | null) => {
    if (!file) return;
    setUploadError(null);
    try {
      const prepared = await prepareLocalImageMedia(file);
      onUpdateProject((prev) =>
        updateGiftEndingInProject(prev, {
          enabled: true,
          coverAvatarUrl: prepared.url,
        })
      );
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Could not read avatar image.'
      );
    }
  };

  return (
    <section
      aria-labelledby="scrapbook-ending-heading"
      data-testid="scrapbook-ending-studio-card"
      className="rounded-3xl border border-[#D8C39E] bg-[#FAF7F0] p-5 shadow-[var(--shadow-card)] sm:p-6"
    >
      <h2
        id="scrapbook-ending-heading"
        className="font-serif text-2xl font-semibold text-[#2C2627]"
      >
        4. Scrapbook Cover, Quote &amp; Keepsake Ending
      </h2>
      <p className="mt-0.5 text-xs text-[#6E625B] sm:text-sm">
        Add a retro digital camera cover, pastel-highlighted opening quote, or an interactive &ldquo;Forever?&rdquo; finale &amp; keepsake stamp.
      </p>

      {uploadError && (
        <p className="mt-3 rounded-xl border border-[#A63A50]/35 bg-[#FDF2F4] px-3 py-2 text-xs text-[#A63A50]">
          {uploadError}
        </p>
      )}

      {/* A. RETRO DIGICAM COVER FRAME */}
      <div className="mt-5 rounded-2xl border border-[#D8C39E]/80 bg-white/80 p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAECEF] text-[#2C3B31]">
              <Camera className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="font-serif text-lg font-semibold text-[#2C2627]">
                Retro Digicam Cover Frame
              </p>
              <p className="text-xs text-[#6E625B]">
                Vintage silver point-and-shoot bezel with REC/date stamp &amp; &ldquo;Tap to play our song&rdquo; sticker.
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={digicam.enabled}
            data-testid="toggle-digicam-cover"
            onClick={() =>
              onUpdateProject((prev) =>
                updateDigicamCoverInProject(prev, { enabled: !digicam.enabled })
              )
            }
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
              digicam.enabled ? 'bg-[#2C3B31]' : 'bg-[#D8D0C2]'
            }`}
          >
            <span
              aria-hidden="true"
              className={`inline-block h-5 w-5 rounded-full bg-[#FAF7F0] shadow-xs transition-transform ${
                digicam.enabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {digicam.enabled && (
          <div className="mt-4 space-y-3 border-t border-[#D8C39E]/55 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={digicamFileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    void handleDigicamPhotoUpload(e.target.files?.[0] ?? null);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => digicamFileRef.current?.click()}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[#D8C39E] bg-[#FAF7F0] px-3 py-1 text-xs font-semibold text-[#2C2627] hover:border-[#2C3B31]"
                >
                  <ImagePlus className="h-3.5 w-3.5 text-[#2C3B31]" aria-hidden="true" />
                  <span>{digicam.photoUrl ? 'Change Cover Photo' : 'Upload Cover Photo'}</span>
                </button>
                {digicam.photoUrl && (
                  <button
                    type="button"
                    aria-label="Remove digicam cover photo"
                    onClick={() =>
                      onUpdateProject((prev) =>
                        updateDigicamCoverInProject(prev, { photoUrl: '' })
                      )
                    }
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#D8C39E] text-[#6E625B] hover:text-[#A63A50]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              {giftPhotoCandidates.length > 0 && (
                <div className="flex items-center gap-1.5">
                  {giftPhotoCandidates.slice(0, 4).map((cand) => (
                    <button
                      key={cand.id}
                      type="button"
                      title={`Use "${cand.label}"`}
                      onClick={() =>
                        onUpdateProject((prev) =>
                          updateDigicamCoverInProject(prev, { photoUrl: cand.url })
                        )
                      }
                      className={`h-8 w-8 overflow-hidden rounded-full border-2 ${
                        digicam.photoUrl === cand.url
                          ? 'border-[#2C3B31] ring-2 ring-[#2C3B31]/30'
                          : 'border-white'
                      }`}
                    >
                      <img
                        src={cand.url}
                        alt={cand.label}
                        width={32}
                        height={32}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="digicam-date-stamp"
                  className="block text-xs font-semibold text-[#5C534E]"
                >
                  LCD Date Stamp
                </label>
                <input
                  id="digicam-date-stamp"
                  type="text"
                  maxLength={24}
                  value={digicam.dateStamp}
                  onChange={(e) =>
                    onUpdateProject((prev) =>
                      updateDigicamCoverInProject(prev, { dateStamp: e.target.value })
                    )
                  }
                  placeholder="e.g. 02 · 14 · 26"
                  className="mt-1 min-h-[38px] w-full rounded-xl border border-[#D8C39E] bg-[#FAF7F0]/55 px-3 py-1.5 text-xs text-[#2C2627] focus:border-[#2C3B31] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="digicam-sticker-label"
                  className="block text-xs font-semibold text-[#5C534E]"
                >
                  Song Sticker Label
                </label>
                <input
                  id="digicam-sticker-label"
                  type="text"
                  maxLength={38}
                  value={digicam.stickerLabel}
                  onChange={(e) =>
                    onUpdateProject((prev) =>
                      updateDigicamCoverInProject(prev, { stickerLabel: e.target.value })
                    )
                  }
                  placeholder="Tap to play our song"
                  className="mt-1 min-h-[38px] w-full rounded-xl border border-[#D8C39E] bg-[#FAF7F0]/55 px-3 py-1.5 text-xs text-[#2C2627] focus:border-[#2C3B31] focus:outline-none"
                />
              </div>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#2C2627]">
              <input
                type="checkbox"
                checked={digicam.showCutoutTitle}
                onChange={(e) =>
                  onUpdateProject((prev) =>
                    updateDigicamCoverInProject(prev, {
                      showCutoutTitle: e.target.checked,
                    })
                  )
                }
                className="h-4 w-4 rounded border-[#D8C39E] accent-[#2C3B31]"
              />
              <span>Show paper-cut magazine cutout title above camera</span>
            </label>
          </div>
        )}
      </div>

      {/* B. OPENING PASTEL HIGHLIGHTER QUOTE CARD */}
      <div className="mt-4 rounded-2xl border border-[#D8C39E]/80 bg-white/80 p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F7ECC8] text-[#7A561E]">
              <Highlighter className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="font-serif text-lg font-semibold text-[#2C2627]">
                Opening Quote Card
              </p>
              <p className="text-xs text-[#6E625B]">
                Use <code className="rounded bg-[#EFE8DA] px-1">==word==</code> for pastel highlighter strokes.
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={quote.enabled}
            data-testid="wrap-toggle-opening-quote"
            onClick={() =>
              onUpdateProject((prev) =>
                updateOpeningQuoteInProject(prev, { enabled: !quote.enabled })
              )
            }
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
              quote.enabled ? 'bg-[#2C3B31]' : 'bg-[#D8D0C2]'
            }`}
          >
            <span
              aria-hidden="true"
              className={`inline-block h-5 w-5 rounded-full bg-[#FAF7F0] shadow-xs transition-transform ${
                quote.enabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {quote.enabled && (
          <div className="mt-3 border-t border-[#D8C39E]/55 pt-3">
            <textarea
              rows={2}
              aria-label="Opening highlight quote text"
              value={quote.text}
              onChange={(e) =>
                onUpdateProject((prev) =>
                  updateOpeningQuoteInProject(prev, { text: e.target.value })
                )
              }
              placeholder="You are my favorite ==smile==, my ==peace==, and my ==home==."
              className="w-full rounded-xl border border-[#D8C39E] bg-[#FAF7F0]/55 px-3 py-2 text-xs text-[#2C2627] focus:border-[#2C3B31] focus:outline-none sm:text-sm"
            />
          </div>
        )}
      </div>

      {/* C. INTERACTIVE KEEPSAKE ENDING (RUNAWAY "NO" + KEEPSAKE STAMP + REFLECTION NOTE) */}
      <div className="mt-4 rounded-2xl border border-[#D8C39E]/80 bg-white/80 p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F8DFE4] text-[#A63A50]">
              <Heart className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="font-serif text-lg font-semibold text-[#2C2627]">
                Interactive Keepsake Ending
              </p>
              <p className="text-xs text-[#6E625B]">
                &ldquo;One Last Question&rdquo; with runaway No button, glowing heart burst &amp; official Keepsake Stamp.
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={ending.enabled}
            data-testid="toggle-interactive-ending"
            onClick={() =>
              onUpdateProject((prev) =>
                updateGiftEndingInProject(prev, { enabled: !ending.enabled })
              )
            }
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
              ending.enabled ? 'bg-[#2C3B31]' : 'bg-[#D8D0C2]'
            }`}
          >
            <span
              aria-hidden="true"
              className={`inline-block h-5 w-5 rounded-full bg-[#FAF7F0] shadow-xs transition-transform ${
                ending.enabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {ending.enabled && (
          <div className="mt-4 space-y-3 border-t border-[#D8C39E]/55 pt-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="ending-question-input"
                  className="block text-xs font-semibold text-[#5C534E]"
                >
                  One Last Question
                </label>
                <input
                  id="ending-question-input"
                  data-testid="ending-question-input"
                  type="text"
                  maxLength={70}
                  value={ending.question}
                  onChange={(e) =>
                    onUpdateProject((prev) =>
                      updateGiftEndingInProject(prev, { question: e.target.value })
                    )
                  }
                  placeholder="Forever?"
                  className="mt-1 min-h-[38px] w-full rounded-xl border border-[#D8C39E] bg-[#FAF7F0]/55 px-3 py-1.5 text-xs text-[#2C2627] focus:border-[#2C3B31] focus:outline-none sm:text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="ending-signoff-input"
                  className="block text-xs font-semibold text-[#5C534E]"
                >
                  Keepsake Stamp Sign-Off
                </label>
                <input
                  id="ending-signoff-input"
                  type="text"
                  maxLength={60}
                  value={ending.signOff}
                  onChange={(e) =>
                    onUpdateProject((prev) =>
                      updateGiftEndingInProject(prev, { signOff: e.target.value })
                    )
                  }
                  placeholder="Written in the stars"
                  className="mt-1 min-h-[38px] w-full rounded-xl border border-[#D8C39E] bg-[#FAF7F0]/55 px-3 py-1.5 text-xs text-[#2C2627] focus:border-[#2C3B31] focus:outline-none sm:text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="ending-sender-input"
                  className="block text-xs font-semibold text-[#5C534E]"
                >
                  Your Name (Stamp &amp; Signature)
                </label>
                <input
                  id="ending-sender-input"
                  type="text"
                  maxLength={32}
                  value={ending.senderName}
                  onChange={(e) =>
                    onUpdateProject((prev) =>
                      updateGiftEndingInProject(prev, { senderName: e.target.value })
                    )
                  }
                  placeholder="e.g. Maya"
                  className="mt-1 min-h-[38px] w-full rounded-xl border border-[#D8C39E] bg-[#FAF7F0]/55 px-3 py-1.5 text-xs text-[#2C2627] focus:border-[#2C3B31] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="ending-recipient-input"
                  className="block text-xs font-semibold text-[#5C534E]"
                >
                  Recipient Name (Stamp)
                </label>
                <input
                  id="ending-recipient-input"
                  type="text"
                  maxLength={32}
                  value={ending.recipientName}
                  onChange={(e) =>
                    onUpdateProject((prev) =>
                      updateGiftEndingInProject(prev, { recipientName: e.target.value })
                    )
                  }
                  placeholder="e.g. Noah"
                  className="mt-1 min-h-[38px] w-full rounded-xl border border-[#D8C39E] bg-[#FAF7F0]/55 px-3 py-1.5 text-xs text-[#2C2627] focus:border-[#2C3B31] focus:outline-none"
                />
              </div>
            </div>

            {/* Finale Card Background / Banner Theme Picker (5 seasonal themes) */}
            <div className="rounded-xl border border-[#D8C39E]/75 bg-[#FAF7F0]/70 p-3">
              <div className="mb-2 flex items-baseline justify-between gap-2">
                <p className="text-xs font-semibold text-[#5C534E]">
                  Finale Card Background Theme
                </p>
                <span className="text-[11px] font-medium text-[#2C3B31]">
                  {
                    FINALE_BANNER_THEMES.find(
                      (t) =>
                        t.id ===
                        normalizeFinaleBannerTheme(ending.backgroundTheme)
                    )?.label
                  }
                </span>
              </div>
              <div
                data-testid="ending-theme-selector"
                className="grid grid-cols-2 gap-2 sm:grid-cols-5"
              >
                {FINALE_BANNER_THEMES.map((theme) => {
                  const active =
                    normalizeFinaleBannerTheme(ending.backgroundTheme) ===
                    theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      aria-pressed={active}
                      data-testid={`ending-theme-${theme.id}`}
                      onClick={() =>
                        onUpdateProject((prev) =>
                          updateGiftEndingInProject(prev, {
                            backgroundTheme: theme.id,
                          })
                        )
                      }
                      className={`flex flex-col items-start overflow-hidden rounded-xl border-2 text-left transition-all ${
                        active
                          ? 'border-[#2C3B31] bg-white shadow-xs'
                          : 'border-[#D8C39E]/75 bg-white/80 hover:border-[#2C3B31]/55'
                      }`}
                    >
                      <div
                        className="h-8 w-full border-b border-black/10"
                        style={{ background: theme.swatchGradient }}
                      />
                      <span className="px-2 py-1.5 text-[11px] font-semibold leading-tight text-[#2C2627]">
                        {theme.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Stamp Avatar Photo */}
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={stampAvatarRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  void handleStampAvatarUpload(e.target.files?.[0] ?? null);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => stampAvatarRef.current?.click()}
                className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full border border-[#D8C39E] bg-[#FAF7F0] px-3 py-1 text-xs font-semibold text-[#2C2627] hover:border-[#2C3B31]"
              >
                <ImagePlus className="h-3.5 w-3.5 text-[#2C3B31]" aria-hidden="true" />
                <span>{ending.coverAvatarUrl ? 'Change Stamp Photo' : 'Optional Stamp Photo'}</span>
              </button>
              {ending.coverAvatarUrl && (
                <button
                  type="button"
                  onClick={() =>
                    onUpdateProject((prev) =>
                      updateGiftEndingInProject(prev, { coverAvatarUrl: '' })
                    )
                  }
                  className="text-xs font-medium text-[#A63A50] hover:underline"
                >
                  Remove
                </button>
              )}
            </div>

            {/* Closing Handwritten Reflection Note + Cute Character */}
            <div className="rounded-xl border border-[#D8C39E]/70 bg-[#FAF7F0]/65 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2C2627]">
                  <Sparkles className="h-3.5 w-3.5 text-[#8C6D3F]" aria-hidden="true" />
                  <span>Closing Handwritten Reflection Note + Cute Character</span>
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={ending.reflectionEnabled}
                  data-testid="toggle-closing-reflection"
                  onClick={() =>
                    onUpdateProject((prev) =>
                      updateGiftEndingInProject(prev, {
                        reflectionEnabled: !ending.reflectionEnabled,
                      })
                    )
                  }
                  className={`min-h-[28px] rounded-full border px-3 text-[11px] font-semibold transition-colors ${
                    ending.reflectionEnabled
                      ? 'border-[#2C3B31] bg-[#2C3B31] text-[#FAF7F0]'
                      : 'border-[#D8C39E] bg-white text-[#5C534E]'
                  }`}
                >
                  {ending.reflectionEnabled ? 'Included' : 'Add Note'}
                </button>
              </div>

              {ending.reflectionEnabled && (
                <div className="mt-3 space-y-2.5">
                  <textarea
                    rows={2}
                    aria-label="Closing handwritten reflection note"
                    value={ending.reflectionText}
                    onChange={(e) =>
                      onUpdateProject((prev) =>
                        updateGiftEndingInProject(prev, {
                          reflectionText: e.target.value,
                        })
                      )
                    }
                    placeholder="If you've made it through these letters..."
                    className="w-full rounded-xl border border-[#D8C39E] bg-white px-3 py-2 text-xs text-[#2C2627] focus:border-[#2C3B31] focus:outline-none"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-semibold text-[#6E625B]">
                      Character:
                    </span>
                    {(
                      [
                        { id: 'bear', label: 'Honey Bear' },
                        { id: 'kitten', label: 'Cream Kitten' },
                        { id: 'bunny', label: 'Fluffy Bunny' },
                        { id: 'shiba', label: 'Blushing Shiba' },
                      ] as Array<{ id: PopupMascotKind; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onUpdateProject((prev) =>
                            updateGiftEndingInProject(prev, {
                              reflectionMascot: opt.id,
                            })
                          )
                        }
                        className={`min-h-[28px] rounded-full px-3 text-[11px] font-semibold transition-colors ${
                          ending.reflectionMascot === opt.id
                            ? 'bg-[#2C3B31] text-[#FAF7F0]'
                            : 'border border-[#D8C39E] bg-white text-[#5C534E]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
