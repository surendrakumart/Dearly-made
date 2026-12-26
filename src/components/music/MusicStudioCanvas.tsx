import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  Bell,
  Disc3,
  Music,
  Music2,
  Pause,
  Piano,
  Play,
  PlayCircle,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { GiftMood } from '../../utils/giftProject';
import {
  DEFAULT_YOUTUBE_LABEL,
  buildYouTubeWatchUrl,
  extractYouTubeVideoId,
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
import { prepareLocalAudioMedia } from '../../lib/mediaUpload';
import { SpotifyVinylSleeveCard } from './SpotifyVinylSleeveCard';
import { YouTubeKeepsakePlayer } from './YouTubeKeepsakePlayer';
import { MusicDockPopover } from './MusicDockPopover';
import { AdvancedOptionsAccordion } from '../studio/AdvancedOptionsAccordion';

interface MusicStudioCanvasProps {
  data: MusicChapterData;
  mood: GiftMood;
  onUpdateMusic: (updater: (prev: MusicChapterData) => MusicChapterData) => void;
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
    case 'piano':
      return <Piano className={cls} aria-hidden="true" />;
    case 'strings':
      return <Music2 className={cls} aria-hidden="true" />;
    case 'guitar':
      return <Music className={cls} aria-hidden="true" />;
    case 'harp':
      return <Sparkles className={cls} aria-hidden="true" />;
    case 'chime':
      return <Bell className={cls} aria-hidden="true" />;
    case 'silent':
    default:
      return <VolumeX className={cls} aria-hidden="true" />;
  }
}

