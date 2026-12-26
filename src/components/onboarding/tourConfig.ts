import { SUPPORT_EMAIL } from '../../config/legal';
import type { TooltipPlacement } from '../../utils/onboardingState';

export type TourId = 'studio' | 'dashboard';
export type StudioTourRequiredView = 'picker' | 'studio' | 'wrap_step_3';

export interface TourStepConfig {
  id: string;
  selector: string;
  title: string;
  description: string;
  placement?: TooltipPlacement;
  requiredView?: StudioTourRequiredView;
}

export const STUDIO_TOUR_STEPS: TourStepConfig[] = [
  {
    id: 'studio-gift-type',
    selector: '[data-tour="studio-gift-type"]',
    title: 'Pick what goes inside',
    description:
      'Start with a letter, bouquet, polaroids, music, balloons, or scratch card—then choose how the gift unwraps.',
    placement: 'bottom',
    requiredView: 'picker',
  },
  {
    id: 'studio-chapters',
    selector: '[data-tour="studio-chapters"]',
    title: 'Switch & add keepsakes anytime',
    description:
      'Tap any tab along this dock to jump between chapters, or use + Add to mix in more surprises.',
    placement: 'top',
    requiredView: 'studio',
  },
  {
    id: 'studio-feature-limit',
    selector: '[data-tour="studio-feature-limit"]',
    title: 'Your 1st gift is free (all 5 features)',
    description:
      'Include up to 5 keepsake features for ₹0 on your first published gift. Later gifts start at ₹10 for 1 feature, ₹15 for 2–3, and ₹20 for 4–5.',
    placement: 'bottom',
    requiredView: 'studio',
  },
  {
    id: 'studio-customize',
    selector: '[data-tour="studio-customize"]',
    title: 'Personalize every detail',
    description:
      'Write directly on textured stationery, arrange flowers, upload photos, or record a voice note right on the canvas.',
    placement: 'bottom',
    requiredView: 'studio',
  },
  {
    id: 'studio-preview',
    selector: '[data-tour="studio-preview"]',
    title: 'Preview before sealing',
    description:
      'Open the full-screen recipient view anytime to test your pacing, music, and interactions before you seal.',
    placement: 'bottom',
    requiredView: 'studio',
  },
  {
    id: 'studio-wrap',
    selector: '[data-tour="studio-wrap"]',
    title: 'Wrap, music & secret lock',
    description:
      'Move into Wrap & Style to customize ribbon ties, parting floral curtains, background music, and an optional passcode.',
    placement: 'bottom',
    requiredView: 'studio',
  },
  {
    id: 'studio-publish',
    selector: '[data-tour="studio-publish"]',
    title: 'Seal, pay & get your link + QR',
    description:
      'Email-verified accounts get 1 free gift, or publish any paid keepsake as a guest (email receipt) or with Adorelet Premium via PayU.',
    placement: 'bottom',
    requiredView: 'wrap_step_3',
  },
];

export const DASHBOARD_TOUR_STEPS: TourStepConfig[] = [
  {
    id: 'dashboard-overview',
    selector: '[data-tour="dashboard-overview"]',
    title: 'Your stationery drawer',
    description:
      'Every draft and sealed keepsake lives here. Guests see browser-local drafts; sign in to sync across devices.',
    placement: 'bottom',
  },
  {
    id: 'dashboard-drafts',
    selector: '[data-tour="dashboard-drafts"]',
    title: 'Private drafts',
    description:
      'Filter unfinished keepsakes to keep editing in the Studio. Drafts never expose a public link until you publish them.',
    placement: 'bottom',
  },
  {
    id: 'dashboard-published',
    selector: '[data-tour="dashboard-published"]',
    title: 'Published keepsakes (90 days)',
    description:
      'Sealed gifts stay live and read-only for 90 days. Need changes later? Click Duplicate as New Draft in one tap.',
    placement: 'bottom',
  },
  {
    id: 'dashboard-analytics',
    selector: '[data-tour="dashboard-analytics"]',
    title: 'Opened & view tracking',
    description:
      'See whether your recipient has unwrapped their keepsake yet, view count, and days left before expiry.',
    placement: 'bottom',
  },
  {
    id: 'dashboard-sharing',
    selector: '[data-tour="dashboard-sharing"]',
    title: 'One-tap links & QR codes',
    description:
      'Copy the private gift URL or open your custom Photo QR & Heart QR anytime while the keepsake is active.',
    placement: 'top',
  },
  {
    id: 'dashboard-payment-history',
    selector: '[data-tour="dashboard-payment-history"]',
    title: 'Receipts & billing history',
    description:
      'Inspect every ₹0 first-gift claim and verified PayU transaction, and open printable itemized receipts.',
    placement: 'top',
  },
  {
    id: 'dashboard-settings',
    selector: '[data-tour="dashboard-settings"]',
    title: 'Account preferences',
    description:
      'Manage your account preferences and saved drawer defaults.',
    placement: 'bottom',
  },
];

