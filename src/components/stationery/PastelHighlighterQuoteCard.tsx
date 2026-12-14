import {
  PASTEL_HIGHLIGHT_SWATCHES,
  parseHighlighterSegments,
} from '../../utils/scrapbookStationery';

interface PastelHighlighterQuoteCardProps {
  text: string;
  isDark?: boolean;
  compact?: boolean;
}

export function PastelHighlighterQuoteCard({
  text,
  isDark = false,
  compact = false,
}: PastelHighlighterQuoteCardProps) {
  const segments = parseHighlighterSegments(text.trim());
  if (segments.length === 0) return null;

  return (
    <div
      data-testid="pastel-highlighter-quote-card"
      className={`relative mx-auto w-full ${compact ? 'max-w-lg' : 'max-w-xl'}`}
    >
      {/* Subtle translucent washi strip holding the torn note */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-2.5 left-1/2 z-10 h-5 w-24 -translate-x-1/2 -rotate-1 rounded-[2px]"
        style={{
          background: isDark
            ? 'rgba(216, 195, 158, 0.34)'
            : 'rgba(197, 209, 198, 0.72)',
          boxShadow: '0 2px 6px rgba(0,0,0,0.08)',
        }}
      />

      {/* Torn-edge stationery note */}
      <div
        className={`relative overflow-hidden rounded-2xl border px-6 py-7 text-center sm:px-9 sm:py-8 ${
          isDark
            ? 'border-[#D8C39E]/30 bg-[#1B1F2E]/88 text-[#FAF7F0] shadow-[0_18px_40px_-18px_rgba(0,0,0,0.55)] backdrop-blur-md'
            : 'border-[#D8C39E]/65 bg-[#FAF7F0] text-[#2C2627] shadow-[0_14px_34px_-16px_rgba(44,38,39,0.22)]'
        }`}
        style={{
          clipPath:
            'polygon(0% 1.5%, 4% 0%, 10% 1.8%, 17% 0.4%, 25% 1.6%, 34% 0%, 42% 1.4%, 51% 0.3%, 61% 1.7%, 70% 0.2%, 79% 1.5%, 88% 0.3%, 95% 1.6%, 100% 0.4%, 100% 98.4%, 95% 100%, 87% 98.5%, 78% 99.8%, 68% 98.3%, 59% 99.7%, 49% 98.5%, 39% 99.9%, 29% 98.4%, 19% 99.7%, 10% 98.5%, 3% 99.8%, 0% 98.6%)',
        }}
      >
        <p
          className={`mb-2 text-[10px] font-semibold uppercase tracking-[0.22em] ${
            isDark ? 'text-[#E3CFA9]/75' : 'text-[#8C7B65]'
          }`}
        >
          A Note Before You Begin
        </p>

        <blockquote
          className={`font-serif leading-relaxed ${
            compact ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-[1.85rem]'
          }`}
        >
          {segments.map((seg, idx) => {
            if (!seg.highlighted) {
              return <span key={idx}>{seg.text}</span>;
            }
            const swatch =
              PASTEL_HIGHLIGHT_SWATCHES[
                seg.colorIndex % PASTEL_HIGHLIGHT_SWATCHES.length
              ];
            return (
              <mark
                key={idx}
                data-highlighted="true"
                className="inline rounded-[4px] px-1 py-0.5 text-current"
                style={{
                  backgroundImage: `linear-gradient(104deg, transparent 0%, ${
                    isDark ? swatch.darkBg : swatch.bg
                  } 7%, ${isDark ? swatch.darkBg : swatch.bg} 93%, transparent 100%)`,
                  backgroundColor: 'transparent',
                  boxDecorationBreak: 'clone',
                  WebkitBoxDecorationBreak: 'clone',
                }}
              >
                {seg.text}
              </mark>
            );
          })}
        </blockquote>
      </div>
    </div>
  );
}
