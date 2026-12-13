import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Mic, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import type { GiftMood } from '../../utils/giftProject';
import {
  formatPlaybackTime,
  type VoiceNoteData,
} from '../../utils/chaptersMedia';
import {
  createAmbientChimeController,
  type AmbientChimeController,
} from '../../utils/ambientChime';

export interface ExternalCassettePlayback {
  isVoicePlaying: boolean;
  isChimePlaying: boolean;
  currentTime: number;
  duration: number;
  onToggleVoicePlay: () => void;
  onToggleChime: () => void;
}

interface VintageCassettePlayerProps {
  voiceNote: VoiceNoteData | null;
  mood: GiftMood;
  ambientEnabled: boolean;
  editableLabel?: boolean;
  onLabelChange?: (nextLabel: string) => void;
  onEmptyAction?: () => void;
  externalPlayback?: ExternalCassettePlayback;
}

export function VintageCassettePlayer({
  voiceNote,
  mood,
  ambientEnabled,
  editableLabel = false,
  onLabelChange,
  onEmptyAction,
  externalPlayback,
}: VintageCassettePlayerProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const chimeRef = useRef<AmbientChimeController | null>(null);

  const [localPlaying, setLocalPlaying] = useState(false);
  const [localCurrentTime, setLocalCurrentTime] = useState(0);
  const [localDuration, setLocalDuration] = useState<number>(
    voiceNote?.durationSec ?? 0
  );
  const [localChimePlaying, setLocalChimePlaying] = useState(false);

  const isControlled = Boolean(externalPlayback);

  // Reset local playback state if audio URL changes (uncontrolled studio mode only)
  useEffect(() => {
    if (isControlled) return;
    setLocalPlaying(false);
    setLocalCurrentTime(0);
    setLocalDuration(voiceNote?.durationSec ?? 0);
  }, [isControlled, voiceNote?.audioUrl, voiceNote?.durationSec]);

  // Dispose local Web Audio chime when ambientEnabled turns off or unmount (uncontrolled only)
  useEffect(() => {
    if (isControlled) return;
    if (!ambientEnabled && chimeRef.current) {
      chimeRef.current.stop();
      setLocalChimePlaying(false);
    }
  }, [isControlled, ambientEnabled]);

  useEffect(() => {
    if (isControlled) return;
    return () => {
      chimeRef.current?.stop();
    };
  }, [isControlled]);

  const isPlaying = externalPlayback
    ? externalPlayback.isVoicePlaying
    : localPlaying;
  const currentTime = externalPlayback
    ? externalPlayback.currentTime
    : localCurrentTime;
  const duration = externalPlayback
    ? externalPlayback.duration
    : localDuration;
  const chimePlaying = externalPlayback
    ? externalPlayback.isChimePlaying
    : localChimePlaying;

  const handleTogglePlay = async () => {
    if (externalPlayback) {
      externalPlayback.onToggleVoicePlay();
      return;
    }
    const audio = audioRef.current;
    if (!audio || !voiceNote?.audioUrl) return;
    if (localPlaying) {
      audio.pause();
      setLocalPlaying(false);
    } else {
      try {
        await audio.play();
        setLocalPlaying(true);
      } catch {
        setLocalPlaying(false);
      }
    }
  };

  const handleToggleChime = () => {
    if (externalPlayback) {
      externalPlayback.onToggleChime();
      return;
    }
    if (!chimeRef.current) {
      chimeRef.current = createAmbientChimeController();
    }
    if (localChimePlaying) {
      chimeRef.current.stop();
      setLocalChimePlaying(false);
    } else {
      chimeRef.current.start(mood);
      setLocalChimePlaying(true);
    }
  };

  const reelsSpinning = isPlaying || (chimePlaying && !voiceNote?.audioUrl);
  const progressPercent =
    duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div
      data-testid="vintage-cassette-player"
      className="w-full max-w-lg rounded-[1.75rem] border border-[#E2D0B7] bg-gradient-to-b from-[#FCEEF2] via-[#FAF2E8] to-[#F3E7D4] p-4 shadow-[0_14px_30px_-14px_rgba(44,38,39,0.22)] sm:p-5"
    >
      {/* Hidden native audio element in uncontrolled studio mode */}
      {!isControlled && voiceNote?.audioUrl && (
        <audio
          ref={audioRef}
          src={voiceNote.audioUrl}
          preload="metadata"
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) setLocalDuration(d);
          }}
          onTimeUpdate={(e) => setLocalCurrentTime(e.currentTarget.currentTime)}
          onEnded={() => {
            setLocalPlaying(false);
            setLocalCurrentTime(0);
          }}
        />
      )}

      {/* Top Cassette Paper Sticker Label */}
      <div className="rounded-2xl border border-hairline/90 bg-ivory px-4 py-3 shadow-inner">
        <div className="flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-subtle">
          <span>Side A &middot; Personal Tape</span>
          <span>Dearly Made</span>
        </div>

        <div className="mt-1.5 border-b border-dashed border-gold/55 pb-2">
          {editableLabel && onLabelChange ? (
            <input
              type="text"
              aria-label="Cassette tape label"
              value={voiceNote?.label ?? ''}
              onChange={(e) => onLabelChange(e.target.value)}
              placeholder="Listen before you read ♥"
              className="w-full bg-transparent text-center font-hand text-2xl font-medium text-ink placeholder:text-ink-subtle/60 focus:outline-none"
            />
          ) : (
            <p className="text-center font-hand text-2xl font-medium text-ink">
              {voiceNote?.label?.trim() || 'Listen before you read ♥'}
            </p>
          )}
        </div>

        {/* Twin Cassette Spool Window */}
        <div className="mt-3 flex items-center justify-center gap-6 rounded-xl bg-[#2C2627] px-4 py-3 text-ivory">
          {[0, 1].map((reel) => (
            <motion.div
              key={reel}
              animate={
                reelsSpinning && !prefersReducedMotion
                  ? { rotate: 360 }
                  : { rotate: 0 }
              }
              transition={
                reelsSpinning && !prefersReducedMotion
                  ? { duration: 2.8, repeat: Infinity, ease: 'linear' }
                  : { duration: 0.2 }
              }
              className="relative flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#E8C987]/80 bg-[#3E3637]"
              aria-hidden="true"
            >
              <span className="h-3.5 w-3.5 rounded-full bg-ivory/90" />
              <span className="absolute h-8 w-0.5 bg-[#E8C987]/65" />
              <span className="absolute h-0.5 w-8 bg-[#E8C987]/65" />
            </motion.div>
          ))}
        </div>
      </div>

      {/* Playback Controls Row */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
        {voiceNote?.audioUrl ? (
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={handleTogglePlay}
              aria-label={isPlaying ? 'Pause voice note' : 'Play voice note'}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-teal text-ivory shadow-xs transition-colors hover:bg-teal-dark"
            >
              {isPlaying ? (
                <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
              ) : (
                <Play className="h-4 w-4 translate-x-0.5 fill-current" aria-hidden="true" />
              )}
            </button>

            <div className="min-w-0 flex-1">
              <div className="h-2 w-full overflow-hidden rounded-full bg-ink/12">
                <div
                  className="h-full rounded-full bg-rose-deep transition-[width] duration-150"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <div className="mt-1 flex items-center justify-between text-[11px] font-medium text-ink-muted tabular-nums">
                <span>{formatPlaybackTime(currentTime)}</span>
                <span>
                  {duration > 0 ? formatPlaybackTime(duration) : 'Voice note'}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-1 items-center justify-between gap-3">
            <p className="text-xs text-ink-muted">
              No voice note recorded or uploaded yet
            </p>
            {onEmptyAction && (
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={onEmptyAction}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-teal px-3.5 py-1.5 text-xs font-semibold text-ivory hover:bg-teal-dark whitespace-nowrap shrink-0"
              >
                <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Voice Note</span>
              </button>
            )}
          </div>
        )}

        {/* Optional Web Audio API Gentle Music-Box Ambience Toggle (starts muted) */}
        {ambientEnabled && (
          <button
            type="button"
            data-testid="ambient-chime-toggle-btn"
            aria-pressed={chimePlaying}
            onClick={handleToggleChime}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              chimePlaying
                ? 'border-teal bg-teal-soft text-teal-dark'
                : 'border-hairline bg-ivory text-ink-muted hover:text-ink'
            }`}
          >
            {chimePlaying ? (
              <Volume2 className="h-3.5 w-3.5 text-teal" aria-hidden="true" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{chimePlaying ? 'Chime On' : 'Play Chime'}</span>
          </button>
        )}
      </div>
    </div>
  );
}
