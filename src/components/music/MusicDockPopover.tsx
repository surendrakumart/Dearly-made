import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Loader2,
  Mic,
  Music2,
  Plus,
  Sparkles,
  Square,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  MIC_BLOCKED_NOTICE,
  audioExtensionForMimeType,
  classifyMicrophoneError,
  isCloudinaryConfigured,
  prepareLocalAudioMedia,
  selectSupportedAudioMimeType,
} from '../../lib/mediaUpload';
import type { GiftMood } from '../../utils/giftProject';
import {
  MAX_SPOTIFY_TRACKS,
  MAX_VOICE_SECONDS,
  addSpotifyTrack,
  moveSpotifyTrack,
  removeSpotifyTrack,
  resolveAmbientTrack,
  type MusicChapterData,
} from '../../utils/chaptersMedia';
import {
  AMBIENT_BGM_OPTIONS,
  createAmbientChimeController,
  type AmbientBgmTrackId,
  type AmbientChimeController,
} from '../../utils/ambientChime';
import { audioCoordinator } from '../../utils/audioCoordinator';

type MusicSubTab = 'ambience' | 'spotify' | 'voice';

const MIC_REQUEST_TIMEOUT_MS = 3000;

interface MusicDockPopoverProps {
  data: MusicChapterData;
  mood: GiftMood;
  uploadingAudio: boolean;
  statusNotice: string | null;
  uploadError: string | null;
  onAudioFileChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onUploadingAudioChange: (busy: boolean) => void;
  onStatusNoticeChange: (notice: string | null) => void;
  onUploadErrorChange: (err: string | null) => void;
  onUpdateMusic: (updater: (prev: MusicChapterData) => MusicChapterData) => void;
  onClose?: () => void;
  inline?: boolean;
}

