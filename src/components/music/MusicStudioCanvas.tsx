import { Disc3, Music2 } from 'lucide-react';
import type { GiftMood } from '../../utils/giftProject';
import type { MusicChapterData } from '../../utils/chaptersMedia';
import { VintageCassettePlayer } from './VintageCassettePlayer';
import { SpotifyVinylSleeveCard } from './SpotifyVinylSleeveCard';

interface MusicStudioCanvasProps {
  data: MusicChapterData;
  mood: GiftMood;
  onUpdateMusic: (updater: (prev: MusicChapterData) => MusicChapterData) => void;
  onOpenMusicPicker: () => void;
}

export function MusicStudioCanvas({
  data,
  mood,
  onUpdateMusic,
  onOpenMusicPicker,
}: MusicStudioCanvasProps) {
  return (
    <div
      data-testid="music-studio-canvas"
      className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center px-4 pb-6 pt-3 sm:px-6"
    >
      <div className="mb-5 text-center">
        <p className="font-hand text-2xl font-medium text-rose-deep">
          Music &amp; Voice Keepsake
        </p>
        <p className="mt-0.5 text-xs text-ink-muted">
          Record a personal voice tape, curate Spotify songs, or add gentle music-box chimes
        </p>
      </div>

      {/* Vintage Cassette Player for Voice Note / Uploaded Audio */}
      <VintageCassettePlayer
        voiceNote={data.voiceNote}
        mood={mood}
        ambientEnabled={data.ambientEnabled}
        editableLabel={Boolean(data.voiceNote)}
        onLabelChange={(nextLabel) =>
          onUpdateMusic((prev) =>
            prev.voiceNote
              ? { ...prev, voiceNote: { ...prev.voiceNote, label: nextLabel } }
              : prev
          )
        }
        onEmptyAction={onOpenMusicPicker}
      />

      {/* Soundtrack of Us — Playable Spotify Track Stack in Vinyl Sleeves */}
      <div className="mt-8 w-full max-w-lg">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Disc3 className="h-4 w-4 text-teal" aria-hidden="true" />
            <h2 className="font-serif text-xl font-semibold text-ink">
              Soundtrack of Us
            </h2>
          </div>
          <span className="text-xs font-medium text-ink-subtle tabular-nums">
            {data.tracks.length} {data.tracks.length === 1 ? 'song' : 'songs'}
          </span>
        </div>

        {data.tracks.length === 0 ? (
          <div className="card-paper flex flex-col items-center rounded-2xl border border-dashed border-hairline px-5 py-7 text-center">
            <Music2 className="h-6 w-6 text-rose-deep/80" aria-hidden="true" />
            <p className="mt-2 text-xs text-ink-muted">
              Paste 1–6 Spotify track links in the Music tab below to build your playable mixtape.
            </p>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={onOpenMusicPicker}
              className="mt-3.5 inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-hairline bg-ivory px-4 py-1.5 text-xs font-semibold text-ink hover:border-teal/70 hover:text-teal"
            >
              <span>Add Spotify Songs</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3" data-testid="studio-spotify-stack">
            {data.tracks.map((track, idx) => (
              <SpotifyVinylSleeveCard
                key={track.id}
                track={track}
                index={idx}
                testId={`spotify-embed-card-${idx}`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
