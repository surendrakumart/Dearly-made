import { audioCoordinator } from './audioCoordinator';

export type BalloonsPaletteId = 'blush_gold' | 'sage_cream' | 'twilight_pastel';

export interface BalloonsChapterData {
  heading: string;
  hiddenMessage: string;
  palette: BalloonsPaletteId;
  closingNote?: string;
}

export interface BalloonPaletteTone {
  fill: string;
  highlight: string;
  shade: string;
  knot: string;
}

export interface BalloonPaletteConfig {
  id: BalloonsPaletteId;
  label: string;
  description: string;
  stringStroke: string;
  confettiColors: string[];
  tones: BalloonPaletteTone[];
}

export const BALLOON_PALETTE_CONFIGS: Record<
  BalloonsPaletteId,
  BalloonPaletteConfig
> = {
  blush_gold: {
    id: 'blush_gold',
    label: 'Blush & Gold',
    description: 'Dusty rose, champagne pearl & antique gold',
    stringStroke: '#B89B72',
    confettiColors: ['#E68FA3', '#C99B53', '#F4D99A', '#D67C92', '#FAF4E8'],
    tones: [
      {
        fill: '#E89BAE',
        highlight: '#FCE7EC',
        shade: '#C86E84',
        knot: '#BD647A',
      },
      {
        fill: '#DFB670',
        highlight: '#FDF1D4',
        shade: '#BA8B40',
        knot: '#AC7E35',
      },
      {
        fill: '#F1D4CB',
        highlight: '#FFF8F4',
        shade: '#D5ABA0',
        knot: '#C59A8F',
      },
      {
        fill: '#D98196',
        highlight: '#F8DCE4',
        shade: '#B25B71',
        knot: '#A34E63',
      },
    ],
  },
  sage_cream: {
    id: 'sage_cream',
    label: 'Sage & Cream',
    description: 'Botanical sage, deep teal & warm parchment',
    stringStroke: '#9A8E74',
    confettiColors: ['#6E9E8B', '#2B6F71', '#DFCFAF', '#9FBEA9', '#FAF4E8'],
    tones: [
      {
        fill: '#8FB3A1',
        highlight: '#E5F2EB',
        shade: '#638976',
        knot: '#587D6B',
      },
      {
        fill: '#EADCC2',
        highlight: '#FFFBF2',
        shade: '#C9B591',
        knot: '#B9A47F',
      },
      {
        fill: '#5D9391',
        highlight: '#D6ECEB',
        shade: '#356A69',
        knot: '#2B5B5A',
      },
      {
        fill: '#A9C0AE',
        highlight: '#ECF5EE',
        shade: '#7D9984',
        knot: '#6F8B76',
      },
    ],
  },
  twilight_pastel: {
    id: 'twilight_pastel',
    label: 'Twilight Pastel',
    description: 'Soft plum mist, slate blue & antique gold',
    stringStroke: '#A195A9',
    confettiColors: ['#B89EC4', '#92A8C2', '#DCA4B3', '#DFC28B', '#FAF4E8'],
    tones: [
      {
        fill: '#BCA2C8',
        highlight: '#F2E7F7',
        shade: '#9375A1',
        knot: '#866894',
      },
      {
        fill: '#97ADC7',
        highlight: '#E6EFF9',
        shade: '#6E85A3',
        knot: '#627896',
      },
      {
        fill: '#DDA6B5',
        highlight: '#FBEBF0',
        shade: '#B97B8D',
        knot: '#AB6E80',
      },
      {
        fill: '#DFC38D',
        highlight: '#FCF2DC',
        shade: '#B9985A',
        knot: '#AA8A4D',
      },
    ],
  },
};

export const BALLOON_PALETTE_LIST: BalloonPaletteConfig[] = [
  BALLOON_PALETTE_CONFIGS.blush_gold,
  BALLOON_PALETTE_CONFIGS.sage_cream,
  BALLOON_PALETTE_CONFIGS.twilight_pastel,
];

export const DEFAULT_BALLOONS_HEADING = 'Pop each balloon to uncover a secret';
export const DEFAULT_BALLOONS_MESSAGE =
  'You make every ordinary day feel like magic ♥';
export const DEFAULT_BALLOONS_CLOSING =
  "And that's just one of a hundred reasons.";

