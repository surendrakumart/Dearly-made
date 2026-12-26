export type OpenWhenMood =
  | 'hugging'
  | 'cheering_up'
  | 'cozy'
  | 'laughing'
  | 'making_up';

export interface OpenWhenMoodOption {
  id: OpenWhenMood;
  label: string;
  shortLabel: string;
  sealColor: string;
  sealBorder: string;
  captionHint: string;
}

export const OPEN_WHEN_MOOD_OPTIONS: OpenWhenMoodOption[] = [
  {
    id: 'hugging',
    label: 'Warm Hug',
    shortLabel: 'Hugging',
    sealColor: '#9E3A47',
    sealBorder: '#7B2834',
    captionHint: 'Arms wide open for you',
  },
  {
    id: 'cheering_up',
    label: 'Cheering You Up',
    shortLabel: 'Cheering Up',
    sealColor: '#B56E4A',
    sealBorder: '#8D5033',
    captionHint: 'A gentle flower & pep talk',
  },
  {
    id: 'laughing',
    label: 'Joyful & Laughing',
    shortLabel: 'Laughing',
    sealColor: '#C59247',
    sealBorder: '#9A6E2E',
    captionHint: 'Celebrating with you',
  },
  {
    id: 'cozy',
    label: 'Cozy Comfort',
    shortLabel: 'Cozy',
    sealColor: '#4D6B59',
    sealBorder: '#354D3F',
    captionHint: 'Warm tea & blanket energy',
  },
  {
    id: 'making_up',
    label: 'Peace & Making Up',
    shortLabel: 'Making Up',
    sealColor: '#7A5476',
    sealBorder: '#5A3A57',
    captionHint: 'Always on your team',
  },
];

export const MAX_OPEN_WHEN_ENVELOPES = 12;

export interface OpenWhenEnvelopeItem {
  id: string;
  label: string;
  note: string;
  mood: OpenWhenMood;
  photoUrl?: string;
  photoCaption?: string;
}

export interface OpenWhenChapterData {
  heading: string;
  subtitle: string;
  envelopes: OpenWhenEnvelopeItem[];
}

const VALID_MOODS: OpenWhenMood[] = [
  'hugging',
  'cheering_up',
  'cozy',
  'laughing',
  'making_up',
];

let openWhenUidCounter = 0;
function nextEnvelopeId(): string {
  openWhenUidCounter += 1;
  return `ow-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}-${openWhenUidCounter}`;
}

export function getOpenWhenMoodMeta(mood?: OpenWhenMood): OpenWhenMoodOption {
  return (
    OPEN_WHEN_MOOD_OPTIONS.find((opt) => opt.id === mood) ??
    OPEN_WHEN_MOOD_OPTIONS[0]
  );
}

export function normalizeOpenWhenMood(raw: unknown): OpenWhenMood {
  if (typeof raw === 'string' && VALID_MOODS.includes(raw as OpenWhenMood)) {
    return raw as OpenWhenMood;
  }
  return 'hugging';
}

export function createStarterOpenWhenEnvelopes(): OpenWhenEnvelopeItem[] {
  return [
    {
      id: 'ow-starter-miss',
      label: 'Open when you miss me',
      note: '',
      mood: 'hugging',
      photoUrl: '',
      photoCaption: '',
    },
    {
      id: 'ow-starter-sad',
      label: "Open when you're sad",
      note: '',
      mood: 'cheering_up',
      photoUrl: '',
      photoCaption: '',
    },
    {
      id: 'ow-starter-happy',
      label: "Open when you're happy",
      note: '',
      mood: 'laughing',
      photoUrl: '',
      photoCaption: '',
    },
    {
      id: 'ow-starter-hug',
      label: 'Open when you need a hug',
      note: '',
      mood: 'cozy',
      photoUrl: '',
      photoCaption: '',
    },
    {
      id: 'ow-starter-fight',
      label: 'Open when we need peace',
      note: '',
      mood: 'making_up',
      photoUrl: '',
      photoCaption: '',
    },
  ];
}