export function MusicDockPopover({
  data,
  mood,
  uploadingAudio,
  statusNotice,
  uploadError,
  onAudioFileChange,
  onUploadingAudioChange,
  onStatusNoticeChange,
  onUploadErrorChange,
  onUpdateMusic,
  onClose,
  inline = false,
}: MusicDockPopoverProps) {
  const [subTab, setSubTab] = useState<MusicSubTab>('spotify');
  const [requestingMic, setRequestingMic] = useState(false);
  const [recording, setRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [micNotice, setMicNotice] = useState<string | null>(null);

  const [spotifyInput, setSpotifyInput] = useState('');
  const [spotifyError, setSpotifyError] = useState<string | null>(null);

  const [previewingChime, setPreviewingChime] = useState(false);

  const isMountedRef = useRef(true);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const elapsedRef = useRef(0);
  const chimeRef = useRef<AmbientChimeController | null>(null);

  const cloudinaryReady = isCloudinaryConfigured();

  const stopTracksAndTimer = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore track stop errors
        }
      });
      streamRef.current = null;
    }
  };

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        try {
          recorderRef.current.stop();
        } catch {
          // Ignore stop errors during unmount
        }
      }
      stopTracksAndTimer();
      chimeRef.current?.stop();
    };
  }, []);

  const handleStopRecording = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      try {
        recorderRef.current.stop();
      } catch {
        stopTracksAndTimer();
      }
    } else {
      stopTracksAndTimer();
    }
    if (isMountedRef.current) {
      setRecording(false);
    }
  };

  const handleStartRecording = async () => {
    setMicNotice(null);
    onUploadErrorChange(null);

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setMicNotice(MIC_BLOCKED_NOTICE);
      return;
    }

    setRequestingMic(true);
    let timedOut = false;
    let timeoutId: number | null = null;

    try {
      const micPromise = navigator.mediaDevices.getUserMedia({ audio: true });
      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutId = window.setTimeout(() => {
          timedOut = true;
          const timeoutErr = new Error('Microphone request timed out');
          timeoutErr.name = 'SecurityError';
          reject(timeoutErr);
        }, MIC_REQUEST_TIMEOUT_MS);
      });

      // Prevent late-resolving getUserMedia from leaking an open mic stream after timeout
      micPromise
        .then((lateStream) => {
          if (timedOut || !isMountedRef.current) {
            lateStream.getTracks().forEach((track) => {
              try {
                track.stop();
              } catch {
                // Ignore
              }
            });
          }
        })
        .catch(() => {
          // Handled in the try/catch below
        });

      const stream = await Promise.race([micPromise, timeoutPromise]);
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
        timeoutId = null;
      }

      if (!isMountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      setRequestingMic(false);
      streamRef.current = stream;
      chunksRef.current = [];

      const preferredMime = selectSupportedAudioMimeType();
      let recorder: MediaRecorder;
      try {
        recorder = preferredMime
          ? new MediaRecorder(stream, { mimeType: preferredMime })
          : new MediaRecorder(stream);
      } catch {
        recorder = new MediaRecorder(stream);
      }

      recorderRef.current = recorder;

      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onerror = () => {
        stopTracksAndTimer();
        if (isMountedRef.current) {
          setRecording(false);
          setMicNotice(MIC_BLOCKED_NOTICE);
        }
      };

      recorder.onstop = async () => {
        const finalDuration = Math.max(1, elapsedRef.current);
        const resolvedMime =
          recorder.mimeType || preferredMime || 'audio/webm';
        const recordedChunks = chunksRef.current;
        chunksRef.current = [];

        stopTracksAndTimer();
        if (isMountedRef.current) {
          setRecording(false);
        }

        const blob = new Blob(recordedChunks, { type: resolvedMime });
        if (blob.size === 0) {
          if (isMountedRef.current) {
            setMicNotice(
              "No audio was captured. Try recording again or use 'Upload Audio' right next to this button."
            );
          }
          return;
        }

        // Immediately show a playable preview on the cassette player while uploading
        let tempPreviewUrl: string | null = null;
        if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
          tempPreviewUrl = URL.createObjectURL(blob);
          onUpdateMusic((prev) => ({
            ...prev,
            voiceNote: {
              audioUrl: tempPreviewUrl!,
              label: prev.voiceNote?.label || 'Listen before you read ♥',
              durationSec: finalDuration,
              source: 'recorded',
              uploadMode: 'local',
            },
          }));
        }

        onUploadingAudioChange(true);
        try {
          const ext = audioExtensionForMimeType(resolvedMime);
          const result = await prepareLocalAudioMedia(
            blob,
            `voice-note-${Date.now()}.${ext}`
          );
          onUpdateMusic((prev) => ({
            ...prev,
            voiceNote: {
              audioUrl: result.url,
              label: prev.voiceNote?.label || 'Listen before you read ♥',
              durationSec: finalDuration,
              source: 'recorded',
              uploadMode: result.mode,
            },
          }));
          onStatusNoticeChange(null);
        } catch (err) {
          onUploadErrorChange(
            err instanceof Error ? err.message : 'Could not save voice note.'
          );
        } finally {
          if (tempPreviewUrl) {
            URL.revokeObjectURL(tempPreviewUrl);
          }
          onUploadingAudioChange(false);
        }
      };

      elapsedRef.current = 0;
      setElapsedSec(0);
      setRecording(true);
      recorder.start(250);

      timerRef.current = window.setInterval(() => {
        elapsedRef.current += 1;
        if (isMountedRef.current) {
          setElapsedSec(elapsedRef.current);
        }
        if (elapsedRef.current >= MAX_VOICE_SECONDS) {
          handleStopRecording();
        }
      }, 1000);
    } catch (err) {
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
        timeoutId = null;
      }
      stopTracksAndTimer();
      if (isMountedRef.current) {
        setRequestingMic(false);
        setRecording(false);
        setMicNotice(classifyMicrophoneError(err));
      }
    }
  };

  const handleAddSpotify = (event: FormEvent) => {
    event.preventDefault();
    setSpotifyError(null);
    const result = addSpotifyTrack(data, spotifyInput);
    if (result.error) {
      setSpotifyError(result.error);
      return;
    }
    onUpdateMusic(() => result.data);
    setSpotifyInput('');
  };

  const selectedAmbientTrack = resolveAmbientTrack(data);

  const handleTogglePreviewChime = () => {
    if (selectedAmbientTrack === 'none') return;
    if (!chimeRef.current) {
      chimeRef.current = createAmbientChimeController();
    }
    if (previewingChime) {
      chimeRef.current.fadeOutAndStop();
      setPreviewingChime(false);
    } else {
      audioCoordinator.notifyBgmStarted();
      chimeRef.current.start(mood, selectedAmbientTrack);
      setPreviewingChime(true);
    }
  };

  const handleSelectAmbientTrack = (trackId: AmbientBgmTrackId) => {
    onUpdateMusic((prev) => ({
      ...prev,
      ambientTrack: trackId,
      ambientEnabled: trackId !== 'none',
    }));
    if (trackId === 'none') {
      chimeRef.current?.fadeOutAndStop();
      setPreviewingChime(false);
    } else if (previewingChime) {
      if (!chimeRef.current) {
        chimeRef.current = createAmbientChimeController();
      }
      audioCoordinator.notifyBgmStarted();
      chimeRef.current.start(mood, trackId);
    }
  };

  const audioUploadDisabled = uploadingAudio || recording;

  return (
    <div className="space-y-3.5">
      {/* Header + 3 Sub-tabs */}
      <div className="flex items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Music and voice sections"
          className="flex flex-wrap items-center gap-1"
        >
          {(
            [
              { id: 'ambience', label: 'Ambience' },
              {
                id: 'spotify',
                label: `Spotify (${data.tracks.length}/${MAX_SPOTIFY_TRACKS})`,
              },
              { id: 'voice', label: 'Voice Note' },
            ] as { id: MusicSubTab; label: string }[]
          ).map((tab) => {
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSubTab(tab.id)}
                className={`min-h-[34px] rounded-full px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-teal text-ivory'
                    : 'bg-parchment/70 text-ink-muted hover:text-ink'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {!inline && onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Music settings"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-parchment hover:text-ink sm:h-9 sm:w-9"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* SECTION 1: VOICE NOTE & AUDIO UPLOAD */}
      {subTab === 'voice' && (
        <div className="space-y-3">
          {statusNotice ? (
            <p
              role="status"
              data-testid="music-upload-status"
              className="rounded-xl border border-gold/55 bg-gold-soft/65 px-3 py-1.5 text-[11px] font-medium text-gold-deep"
            >
              {statusNotice}
            </p>
          ) : !cloudinaryReady ? (
            <p className="rounded-xl border border-gold/40 bg-gold-soft/45 px-3 py-1.5 text-[11px] font-medium text-gold-deep">
              Local preview mode — connect Cloudinary for live sharing
            </p>
          ) : null}

          {micNotice && (
            <div
              role="alert"
              data-testid="mic-blocked-notice"
              className="flex items-start gap-2 rounded-2xl border border-rose-deep/30 bg-rose-soft/45 px-3 py-2.5 text-xs leading-relaxed text-crimson"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-crimson"
                aria-hidden="true"
              />
              <p className="font-medium">{micNotice}</p>
            </div>
          )}

          {uploadError && (
            <p
              role="alert"
              className="rounded-xl border border-crimson/25 bg-rose-soft/45 px-3 py-1.5 text-xs font-medium text-crimson"
            >
              {uploadError}
            </p>
          )}

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {/* In-browser MediaRecorder button (immediate Requesting mic... spinner + 3s timeout guard) */}
            {recording ? (
              <button
                type="button"
                onClick={handleStopRecording}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl bg-crimson px-4 py-2.5 text-xs font-semibold text-ivory shadow-xs transition-colors hover:bg-rose-deep"
              >
                <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                <span className="tabular-nums">
                  Stop ({elapsedSec}s / {MAX_VOICE_SECONDS}s)
                </span>
              </button>
            ) : (
              <button
                type="button"
                disabled={uploadingAudio || requestingMic}
                onClick={handleStartRecording}
                data-testid="record-voice-btn"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl bg-teal px-4 py-2.5 text-xs font-semibold text-ivory shadow-xs transition-colors hover:bg-teal-dark disabled:opacity-70"
              >
                {requestingMic ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Mic className="h-4 w-4" aria-hidden="true" />
                )}
                <span>
                  {requestingMic
                    ? 'Requesting mic...'
                    : data.voiceNote
                      ? 'Re-record Voice (30s)'
                      : 'Record Voice (30s)'}
                </span>
              </button>
            )}

            {/* Direct native <input type="file"> full-button overlay */}
            <div
              data-testid="music-upload-audio-trigger"
              onPointerDown={(e) => e.stopPropagation()}
              className={`relative inline-flex min-h-[44px] items-center justify-center gap-2 overflow-hidden rounded-2xl border border-hairline bg-parchment/55 px-4 py-2.5 text-xs font-semibold text-ink pointer-events-auto transition-colors ${
                audioUploadDisabled
                  ? 'cursor-not-allowed opacity-55'
                  : 'cursor-pointer hover:border-teal/65 hover:bg-ivory'
              }`}
            >
              {uploadingAudio ? (
                <Loader2
                  className="h-4 w-4 animate-spin text-teal"
                  aria-hidden="true"
                />
              ) : (
                <Upload className="h-4 w-4 text-teal" aria-hidden="true" />
              )}
              <span>
                {uploadingAudio ? 'Saving audio…' : 'Upload Audio (5 MB)'}
              </span>
              <input
                type="file"
                accept="audio/*,.mp3,.wav,.m4a,.ogg,.webm"
                disabled={audioUploadDisabled}
                aria-label="Upload Audio"
                data-testid="music-audio-file-input"
                onChange={onAudioFileChange}
                className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
              />
            </div>
          </div>

          <p aria-live="polite" className="text-[11px] text-ink-muted">
            {uploadingAudio
              ? 'Saving voice note to your keepsake…'
              : 'MP3, WAV, M4A, OGG, or WebM up to 5 MB · Or record a 30s note'}
          </p>

          {/* Cassette Tape Label + Remove */}
          <div>
            <label
              htmlFor="cassette-label-input"
              className="block text-[11px] font-semibold text-ink-subtle"
            >
              Cassette Tape Label
            </label>
            <div className="mt-1 flex items-center gap-2">
              <input
                id="cassette-label-input"
                type="text"
                maxLength={60}
                value={data.voiceNote?.label ?? ''}
                disabled={!data.voiceNote}
                onChange={(e) =>
                  onUpdateMusic((prev) =>
                    prev.voiceNote
                      ? {
                          ...prev,
                          voiceNote: { ...prev.voiceNote, label: e.target.value },
                        }
                      : prev
                  )
                }
                placeholder="Listen before you read ♥"
                className="min-h-[40px] flex-1 rounded-xl border border-hairline bg-parchment/45 px-3 py-2 text-xs text-ink focus:border-teal focus:bg-ivory focus:outline-none disabled:opacity-55"
              />
              {data.voiceNote && (
                <button
                  type="button"
                  aria-label="Remove voice note"
                  onClick={() =>
                    onUpdateMusic((prev) => ({ ...prev, voiceNote: null }))
                  }
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-hairline bg-ivory text-crimson hover:bg-rose-soft/60"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: SPOTIFY "OUR TOP SONGS" */}
      {subTab === 'spotify' && (
        <div className="space-y-3">
          <form onSubmit={handleAddSpotify} className="flex items-center gap-2">
            <input
              type="url"
              aria-label="Spotify track URL"
              data-testid="spotify-url-input"
              value={spotifyInput}
              onChange={(e) => {
                setSpotifyInput(e.target.value);
                if (spotifyError) setSpotifyError(null);
              }}
              placeholder="Paste https://open.spotify.com/track/..."
              className="min-h-[40px] flex-1 rounded-xl border border-hairline bg-parchment/45 px-3 py-2 text-xs text-ink focus:border-teal focus:bg-ivory focus:outline-none"
            />
            <button
              type="submit"
              disabled={data.tracks.length >= MAX_SPOTIFY_TRACKS}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-teal px-3.5 py-2 text-xs font-semibold text-ivory hover:bg-teal-dark disabled:opacity-45 whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add</span>
            </button>
          </form>

          {spotifyError && (
            <p role="alert" className="text-xs font-medium text-crimson">
              {spotifyError}
            </p>
          )}

          {data.tracks.length === 0 ? (
            <p className="py-2 text-center text-xs text-ink-muted">
              Add 1–6 Spotify track links to create a playable soundtrack inside your gift.
            </p>
          ) : (
            <ul className="space-y-2">
              {data.tracks.map((track, idx) => (
                <li
                  key={track.id}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-hairline bg-parchment/45 px-3 py-2"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <Music2
                      className="h-4 w-4 shrink-0 text-teal"
                      aria-hidden="true"
                    />
                    <span className="truncate text-xs font-medium text-ink">
                      Track #{idx + 1} &middot; {track.trackId.slice(0, 8)}…
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      aria-label={`Move Spotify track ${idx + 1} up`}
                      onClick={() =>
                        onUpdateMusic((prev) =>
                          moveSpotifyTrack(prev, track.id, 'up')
                        )
                      }
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-hairline bg-ivory text-ink-muted hover:text-ink disabled:opacity-35 sm:h-8 sm:w-8"
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === data.tracks.length - 1}
                      aria-label={`Move Spotify track ${idx + 1} down`}
                      onClick={() =>
                        onUpdateMusic((prev) =>
                          moveSpotifyTrack(prev, track.id, 'down')
                        )
                      }
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-hairline bg-ivory text-ink-muted hover:text-ink disabled:opacity-35 sm:h-8 sm:w-8"
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove Spotify track ${idx + 1}`}
                      onClick={() =>
                        onUpdateMusic((prev) =>
                          removeSpotifyTrack(prev, track.id)
                        )
                      }
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-hairline bg-ivory text-crimson hover:bg-rose-soft/60 sm:h-8 sm:w-8"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* SECTION 3: BUILT-IN INSTRUMENTAL BACKGROUND MUSIC */}
      {subTab === 'ambience' && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {AMBIENT_BGM_OPTIONS.map((opt) => {
              const active = selectedAmbientTrack === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`dock-bgm-option-${opt.id}`}
                  aria-pressed={active}
                  onClick={() => handleSelectAmbientTrack(opt.id)}
                  className={`flex flex-col items-start rounded-xl border px-3 py-2 text-left transition-colors ${
                    active
                      ? 'border-[#233329] bg-[#233329] text-[#FAF7F0]'
                      : 'border-hairline bg-parchment/45 text-ink hover:border-gold'
                  }`}
                >
                  <span className="text-xs font-semibold">{opt.label}</span>
                  <span
                    className={`text-[10px] ${
                      active ? 'text-[#FAF7F0]/75' : 'text-ink-muted'
                    }`}
                  >
                    {opt.description}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] text-ink-muted">
              <Sparkles className="h-3.5 w-3.5 text-gold-deep" aria-hidden="true" />
              <span>Plays softly when your gift opens</span>
            </span>

            {selectedAmbientTrack !== 'none' && (
              <button
                type="button"
                onClick={handleTogglePreviewChime}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-hairline bg-ivory px-3.5 py-1 text-xs font-semibold text-ink hover:border-teal/70"
              >
                {previewingChime ? (
                  <Volume2 className="h-3.5 w-3.5 text-teal" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                )}
                <span>{previewingChime ? 'Stop Preview' : 'Test Sound'}</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