export function createDefaultBalloonsData(
  overrides: Partial<BalloonsChapterData> = {}
): BalloonsChapterData {
  return {
    heading: DEFAULT_BALLOONS_HEADING,
    hiddenMessage: DEFAULT_BALLOONS_MESSAGE,
    palette: 'blush_gold',
    closingNote: DEFAULT_BALLOONS_CLOSING,
    ...overrides,
  };
}

export function normalizeBalloonsData(
  raw?: Partial<BalloonsChapterData> | null
): BalloonsChapterData {
  const palette: BalloonsPaletteId =
    raw?.palette && raw.palette in BALLOON_PALETTE_CONFIGS
      ? raw.palette
      : 'blush_gold';

  return {
    heading:
      typeof raw?.heading === 'string' && raw.heading.trim().length > 0
        ? raw.heading
        : DEFAULT_BALLOONS_HEADING,
    hiddenMessage:
      typeof raw?.hiddenMessage === 'string' && raw.hiddenMessage.trim().length > 0
        ? raw.hiddenMessage
        : DEFAULT_BALLOONS_MESSAGE,
    palette,
    closingNote:
      typeof raw?.closingNote === 'string'
        ? raw.closingNote
        : DEFAULT_BALLOONS_CLOSING,
  };
}

/**
 * Splits any hidden message into 4 to 8 balanced word/phrase chunks
 * so every balloon carries a crisp, readable reveal unit.
 */
export function splitMessageIntoBalloonChunks(rawMessage: string): string[] {
  const cleaned = (rawMessage || '').trim() || DEFAULT_BALLOONS_MESSAGE;
  const words = cleaned.split(/\s+/).filter(Boolean);

  if (words.length === 0) {
    return splitMessageIntoBalloonChunks(DEFAULT_BALLOONS_MESSAGE);
  }

  if (words.length === 1) {
    const solo = words[0];
    if (solo.length >= 8) {
      const size = Math.ceil(solo.length / 4);
      const parts: string[] = [];
      for (let i = 0; i < solo.length; i += size) {
        parts.push(solo.slice(i, i + size));
      }
      while (parts.length < 4) parts.push('♥');
      return parts.slice(0, 4);
    }
    return ['✦', solo, '·', '♥'];
  }

  if (words.length === 2) {
    return ['✦', words[0], words[1], '♥'];
  }

  if (words.length === 3) {
    return [words[0], words[1], words[2], '♥'];
  }

  if (words.length <= 8) {
    return words;
  }

  // Group > 8 words evenly into 8 balanced phrases (always within 4..8 balloons)
  const targetChunks = 8;
  const baseCount = Math.floor(words.length / targetChunks);
  const remainder = words.length % targetChunks;
  const chunks: string[] = [];
  let cursor = 0;

  for (let i = 0; i < targetChunks; i += 1) {
    const take = baseCount + (i < remainder ? 1 : 0);
    chunks.push(words.slice(cursor, cursor + take).join(' '));
    cursor += take;
  }

  return chunks;
}

/**
 * Plays a realistic synthesized Web Audio latex balloon "pop" on user tap.
 * Plays even when ambient BGM is 'none' — silenced only if user explicitly muted audio.
 * Safe in headless/muted environments—never throws if AudioContext is unavailable.
 */
export function playSoftBalloonPop(): void {
  if (typeof window === 'undefined') return;
  if (audioCoordinator.isAudioMuted()) return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => undefined);
    }

    // 1. Crisp latex snap: short white noise burst shaped with a resonant bandpass
    const noiseDuration = 0.045;
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * noiseDuration));
    const noiseBuffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const channel = noiseBuffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i += 1) {
      const env = Math.pow(1 - i / sampleCount, 2.4);
      channel[i] = (Math.random() * 2 - 1) * env;
    }

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuffer;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(1650, now);
    bandpass.frequency.exponentialRampToValueAtTime(620, now + 0.035);
    bandpass.Q.setValueAtTime(1.5, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.001, now);
    noiseGain.gain.linearRampToValueAtTime(0.42, now + 0.002);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + noiseDuration);

    noiseSrc.connect(bandpass);
    bandpass.connect(noiseGain);
    noiseGain.connect(ctx.destination);

    // 2. Hollow air-cavity pressure release thump (210Hz -> 46Hz in 75ms)
    const thumpOsc = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thumpOsc.type = 'triangle';
    thumpOsc.frequency.setValueAtTime(215, now);
    thumpOsc.frequency.exponentialRampToValueAtTime(46, now + 0.075);

    thumpGain.gain.setValueAtTime(0.001, now);
    thumpGain.gain.linearRampToValueAtTime(0.28, now + 0.003);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

    thumpOsc.connect(thumpGain);
    thumpGain.connect(ctx.destination);

    noiseSrc.start(now);
    noiseSrc.stop(now + noiseDuration);
    thumpOsc.start(now);
    thumpOsc.stop(now + 0.09);

    thumpOsc.onended = () => {
      void ctx.close().catch(() => undefined);
    };
  } catch {
    // Ignore audio restrictions safely
  }
}

