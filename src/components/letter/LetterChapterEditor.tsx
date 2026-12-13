import {
  INK_COLORS,
  LETTER_BACKGROUNDS,
  LETTER_FONTS,
  PAPER_STYLES,
  TEXT_SIZES,
  type InkColorId,
  type LetterChapterData,
  type PaperStyleId,
} from '../../utils/giftProject';
import { LetterPaperPreview } from './LetterPaperPreview';

interface LetterChapterEditorProps {
  data: LetterChapterData;
  chapterIndex: number;
  onChange: (patch: Partial<LetterChapterData>) => void;
}

const SWATCH_CLASS: Record<PaperStyleId, string> = {
  'classic-cream': 'bg-[#FFFDF8] border-[#DFC9A4]',
  'torn-vintage': 'bg-[#F3E5C8] border-[#C9A875]',
  'burnt-edge':
    'bg-[#EEDBB7] border-[#8A4E22] shadow-[inset_0_0_8px_rgba(74,32,10,0.55)]',
  'rose-gold': 'bg-gradient-to-br from-[#FFF9FA] via-[#FCECF0] to-[#F7E5D7] border-[#E2B3BE]',
  'watercolor-wash':
    'bg-gradient-to-tr from-[#FCE8EE] via-[#FFFDF8] to-[#E9F2EC] border-[#D8D3C8]',
  midnight: 'bg-[#161E31] border-[#C99B53]',
  'kraft-card': 'bg-[#D7BA93] border-[#A78254]',
};

