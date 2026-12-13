import { motion, useReducedMotion } from 'framer-motion';
import { Bell, Pause, Play } from 'lucide-react';
import {
  formatPlaybackTime,
  type VoiceNoteData,
} from '../../utils/chaptersMedia';

interface FloatingMiniAudioBarProps {
  voiceNote: VoiceNoteData | null;
  ambientEnabled: boolean;
  isVoicePlaying: boolean;
  isChimePlaying: boolean;
  currentTime: number;
  duration: number;
  onTogglePlay: () => void;
  onToggleChime: () => void;
}

export function FloatingMiniAudioBar({
  voiceNote,
  ambientEnabled,
  isVoicePlaying,
  isChimePlaying,
  currentTime,
  duration,
  onTogglePlay,
  onToggleChime,
}: FloatingMiniAudioBarProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const hasVoice = Boolean(voiceNote?.audioUrl);
  const isPrimaryPlaying = hasVoice ? isVoicePlaying : isChimePlaying;
  const isVinylSpinning = isVoicePlaying || isChimePlaying;

  const displayLabel = hasVoice
    ? voiceNote?.label?.trim() || 'Listen before you read ♥'
    : 'Music-Box Ambience';

  const timeStatus = hasVoice
    ? duration > 0
      ? `${formatPlaybackTime(currentTime)} / ${formatPlaybackTime(duration)}`
      : formatPlaybackTime(currentTime)
    : isChimePlaying
      ? 'Chimes playing'
      : 'Chimes paused';

  return (
    <aside
      aria-label="Floating keepsake audio player"
      data-testid="floating-mini-audio-bar"
      data-playing={isVinylSpinning ? 'true' : 'false'}
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed bottom-4 right-4 z-50 flex max-w-[calc(100vw-2rem)] items-center gap-2.5 rounded-full border border-[#DECFAF] bg-ivory/92 py-1.5 pl-2 pr-2.5 shadow-[0_14px_30px_rgba(44,38,39,0.16)] backdrop-blur-md sm:bottom-5 sm:right-6"
    >
      {/* Left: Tiny Spinning Vinyl Disc */}
      <motion.div
        data-testid="floating-vinyl-disc"
        data-spinning={isVinylSpinning ? 'true' : 'false'}
        animate={
          isVinylSpinning && !prefersReducedMotion
            ? { rotate: 360 }
            : { rotate: 0 }
        }
        transition={
          isVinylSpinning && !prefersReducedMotion
            ? { duration: 3.4, repeat: Infinity, ease: 'linear' }
            : { duration: 0.25 }
        }
        aria-hidden="true"
        className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#453B3C] bg-[#221D1E] shadow-xs"
      >
        {/* Subtle vinyl grooves */}
        <span className="absolute inset-1 rounded-full border border-white/10" />
        <span className="absolute inset-2 rounded-full border border-white/10" />
        {/* Warm rose-gold center label */}
        <span
          className="relative flex h-4 w-4 items-center justify-center rounded-full border border-[#E6C278]/70"
          style={{
            background: 'linear-gradient(135deg, #F0A6B8 0%, #C99B53 100%)',
          }}
        >
          <span className="h-1 w-1 rounded-full bg-ivory" />
        </span>
      </motion.div>

      {/* Center: Truncated Cassette / Track Label + Live Mini Time */}
      <div className="min-w-0 max-w-[144px] sm:max-w-[176px]">
        <p
          data-testid="floating-audio-label"
          className="truncate font-hand text-lg font-medium leading-none text-ink"
        >
          {displayLabel}
        </p>
        <p
          data-testid="floating-audio-time"
          className="mt-0.5 truncate text-[10px] font-medium text-ink-subtle tabular-nums"
        >
          {timeStatus}
        </p>
      </div>

      {/* Right: 1-Tap Play / Pause + Tiny Ambience Toggle */}
      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          data-testid="floating-audio-play-btn"
          aria-pressed={isPrimaryPlaying}
          aria-label={
            hasVoice
              ? isPrimaryPlaying
                ? 'Pause voice note'
                : 'Play voice note'
              : isPrimaryPlaying
                ? 'Pause music-box ambience'
                : 'Play music-box ambience'
          }
          onClick={onTogglePlay}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-teal text-ivory shadow-2xs transition-colors hover:bg-teal-dark"
        >
          {isPrimaryPlaying ? (
            <Pause className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
          ) : (
            <Play className="h-3.5 w-3.5 translate-x-0.5 fill-current" aria-hidden="true" />
          )}
        </button>

        {ambientEnabled && (
          <button
            type="button"
            data-testid="floating-ambience-toggle"
            aria-pressed={isChimePlaying}
            aria-label={
              isChimePlaying
                ? 'Mute music-box chimes'
                : 'Play music-box chimes'
            }
            title={isChimePlaying ? 'Chimes on' : 'Music-box chimes'}
            onClick={onToggleChime}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors ${
              isChimePlaying
                ? 'border-teal bg-teal-soft text-teal-dark'
                : 'border-hairline bg-parchment/80 text-ink-muted hover:border-gold hover:text-ink'
            }`}
          >
            <Bell className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
    </aside>
  );
}
