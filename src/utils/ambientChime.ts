import type { GiftMood } from './giftProject';

/**
 * Built-in zero-asset Web Audio API soothing & nature background soundscapes.
 * Zero external MP3 fetches — plays instantaneously on user gesture and supports
 * smooth fade-out when paused or preempted by Spotify playback.
 */

export type AmbientBgmTrackId =
  | 'personal_chime'
  | 'soft_rain'
  | 'warm_white_noise'
  | 'forest_breeze'
  | 'ocean_waves'
  | 'piano_lullaby'
  | 'none';

export interface AmbientBgmOption {
  id: AmbientBgmTrackId;
  label: string;
  description: string;
  icon: 'chime' | 'rain' | 'hush' | 'forest' | 'ocean' | 'piano' | 'silent';
}

export const AMBIENT_BGM_OPTIONS: readonly AmbientBgmOption[] = [
  {
    id: 'personal_chime',
    label: 'Personal Chime',
    description: 'Warm, gentle music-box chime melody',
    icon: 'chime',
  },
  {
    id: 'soft_rain',
    label: 'Soft Rain & Drizzle',
    description: 'Soothing filtered rainfall ambience',
    icon: 'rain',
  },
  {
    id: 'warm_white_noise',
    label: 'Warm White Noise',
    description: 'Soft, cozy low-pass ambient hush',
    icon: 'hush',
  },
  {
    id: 'forest_breeze',
    label: 'Forest Breeze & Leaves',
    description: 'Calm wind and gentle nature ambience',
    icon: 'forest',
  },
  {
    id: 'ocean_waves',
    label: 'Ocean Waves',
    description: 'Slow, rhythmic coastal surf wash',
    icon: 'ocean',
  },
  {
    id: 'piano_lullaby',
    label: 'Soft Piano Lullaby',
    description: 'Warm ambient felt-piano chords',
    icon: 'piano',
  },
  {
    id: 'none',
    label: 'None (Silent)',
    description: 'No background soundscape',
    icon: 'silent',
  },
] as const;

export const VALID_AMBIENT_TRACK_IDS: readonly AmbientBgmTrackId[] =
  AMBIENT_BGM_OPTIONS.map((o) => o.id);

export function isValidAmbientTrackId(value: unknown): value is AmbientBgmTrackId {
  return (
    typeof value === 'string' &&
    VALID_AMBIENT_TRACK_IDS.includes(value as AmbientBgmTrackId)
  );
}

export function getAmbientBgmOption(trackId: AmbientBgmTrackId): AmbientBgmOption {
  return (
    AMBIENT_BGM_OPTIONS.find((opt) => opt.id === trackId) ??
    AMBIENT_BGM_OPTIONS[0]
  );
}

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

// Warm felt-piano chord voicings (Fmaj7 -> Dm7 -> Bbmaj7 -> C6)
const PIANO_CHORDS: number[][] = [
  [261.63, 329.63, 392.0, 493.88], // Cmaj7
  [220.0, 261.63, 329.63, 392.0], // Am7
  [174.61, 220.0, 261.63, 329.63], // Fmaj7
  [196.0, 246.94, 293.66, 392.0], // G6
];

export interface AmbientChimeController {
  start: (mood: GiftMood, track?: AmbientBgmTrackId) => void;
  stop: () => void;
  fadeOutAndStop: (fadeMs?: number) => void;
  isPlaying: () => boolean;
  getCurrentTrack: () => AmbientBgmTrackId;
}

/**
 * Generates a looping pink-weighted stereo noise buffer for natural rain,
 * wind, ocean, and warm ambient hush without external audio files.
 */
function createPinkNoiseBuffer(audioCtx: AudioContext, durationSec = 4): AudioBuffer {
  const sampleRate = audioCtx.sampleRate;
  const length = Math.floor(sampleRate * durationSec);
  const buffer = audioCtx.createBuffer(2, length, sampleRate);

  for (let channel = 0; channel < 2; channel += 1) {
    const output = buffer.getChannelData(channel);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;

    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
      b6 = white * 0.115926;
    }
  }

  return buffer;
}

