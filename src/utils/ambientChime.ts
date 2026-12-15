import type { GiftMood } from './giftProject';

/**
 * Built-in zero-asset Web Audio API instrumental background music loops.
 * Zero external MP3 fetches and zero white/nature noise — warm melodic polyphony
 * with smooth attack/release envelopes and fade-out when preempted by embeds.
 */

export type AmbientBgmTrackId =
  | 'soft_felt_piano'
  | 'warm_violin_strings'
  | 'acoustic_guitar'
  | 'harp_flute_serenade'
  | 'music_box_chime'
  | 'none';

export interface AmbientBgmOption {
  id: AmbientBgmTrackId;
  label: string;
  description: string;
  icon: 'piano' | 'strings' | 'guitar' | 'harp' | 'chime' | 'silent';
}

export const AMBIENT_BGM_OPTIONS: readonly AmbientBgmOption[] = [
  {
    id: 'soft_felt_piano',
    label: 'Soft Felt Piano',
    description: 'Warm slow romantic piano chords & gentle melody',
    icon: 'piano',
  },
  {
    id: 'warm_violin_strings',
    label: 'Warm Violin & Strings',
    description: 'Expressive legato string swells & harmonies',
    icon: 'strings',
  },
  {
    id: 'acoustic_guitar',
    label: 'Acoustic Guitar',
    description: 'Delicate fingerpicked arpeggio lullaby',
    icon: 'guitar',
  },
  {
    id: 'harp_flute_serenade',
    label: 'Harp & Flute Serenade',
    description: 'Airy plucked harp arpeggios with soft warm flute notes',
    icon: 'harp',
  },
  {
    id: 'music_box_chime',
    label: 'Music Box Chime',
    description: 'Gentle celesta bell melody',
    icon: 'chime',
  },
  {
    id: 'none',
    label: 'None (Silent)',
    description: 'No background music',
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

/**
 * Maps current & legacy background track IDs cleanly to the 6 instrumental options.
 */
export function normalizeAmbientTrackId(
  raw: unknown,
  fallbackEnabled = false
): AmbientBgmTrackId {
  if (isValidAmbientTrackId(raw)) {
    return raw;
  }
  if (raw === 'piano_lullaby') return 'soft_felt_piano';
  if (raw === 'personal_chime') return 'music_box_chime';
  if (
    raw === 'soft_rain' ||
    raw === 'warm_white_noise' ||
    raw === 'forest_breeze' ||
    raw === 'ocean_waves'
  ) {
    return 'acoustic_guitar';
  }
  return fallbackEnabled ? 'soft_felt_piano' : 'none';
}

export function getAmbientBgmOption(trackId: AmbientBgmTrackId): AmbientBgmOption {
  const normalized = normalizeAmbientTrackId(trackId);
  return (
    AMBIENT_BGM_OPTIONS.find((opt) => opt.id === normalized) ??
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

// Warm romantic chord progressions (Cmaj7 -> Am7 -> Fmaj7 -> G6)
const PIANO_CHORDS: number[][] = [
  [261.63, 329.63, 392.0, 493.88],
  [220.0, 261.63, 329.63, 392.0],
  [174.61, 220.0, 261.63, 329.63],
  [196.0, 246.94, 293.66, 392.0],
];

// Legato string triads + warm bass root
const STRING_CHORDS: number[][] = [
  [130.81, 261.63, 329.63, 392.0],
  [110.0, 220.0, 261.63, 329.63],
  [174.61, 220.0, 261.63, 349.23],
  [196.0, 246.94, 293.66, 392.0],
];

// Fingerpicked acoustic guitar arpeggio patterns (warm open voicings)
const GUITAR_PATTERNS: number[][] = [
  [196.0, 293.66, 392.0, 493.88, 392.0, 293.66], // G
  [164.81, 246.94, 329.63, 392.0, 329.63, 246.94], // Em7
  [130.81, 261.63, 329.63, 392.0, 329.63, 261.63], // Cmaj7
  [146.83, 220.0, 293.66, 369.99, 293.66, 220.0], // D
];

// Harp & Flute serenade notes (airy Fmaj7 -> Dm9 -> Bbmaj7 -> Csus4)
const HARP_ARPEGGIO: number[] = [
  261.63, 329.63, 392.0, 523.25,
  293.66, 349.23, 440.0, 587.33,
  233.08, 293.66, 349.23, 466.16,
  261.63, 349.23, 392.0, 523.25,
];
const FLUTE_MELODY: number[] = [659.25, 698.46, 587.33, 523.25];

export interface AmbientChimeController {
  start: (mood: GiftMood, track?: AmbientBgmTrackId) => void;
  stop: () => void;
  fadeOutAndStop: (fadeMs?: number) => void;
  isPlaying: () => boolean;
  getCurrentTrack: () => AmbientBgmTrackId;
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
    warmFilter.frequency.setValueAtTime(1020, now);
    warmFilter.Q.setValueAtTime(0.55, now);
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
      noteGain.gain.exponentialRampToValueAtTime(0.038, startAt + 0.08);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, startAt + 3.25);

      overGain.gain.setValueAtTime(0.0001, startAt);
      overGain.gain.exponentialRampToValueAtTime(0.008, startAt + 0.06);
      overGain.gain.exponentialRampToValueAtTime(0.0001, startAt + 1.4);

      osc.connect(noteGain);
      overtone.connect(overGain);
      noteGain.connect(warmFilter);
      overGain.connect(warmFilter);

      osc.start(startAt);
      overtone.start(startAt);
      osc.stop(startAt + 3.35);
      overtone.stop(startAt + 1.5);
    });
  };

  const playWarmStringSwell = (
    audioCtx: AudioContext,
    dest: AudioNode,
    chord: number[]
  ) => {
    const now = audioCtx.currentTime;
    const warmFilter = audioCtx.createBiquadFilter();
    warmFilter.type = 'lowpass';
    warmFilter.frequency.setValueAtTime(860, now);
    warmFilter.Q.setValueAtTime(0.45, now);
    warmFilter.connect(dest);

    // Subtle bow vibrato LFO shared across the chord swell
    const vibrato = audioCtx.createOscillator();
    const vibratoGain = audioCtx.createGain();
    vibrato.type = 'sine';
    vibrato.frequency.setValueAtTime(4.2, now);
    vibratoGain.gain.setValueAtTime(1.4, now);
    vibrato.connect(vibratoGain);
    vibrato.start(now);
    vibrato.stop(now + 4.1);

    chord.forEach((freq, idx) => {
      const voiceA = audioCtx.createOscillator();
      const voiceB = audioCtx.createOscillator();
      const voiceGain = audioCtx.createGain();

      voiceA.type = idx === 0 ? 'triangle' : 'sawtooth';
      voiceA.frequency.setValueAtTime(freq, now);
      voiceB.type = 'sine';
      voiceB.frequency.setValueAtTime(freq * 1.003, now);

      vibratoGain.connect(voiceA.frequency);

      const peak = idx === 0 ? 0.028 : 0.017;
      voiceGain.gain.setValueAtTime(0.0001, now);
      voiceGain.gain.exponentialRampToValueAtTime(peak, now + 0.72);
      voiceGain.gain.exponentialRampToValueAtTime(peak * 0.75, now + 2.4);
      voiceGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.95);

      voiceA.connect(voiceGain);
      voiceB.connect(voiceGain);
      voiceGain.connect(warmFilter);

      voiceA.start(now);
      voiceB.start(now);
      voiceA.stop(now + 4.05);
      voiceB.stop(now + 4.05);
    });
  };

  const playAcousticGuitarPluck = (
    audioCtx: AudioContext,
    dest: AudioNode,
    freq: number
  ) => {
    const now = audioCtx.currentTime;
    const bodyFilter = audioCtx.createBiquadFilter();
    bodyFilter.type = 'lowpass';
    bodyFilter.frequency.setValueAtTime(1650, now);
    bodyFilter.frequency.exponentialRampToValueAtTime(680, now + 1.1);
    bodyFilter.Q.setValueAtTime(0.7, now);
    bodyFilter.connect(dest);

    const fundamental = audioCtx.createOscillator();
    const overtone = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const overGain = audioCtx.createGain();

    fundamental.type = 'triangle';
    fundamental.frequency.setValueAtTime(freq, now);

    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.048, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.55);

    overGain.gain.setValueAtTime(0.0001, now);
    overGain.gain.exponentialRampToValueAtTime(0.015, now + 0.012);
    overGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);

    fundamental.connect(gain);
    overtone.connect(overGain);
    gain.connect(bodyFilter);
    overGain.connect(bodyFilter);

    fundamental.start(now);
    overtone.start(now);
    fundamental.stop(now + 1.65);
    overtone.stop(now + 0.75);
  };

  const playHarpAndFluteStep = (
    audioCtx: AudioContext,
    dest: AudioNode,
    step: number
  ) => {
    const now = audioCtx.currentTime;
    const harpFreq = HARP_ARPEGGIO[step % HARP_ARPEGGIO.length];

    // Airy plucked harp note
    const harpOsc = audioCtx.createOscillator();
    const harpOver = audioCtx.createOscillator();
    const harpGain = audioCtx.createGain();

    harpOsc.type = 'sine';
    harpOsc.frequency.setValueAtTime(harpFreq, now);
    harpOver.type = 'triangle';
    harpOver.frequency.setValueAtTime(harpFreq * 2, now);

    harpGain.gain.setValueAtTime(0.0001, now);
    harpGain.gain.exponentialRampToValueAtTime(0.042, now + 0.02);
    harpGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.75);

    harpOsc.connect(harpGain);
    harpOver.connect(harpGain);
    harpGain.connect(dest);

    harpOsc.start(now);
    harpOver.start(now);
    harpOsc.stop(now + 1.85);
    harpOver.stop(now + 1.85);

    // Every 4th beat, layer a soft warm lyrical flute note
    if (step % 4 === 0) {
      const fluteFreq = FLUTE_MELODY[Math.floor(step / 4) % FLUTE_MELODY.length];
      const fluteFilter = audioCtx.createBiquadFilter();
      fluteFilter.type = 'lowpass';
      fluteFilter.frequency.setValueAtTime(1400, now);
      fluteFilter.connect(dest);

      const fluteOsc = audioCtx.createOscillator();
      const fluteGain = audioCtx.createGain();
      const vib = audioCtx.createOscillator();
      const vibDepth = audioCtx.createGain();

      fluteOsc.type = 'sine';
      fluteOsc.frequency.setValueAtTime(fluteFreq, now);

      vib.type = 'sine';
      vib.frequency.setValueAtTime(4.8, now);
      vibDepth.gain.setValueAtTime(2.0, now);
      vib.connect(vibDepth);
      vibDepth.connect(fluteOsc.frequency);

      fluteGain.gain.setValueAtTime(0.0001, now);
      fluteGain.gain.exponentialRampToValueAtTime(0.028, now + 0.24);
      fluteGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);

      fluteOsc.connect(fluteGain);
      fluteGain.connect(fluteFilter);

      fluteOsc.start(now);
      vib.start(now);
      fluteOsc.stop(now + 1.9);
      vib.stop(now + 1.9);
    }
  };

  const start = (mood: GiftMood, track: AmbientBgmTrackId = 'soft_felt_piano') => {
    if (typeof window === 'undefined') return;
    cleanupImmediately();

    const normalizedTrack = normalizeAmbientTrackId(track);
    currentTrack = normalizedTrack;
    if (normalizedTrack === 'none') {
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

    if (normalizedTrack === 'soft_felt_piano') {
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

    if (normalizedTrack === 'warm_violin_strings') {
      stepIndex = 0;
      playWarmStringSwell(audioCtx, master, STRING_CHORDS[0]);
      stepIndex = 1;

      timerId = window.setInterval(() => {
        if (!ctx || !masterGain || !playing) return;
        playWarmStringSwell(
          ctx,
          masterGain,
          STRING_CHORDS[stepIndex % STRING_CHORDS.length]
        );
        stepIndex += 1;
      }, 3400);
      return;
    }

    if (normalizedTrack === 'acoustic_guitar') {
      stepIndex = 0;
      const playStep = (idx: number) => {
        if (!ctx || !masterGain || !playing) return;
        const bar = GUITAR_PATTERNS[Math.floor(idx / 6) % GUITAR_PATTERNS.length];
        const freq = bar[idx % bar.length];
        playAcousticGuitarPluck(ctx, masterGain, freq);
      };
      playStep(0);
      stepIndex = 1;

      timerId = window.setInterval(() => {
        playStep(stepIndex);
        stepIndex += 1;
      }, 460);
      return;
    }

    if (normalizedTrack === 'harp_flute_serenade') {
      stepIndex = 0;
      playHarpAndFluteStep(audioCtx, master, 0);
      stepIndex = 1;

      timerId = window.setInterval(() => {
        if (!ctx || !masterGain || !playing) return;
        playHarpAndFluteStep(ctx, masterGain, stepIndex);
        stepIndex += 1;
      }, 480);
      return;
    }

    // music_box_chime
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
  };

  return {
    start,
    stop: cleanupImmediately,
    fadeOutAndStop,
    isPlaying: () => playing,
    getCurrentTrack: () => currentTrack,
  };
}