export function LetterChapterEditor({
  data,
  chapterIndex,
  onChange,
}: LetterChapterEditorProps) {
  const handleSelectPaper = (paperId: PaperStyleId) => {
    const styleMeta = PAPER_STYLES.find((p) => p.id === paperId);
    const currentIsLightInk = data.inkColor === 'ivory' || data.inkColor === 'warm-gold';
    const nextIsDarkPaper = Boolean(styleMeta?.isDark);

    // Automatically ensure readable ink contrast when switching to/from Midnight paper
    let nextInk: InkColorId = data.inkColor;
    if (nextIsDarkPaper && !currentIsLightInk) {
      nextInk = styleMeta?.recommendedInk ?? 'ivory';
    } else if (!nextIsDarkPaper && currentIsLightInk) {
      nextInk = styleMeta?.recommendedInk ?? 'espresso';
    }

    onChange({ paperStyle: paperId, inkColor: nextInk });
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
      {/* Left column: Editor Controls */}
      <div className="space-y-6 lg:col-span-6">
        {/* Copy fields */}
        <div className="card-paper space-y-4 rounded-3xl border border-hairline p-5 shadow-[var(--shadow-card)] sm:p-6">
          <h3 className="font-serif text-2xl font-semibold text-ink">
            Write Your Letter
          </h3>

          <div>
            <label
              htmlFor={`recipient-name-${chapterIndex}`}
              className="block text-xs font-semibold text-ink-muted"
            >
              Recipient Name
            </label>
            <input
              id={`recipient-name-${chapterIndex}`}
              type="text"
              value={data.recipientName}
              onChange={(e) => onChange({ recipientName: e.target.value })}
              placeholder="e.g., My Dearest Clara"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-hairline bg-ivory px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle/70 focus:border-teal focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor={`letter-message-${chapterIndex}`}
              className="block text-xs font-semibold text-ink-muted"
            >
              Message
            </label>
            <textarea
              id={`letter-message-${chapterIndex}`}
              rows={6}
              value={data.message}
              onChange={(e) => onChange({ message: e.target.value })}
              placeholder="Write something they will treasure..."
              className="mt-1.5 w-full rounded-xl border border-hairline bg-ivory px-3.5 py-3 text-sm leading-relaxed text-ink placeholder:text-ink-subtle/70 focus:border-teal focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor={`letter-signature-${chapterIndex}`}
              className="block text-xs font-semibold text-ink-muted"
            >
              Signature
            </label>
            <input
              id={`letter-signature-${chapterIndex}`}
              type="text"
              value={data.signature}
              onChange={(e) => onChange({ signature: e.target.value })}
              placeholder="e.g., Forever yours, Alex"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-hairline bg-ivory px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle/70 focus:border-teal focus:outline-none"
            />
          </div>
        </div>

        {/* 7 CSS Paper Styles */}
        <div className="card-paper rounded-3xl border border-hairline p-5 shadow-[var(--shadow-card)] sm:p-6">
          <h3 className="font-serif text-2xl font-semibold text-ink">
            Paper Style
          </h3>
          <p className="mt-1 text-xs text-ink-muted">
            Choose from 7 handcrafted stationery papers.
          </p>

          <div
            role="radiogroup"
            aria-label="Paper style"
            className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3"
          >
            {PAPER_STYLES.map((style) => {
              const selected = data.paperStyle === style.id;
              return (
                <button
                  key={style.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => handleSelectPaper(style.id)}
                  className={`flex min-h-[48px] items-center gap-2.5 rounded-xl border p-2.5 text-left transition-all ${
                    selected
                      ? 'border-teal bg-teal-soft/55 ring-1 ring-teal/40'
                      : 'border-hairline bg-ivory hover:border-gold/70'
                  }`}
                >
                  <span
                    className={`h-7 w-7 shrink-0 rounded-lg border ${SWATCH_CLASS[style.id]}`}
                    aria-hidden="true"
                  />
                  <span className="text-xs font-semibold leading-tight text-ink">
                    {style.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Typography, Ink & Size */}
        <div className="card-paper space-y-5 rounded-3xl border border-hairline p-5 shadow-[var(--shadow-card)] sm:p-6">
          <h3 className="font-serif text-2xl font-semibold text-ink">
            Typography & Ink
          </h3>

          {/* Font choices */}
          <div>
            <p className="text-xs font-semibold text-ink-muted">Font Style</p>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {LETTER_FONTS.map((font) => {
                const selected = data.font === font.id;
                const previewFontClass =
                  font.id === 'caveat'
                    ? 'font-hand text-xl'
                    : font.id === 'cormorant'
                      ? 'font-serif text-lg'
                      : 'font-sans text-sm';
                return (
                  <button
                    key={font.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onChange({ font: font.id })}
                    className={`flex min-h-[54px] flex-col items-start justify-center rounded-xl border px-3.5 py-2 text-left transition-colors ${
                      selected
                        ? 'border-teal bg-teal-soft/55 text-ink'
                        : 'border-hairline bg-ivory text-ink hover:border-gold/70'
                    }`}
                  >
                    <span className={`${previewFontClass} font-semibold leading-tight`}>
                      {font.label}
                    </span>
                    <span className="text-[11px] text-ink-subtle">{font.sample}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Ink color & Text size */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold text-ink-muted">Ink Color</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {INK_COLORS.map((ink) => {
                  const selected = data.inkColor === ink.id;
                  return (
                    <button
                      key={ink.id}
                      type="button"
                      aria-label={`Ink color: ${ink.label}`}
                      aria-pressed={selected}
                      onClick={() => onChange({ inkColor: ink.id })}
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-full border-2 transition-transform ${
                        selected
                          ? 'scale-105 border-teal ring-2 ring-teal/30'
                          : 'border-hairline hover:scale-105'
                      }`}
                      style={{ backgroundColor: ink.hex }}
                      title={ink.label}
                    />
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-ink-muted">Text Size</p>
              <div className="mt-2 grid grid-cols-3 gap-1.5 rounded-xl bg-parchment p-1">
                {TEXT_SIZES.map((size) => {
                  const selected = data.textSize === size.id;
                  return (
                    <button
                      key={size.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => onChange({ textSize: size.id })}
                      className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
                        selected
                          ? 'bg-ivory text-teal shadow-xs'
                          : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      {size.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Background & Typewriter */}
        <div className="card-paper space-y-5 rounded-3xl border border-hairline p-5 shadow-[var(--shadow-card)] sm:p-6">
          <h3 className="font-serif text-2xl font-semibold text-ink">
            Atmosphere & Motion
          </h3>

          <div>
            <p className="text-xs font-semibold text-ink-muted">Background Effect</p>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {LETTER_BACKGROUNDS.map((bg) => {
                const selected = data.background === bg.id;
                return (
                  <button
                    key={bg.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onChange({ background: bg.id })}
                    className={`flex min-h-[50px] flex-col items-start justify-center rounded-xl border px-3.5 py-2 text-left transition-colors ${
                      selected
                        ? 'border-teal bg-teal-soft/55 text-ink'
                        : 'border-hairline bg-ivory text-ink hover:border-gold/70'
                    }`}
                  >
                    <span className="text-xs font-semibold">{bg.label}</span>
                    <span className="text-[11px] text-ink-subtle">{bg.hint}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 rounded-2xl border border-hairline bg-ivory px-4 py-3.5">
            <div>
              <p className="text-sm font-semibold text-ink">Typewriter Reveal</p>
              <p className="text-xs text-ink-muted">
                Watch the letter write itself out with a Replay button.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={data.typewriter}
              aria-label="Toggle typewriter reveal"
              onClick={() => onChange({ typewriter: !data.typewriter })}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                data.typewriter ? 'bg-teal' : 'bg-hairline'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 rounded-full bg-ivory shadow-xs transition-transform ${
                  data.typewriter ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Right column: Sticky Live Preview */}
      <div className="lg:sticky lg:top-24 lg:col-span-6">
        <div className="mb-3 flex items-center justify-between">
          <p className="font-hand text-xl font-medium text-rose-deep">
            Live Stationery Preview
          </p>
          <span className="text-xs text-ink-subtle">Updates as you type</span>
        </div>
        <LetterPaperPreview data={data} chapterIndex={chapterIndex} showControls />
      </div>
    </div>
  );
}