/* ============================================================================
 * "Little Things" Flip-Note Jar / Cards (`type === 'love_notes'`)
 * ============================================================================ */

export type LoveNotesStyleId = 'wax_cards' | 'postage_stamps' | 'polaroid_mini';
export type LoveNoteAccentColor = 'rose' | 'teal' | 'gold' | 'sage';

export interface LoveNoteItem {
  id: string;
  frontLabel: string;
  message: string;
  accentColor: LoveNoteAccentColor;
}

export interface LoveNotesChapterData {
  title: string;
  style: LoveNotesStyleId;
  notes: LoveNoteItem[];
}

export const MIN_LOVE_NOTES = 3;
export const MAX_LOVE_NOTES = 9;
export const DEFAULT_LOVE_NOTES_TITLE = 'Little Things I Adore About You';

export interface LoveNotesStyleOption {
  id: LoveNotesStyleId;
  label: string;
  shortLabel: string;
  description: string;
}

export const LOVE_NOTES_STYLES: LoveNotesStyleOption[] = [
  {
    id: 'wax_cards',
    label: 'Wax-Sealed Cards',
    shortLabel: 'Wax Cards',
    description: 'Cream deckled note cards stamped with tiny crimson seals',
  },
  {
    id: 'postage_stamps',
    label: 'Vintage Stamps',
    shortLabel: 'Vintage Stamps',
    description: 'Perforated heirloom postage frames with postmark ink',
  },
  {
    id: 'polaroid_mini',
    label: 'Mini Keepsake Notes',
    shortLabel: 'Mini Keepsakes',
    description: 'Thick matte keepsake slips tucked with linen borders',
  },
];

export const LOVE_NOTE_ACCENT_STYLES: Record<
  LoveNoteAccentColor,
  { label: string; dotHex: string; tintBg: string; borderHex: string; sealBg: string }
> = {
  rose: {
    label: 'Dusty Rose',
    dotHex: '#E68FA3',
    tintBg: '#FDF3F5',
    borderHex: '#E8C5CE',
    sealBg: '#A63A50',
  },
  teal: {
    label: 'Antique Teal',
    dotHex: '#2B6F71',
    tintBg: '#F1F7F6',
    borderHex: '#BDD4D2',
    sealBg: '#2B6F71',
  },
  gold: {
    label: 'Warm Gold',
    dotHex: '#C99B53',
    tintBg: '#FCF7EA',
    borderHex: '#E5CFA2',
    sealBg: '#9B6F28',
  },
  sage: {
    label: 'Soft Sage',
    dotHex: '#6F9985',
    tintBg: '#F3F8F4',
    borderHex: '#C4D7CA',
    sealBg: '#4C7461',
  },
};

const NOTE_ACCENT_CYCLE: LoveNoteAccentColor[] = ['rose', 'teal', 'gold', 'sage'];
const NOTE_TILTS_DEG = [-1.4, 1.1, -0.8, 1.5, -1.2, 0.7, -1.5, 1.2, -0.6];

let noteIdCounter = 0;

function generateNoteId(): string {
  noteIdCounter += 1;
  return `note-${Date.now().toString(36)}-${noteIdCounter}`;
}

export function createStarterLoveNotes(): LoveNoteItem[] {
  return [
    {
      id: 'starter-note-1',
      frontLabel: '01 · Your laugh',
      message:
        'The way your eyes crinkle right before you burst out laughing—it fixes any hard day in seconds.',
      accentColor: 'rose',
    },
    {
      id: 'starter-note-2',
      frontLabel: '02 · Late-night talks',
      message:
        'How even a five-minute catch-up at midnight turns into our favorite memory of the week.',
      accentColor: 'teal',
    },
    {
      id: 'starter-note-3',
      frontLabel: '03 · Small kindnesses',
      message:
        'You notice the quiet details everyone else misses and make everyone around you feel safe.',
      accentColor: 'gold',
    },
    {
      id: 'starter-note-4',
      frontLabel: '04 · Being yourself',
      message:
        'Just walking beside you anywhere feels warm, unhurried, and completely like home.',
      accentColor: 'sage',
    },
  ];
}