export interface ContextualHintMeta {
  id: string;
  title: string;
  body: string;
}

export const CONTEXTUAL_HINTS: Record<
  | 'studio-chapters'
  | 'studio-feature-limit'
  | 'wrap-locks'
  | 'qr-publish-lock'
  | 'dashboard-readonly-expiry',
  ContextualHintMeta
> = {
  'studio-chapters': {
    id: 'studio-chapters',
    title: 'Studio Dock',
    body: 'Switch chapters along the bottom bar or tap + Add to mix up to 5 keepsakes. Everything saves locally as you create.',
  },
  'studio-feature-limit': {
    id: 'studio-feature-limit',
    title: 'Pricing & 5-Feature Limit',
    body: 'Each gift holds up to 5 features. Your 1st published gift includes all 5 features for ₹0; future gifts cost ₹10 (1), ₹15 (2–3), or ₹20 (4–5) via PayU.',
  },
  'wrap-locks': {
    id: 'wrap-locks',
    title: 'Unwrapping & Passcode Lock',
    body: 'If you enable the Secret Lock, choose 4 or 6 digits (or a photo-heart keypad) and share the code separately with your recipient.',
  },
  'qr-publish-lock': {
    id: 'qr-publish-lock',
    title: 'Why QR codes wait for publishing',
    body: 'QR codes always encode a verified, sealed /gift/ link. Finish Finalise & Share Link above (₹0 for your 1st gift) to unlock instant PNG downloads.',
  },
  'dashboard-readonly-expiry': {
    id: 'dashboard-readonly-expiry',
    title: '90-Day Seal & Read-Only Protection',
    body: 'Published keepsakes stay sealed and uneditable for 90 days so your recipient always unwraps what you sent. Use Duplicate as New Draft to reuse any design.',
  },
};

export interface HelpFaqItem {
  id: string;
  question: string;
  answer: string;
}

export const HELP_FAQS: HelpFaqItem[] = [
  {
    id: 'free-first-gift',
    question: 'Is my first keepsake really free with all features?',
    answer:
      'Yes. Once per verified email account, your first published gift is ₹0 and includes all 5 keepsake features for the full 90-day live window.',
  },
  {
    id: 'pricing-tiers',
    question: 'How much do gifts cost, and can guests pay without signing in?',
    answer:
      'Paid keepsakes scale by feature count: ₹10 (1 feature), ₹15 (2–3), or ₹20 (4–5) via PayU Hosted Checkout—no login required (we email your link & receipt). Signed-in creators can also unlock Adorelet Premium (₹150 one-time for 30 gifts over 30 days).',
  },
  {
    id: 'passcode-edit',
    question: 'Can I edit or fix a typo after publishing?',
    answer:
      'Published gifts are locked read-only so the recipient link stays intact for 90 days. To make changes, open My Gifts → Duplicate as New Draft.',
  },
  {
    id: 'expiry-90-days',
    question: 'What happens after 90 days?',
    answer:
      'After 90 days the public /gift/ link gently closes to protect privacy and media storage, and you will see expiry reminders inside My Gifts starting 7 days prior.',
  },
  {
    id: 'support-contact',
    question: 'Need help with a payment or missing receipt?',
    answer: `Visit the Support page or email ${SUPPORT_EMAIL} with your keepsake title or PayU transaction ID.`,
  },
];
