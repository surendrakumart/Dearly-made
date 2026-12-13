import type { GiftMood } from './giftProject';

/**
 * Built-in zero-asset Web Audio API gentle music-box / soft chime ambience.
 * Muted by default until explicitly started by a user gesture.
 */

const MOOD_SCALES: Record<GiftMood, number[]> = {
  // Warm F major pentatonic celesta notes (Hz)
  sweet: [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 880.0, 659.25],
  // Warm G major sunlit celesta notes
  cozy: [392.0, 493.88, 587.33, 659.25, 783.99, 659.25, 587.33, 493.88],
  // Bright C major music-box notes
  playful: [523.25, 659.25, 783.99, 987.77, 1046.5, 783.99, 659.25, 587.33],
  // Soft dreamy A minor / C major arpeggio
  dramatic: [440.0, 523.25, 659.25, 783.99, 659.25, 523.25, 493.88, 659.25],
};

export interface AmbientChimeController {
  start: (mood: GiftMood) => void;
  stop: () => void;
  isPlaying: () => boolean;
}

export function createAmbientChimeController(): AmbientChimeController {
  let ctx: AudioContext | null = null;
  let timerId: number | null = null;
  let stepIndex = 0;
  let playing = false;

  const playMusicBoxNote = (audioCtx: AudioContext, freq: number) => {
    const now = audioCtx.currentTime;

    const osc = audioCtx.createOscillator();
    const harmonic = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const harmonicGain = audioCtx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(freq * 2, now);

    // Gentle bell envelope — soft attack, long warm music-box decay
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.045, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.9);

    harmonicGain.gain.setValueAtTime(0.0001, now);
    harmonicGain.gain.exponentialRampToValueAtTime(0.012, now + 0.015);
    harmonicGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);

    osc.connect(gain);
    harmonic.connect(harmonicGain);
    gain.connect(audioCtx.destination);
    harmonicGain.connect(audioCtx.destination);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + 2.0);
    harmonic.stop(now + 0.8);
  };

  const stop = () => {
    playing = false;
    if (timerId !== null && typeof window !== 'undefined') {
      window.clearInterval(timerId);
      timerId = null;
    }
    if (ctx) {
      void ctx.close().catch(() => {});
      ctx = null;
    }
  };

  const start = (mood: GiftMood) => {
    if (typeof window === 'undefined') return;
    stop();

    const AudioCtxCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtxCtor) return;

    ctx = new AudioCtxCtor();
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    const scale = MOOD_SCALES[mood] ?? MOOD_SCALES.sweet;
    const tempoMs = mood === 'playful' ? 680 : mood === 'dramatic' ? 1050 : 860;
    stepIndex = 0;
    playing = true;

    playMusicBoxNote(ctx, scale[stepIndex % scale.length]);
    stepIndex += 1;

    timerId = window.setInterval(() => {
      if (!ctx || !playing) return;
      playMusicBoxNote(ctx, scale[stepIndex % scale.length]);
      stepIndex += 1;
    }, tempoMs);
  };

  return {
    start,
    stop,
    isPlaying: () => playing,
  };
}
