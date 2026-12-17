export type GiftExperienceMode = 'standalone' | 'preview';
export type GiftExperienceStage = 'yesno' | 'locked' | 'opening' | 'revealed';

export interface PostUnwrapReferralCtaInput {
  mode: GiftExperienceMode;
  stage: GiftExperienceStage;
  isMidGiftLocked: boolean;
}

/**
 * Referral / "Make a gift" CTAs on recipient routes MUST remain completely
 * hidden until the recipient has finished unwrapping and reached the revealed
 * gift view (with any passcode lock unlocked).
 */
export function shouldShowPostUnwrapReferralCta(
  input: PostUnwrapReferralCtaInput
): boolean {
  return (
    input.mode === 'standalone' &&
    input.stage === 'revealed' &&
    !input.isMidGiftLocked
  );
}