export function createDefaultOpenWhenData(
  overrides: Partial<OpenWhenChapterData> = {}
): OpenWhenChapterData {
  return {
    heading: 'Open When…',
    subtitle: 'Wax-sealed letters kept aside for the moments you need them most.',
    envelopes: createStarterOpenWhenEnvelopes(),
    ...overrides,
  };
}

export function normalizeOpenWhenData(raw: unknown): OpenWhenChapterData {
  if (!raw || typeof raw !== 'object') {
    return createDefaultOpenWhenData();
  }
  const candidate = raw as Partial<OpenWhenChapterData>;

  const envelopes: OpenWhenEnvelopeItem[] = Array.isArray(candidate.envelopes)
    ? (candidate.envelopes as unknown[])
        .filter(
          (item): item is Partial<OpenWhenEnvelopeItem> =>
            Boolean(item && typeof item === 'object')
        )
        .slice(0, MAX_OPEN_WHEN_ENVELOPES)
        .map((item, idx) => ({
          id:
            typeof item.id === 'string' && item.id.trim()
              ? item.id.trim()
              : `ow-norm-${idx + 1}`,
          label:
            typeof item.label === 'string' && item.label.trim()
              ? item.label
              : `Open when #${idx + 1}`,
          note: typeof item.note === 'string' ? item.note : '',
          mood: normalizeOpenWhenMood(item.mood),
          photoUrl: typeof item.photoUrl === 'string' ? item.photoUrl : '',
          photoCaption:
            typeof item.photoCaption === 'string' ? item.photoCaption : '',
        }))
    : createStarterOpenWhenEnvelopes();

  return {
    heading:
      typeof candidate.heading === 'string' && candidate.heading.trim()
        ? candidate.heading
        : 'Open When…',
    subtitle:
      typeof candidate.subtitle === 'string'
        ? candidate.subtitle
        : 'Wax-sealed letters kept aside for the moments you need them most.',
    envelopes:
      envelopes.length > 0 ? envelopes : createStarterOpenWhenEnvelopes(),
  };
}

export function addOpenWhenEnvelope(
  data: OpenWhenChapterData,
  overrides: Partial<Omit<OpenWhenEnvelopeItem, 'id'>> = {}
): OpenWhenChapterData {
  if (data.envelopes.length >= MAX_OPEN_WHEN_ENVELOPES) {
    return data;
  }
  const nextItem: OpenWhenEnvelopeItem = {
    id: nextEnvelopeId(),
    label: overrides.label ?? 'Open when you want a reminder',
    note: overrides.note ?? '',
    mood: normalizeOpenWhenMood(overrides.mood ?? 'cozy'),
    photoUrl: overrides.photoUrl ?? '',
    photoCaption: overrides.photoCaption ?? '',
  };
  return {
    ...data,
    envelopes: [...data.envelopes, nextItem],
  };
}

export function updateOpenWhenEnvelope(
  data: OpenWhenChapterData,
  envelopeId: string,
  patch: Partial<Omit<OpenWhenEnvelopeItem, 'id'>>
): OpenWhenChapterData {
  return {
    ...data,
    envelopes: data.envelopes.map((env) => {
      if (env.id !== envelopeId) return env;
      return {
        ...env,
        ...(typeof patch.label === 'string' ? { label: patch.label } : {}),
        ...(typeof patch.note === 'string' ? { note: patch.note } : {}),
        ...(patch.mood !== undefined
          ? { mood: normalizeOpenWhenMood(patch.mood) }
          : {}),
        ...(typeof patch.photoUrl === 'string'
          ? { photoUrl: patch.photoUrl }
          : {}),
        ...(typeof patch.photoCaption === 'string'
          ? { photoCaption: patch.photoCaption }
          : {}),
      };
    }),
  };
}

export function removeOpenWhenEnvelope(
  data: OpenWhenChapterData,
  envelopeId: string
): OpenWhenChapterData {
  if (data.envelopes.length <= 1) {
    return data;
  }
  return {
    ...data,
    envelopes: data.envelopes.filter((env) => env.id !== envelopeId),
  };
}
