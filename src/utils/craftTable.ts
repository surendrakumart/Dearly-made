import type { Occasion, TemplateId } from './templates';
import { OCCASIONS } from './templates';

export type CraftObjectId =
  | 'letters'
  | 'bouquets'
  | 'surprises'
  | 'polaroids'
  | 'soundtrack'
  | 'doodles';

export type WashiTone = 'rose' | 'sage' | 'gold' | 'teal';

export interface CraftTableObject {
  id: CraftObjectId;
  title: string;
  caption: string;
  washiTone: WashiTone;
  status: 'active' | 'coming-soon';
  demoTemplateId?: TemplateId;
  createHref?: string;
  primaryTagLabel?: string;
  desktopTiltClass: string;
  mobileTiltClass: string;
}

export interface PostcardStep {
  number: string;
  title: 'Pick What’s Inside' | 'Craft Live' | 'Wrap & Lock' | 'Share Link or QR';
  stampLabel: string;
  description: string;
}

export interface ComingNextBadge {
  id: 'cute-gifts' | 'music' | 'magical' | 'interactive';
  label: string;
  emoji: string;
}

export type OccasionFilterValue = 'All' | Occasion;

export const OCCASION_FILTERS: OccasionFilterValue[] = ['All', ...OCCASIONS];

export const CRAFT_TABLE_OBJECTS: CraftTableObject[] = [
  {
    id: 'letters',
    title: 'Personal Letters',
    caption: 'Wax-sealed notes & pressed blooms',
    washiTone: 'rose',
    status: 'active',
    demoTemplateId: 'letter-classic',
    createHref: '/create?preset=letter',
    primaryTagLabel: 'Make One',
    desktopTiltClass: 'lg:-rotate-[2.4deg]',
    mobileTiltClass: '-rotate-[1.2deg]',
  },
  {
    id: 'bouquets',
    title: 'Virtual Bouquets',
    caption: 'Hand-tied stems with satin ribbon',
    washiTone: 'sage',
    status: 'active',
    demoTemplateId: 'flowers-quick-florist',
    createHref: '/create?preset=bouquet',
    primaryTagLabel: 'Make One',
    desktopTiltClass: 'lg:rotate-[2.2deg]',
    mobileTiltClass: 'rotate-[1.1deg]',
  },
  {
    id: 'surprises',
    title: 'Interactive Surprises',
    caption: 'Keepsake box, 3D book & wax seal',
    washiTone: 'teal',
    status: 'active',
    createHref: '/create?preset=wrap',
    primaryTagLabel: 'Unwrap 🎁',
    desktopTiltClass: 'lg:-rotate-[1.6deg]',
    mobileTiltClass: '-rotate-[0.9deg]',
  },
  {
    id: 'polaroids',
    title: 'Memory Polaroids',
    caption: 'Taped snapshots & captions',
    washiTone: 'gold',
    status: 'active',
    createHref: '/create?preset=polaroids',
    primaryTagLabel: 'Make One',
    desktopTiltClass: 'lg:rotate-[2.6deg]',
    mobileTiltClass: 'rotate-[1.2deg]',
  },
  {
    id: 'soundtrack',
    title: 'Soundtrack & Voice',
    caption: 'Mixtape tracks & voice notes',
    washiTone: 'rose',
    status: 'active',
    createHref: '/create?preset=music',
    primaryTagLabel: 'Make One',
    desktopTiltClass: 'lg:rotate-[1.8deg]',
    mobileTiltClass: '-rotate-[1deg]',
  },
  {
    id: 'doodles',
    title: 'Doodles & Cards',
    caption: 'Mini sketchbook & hand drawings',
    washiTone: 'gold',
    status: 'active',
    createHref: '/create?preset=drawing',
    primaryTagLabel: 'Make One',
    desktopTiltClass: 'lg:-rotate-[2.2deg]',
    mobileTiltClass: 'rotate-[1deg]',
  },
];

export const COMING_NEXT_STRIP: ComingNextBadge[] = [
  { id: 'cute-gifts', label: 'Cute Gifts', emoji: '🧸' },
  { id: 'music', label: 'Music', emoji: '🎵' },
  { id: 'magical', label: 'Magical', emoji: '✨' },
  { id: 'interactive', label: 'Interactive', emoji: '🎁' },
];

export const CRAFT_POSTCARD_STEPS: PostcardStep[] = [
  {
    number: '01',
    title: 'Pick What’s Inside',
    stampLabel: 'SELECT',
    description: 'Start from a wax-sealed letter, floral wrap, or story template.',
  },
  {
    number: '02',
    title: 'Craft Live',
    stampLabel: 'WRITE',
    description: 'Choose paper textures, ink, and handwritten fonts with instant preview.',
  },
  {
    number: '03',
    title: 'Wrap & Lock',
    stampLabel: 'SEAL',
    description: 'Pair your keepsake with a ribbon box, scratch foil, or secret passcode.',
  },
  {
    number: '04',
    title: 'Share Link or QR',
    stampLabel: 'SEND',
    description: 'Send a private keepsake link or QR ready to unwrap on any phone.',
  },
];

/**
 * Converts a UI filter value ('All' | Occasion) into the nullable Occasion
 * expected by `filterTemplates`.
 */
export function toNullableOccasion(filter: OccasionFilterValue): Occasion | null {
  return filter === 'All' ? null : filter;
}

export function getCraftObjectById(id: CraftObjectId): CraftTableObject {
  const found = CRAFT_TABLE_OBJECTS.find((item) => item.id === id);
  if (!found) {
    throw new Error(`Unknown craft table object id: ${id}`);
  }
  return found;
}
