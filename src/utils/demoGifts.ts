import type { CraftObjectId } from './craftTable';
import {
  createBalloonsChapter,
  createBouquetChapter,
  createDrawingChapter,
  createFinaleChapter,
  createLetterChapter,
  createLoveNotesChapter,
  createMusicChapter,
  createPolaroidsChapter,
  type GiftChapter,
  type GiftProject,
} from './giftProject';
import { createDemoHeartSketchStrokes } from './drawing';
import type { TemplateId } from './templates';

export type DemoGiftId =
  | 'demo-sunday-letter'
  | 'demo-wax-letter'
  | 'demo-vintage-mailer'
  | 'demo-memory-scrapbook'
  | 'demo-birthday-box'
  | 'demo-midnight-sketch';

const DEMO_POLAROID_COFFEE = '/src/assets/images/demo_polaroid_coffee_1797065477135.jpg';
const DEMO_POLAROID_WILDFLOWERS = '/src/assets/images/demo_polaroid_wildflowers_1797065477953.jpg';
const DEMO_POLAROID_TWILIGHT = '/src/assets/images/demo_polaroid_twilight_1797065476296.jpg';
const DEMO_LOCKET_KEEPSAKE = '/src/assets/images/demo_locket_keepsake_1797065476883.jpg';

export function createMidnightSketchSvgDataUrl(): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" fill="none">
  <g stroke-linecap="round" stroke-linejoin="round">
    <path d="M400 740 C395 620 398 520 404 420" stroke="#6B8E6B" stroke-width="5.5"/>
    <path d="M400 660 C340 600 305 520 278 430" stroke="#6B8E6B" stroke-width="4.5"/>
    <path d="M402 640 C465 585 505 510 534 425" stroke="#6B8E6B" stroke-width="4.5"/>
    <path d="M350 580 C310 562 288 538 282 512 C315 518 338 542 350 580 Z" fill="#6B8E6B" fill-opacity="0.22" stroke="#6B8E6B" stroke-width="3.5"/>
    <path d="M452 560 C495 542 516 518 522 490 C488 498 464 522 452 560 Z" fill="#6B8E6B" fill-opacity="0.22" stroke="#6B8E6B" stroke-width="3.5"/>
    <path d="M400 412 C345 362 325 288 370 250 C396 228 422 256 404 286 C386 254 416 226 446 252 C486 286 458 364 400 412 Z" fill="#E68FA3" fill-opacity="0.3" stroke="#A63A50" stroke-width="4.5"/>
    <circle cx="272" cy="408" r="24" fill="#F4B8C5" fill-opacity="0.4" stroke="#E68FA3" stroke-width="4"/>
    <circle cx="272" cy="408" r="8" fill="#C99B53"/>
    <circle cx="538" cy="406" r="22" fill="#9BBCE0" fill-opacity="0.38" stroke="#2B6F71" stroke-width="4"/>
    <circle cx="538" cy="406" r="7" fill="#C99B53"/>
    <path d="M402 742 C365 735 340 744 335 760 C358 756 382 752 402 742 Z" stroke="#C99B53" stroke-width="4"/>
    <path d="M402 742 C438 735 462 744 468 760 C445 756 420 752 402 742 Z" stroke="#C99B53" stroke-width="4"/>
    <path d="M388 746 C375 778 362 802 350 822" stroke="#C99B53" stroke-width="4"/>
    <path d="M416 746 C428 778 440 802 454 822" stroke="#C99B53" stroke-width="4"/>
    <path d="M180 230 L187 252 L209 259 L187 266 L180 288 L173 266 L151 259 L173 252 Z" fill="#C99B53" fill-opacity="0.72"/>
    <path d="M618 275 L623 292 L640 297 L623 302 L618 319 L613 302 L596 297 L613 292 Z" fill="#E68FA3" fill-opacity="0.75"/>
  </g>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