export function createAmbientChimeController(): AmbientChimeController {
  let ctx: AudioContext | null = null;
  let masterGain: GainNode | null = null;
  let timerId: number | null = null;
  let fadeTimeoutId: number | null = null;
  let activeNodes: AudioNode[] = [];
  let stepIndex = 0;
  let playing = false;
  let currentTrack: AmbientBgmTrackId = 'none';

  const cleanupImmediately = () => {
    playing = false;
    if (fadeTimeoutId !== null && typeof window !== 'undefined') {
      window.clearTimeout(fadeTimeoutId);
      fadeTimeoutId = null;
    }
    if (timerId !== null && typeof window !== 'undefined') {
      window.clearInterval(timerId);
      timerId = null;
    }
    activeNodes.forEach((node) => {
      try {
        if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
          (node as OscillatorNode).stop();
        }
        node.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
    });
    activeNodes = [];
    masterGain = null;
    if (ctx) {
      const toClose = ctx;
      ctx = null;
      void toClose.close().catch(() => {});
    }
  };

  const fadeOutAndStop = (fadeMs = 240) => {
    if (!playing && !ctx) return;
    playing = false;

    if (timerId !== null && typeof window !== 'undefined') {
      window.clearInterval(timerId);
      timerId = null;
    }

    if (ctx && masterGain && fadeMs > 0 && typeof window !== 'undefined') {
      try {
        const now = ctx.currentTime;
        const currentVal = Math.max(0.0001, masterGain.gain.value);
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setValueAtTime(currentVal, now);
        masterGain.gain.exponentialRampToValueAtTime(0.0001, now + fadeMs / 1000);
      } catch {
        cleanupImmediately();
        return;
      }

      if (fadeTimeoutId !== null) {
        window.clearTimeout(fadeTimeoutId);
      }
      fadeTimeoutId = window.setTimeout(() => {
        fadeTimeoutId = null;
        cleanupImmediately();
      }, fadeMs + 35);
    } else {
      cleanupImmediately();
    }
  };

  const playMusicBoxNote = (audioCtx: AudioContext, dest: AudioNode, freq: number) => {
    const now = audioCtx.currentTime;

    const osc = audioCtx.createOscillator();
    const harmonic = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const harmonicGain = audioCtx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(freq * 2, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.052, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.9);

    harmonicGain.gain.setValueAtTime(0.0001, now);
    harmonicGain.gain.exponentialRampToValueAtTime(0.014, now + 0.015);
    harmonicGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);

    osc.connect(gain);
    harmonic.connect(harmonicGain);
    gain.connect(dest);
    harmonicGain.connect(dest);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + 2.0);
    harmonic.stop(now + 0.8);
  };

  const playPianoChord = (audioCtx: AudioContext, dest: AudioNode, chord: number[]) => {
    const now = audioCtx.currentTime;
    const warmFilter = audioCtx.createBiquadFilter();
    warmFilter.type = 'lowpass';
    warmFilter.frequency.setValueAtTime(1050, now);
    warmFilter.Q.setValueAtTime(0.6, now);
    warmFilter.connect(dest);

    chord.forEach((freq, idx) => {
      const startAt = now + idx * 0.14;
      const osc = audioCtx.createOscillator();
      const overtone = audioCtx.createOscillator();
      const noteGain = audioCtx.createGain();
      const overGain = audioCtx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, startAt);

      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(freq * 2, startAt);

      noteGain.gain.setValueAtTime(0.0001, startAt);
      noteGain.gain.exponentialRampToValueAtTime(0.036, startAt + 0.08);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, startAt + 3.2);

      overGain.gain.setValueAtTime(0.0001, startAt);
      overGain.gain.exponentialRampToValueAtTime(0.008, startAt + 0.06);
      overGain.gain.exponentialRampToValueAtTime(0.0001, startAt + 1.4);

      osc.connect(noteGain);
      overtone.connect(overGain);
      noteGain.connect(warmFilter);
      overGain.connect(warmFilter);

      osc.start(startAt);
      overtone.start(startAt);
      osc.stop(startAt + 3.3);
      overtone.stop(startAt + 1.5);
    });
  };

  const playSoftRainDroplet = (audioCtx: AudioContext, dest: AudioNode) => {
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const baseFreq = 900 + Math.random() * 1400;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.35, now + 0.055);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.008 + Math.random() * 0.006, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.11);
  };

  const start = (mood: GiftMood, track: AmbientBgmTrackId = 'personal_chime') => {
    if (typeof window === 'undefined') return;
    cleanupImmediately();

    currentTrack = track;
    if (track === 'none') {
      return;
    }

    const AudioCtxCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtxCtor) return;

    const audioCtx = new AudioCtxCtor();
    ctx = audioCtx;
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume().catch(() => {});
    }

    const master = audioCtx.createGain();
    master.gain.setValueAtTime(0.0001, audioCtx.currentTime);
    master.gain.exponentialRampToValueAtTime(1.0, audioCtx.currentTime + 0.35);
    master.connect(audioCtx.destination);
    masterGain = master;
    playing = true;

    if (track === 'personal_chime') {
      const scale = MOOD_SCALES[mood] ?? MOOD_SCALES.sweet;
      const tempoMs = mood === 'playful' ? 680 : mood === 'dramatic' ? 1050 : 860;
      stepIndex = 0;

      playMusicBoxNote(audioCtx, master, scale[stepIndex % scale.length]);
      stepIndex += 1;

      timerId = window.setInterval(() => {
        if (!ctx || !masterGain || !playing) return;
        playMusicBoxNote(ctx, masterGain, scale[stepIndex % scale.length]);
        stepIndex += 1;
      }, tempoMs);
      return;
    }

    if (track === 'piano_lullaby') {
      stepIndex = 0;
      playPianoChord(audioCtx, master, PIANO_CHORDS[0]);
      stepIndex = 1;

      timerId = window.setInterval(() => {
        if (!ctx || !masterGain || !playing) return;
        playPianoChord(
          ctx,
          masterGain,
          PIANO_CHORDS[stepIndex % PIANO_CHORDS.length]
        );
        stepIndex += 1;
      }, 3200);
      return;
    }

    // Continuous organic noise-based nature soundscapes
    const noiseBuffer = createPinkNoiseBuffer(audioCtx, 4);
    const noiseSrc = audioCtx.createBufferSource();
    noiseSrc.buffer = noiseBuffer;
    noiseSrc.loop = true;

    if (track === 'warm_white_noise') {
      const lowpass = audioCtx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.setValueAtTime(640, audioCtx.currentTime);
      lowpass.Q.setValueAtTime(0.5, audioCtx.currentTime);

      const level = audioCtx.createGain();
      level.gain.setValueAtTime(0.42, audioCtx.currentTime);

      noiseSrc.connect(lowpass);
      lowpass.connect(level);
      level.connect(master);
      noiseSrc.start();
      activeNodes.push(noiseSrc, lowpass, level);
      return;
    }

    if (track === 'soft_rain') {
      const highpass = audioCtx.createBiquadFilter();
      highpass.type = 'highpass';
      highpass.frequency.setValueAtTime(340, audioCtx.currentTime);

      const lowpass = audioCtx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.setValueAtTime(2400, audioCtx.currentTime);

      const rainGain = audioCtx.createGain();
      rainGain.gain.setValueAtTime(0.45, audioCtx.currentTime);

      noiseSrc.connect(highpass);
      highpass.connect(lowpass);
      lowpass.connect(rainGain);
      rainGain.connect(master);
      noiseSrc.start();
      activeNodes.push(noiseSrc, highpass, lowpass, rainGain);

      // Gentle occasional raindrop plinks
      timerId = window.setInterval(() => {
        if (!ctx || !masterGain || !playing) return;
        if (Math.random() < 0.65) {
          playSoftRainDroplet(ctx, masterGain);
        }
      }, 520);
      return;
    }

    if (track === 'forest_breeze') {
      const breezeFilter = audioCtx.createBiquadFilter();
      breezeFilter.type = 'bandpass';
      breezeFilter.frequency.setValueAtTime(480, audioCtx.currentTime);
      breezeFilter.Q.setValueAtTime(1.1, audioCtx.currentTime);

      const lfo = audioCtx.createOscillator();
      const lfoDepth = audioCtx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(0.14, audioCtx.currentTime); // slow gentle wind sweep
      lfoDepth.gain.setValueAtTime(210, audioCtx.currentTime);

      const breezeGain = audioCtx.createGain();
      breezeGain.gain.setValueAtTime(0.52, audioCtx.currentTime);

      lfo.connect(lfoDepth);
      lfoDepth.connect(breezeFilter.frequency);

      noiseSrc.connect(breezeFilter);
      breezeFilter.connect(breezeGain);
      breezeGain.connect(master);

      noiseSrc.start();
      lfo.start();
      activeNodes.push(noiseSrc, breezeFilter, lfo, lfoDepth, breezeGain);
      return;
    }

    if (track === 'ocean_waves') {
      const waveFilter = audioCtx.createBiquadFilter();
      waveFilter.type = 'lowpass';
      waveFilter.frequency.setValueAtTime(420, audioCtx.currentTime);
      waveFilter.Q.setValueAtTime(0.7, audioCtx.currentTime);

      const waveGain = audioCtx.createGain();
      waveGain.gain.setValueAtTime(0.32, audioCtx.currentTime);

      // Slow 7.5-second coastal surf swell LFO modulating both cutoff and volume
      const swellLfo = audioCtx.createOscillator();
      swellLfo.type = 'sine';
      swellLfo.frequency.setValueAtTime(0.133, audioCtx.currentTime);

      const freqMod = audioCtx.createGain();
      freqMod.gain.setValueAtTime(280, audioCtx.currentTime);

      const gainMod = audioCtx.createGain();
      gainMod.gain.setValueAtTime(0.22, audioCtx.currentTime);

      swellLfo.connect(freqMod);
      freqMod.connect(waveFilter.frequency);
      swellLfo.connect(gainMod);
      gainMod.connect(waveGain.gain);

      noiseSrc.connect(waveFilter);
      waveFilter.connect(waveGain);
      waveGain.connect(master);

      noiseSrc.start();
      swellLfo.start();
      activeNodes.push(
        noiseSrc,
        waveFilter,
        waveGain,
        swellLfo,
        freqMod,
        gainMod
      );
    }
  };

  return {
    start,
    stop: cleanupImmediately,
    fadeOutAndStop,
    isPlaying: () => playing,
    getCurrentTrack: () => currentTrack,
  };
}
