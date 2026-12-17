import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { shouldShowPostUnwrapReferralCta } from './referralCta';

describe('shouldShowPostUnwrapReferralCta', () => {
  it('stays strictly hidden during yesno, locked, and opening stages', () => {
    assert.equal(
      shouldShowPostUnwrapReferralCta({
        mode: 'standalone',
        stage: 'yesno',
        isMidGiftLocked: false,
      }),
      false
    );
    assert.equal(
      shouldShowPostUnwrapReferralCta({
        mode: 'standalone',
        stage: 'locked',
        isMidGiftLocked: false,
      }),
      false
    );
    assert.equal(
      shouldShowPostUnwrapReferralCta({
        mode: 'standalone',
        stage: 'opening',
        isMidGiftLocked: false,
      }),
      false
    );
  });

  it('stays hidden in Studio preview mode or while a mid-gift padlock is still locked', () => {
    assert.equal(
      shouldShowPostUnwrapReferralCta({
        mode: 'preview',
        stage: 'revealed',
        isMidGiftLocked: false,
      }),
      false
    );
    assert.equal(
      shouldShowPostUnwrapReferralCta({
        mode: 'standalone',
        stage: 'revealed',
        isMidGiftLocked: true,
      }),
      false
    );
  });

  it('becomes visible only after unwrapping completes on standalone /gift/:slug', () => {
    assert.equal(
      shouldShowPostUnwrapReferralCta({
        mode: 'standalone',
        stage: 'revealed',
        isMidGiftLocked: false,
      }),
      true
    );
  });
});