// 1. Modular Keepsake Box + Wrapped Florist Bouquet (Quick Florist Bouquet template)
const SUNDAY_LETTER_GIFT: GiftProject = {
  id: 'demo-sunday-letter',
  title: 'Sunday Florist Bouquet & Keepsake Box',
  occasion: 'Love',
  templateId: 'flowers-quick-florist',
  openingMode: 'classic',
  openingVariant: 'gift_box_3tap',
  keepsakeBox: {
    boxStyle: 'heirloom_clasp',
    boxColor: '#1F4E54',
    tieStyle: 'silk_bow',
    ribbonColor: '#D8A3A8',
    tiePlacement: 'left',
    botanicalTuck: 'babys_breath',
  },
  mood: 'sweet',
  lock: {
    enabled: false,
    code: '',
    hint: '',
    length: 4,
  },
  revealFlow: {
    pacing: 'scroll_story',
    transition: 'fade_rise',
  },
  teaserTitle: 'A keepsake box made just for you',
  status: 'published',
  createdAt: '2026-04-12T09:00:00.000Z',
  updatedAt: '2026-04-12T09:00:00.000Z',
  chapters: [
    createBouquetChapter({
      mode: 'memory',
      arrangement: 'classic_cascade',
      greeneryId: 'eucalyptus',
      tie: { type: 'bow', id: 'dusty-pink' },
      wrapEnabled: true,
      wrapStyle: 'warm_kraft',
      seed: 4,
      items: [
        {
          uid: 'demo-stem-1',
          kind: 'flower',
          itemId: 'peony',
          colorId: 'dusty-rose',
          memoryNote: 'For the quiet Sunday morning when we lingered over second coffees.',
        },
        {
          uid: 'demo-stem-2',
          kind: 'flower',
          itemId: 'rose',
          colorId: 'cream',
          memoryNote: 'For every time you left a kind little note in my coat pocket.',
        },
        {
          uid: 'demo-stem-3',
          kind: 'flower',
          itemId: 'tulip',
          colorId: 'pink',
          memoryNote: 'Because spring always feels brighter when you are nearby.',
        },
        {
          uid: 'demo-stem-4',
          kind: 'flower',
          itemId: 'lavender',
          colorId: 'lilac',
          memoryNote: 'A sprig of calm for the busy weeks ahead.',
        },
        {
          uid: 'demo-stem-5',
          kind: 'filler',
          itemId: 'babys-breath',
          colorId: 'white',
          memoryNote: 'All the small everyday kindnesses that mean the world.',
        },
        {
          uid: 'demo-stem-6',
          kind: 'filler',
          itemId: 'waxflower',
          colorId: 'blush',
        },
      ],
      cardNote: {
        to: 'Maya',
        message: 'Picked a soft meadow bundle wrapped in kraft paper — tap each bloom for a tiny memory.',
        from: 'With warmth, Leo',
      },
    }),
    createLetterChapter({
      recipientName: 'Dearest Maya',
      message:
        'Sunday mornings always feel like an exhale when we have nowhere to rush.\n\nI wrapped these watercolor stems and folded this cream sheet just to say thank you for making ordinary afternoons feel like something worth keeping.',
      signature: 'Always in your corner, Leo',
      paperStyle: 'classic-cream',
      font: 'cormorant',
      inkColor: 'espresso',
      textSize: 'md',
      background: 'petals',
      typewriter: false,
    }),
    createFinaleChapter({
      closingLine: 'Saved for every quiet Sunday ahead.',
      subLine: 'Tap any flower above whenever you want a reminder.',
      typewriter: true,
    }),
  ],
};

// 2. Classic Wax-Sealed Letter (dedicated Embossed Gold-Edge Wax Seal demo)
const WAX_LETTER_GIFT: GiftProject = {
  id: 'demo-wax-letter',
  title: 'Classic Wax-Sealed Letter',
  occasion: 'Love',
  templateId: 'letter-classic',
  openingMode: 'classic',
  openingVariant: 'embossed_seal',
  mood: 'sweet',
  lock: {
    enabled: false,
    code: '',
    hint: '',
    length: 4,
  },
  revealFlow: {
    pacing: 'keepsake_stack',
    transition: 'paper_unfold',
  },
  teaserTitle: 'A wax-sealed note waiting for you',
  status: 'published',
  createdAt: '2026-04-12T09:15:00.000Z',
  updatedAt: '2026-04-12T09:15:00.000Z',
  chapters: [
    createLetterChapter({
      recipientName: 'My Favorite Person',
      message:
        'Some feelings belong on heavy cotton paper behind a crimson wax seal.\n\nThank you for the quiet patience, the warm laughter over late dinners, and the way you make every season feel gentler just by being in it.',
      signature: 'Forever yours, Hannah',
      paperStyle: 'classic-cream',
      font: 'cormorant',
      inkColor: 'espresso',
      textSize: 'md',
      background: 'petals',
      typewriter: false,
    }),
    createLoveNotesChapter({
      title: 'Little notes tucked inside the envelope',
      style: 'wax_cards',
      notes: [
        {
          id: 'wax-note-1',
          frontLabel: 'Reason #1',
          message: 'Your laugh when you try not to spoil a surprise',
          accentColor: 'rose',
        },
        {
          id: 'wax-note-2',
          frontLabel: 'Reason #2',
          message: 'How you always save the corner piece for me',
          accentColor: 'teal',
        },
        {
          id: 'wax-note-3',
          frontLabel: 'Reason #3',
          message: 'Every quiet walk home after rain',
          accentColor: 'sage',
        },
        {
          id: 'wax-note-4',
          frontLabel: 'Reason #4',
          message: 'Making ordinary Tuesdays feel like a holiday',
          accentColor: 'gold',
        },
      ],
    }),
    createFinaleChapter({
      closingLine: 'Tucked safely away for whenever you miss me.',
      subLine: 'Sealed in crimson wax on cream cotton paper.',
      typewriter: true,
    }),
  ],
};

