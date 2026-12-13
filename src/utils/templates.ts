export type Occasion =
  | 'Love'
  | 'Birthday'
  | 'Sorry'
  | 'Best Friend'
  | 'Anniversary'
  | 'Thank You';

export type ActiveCategoryId = 'letters' | 'flowers' | 'all-in-one';

export type CategoryId =
  | ActiveCategoryId
  | 'cute-gifts'
  | 'music'
  | 'magical'
  | 'interactive';

export type TemplateId =
  | 'letter-classic'
  | 'letter-vintage'
  | 'letter-midnight'
  | 'flowers-quick-florist'
  | 'allinone-love-story'
  | 'allinone-birthday-story';

export interface GiftCategory {
  id: CategoryId;
  name: string;
  tagline: string;
  status: 'active' | 'coming-next';
  templateCount?: number;
}

export interface GiftTemplate {
  id: TemplateId;
  categoryId: ActiveCategoryId;
  title: string;
  subtitle: string;
  description: string;
  handwrittenAccent: string;
  occasions: Occasion[];
}

export interface HowItWorksStep {
  number: string;
  title: 'Create' | 'Personalise' | 'Preview' | 'Share';
  description: string;
}

export const OCCASIONS: Occasion[] = [
  'Love',
  'Birthday',
  'Sorry',
  'Best Friend',
  'Anniversary',
  'Thank You',
];

export const GIFT_CATEGORIES: GiftCategory[] = [
  {
    id: 'letters',
    name: 'Letters',
    tagline: 'Cream cotton paper, wax crimson seals & gold ink.',
    status: 'active',
    templateCount: 3,
  },
  {
    id: 'flowers',
    name: 'Flowers',
    tagline: 'Hand-tied digital stems in sage, blush & botanical teal.',
    status: 'active',
    templateCount: 1,
  },
  {
    id: 'all-in-one',
    name: 'All-in-One',
    tagline: 'Multi-chapter stories combining notes, photos & reveals.',
    status: 'active',
    templateCount: 2,
  },
  {
    id: 'cute-gifts',
    name: 'Cute Gifts',
    tagline: 'Tiny keepsake charms, coupons & pocket surprises.',
    status: 'coming-next',
  },
  {
    id: 'music',
    name: 'Music',
    tagline: 'Dedicated mixtapes & vinyl sleeve dedications.',
    status: 'coming-next',
  },
  {
    id: 'magical',
    name: 'Magical',
    tagline: 'Starlight jars, wish lanterns & constellation cards.',
    status: 'coming-next',
  },
  {
    id: 'interactive',
    name: 'Interactive',
    tagline: 'Scratch-off notes, mini quizzes & treasure hunts.',
    status: 'coming-next',
  },
];

export const GIFT_TEMPLATES: GiftTemplate[] = [
  {
    id: 'letter-classic',
    categoryId: 'letters',
    title: 'Classic Wax-Sealed Letter',
    subtitle: 'Cream stationery · Crimson seal',
    description:
      'A timeless folded note on warm cotton parchment sealed with a hand-stamped crimson wax emblem.',
    handwrittenAccent: 'Always yours,',
    occasions: ['Love', 'Anniversary', 'Thank You', 'Sorry'],
  },
  {
    id: 'letter-vintage',
    categoryId: 'letters',
    title: 'Heirloom Vintage Epistle',
    subtitle: 'Deckle parchment · Gold twine',
    description:
      'Aged stationery sheets wrapped in gold ribbon with a collectible airmail stamp and margin notes.',
    handwrittenAccent: 'From my desk to yours',
    occasions: ['Anniversary', 'Love', 'Sorry', 'Best Friend'],
  },
  {
    id: 'letter-midnight',
    categoryId: 'letters',
    title: 'Midnight Ink & Gold Note',
    subtitle: 'Starlit fold · Gold foil',
    description:
      'Velvet evening stationery gleaming with gold filigree borders tucked inside a warm cream envelope.',
    handwrittenAccent: 'Under the same stars',
    occasions: ['Love', 'Sorry', 'Birthday'],
  },
  {
    id: 'flowers-quick-florist',
    categoryId: 'flowers',
    title: 'Quick Florist Bouquet',
    subtitle: 'Sage wrap · Blush petals',
    description:
      'A freshly arranged botanical bouquet tied in teal satin with a handwritten florist gift tag.',
    handwrittenAccent: 'Picked just for you',
    occasions: ['Birthday', 'Thank You', 'Love', 'Sorry', 'Best Friend'],
  },
  {
    id: 'allinone-love-story',
    categoryId: 'all-in-one',
    title: 'Our Love Story Keepsake',
    subtitle: 'Letters, photos & timeline',
    description:
      'An interactive chapter book weaving favorite photographs, dates, and wax-sealed notes into one keepsake.',
    handwrittenAccent: 'Every chapter with you',
    occasions: ['Love', 'Anniversary', 'Best Friend'],
  },
  {
    id: 'allinone-birthday-story',
    categoryId: 'all-in-one',
    title: 'Birthday Story Unwrap',
    subtitle: 'Wishes, memories & confetti',
    description:
      'A celebratory keepsake bundle filled with candlelit birthday wishes, photo moments, and a surprise reveal.',
    handwrittenAccent: 'Make your biggest wish',
    occasions: ['Birthday', 'Best Friend', 'Thank You'],
  },
];

export const HOW_IT_WORKS_STEPS: HowItWorksStep[] = [
  {
    number: '01',
    title: 'Create',
    description: 'Pick a letter, bouquet, or story template tailored to the moment.',
  },
  {
    number: '02',
    title: 'Personalise',
    description: 'Add your words, cherished photos, paper tones, and wax seal.',
  },
  {
    number: '03',
    title: 'Preview',
    description: 'Unwrap your gift just as they will to make sure every tap delights.',
  },
  {
    number: '04',
    title: 'Share',
    description: 'Send a private keepsake link in one tap—ready to open on any phone.',
  },
];

export function filterTemplates(
  templates: GiftTemplate[],
  selectedOccasion: Occasion | null,
  selectedCategory: ActiveCategoryId | null = null
): GiftTemplate[] {
  return templates.filter((template) => {
    const matchesOccasion =
      !selectedOccasion || template.occasions.includes(selectedOccasion);
    const matchesCategory =
      !selectedCategory || template.categoryId === selectedCategory;
    return matchesOccasion && matchesCategory;
  });
}

export function findGiftTemplateById(id?: string | null): GiftTemplate | undefined {
  if (!id) return undefined;
  const normalized = id.trim().toLowerCase();
  return GIFT_TEMPLATES.find((item) => item.id === normalized);
}

export function getActiveCategories(): GiftCategory[] {
  return GIFT_CATEGORIES.filter((category) => category.status === 'active');
}

export function getComingNextCategories(): GiftCategory[] {
  return GIFT_CATEGORIES.filter((category) => category.status === 'coming-next');
}
