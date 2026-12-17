import { useState, type ChangeEvent } from 'react';
import {
  ImagePlus,
  Loader2,
  MailOpen,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  MAX_OPEN_WHEN_ENVELOPES,
  OPEN_WHEN_MOOD_OPTIONS,
  addOpenWhenEnvelope,
  getOpenWhenMoodMeta,
  removeOpenWhenEnvelope,
  updateOpenWhenEnvelope,
  type OpenWhenChapterData,
  type OpenWhenMood,
} from '../../utils/openWhen';
import { prepareLocalImageMedia } from '../../lib/mediaUpload';
import { OpenWhenCharacterSvg } from './OpenWhenCharacterSvg';

interface OpenWhenStudioCanvasProps {
  data: OpenWhenChapterData;
  onChange: (updater: (prev: OpenWhenChapterData) => OpenWhenChapterData) => void;
  embedded?: boolean;
}

export function OpenWhenStudioCanvas({
  data,
  onChange,
  embedded = false,
}: OpenWhenStudioCanvasProps) {
  const [selectedId, setSelectedId] = useState<string>(
    () => data.envelopes[0]?.id ?? ''
  );
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const activeEnvelope =
    data.envelopes.find((env) => env.id === selectedId) ?? data.envelopes[0];

  const handleAddEnvelope = () => {
    if (data.envelopes.length >= MAX_OPEN_WHEN_ENVELOPES) return;
    let createdId = '';
    onChange((prev) => {
      const next = addOpenWhenEnvelope(prev);
      createdId = next.envelopes[next.envelopes.length - 1]?.id ?? '';
      return next;
    });
    if (createdId) {
      setSelectedId(createdId);
    }
  };

  const handleRemoveEnvelope = (id: string) => {
    if (data.envelopes.length <= 1) return;
    const remaining = data.envelopes.filter((env) => env.id !== id);
    onChange((prev) => removeOpenWhenEnvelope(prev, id));
    if (activeEnvelope?.id === id && remaining[0]) {
      setSelectedId(remaining[0].id);
    }
  };

  const handleAttachPhoto = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !activeEnvelope) return;
    setUploadingPhoto(true);
    setPhotoError(null);
    try {
      // Strictly local-first data URL until sender clicks Create Share Link
      const localRes = await prepareLocalImageMedia(file);
      onChange((prev) =>
        updateOpenWhenEnvelope(prev, activeEnvelope.id, {
          photoUrl: localRes.url,
        })
      );
    } catch (err) {
      setPhotoError(
        err instanceof Error ? err.message : 'Please select a valid photo.'
      );
    } finally {
      setUploadingPhoto(false);
      event.target.value = '';
    }
  };

  if (!activeEnvelope) return null;

  const activeMoodMeta = getOpenWhenMoodMeta(activeEnvelope.mood);

  return (
    <div
      data-testid="open-when-studio-canvas"
      className={embedded ? 'w-full space-y-5' : 'mx-auto w-full max-w-5xl space-y-5'}
    >
      {/* Library Title & Envelope Shelf */}
      <section className="rounded-3xl border border-[#D8C39E] bg-[#FAF7F0] p-5 shadow-[var(--shadow-card)] sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#4C6254]">
              <MailOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>&ldquo;Open When…&rdquo; Envelope Library</span>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <input
                type="text"
                value={data.heading}
                maxLength={60}
                onChange={(e) =>
                  onChange((prev) => ({ ...prev, heading: e.target.value }))
                }
                aria-label="Open When Library Heading"
                placeholder="Open When…"
                className="w-full rounded-xl border border-[#D8C39E] bg-white px-3.5 py-2 font-serif text-lg font-semibold text-ink focus:border-[#233529] focus:outline-none"
              />
              <input
                type="text"
                value={data.subtitle}
                maxLength={120}
                onChange={(e) =>
                  onChange((prev) => ({ ...prev, subtitle: e.target.value }))
                }
                aria-label="Open When Library Subtitle"
                placeholder="Wax-sealed letters kept aside for every mood…"
                className="w-full rounded-xl border border-[#D8C39E] bg-white px-3.5 py-2 text-sm text-ink-muted focus:border-[#233529] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="button"
            data-testid="open-when-add-envelope-btn"
            disabled={data.envelopes.length >= MAX_OPEN_WHEN_ENVELOPES}
            onClick={handleAddEnvelope}
            className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-full bg-[#233529] px-4 py-2 text-xs font-semibold text-[#FAF7F0] shadow-xs transition-colors hover:bg-[#19271E] disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Envelope</span>
          </button>
        </div>

        {/* Selectable Envelope Tabs */}
        <div className="mt-4 flex flex-wrap gap-2">
          {data.envelopes.map((env, idx) => {
            const selected = env.id === activeEnvelope.id;
            const moodMeta = getOpenWhenMoodMeta(env.mood);
            return (
              <button
                key={env.id}
                type="button"
                data-testid={`open-when-env-tab-${idx}`}
                aria-pressed={selected}
                onClick={() => setSelectedId(env.id)}
                className={`inline-flex items-center gap-2 rounded-2xl border px-3.5 py-2 text-left text-xs font-semibold transition-all ${
                  selected
                    ? 'border-[#233529] bg-[#233529] text-[#FAF7F0] shadow-xs'
                    : 'border-[#D8C39E] bg-white/85 text-ink hover:border-[#233529]/55'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: moodMeta.sealColor }}
                />
                <span className="max-w-[180px] truncate">{env.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Envelope Editor + Live Preview */}
      <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
        {/* Left: Envelope Content & Mood Controls */}
        <section className="space-y-4 rounded-3xl border border-[#D8C39E] bg-[#FAF7F0] p-5 shadow-[var(--shadow-card)] sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-serif text-xl font-semibold text-ink">
              Edit Envelope
            </h3>
            {data.envelopes.length > 1 && (
              <button
                type="button"
                data-testid="open-when-remove-envelope-btn"
                onClick={() => handleRemoveEnvelope(activeEnvelope.id)}
                className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50/70 px-3 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Remove</span>
              </button>
            )}
          </div>

          <div>
            <label
              htmlFor="open-when-label-input"
              className="block text-xs font-semibold tracking-wide text-ink"
            >
              Envelope Label
            </label>
            <input
              id="open-when-label-input"
              data-testid="open-when-label-input"
              type="text"
              maxLength={80}
              value={activeEnvelope.label}
              onChange={(e) =>
                onChange((prev) =>
                  updateOpenWhenEnvelope(prev, activeEnvelope.id, {
                    label: e.target.value,
                  })
                )
              }
              placeholder="Open when you miss me"
              className="mt-1.5 w-full rounded-xl border border-[#D8C39E] bg-white px-3.5 py-2.5 text-sm font-medium text-ink focus:border-[#233529] focus:outline-none"
            />
          </div>

          {/* Character Mood Picker */}
          <div>
            <p className="text-xs font-semibold tracking-wide text-ink">
              Companion Character Mood
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5">
              {OPEN_WHEN_MOOD_OPTIONS.map((opt) => {
                const isSelected = activeEnvelope.mood === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`open-when-mood-${opt.id}`}
                    aria-pressed={isSelected}
                    onClick={() =>
                      onChange((prev) =>
                        updateOpenWhenEnvelope(prev, activeEnvelope.id, {
                          mood: opt.id as OpenWhenMood,
                        })
                      )
                    }
                    className={`flex flex-col items-center gap-1 rounded-2xl border px-2 py-2 text-center text-[11px] font-semibold transition-all ${
                      isSelected
                        ? 'border-[#233529] bg-[#233529] text-[#FAF7F0] shadow-xs'
                        : 'border-[#D8C39E] bg-white text-ink hover:border-[#233529]/55'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="h-3 w-3 rounded-full border border-white/60"
                      style={{ backgroundColor: opt.sealColor }}
                    />
                    <span className="leading-tight">{opt.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Letter Body */}
          <div>
            <label
              htmlFor="open-when-note-input"
              className="block text-xs font-semibold tracking-wide text-ink"
            >
              Letter Inside This Envelope
            </label>
            <textarea
              id="open-when-note-input"
              data-testid="open-when-note-input"
              rows={5}
              value={activeEnvelope.note}
              onChange={(e) =>
                onChange((prev) =>
                  updateOpenWhenEnvelope(prev, activeEnvelope.id, {
                    note: e.target.value,
                  })
                )
              }
              placeholder="Write a heartfelt note they can unseal whenever this moment arrives…"
              className="mt-1.5 w-full resize-y rounded-2xl border border-[#D8C39E] bg-white px-3.5 py-2.5 text-sm leading-relaxed text-ink focus:border-[#233529] focus:outline-none"
            />
          </div>

          {/* Optional Polaroid Photo Attachment */}
          <div className="rounded-2xl border border-[#D8C39E]/80 bg-[#FCF9F2] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-ink">
                  Optional Tucked Polaroid Photo
                </p>
                <p className="text-[11px] text-ink-muted">
                  Stays saved locally until you create your share link.
                </p>
              </div>
              {activeEnvelope.photoUrl ? (
                <button
                  type="button"
                  onClick={() =>
                    onChange((prev) =>
                      updateOpenWhenEnvelope(prev, activeEnvelope.id, {
                        photoUrl: '',
                        photoCaption: '',
                      })
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-full border border-[#D8C39E] bg-white px-2.5 py-1 text-[11px] font-semibold text-ink-muted hover:text-ink"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                  <span>Remove photo</span>
                </button>
              ) : (
                <div className="relative inline-flex cursor-pointer items-center gap-1.5 overflow-hidden rounded-full border border-[#233529]/35 bg-white px-3.5 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-[#233529]">
                  {uploadingPhoto ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{uploadingPhoto ? 'Adding…' : 'Attach Photo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    aria-label="Attach Polaroid photo to envelope"
                    disabled={uploadingPhoto}
                    onChange={(e) => void handleAttachPhoto(e)}
                    className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
                  />
                </div>
              )}
            </div>

            {photoError && (
              <p className="mt-2 text-xs text-rose-700">{photoError}</p>
            )}

            {activeEnvelope.photoUrl && (
              <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
                <img
                  src={activeEnvelope.photoUrl}
                  alt={activeEnvelope.photoCaption || activeEnvelope.label}
                  width={80}
                  height={80}
                  loading="lazy"
                  decoding="async"
                  className="h-20 w-20 shrink-0 rounded-xl border border-[#D8C39E] object-cover"
                />
                <input
                  type="text"
                  maxLength={70}
                  value={activeEnvelope.photoCaption ?? ''}
                  onChange={(e) =>
                    onChange((prev) =>
                      updateOpenWhenEnvelope(prev, activeEnvelope.id, {
                        photoCaption: e.target.value,
                      })
                    )
                  }
                  placeholder="Optional Polaroid caption…"
                  className="w-full rounded-xl border border-[#D8C39E] bg-white px-3 py-2 text-xs text-ink focus:border-[#233529] focus:outline-none"
                />
              </div>
            )}
          </div>
        </section>

        {/* Right: Live Stationery & Animated Character Preview */}
        <aside className="flex flex-col items-center justify-center rounded-3xl border border-[#D8C39E] bg-[#F5EFE3] p-5 text-center shadow-[var(--shadow-card)] sm:p-6">
          <div className="relative w-full max-w-[300px] rounded-2xl border border-[#D8C39E] bg-[#FAF7F0] px-5 py-6 shadow-[0_14px_30px_-18px_rgba(25,39,30,0.28)]">
            <div className="flex justify-center">
              <OpenWhenCharacterSvg mood={activeEnvelope.mood} size={114} />
            </div>
            <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5C6F61]">
              {activeMoodMeta.label}
            </p>
            <h4 className="mt-1.5 font-serif text-xl font-semibold text-ink">
              {activeEnvelope.label || 'Open when…'}
            </h4>
            <p className="mt-2.5 line-clamp-4 whitespace-pre-line text-xs leading-relaxed text-ink-muted">
              {activeEnvelope.note || 'Your heartfelt letter will appear here.'}
            </p>
            {activeEnvelope.photoUrl && (
              <div className="mx-auto mt-4 w-36 rotate-[-2deg] rounded-sm border border-[#E2D6C0] bg-white p-1.5 pb-4 shadow-sm">
                <img
                  src={activeEnvelope.photoUrl}
                  alt={activeEnvelope.photoCaption || 'Envelope keepsake'}
                  loading="lazy"
                  decoding="async"
                  className="aspect-square w-full object-cover"
                />
                {activeEnvelope.photoCaption && (
                  <p className="mt-1.5 font-handwritten text-xs text-ink">
                    {activeEnvelope.photoCaption}
                  </p>
                )}
              </div>
            )}
          </div>
          <p className="mt-3 text-[11px] text-ink-muted">
            Recipients tap each wax-sealed envelope to unseal its letter.
          </p>
        </aside>
      </div>
    </div>
  );
}