// 3. Heirloom Vintage Epistle (dedicated Real-Tear Vintage Mailer demo)
const VINTAGE_MAILER_GIFT: GiftProject = {
  id: 'demo-vintage-mailer',
  title: 'Heirloom Vintage Epistle',
  occasion: 'Anniversary',
  templateId: 'letter-vintage',
  openingMode: 'interactive',
  openingVariant: 'vintage_mailer',
  mood: 'cozy',
  lock: {
    enabled: false,
    code: '',
    hint: '',
    length: 4,
  },
  revealFlow: {
    pacing: 'keepsake_stack',
    transition: 'paper_unfold',
  },
  teaserTitle: 'Tear along the airmail strip to open',
  status: 'published',
  createdAt: '2026-04-12T09:30:00.000Z',
  updatedAt: '2026-04-12T09:30:00.000Z',
  chapters: [
    createLetterChapter({
      recipientName: 'Dearest Julian',
      message:
        'If I could press every golden afternoon we have shared between book pages, my shelf would already be overflowing.\n\nHere is an airmail keepsake from my desk to yours — torn open by hand, meant to be read slowly.',
      signature: 'Fondly, always — Clara',
      paperStyle: 'torn-vintage',
      font: 'caveat',
      inkColor: 'espresso',
      textSize: 'lg',
      background: 'static',
      typewriter: false,
    }),
    createPolaroidsChapter({
      layoutStyle: 'gallery_wall',
      photos: [
        {
          id: 'vintage-pol-1',
          imageUrl: DEMO_POLAROID_COFFEE,
          caption: 'Postcard morning at the corner bakery',
          date: 'September 8',
          tiltDeg: -2.2,
          washiTone: 'gold',
          uploadMode: 'local',
        },
        {
          id: 'vintage-pol-2',
          imageUrl: DEMO_POLAROID_WILDFLOWERS,
          caption: 'Wildflowers gathered by the train station',
          date: 'October 3',
          tiltDeg: 2.5,
          washiTone: 'sage',
          uploadMode: 'local',
        },
      ],
      locket: {
        enabled: false,
        photoUrl: '',
        engraving: '',
      },
    }),
    createFinaleChapter({
      closingLine: 'Postmarked with all my gratitude.',
      subLine: 'Until our next chapter together.',
      typewriter: true,
    }),
  ],
};

