import { buildCutoutTitleTiles } from '../../utils/scrapbookStationery';

interface CutoutScrapbookTitleProps {
  title: string;
  isDark?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function CutoutScrapbookTitle({
  title,
  isDark = false,
  size = 'md',
}: CutoutScrapbookTitleProps) {
  const words = title.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return null;

  const sizeClass =
    size === 'sm'
      ? 'px-1.5 py-0.5 text-sm sm:text-base'
      : size === 'lg'
        ? 'px-2.5 py-1 text-xl sm:text-3xl'
        : 'px-2 py-0.5 text-lg sm:text-2xl';

  let runningOffset = 0;

  return (
    <div
      data-testid="cutout-scrapbook-title"
      aria-label={title}
      className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 py-1"
    >
      {words.map((word, wIdx) => {
        const tiles = buildCutoutTitleTiles(word);
        const startOffset = runningOffset;
        runningOffset += tiles.length + 1;

        return (
          <span key={`${word}-${wIdx}`} className="inline-flex items-center gap-[3px]">
            {tiles.map((tile, cIdx) => {
              const fontClass =
                tile.fontClass === 'hand'
                  ? 'font-hand font-bold'
                  : tile.fontClass === 'serif'
                    ? 'font-serif font-bold'
                    : 'font-sans font-extrabold uppercase tracking-tight';

              const extraTilt = ((startOffset + cIdx) % 3 === 0 ? -1 : 1) * 1.1;

              return (
                <span
                  key={`${wIdx}-${cIdx}`}
                  aria-hidden="true"
                  className={`inline-block rounded-[3px] border leading-none ${fontClass} ${sizeClass}`}
                  style={{
                    backgroundColor: tile.bg,
                    color: tile.fg,
                    borderColor: isDark
                      ? 'rgba(255,255,255,0.22)'
                      : 'rgba(44,38,39,0.14)',
                    transform: `rotate(${(tile.rotateDeg + extraTilt).toFixed(1)}deg) translateY(${tile.offsetY * 1.5}px)`,
                    boxShadow: isDark
                      ? '0 4px 10px rgba(0,0,0,0.45)'
                      : '0 3px 7px rgba(44,38,39,0.16)',
                  }}
                >
                  {tile.char}
                </span>
              );
            })}
          </span>
        );
      })}
    </div>
  );
}
