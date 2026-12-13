import {
  buildSpotifyEmbedUrl,
  type SpotifyTrackItem,
} from '../../utils/chaptersMedia';

interface SpotifyVinylSleeveCardProps {
  track: SpotifyTrackItem;
  index: number;
  testId?: string;
}

export function SpotifyVinylSleeveCard({
  track,
  index,
  testId,
}: SpotifyVinylSleeveCardProps) {
  return (
    <div
      data-testid={testId}
      className="group relative overflow-hidden rounded-2xl border border-[#DFD1B7] bg-gradient-to-br from-[#FBF6EA] via-[#FFFDF8] to-[#F3E9D4] p-2 shadow-[0_8px_18px_-12px_rgba(44,38,39,0.22)]"
    >
      {/* Subtle sleeve header strip with thumb notch & tiny vinyl motif */}
      <div className="mb-1.5 flex items-center justify-between gap-2 px-1.5">
        <div className="flex min-w-0 items-center gap-2">
          <span
            aria-hidden="true"
            className="relative flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#2C2627]"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#E68FA3]" />
          </span>
          <span className="truncate font-hand text-base font-medium leading-none text-ink-muted">
            {track.note?.trim() || `Side B · Track 0${index + 1}`}
          </span>
        </div>

        <span
          aria-hidden="true"
          className="text-[10px] font-medium tracking-wide text-ink-subtle tabular-nums"
        >
          33 RPM
        </span>
      </div>

      {/* Compact 80px Spotify player nested inside the warm paper sleeve */}
      <div className="overflow-hidden rounded-xl border border-[#E5D8C1]/90 bg-[#181515]">
        <iframe
          title={track.note?.trim() || `Spotify track ${index + 1}`}
          src={buildSpotifyEmbedUrl(track.trackId)}
          width="100%"
          height="80"
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          loading="lazy"
          className="block w-full border-0"
        />
      </div>
    </div>
  );
}
