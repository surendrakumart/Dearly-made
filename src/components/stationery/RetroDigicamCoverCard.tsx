import { Music2 } from 'lucide-react';
import type { RetroDigicamCoverConfig } from '../../utils/scrapbookStationery';
import { CutoutScrapbookTitle } from './CutoutScrapbookTitle';

interface RetroDigicamCoverCardProps {
  config: RetroDigicamCoverConfig;
  title: string;
  fallbackPhotoUrl?: string;
  isDark?: boolean;
  onPlayOurSong?: () => void;
  hasSongTarget?: boolean;
}

export function RetroDigicamCoverCard({
  config,
  title,
  fallbackPhotoUrl,
  isDark = false,
  onPlayOurSong,
  hasSongTarget = true,
}: RetroDigicamCoverCardProps) {
  const displayPhoto = config.photoUrl.trim() || fallbackPhotoUrl?.trim() || '';
  const displayDate =
    config.dateStamp.trim() ||
    new Date().toLocaleDateString('en-US', {
      month: '2-digit',
      day: '2-digit',
      year: '2-digit',
    });

  return (
    <div
      data-testid="retro-digicam-cover"
      className="mx-auto flex w-full max-w-xl flex-col items-center gap-4"
    >
      {config.showCutoutTitle && title.trim() && (
        <CutoutScrapbookTitle title={title} isDark={isDark} size="md" />
      )}

      {/* Metallic silver point-and-shoot retro digital camera body */}
      <div className="relative w-full max-w-[440px] rounded-[26px] border border-[#AEB4BA] bg-gradient-to-b from-[#EAECEF] via-[#D6DBE0] to-[#BFC5CC] p-3.5 shadow-[0_24px_48px_-22px_rgba(15,18,22,0.58),inset_0_1px_1px_rgba(255,255,255,0.85)] sm:p-4">
        {/* Top metallic camera deck: shutter nub, flash indicator, branding */}
        <div className="mb-2.5 flex items-center justify-between px-1.5">
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-block h-2.5 w-2.5 rounded-full bg-gradient-to-br from-[#6EE7B7] to-[#10B981] shadow-[0_0_8px_rgba(16,185,129,0.65)]"
            />
            <span className="font-mono text-[10px] font-bold tracking-[0.22em] text-[#4B525A]">
              ADORELET DIGICAM · 4.2MP
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="h-2.5 w-7 rounded-full border border-[#8E959D] bg-gradient-to-b from-[#F8FAFC] to-[#CBD2D9]"
            />
            <span
              aria-hidden="true"
              className="h-3 w-3 rounded-full border border-[#6D747C] bg-[#2D3238]"
            />
          </div>
        </div>

        {/* Recessed LCD Screen Bezel */}
        <div className="relative overflow-hidden rounded-2xl border-[3px] border-[#252A30] bg-[#14171B] shadow-[inset_0_2px_10px_rgba(0,0,0,0.8)]">
          {/* Top LCD HUD overlay */}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between bg-gradient-to-b from-black/65 via-black/25 to-transparent px-3 py-2 font-mono text-[10px] font-semibold tracking-wider text-[#FAF7F0]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#EF4444]" />
              <span>REC</span>
              <span className="opacity-70">1080P</span>
            </span>

            <span className="inline-flex items-center gap-1.5">
              <span className="opacity-80">AUTO</span>
              {/* Crisp pixel battery icon */}
              <span
                aria-hidden="true"
                className="inline-flex h-2.5 w-5 items-center rounded-[2px] border border-white/80 p-[1.5px]"
              >
                <span className="h-full w-3/4 rounded-[1px] bg-[#A7F3D0]" />
              </span>
            </span>
          </div>

          {/* Photo Viewport */}
          <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#1D2228]">
            {displayPhoto ? (
              <img
                src={displayPhoto}
                alt={title || 'Gift cover memory'}
                className="h-full w-full object-cover contrast-[1.04] saturate-[0.95]"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#2B333C] via-[#1E252D] to-[#14191F] px-6 text-center">
                <span className="font-serif text-xl italic text-[#EAE0CE]">
                  {title || 'Our Keepsake'}
                </span>
                <span className="mt-1 font-mono text-[10px] uppercase tracking-[0.18em] text-[#A8B0BA]">
                  Captured in Memory
                </span>
              </div>
            )}

            {/* Subtle warm scanline/LCD sheen */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-20"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(0deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 1px, transparent 1px, transparent 3px)',
              }}
            />

            {/* Corner viewfinder brackets */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-3 border border-white/15"
            />
          </div>

          {/* Bottom LCD amber date stamp */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-between bg-gradient-to-t from-black/65 via-black/20 to-transparent px-3 pb-2 pt-4">
            <span className="font-mono text-[10px] tracking-widest text-white/75">
              F2.8 · ISO 200
            </span>
            <span
              className="font-mono text-xs font-bold tracking-[0.16em]"
              style={{
                color: '#FFAA4C',
                textShadow: '0 0 8px rgba(255, 149, 43, 0.72)',
              }}
            >
              {displayDate}
            </span>
          </div>
        </div>

        {/* Bottom camera chrome + clickable "Tap to play our song" sticker badge */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="h-5 w-5 rounded-full border border-[#8E959D] bg-gradient-to-b from-[#F4F6F8] to-[#C8CFD6] shadow-inner"
            />
            <span
              aria-hidden="true"
              className="h-3.5 w-3.5 rounded-full border border-[#8E959D] bg-[#D7DCE2]"
            />
            <span className="ml-1 font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-[#5B636B]">
              MENU / PLAY
            </span>
          </div>

          {hasSongTarget && (
            <button
              type="button"
              data-testid="digicam-play-song-sticker"
              onClick={onPlayOurSong}
              className="inline-flex min-h-[34px] -rotate-1 items-center gap-1.5 rounded-lg border border-[#D8C39E] bg-[#FAF7F0] px-3 py-1 text-xs font-semibold text-[#2C2627] shadow-[0_6px_14px_-6px_rgba(0,0,0,0.45)] transition-transform hover:rotate-0 hover:bg-[#F3ECDC] active:scale-95"
            >
              <Music2 className="h-3.5 w-3.5 text-[#A63A50]" aria-hidden="true" />
              <span>{config.stickerLabel}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
