import { useEffect, useRef, useState } from 'react';
import {
  CloudRain,
  Disc3,
  Music2,
  Pause,
  Piano,
  Play,
  Sparkles,
  Trees,
  Volume2,
  VolumeX,
  Waves,
  Wind,
} from 'lucide-react';
import type { GiftMood } from '../../utils/giftProject';
import {
  resolveAmbientTrack,
  type MusicChapterData,
} from '../../utils/chaptersMedia';
import {
  AMBIENT_BGM_OPTIONS,
  createAmbientChimeController,
  type AmbientBgmOption,
  type AmbientBgmTrackId,
  type AmbientChimeController,
} from '../../utils/ambientChime';
import { audioCoordinator } from '../../utils/audioCoordinator';
import { SpotifyVinylSleeveCard } from './SpotifyVinylSleeveCard';

interface MusicStudioCanvasProps {
  data: MusicChapterData;
  mood: GiftMood;
  onUpdateMusic: (updater: (prev: MusicChapterData) => MusicChapterData) => void;
  onOpenMusicPicker: () => void;
}

function AmbientTrackIcon({
  icon,
  active,
}: {
  icon: AmbientBgmOption['icon'];
  active: boolean;
}) {
  const cls = `h-4 w-4 shrink-0 ${active ? 'text-[#FAF7F0]' : 'text-[#233329]'}`;
  switch (icon) {
    case 'chime':
      return <Sparkles className={cls} aria-hidden="true" />;
    case 'rain':
      return <CloudRain className={cls} aria-hidden="true" />;
    case 'hush':
      return <Wind className={cls} aria-hidden="true" />;
    case 'forest':
      return <Trees className={cls} aria-hidden="true" />;
    case 'ocean':
      return <Waves className={cls} aria-hidden="true" />;
    case 'piano':
      return <Piano className={cls} aria-hidden="true" />;
    case 'silent':
    default:
      return <VolumeX className={cls} aria-hidden="true" />;
  }
}