export function createDefaultLoveNotesData(
  overrides: Partial<LoveNotesChapterData> = {}
): LoveNotesChapterData {
  return {
    title: DEFAULT_LOVE_NOTES_TITLE,
    style: 'wax_cards',
    notes: createStarterLoveNotes(),
    ...overrides,
  };
}

export function normalizeLoveNotesData(
  raw?: Partial<LoveNotesChapterData> | null
): LoveNotesChapterData {
  const validStyle = LOVE_NOTES_STYLES.some((s) => s.id === raw?.style)
    ? (raw?.style as LoveNotesStyleId)
    : 'wax_cards';

  const starter = createStarterLoveNotes();
  const rawNotes = Array.isArray(raw?.notes) ? raw.notes : starter;

  const cleanedNotes: LoveNoteItem[] = rawNotes
    .slice(0, MAX_LOVE_NOTES)
    .map((item, idx) => {
      const fallback = starter[idx % starter.length];
      const accent: LoveNoteAccentColor =
        item?.accentColor && item.accentColor in LOVE_NOTE_ACCENT_STYLES
          ? item.accentColor
          : NOTE_ACCENT_CYCLE[idx % NOTE_ACCENT_CYCLE.length];
      const prefix = String(idx + 1).padStart(2, '0');
      return {
        id:
          typeof item?.id === 'string' && item.id.trim().length > 0
            ? item.id
            : `note-norm-${idx + 1}`,
        frontLabel:
          typeof item?.frontLabel === 'string' && item.frontLabel.trim().length > 0
            ? item.frontLabel
            : fallback?.frontLabel || `${prefix} · A little note`,
        message:
          typeof item?.message === 'string'
            ? item.message
            : fallback?.message || 'A quiet note just for you.',
        accentColor: accent,
      };
    });

  while (cleanedNotes.length < MIN_LOVE_NOTES) {
    const idx = cleanedNotes.length;
    cleanedNotes.push({
      ...starter[idx % starter.length],
      id: `starter-pad-${idx + 1}`,
    });
  }

  return {
    title:
      typeof raw?.title === 'string' && raw.title.trim().length > 0
        ? raw.title
        : DEFAULT_LOVE_NOTES_TITLE,
    style: validStyle,
    notes: cleanedNotes,
  };
}

export function addLoveNote(data: LoveNotesChapterData): LoveNotesChapterData {
  if (data.notes.length >= MAX_LOVE_NOTES) return data;
  const nextIndex = data.notes.length;
  const prefix = String(nextIndex + 1).padStart(2, '0');
  const nextAccent = NOTE_ACCENT_CYCLE[nextIndex % NOTE_ACCENT_CYCLE.length];
  const newNote: LoveNoteItem = {
    id: generateNoteId(),
    frontLabel: `${prefix} · One more thing`,
    message: 'Write a small detail you adore about them...',
    accentColor: nextAccent,
  };
  return {
    ...data,
    notes: [...data.notes, newNote],
  };
}

export function updateLoveNote(
  data: LoveNotesChapterData,
  noteId: string,
  patch: Partial<Omit<LoveNoteItem, 'id'>>
): LoveNotesChapterData {
  return {
    ...data,
    notes: data.notes.map((note) =>
      note.id === noteId ? { ...note, ...patch } : note
    ),
  };
}

export function removeLoveNote(
  data: LoveNotesChapterData,
  noteId: string
): LoveNotesChapterData {
  if (data.notes.length <= MIN_LOVE_NOTES) return data;
  const filtered = data.notes.filter((note) => note.id !== noteId);
  if (filtered.length < MIN_LOVE_NOTES) return data;
  return {
    ...data,
    notes: filtered,
  };
}

export function getLoveNoteTiltDeg(index: number): number {
  return NOTE_TILTS_DEG[index % NOTE_TILTS_DEG.length];
}

export function formatNotesDiscoveredText(
  discoveredCount: number,
  totalCount: number
): string {
  const safeTotal = Math.max(0, totalCount);
  const safeDiscovered = Math.min(Math.max(0, discoveredCount), safeTotal);
  return `${safeDiscovered} of ${safeTotal} notes discovered`;
}