export function MusicStudioCanvas({
  data,
  mood,
  onUpdateMusic,
}: MusicStudioCanvasProps) {
  const selectedTrack = resolveAmbientTrack(data);
  const bgmRef = useRef<AmbientChimeController | null>(null);
  const [previewingTrack, setPreviewingTrack] =
    useState<AmbientBgmTrackId | null>(null);
  const [ytUrlInput, setYtUrlInput] = useState<string>(
    data.youtubeTrack?.url ?? ''
  );
  const [ytLabelInput, setYtLabelInput] = useState<string>(
    data.youtubeTrack?.label ?? DEFAULT_YOUTUBE_LABEL
  );
  const [ytError, setYtError] = useState<string | null>(null);
  const [musicAudioUploading, setMusicAudioUploading] = useState(false);
  const [musicStatusNotice, setMusicStatusNotice] = useState<string | null>(null);
  const [musicAudioError, setMusicAudioError] = useState<string | null>(null);

  const handleMusicAudioFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setMusicAudioError(null);
    setMusicAudioUploading(true);
    try {
      const result = await prepareLocalAudioMedia(file);
      onUpdateMusic((prev) => ({
        ...prev,
        voiceNote: {
          audioUrl: result.url,
          label: prev.voiceNote?.label || 'Listen before you read ♥',
          source: 'uploaded',
          uploadMode: result.mode,
        },
      }));
      setMusicStatusNotice(null);
    } catch (err) {
      setMusicAudioError(
        err instanceof Error ? err.message : 'Could not add audio file.'
      );
    } finally {
      setMusicAudioUploading(false);
      event.target.value = '';
    }
  };

  const handleSaveYouTube = () => {
    const videoId = extractYouTubeVideoId(ytUrlInput);
    if (!videoId) {
      setYtError(
        'Paste a valid YouTube song or video link (e.g. https://youtu.be/... or youtube.com/watch?v=...).'
      );
      return;
    }
    setYtError(null);
    const cleanLabel = ytLabelInput.trim() || DEFAULT_YOUTUBE_LABEL;
    onUpdateMusic((prev) => ({
      ...prev,
      youtubeTrack: {
        videoId,
        url: buildYouTubeWatchUrl(videoId),
        label: cleanLabel,
      },
    }));
  };

  const handleRemoveYouTube = () => {
    setYtUrlInput('');
    setYtLabelInput(DEFAULT_YOUTUBE_LABEL);
    setYtError(null);
    onUpdateMusic((prev) => ({
      ...prev,
      youtubeTrack: null,
    }));
  };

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
          Soundtrack &amp; Instrumental Music
        </p>
        <p className="mt-0.5 text-xs text-ink-muted">
          Choose a gentle built-in instrumental loop, then curate Spotify songs below
        </p>
      </div>

      {/* SECTION 1 (TOP): BUILT-IN INSTRUMENTAL BACKGROUND MUSIC PICKER */}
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
                Instrumental Music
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
          aria-label="Instrumental background music"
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
      {data.tracks.length > 0 && (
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
            <span className="text-sm font-medium text-ink-subtle tabular-nums">
              {data.tracks.length} {data.tracks.length === 1 ? 'song' : 'songs'}
            </span>
          </div>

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
        </section>
      )}

      {/* INLINE MUSIC, SPOTIFY & VOICE CONTROLS */}
      <section
        aria-label="Add Spotify songs and voice notes"
        data-testid="music-inline-controls"
        className="mt-6 w-full max-w-xl rounded-3xl border border-[#D8C39E] bg-[#FAF7F0] p-4 shadow-[0_14px_30px_-18px_rgba(25,39,30,0.22)] sm:p-5"
      >
        <MusicDockPopover
          inline
          data={data}
          mood={mood}
          uploadingAudio={musicAudioUploading}
          statusNotice={musicStatusNotice}
          uploadError={musicAudioError}
          onAudioFileChange={handleMusicAudioFileChange}
          onUploadingAudioChange={setMusicAudioUploading}
          onStatusNoticeChange={setMusicStatusNotice}
          onUploadErrorChange={setMusicAudioError}
          onUpdateMusic={onUpdateMusic}
        />
      </section>
      {/* SECTION 3: YOUTUBE SONG / VIDEO EMBED tucked inside Advanced options */}
      <div className="mt-6 w-full max-w-xl">
        <AdvancedOptionsAccordion
          testId="music-advanced-options"
          label="Advanced options"
          summary={
            data.youtubeTrack
              ? 'YouTube track attached'
              : 'Add YouTube song or clip'
          }
          defaultOpen={Boolean(data.youtubeTrack)}
        >
          <section
            aria-labelledby="studio-youtube-heading"
            data-testid="studio-youtube-section"
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <PlayCircle className="h-4 w-4 text-[#8E2A3C]" aria-hidden="true" />
                  <h2
                    id="studio-youtube-heading"
                    className="font-serif text-xl font-semibold text-ink"
                  >
                    YouTube Song or Video
                  </h2>
                </div>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Embed a favorite YouTube song or clip — pauses background ambience &amp; Spotify automatically when played
                </p>
              </div>
              {data.youtubeTrack && (
                <button
                  type="button"
                  data-testid="studio-youtube-remove-btn"
                  onClick={handleRemoveYouTube}
                  className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50/75 px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                  <span>Remove</span>
                </button>
              )}
            </div>

            <div className="space-y-2.5">
              <div>
                <label
                  htmlFor="studio-youtube-url-input"
                  className="block text-[11px] font-semibold text-ink"
                >
                  YouTube Link
                </label>
                <div className="mt-1 flex gap-2">
                  <input
                    id="studio-youtube-url-input"
                    data-testid="studio-youtube-url-input"
                    type="url"
                    value={ytUrlInput}
                    onChange={(e) => {
                      setYtUrlInput(e.target.value);
                      if (ytError) setYtError(null);
                    }}
                    placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                    className="min-w-0 flex-1 rounded-xl border border-[#D8C39E] bg-white px-3 py-2 text-xs text-ink focus:border-[#233529] focus:outline-none"
                  />
                  <button
                    type="button"
                    data-testid="studio-youtube-save-btn"
                    onClick={handleSaveYouTube}
                    className="shrink-0 rounded-xl bg-[#233529] px-4 py-2 text-xs font-semibold text-[#FAF7F0] transition-colors hover:bg-[#19271E]"
                  >
                    {data.youtubeTrack ? 'Update' : 'Add'}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="studio-youtube-label-input"
                  className="block text-[11px] font-semibold text-ink"
                >
                  Short Label
                </label>
                <input
                  id="studio-youtube-label-input"
                  data-testid="studio-youtube-label-input"
                  type="text"
                  maxLength={80}
                  value={ytLabelInput}
                  onChange={(e) => {
                    const nextLabel = e.target.value;
                    setYtLabelInput(nextLabel);
                    if (data.youtubeTrack) {
                      onUpdateMusic((prev) =>
                        prev.youtubeTrack
                          ? {
                              ...prev,
                              youtubeTrack: {
                                ...prev.youtubeTrack,
                                label: nextLabel || DEFAULT_YOUTUBE_LABEL,
                              },
                            }
                          : prev
                      );
                    }
                  }}
                  placeholder={DEFAULT_YOUTUBE_LABEL}
                  className="mt-1 w-full rounded-xl border border-[#D8C39E] bg-white px-3 py-2 text-xs text-ink focus:border-[#233529] focus:outline-none"
                />
              </div>

              {ytError && (
                <p className="text-xs font-medium text-rose-700">{ytError}</p>
              )}

              {data.youtubeTrack && (
                <div className="pt-2">
                  <YouTubeKeepsakePlayer
                    track={data.youtubeTrack}
                    testId="studio-youtube-preview-player"
                  />
                </div>
              )}
            </div>
          </section>
        </AdvancedOptionsAccordion>
      </div>
    </div>
  );
}