export function MusicStudioCanvas({
  data,
  mood,
  onUpdateMusic,
  onOpenMusicPicker,
}: MusicStudioCanvasProps) {
  const selectedTrack = resolveAmbientTrack(data);
  const bgmRef = useRef<AmbientChimeController | null>(null);
  const [previewingTrack, setPreviewingTrack] =
    useState<AmbientBgmTrackId | null>(null);

  useEffect(() => {
    const unregister = audioCoordinator.registerBgm({
      pause: () => {
        bgmRef.current?.fadeOutAndStop();
        setPreviewingTrack(null);
      },
    });
    return () => {
      unregister();
      bgmRef.current?.stop();
    };
  }, []);

  const startPreview = (trackId: AmbientBgmTrackId) => {
    if (!bgmRef.current) {
      bgmRef.current = createAmbientChimeController();
    }
    if (trackId === 'none') {
      bgmRef.current.fadeOutAndStop();
      setPreviewingTrack(null);
      return;
    }
    audioCoordinator.notifyBgmStarted();
    bgmRef.current.start(mood, trackId);
    setPreviewingTrack(trackId);
  };

  const stopPreview = () => {
    bgmRef.current?.fadeOutAndStop();
    setPreviewingTrack(null);
  };

  const handleSelectTrack = (trackId: AmbientBgmTrackId) => {
    onUpdateMusic((prev) => ({
      ...prev,
      ambientTrack: trackId,
      ambientEnabled: trackId !== 'none',
    }));

    if (trackId === 'none') {
      stopPreview();
    } else if (previewingTrack !== null) {
      startPreview(trackId);
    }
  };

  const handleTogglePreview = (trackId: AmbientBgmTrackId) => {
    if (trackId === 'none') return;
    if (previewingTrack === trackId) {
      stopPreview();
    } else {
      handleSelectTrack(trackId);
      startPreview(trackId);
    }
  };

  return (
    <div
      data-testid="music-studio-canvas"
      className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center px-4 pb-6 pt-3 sm:px-6"
    >
      <div className="mb-5 text-center">
        <p className="font-hand text-2xl font-medium text-rose-deep">
          Soundtrack &amp; Background Ambience
        </p>
        <p className="mt-0.5 text-xs text-ink-muted">
          Choose a gentle built-in background soundscape, then curate Spotify songs below
        </p>
      </div>

      {/* SECTION 1 (TOP): BUILT-IN SOOTHING & NATURE BACKGROUND MUSIC PICKER */}
      <section
        aria-labelledby="studio-bgm-heading"
        data-testid="studio-ambient-bgm-section"
        className="w-full max-w-xl rounded-3xl border border-[#D8C39E] bg-[#FAF7F0] p-4 shadow-[0_14px_30px_-18px_rgba(25,39,30,0.22)] sm:p-5"
      >
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Volume2 className="h-4 w-4 text-[#233329]" aria-hidden="true" />
              <h2
                id="studio-bgm-heading"
                className="font-serif text-xl font-semibold text-ink"
              >
                Background Ambience
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-ink-muted">
              Plays softly in the background when your gift opens — pauses automatically if a Spotify song plays
            </p>
          </div>

          {previewingTrack && (
            <button
              type="button"
              data-testid="studio-bgm-stop-preview"
              onClick={stopPreview}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[#233329]/25 bg-[#233329] px-3 py-1 text-xs font-semibold text-[#FAF7F0] transition-colors hover:bg-[#19271E]"
            >
              <Pause className="h-3 w-3 fill-current" aria-hidden="true" />
              <span>Stop Preview</span>
            </button>
          )}
        </div>

        <div
          role="radiogroup"
          aria-label="Background ambience soundscapes"
          className="grid grid-cols-1 gap-2 sm:grid-cols-2"
        >
          {AMBIENT_BGM_OPTIONS.map((option) => {
            const isSelected = selectedTrack === option.id;
            const isPreviewing = previewingTrack === option.id;

            return (
              <div
                key={option.id}
                data-testid={`studio-bgm-option-${option.id}`}
                data-selected={isSelected ? 'true' : 'false'}
                className={`flex items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 transition-colors ${
                  isSelected
                    ? 'border-[#233329] bg-[#233329] text-[#FAF7F0] shadow-xs'
                    : 'border-[#D8C39E]/75 bg-[#FCF9F2] text-ink hover:border-[#C4A468]'
                }`}
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => handleSelectTrack(option.id)}
                  className="flex min-w-0 flex-1 items-center gap-2.5 text-left focus:outline-none"
                >
                  <span
                    className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${
                      isSelected
                        ? 'border-[#FAF7F0]/25 bg-[#FAF7F0]/15'
                        : 'border-[#D8C39E]/70 bg-[#FAF7F0]'
                    }`}
                  >
                    <AmbientTrackIcon icon={option.icon} active={isSelected} />
                  </span>
                  <span className="min-w-0">
                    <span
                      className={`block truncate text-xs font-semibold ${
                        isSelected ? 'text-[#FAF7F0]' : 'text-ink'
                      }`}
                    >
                      {option.label}
                    </span>
                    <span
                      className={`block truncate text-[11px] ${
                        isSelected ? 'text-[#FAF7F0]/75' : 'text-ink-muted'
                      }`}
                    >
                      {option.description}
                    </span>
                  </span>
                </button>

                {option.id !== 'none' && (
                  <button
                    type="button"
                    data-testid={`studio-bgm-preview-${option.id}`}
                    aria-label={
                      isPreviewing
                        ? `Stop ${option.label} preview`
                        : `Preview ${option.label}`
                    }
                    onClick={(e) => {
                      e.stopPropagation();
                      handleTogglePreview(option.id);
                    }}
                    className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors ${
                      isSelected
                        ? 'border-[#FAF7F0]/35 bg-[#FAF7F0]/15 text-[#FAF7F0] hover:bg-[#FAF7F0]/25'
                        : 'border-[#D8C39E] bg-[#FAF7F0] text-[#233329] hover:border-[#233329]'
                    }`}
                  >
                    {isPreviewing ? (
                      <Pause className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    ) : (
                      <Play className="h-3.5 w-3.5 translate-x-0.5 fill-current" aria-hidden="true" />
                    )}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 2 (BELOW BGM): SPOTIFY SONGS — PLAYABLE VINYL SLEEVES */}
      <section
        aria-labelledby="studio-spotify-heading"
        data-testid="studio-spotify-section"
        className="mt-7 w-full max-w-xl"
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Disc3 className="h-4 w-4 text-teal" aria-hidden="true" />
            <h2
              id="studio-spotify-heading"
              className="font-serif text-xl font-semibold text-ink"
            >
              Spotify Songs
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-ink-subtle tabular-nums">
              {data.tracks.length} {data.tracks.length === 1 ? 'song' : 'songs'}
            </span>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={onOpenMusicPicker}
              className="inline-flex min-h-[32px] items-center gap-1 rounded-full border border-[#D8C39E] bg-[#FAF7F0] px-3 py-1 text-xs font-semibold text-ink transition-colors hover:border-[#233329]"
            >
              <span>Manage Songs</span>
            </button>
          </div>
        </div>

        {data.tracks.length === 0 ? (
          <div className="card-paper flex flex-col items-center rounded-2xl border border-dashed border-[#D8C39E] bg-[#FAF7F0] px-5 py-7 text-center">
            <Music2 className="h-6 w-6 text-rose-deep/80" aria-hidden="true" />
            <p className="mt-2 text-xs text-ink-muted">
              Paste 1–6 Spotify track links in the Music tab below to build your playable soundtrack.
            </p>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={onOpenMusicPicker}
              className="mt-3.5 inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#D8C39E] bg-[#FCF9F2] px-4 py-1.5 text-xs font-semibold text-ink hover:border-[#233329] hover:text-[#233329]"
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
      </section>
    </div>
  );
}