// 4. Our Love Story / Keepsake Memory Book (dedicated 3D Drag-to-Turn Book demo)
const MEMORY_SCRAPBOOK_GIFT: GiftProject = {
  id: 'demo-memory-scrapbook',
  title: 'Our Little Scrapbook',
  occasion: 'Best Friend',
  templateId: 'allinone-love-story',
  openingMode: 'cinematic',
  openingVariant: 'keepsake_book',
  mood: 'playful',
  lock: {
    enabled: false,
    code: '',
    hint: '',
    length: 4,
  },
  revealFlow: {
    pacing: 'keepsake_stack',
    transition: 'paper_unfold',
  },
  teaserTitle: 'For Clara — Our Little Scrapbook',
  status: 'published',
  createdAt: '2026-04-12T10:00:00.000Z',
  updatedAt: '2026-04-12T10:00:00.000Z',
  chapters: [
    createPolaroidsChapter({
      layoutStyle: 'clothesline',
      photos: [
        {
          id: 'demo-pol-1',
          imageUrl: DEMO_POLAROID_COFFEE,
          caption: 'Two almond croissants & way too much laughter',
          date: 'October 14',
          tiltDeg: -3.5,
          washiTone: 'rose',
          uploadMode: 'local',
        },
        {
          id: 'demo-pol-2',
          imageUrl: DEMO_POLAROID_WILDFLOWERS,
          caption: 'The afternoon walk that turned into two hours',
          date: 'November 2',
          tiltDeg: 3.1,
          washiTone: 'sage',
          uploadMode: 'local',
        },
        {
          id: 'demo-pol-3',
          imageUrl: DEMO_POLAROID_TWILIGHT,
          caption: 'Fairy lights, peppermint tea & postcards',
          date: 'November 19',
          tiltDeg: -2.4,
          washiTone: 'gold',
          uploadMode: 'local',
        },
      ],
      locket: {
        enabled: true,
        photoUrl: DEMO_LOCKET_KEEPSAKE,
        engraving: 'Best Days',
      },
    }),
    createMusicChapter({
      voiceNote: null,
      ambientEnabled: true,
      tracks: [
        {
          id: 'demo-trk-1',
          trackId: '1dGr1c8CrMLDpV6mPbImSI',
          url: 'https://open.spotify.com/track/1dGr1c8CrMLDpV6mPbImSI',
          note: 'Our car ride singalong',
        },
        {
          id: 'demo-trk-2',
          trackId: '0tgVpDi06FyKpA1z0VMD4v',
          url: 'https://open.spotify.com/track/0tgVpDi06FyKpA1z0VMD4v',
          note: 'For slow evenings with tea',
        },
      ],
    }),
    createFinaleChapter({
      closingLine: 'Here is to a hundred more little snapshots.',
      subLine: 'Thank you for every favorite memory.',
      typewriter: true,
    }),
  ],
};

// 5. Birthday Celebration Box (dedicated Classic Linen Keepsake Box + Balloons + Stack demo)
const BIRTHDAY_BOX_GIFT: GiftProject = {
  id: 'demo-birthday-box',
  title: 'Birthday Keepsake Box & Balloons',
  occasion: 'Birthday',
  templateId: 'allinone-birthday-story',
  openingMode: 'classic',
  openingVariant: 'gift_box_3tap',
  keepsakeBox: {
    boxStyle: 'classic_linen',
    boxColor: '#CFA0A0',
    tieStyle: 'velvet_bow',
    ribbonColor: '#D4B982',
    tiePlacement: 'center_cross',
    botanicalTuck: 'eucalyptus',
  },
  mood: 'playful',
  lock: {
    enabled: false,
    code: '',
    hint: '',
    length: 4,
  },
  revealFlow: {
    pacing: 'keepsake_stack',
    transition: 'fade_rise',
  },
  teaserTitle: 'A birthday keepsake box for you',
  status: 'published',
  createdAt: '2026-04-12T10:30:00.000Z',
  updatedAt: '2026-04-12T10:30:00.000Z',
  chapters: [
    createBalloonsChapter({
      heading: 'Pop each balloon for a birthday wish',
      hiddenMessage: 'Happy birthday Nora! Dinner, pastries, gallery tickets & endless adventures ahead!',
      palette: 'blush_gold',
      closingNote: 'Make a wish — the best year starts today ♥',
    }),
    createBouquetChapter({
      mode: 'quick',
      arrangement: 'wild_cluster',
      greeneryId: 'eucalyptus',
      tie: { type: 'bow', id: 'cream-satin' },
      wrapEnabled: true,
      wrapStyle: 'blush_ivory',
      seed: 7,
      items: [
        { uid: 'bday-stem-1', kind: 'flower', itemId: 'peony', colorId: 'coral' },
        { uid: 'bday-stem-2', kind: 'flower', itemId: 'rose', colorId: 'blush' },
        { uid: 'bday-stem-3', kind: 'flower', itemId: 'sunflower', colorId: 'lemon' },
        { uid: 'bday-stem-4', kind: 'filler', itemId: 'babys-breath', colorId: 'white' },
      ],
      cardNote: {
        to: 'Nora',
        message: 'Happy birthday! Wishing you the brightest year ahead.',
        from: 'With love, Sam',
      },
    }),
    createFinaleChapter({
      closingLine: 'Happy Birthday, Nora — make a wish!',
      subLine: 'Every year with you gets even better.',
      typewriter: true,
    }),
  ],
};

// 6. Midnight Ink & Gold Note (dedicated dark Midnight theme + 3s fast-motion sketch playback)
const MIDNIGHT_SKETCH_GIFT: GiftProject = {
  id: 'demo-midnight-sketch',
  title: 'Midnight Note & Doodle',
  occasion: 'Anniversary',
  templateId: 'letter-midnight',
  openingMode: 'classic',
  openingVariant: 'embossed_seal',
  mood: 'dramatic',
  lock: {
    enabled: false,
    code: '',
    hint: '',
    length: 4,
  },
  revealFlow: {
    pacing: 'keepsake_stack',
    transition: 'petal_drift',
  },
  teaserTitle: 'Open under quiet starlight',
  status: 'published',
  createdAt: '2026-04-12T11:00:00.000Z',
  updatedAt: '2026-04-12T11:00:00.000Z',
  chapters: [
    createDrawingChapter({
      imageUrl: createMidnightSketchSvgDataUrl(),
      caption: 'Sketched a late-night bouquet for you ♥',
      pageStyle: 'cream-sketch',
      uploadMode: 'local',
      strokes: createDemoHeartSketchStrokes(),
    }),
    createLetterChapter({
      recipientName: 'Under the Same Stars',
      message:
        'Even when the house falls quiet past midnight, you are still my favorite thought.\n\nKeep this folded note and little doodle tucked away for rainy nights and long flights.',
      signature: 'Written by lamplight',
      paperStyle: 'midnight',
      font: 'cormorant',
      inkColor: 'warm-gold',
      textSize: 'md',
      background: 'sparkles',
      typewriter: true,
    }),
    createFinaleChapter({
      closingLine: 'Goodnight, and sweet dreams always.',
      subLine: 'Sealed in crimson wax & starlight.',
      typewriter: true,
    }),
  ],
};

export const DEMO_GIFTS: GiftProject[] = [
  SUNDAY_LETTER_GIFT,
  WAX_LETTER_GIFT,
  VINTAGE_MAILER_GIFT,
  MEMORY_SCRAPBOOK_GIFT,
  BIRTHDAY_BOX_GIFT,
  MIDNIGHT_SKETCH_GIFT,
];

export function isDemoGiftId(id?: string | null): id is DemoGiftId {
  if (!id) return false;
  return DEMO_GIFTS.some((demo) => demo.id === id);
}

export function findDemoGiftById(id?: string | null): GiftProject | null {
  if (!id) return null;
  const found = DEMO_GIFTS.find((demo) => demo.id === id.trim());
  if (!found) return null;
  return JSON.parse(JSON.stringify(found)) as GiftProject;
}

export function createEditableProjectFromDemo(demoId: string): GiftProject | null {
  const source = findDemoGiftById(demoId);
  if (!source) return null;

  const now = new Date().toISOString();
  const stamp = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 6);

  const clonedChapters: GiftChapter[] = source.chapters.map((ch, idx) => ({
    ...(JSON.parse(JSON.stringify(ch)) as GiftChapter),
    id: `ch-${ch.type}-${stamp}-${rand}-${idx + 1}`,
  }));

  return {
    ...source,
    id: `gift-${stamp}-${rand}`,
    status: 'draft',
    createdAt: now,
    updatedAt: now,
    chapters: clonedChapters,
  };
}

export function getDemoRouteForTemplate(templateId: TemplateId): string {
  switch (templateId) {
    case 'letter-classic':
      return '/gift/demo-wax-letter';
    case 'letter-vintage':
      return '/gift/demo-vintage-mailer';
    case 'letter-midnight':
      return '/gift/demo-midnight-sketch';
    case 'allinone-love-story':
      return '/gift/demo-memory-scrapbook';
    case 'allinone-birthday-story':
      return '/gift/demo-birthday-box';
    case 'flowers-quick-florist':
    default:
      return '/gift/demo-sunday-letter';
  }
}

export function getDemoRouteForCraftObject(craftId: CraftObjectId): string {
  switch (craftId) {
    case 'letters':
      return '/gift/demo-wax-letter';
    case 'polaroids':
    case 'soundtrack':
      return '/gift/demo-memory-scrapbook';
    case 'doodles':
      return '/gift/demo-midnight-sketch';
    case 'surprises':
      return '/gift/demo-birthday-box';
    case 'bouquets':
    default:
      return '/gift/demo-sunday-letter';
  }
}
