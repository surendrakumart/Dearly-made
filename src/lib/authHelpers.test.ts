import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  GOOGLE_IFRAME_BLOCKED_MESSAGE,
  applyOtpDigitAt,
  getUserAvatarUrl,
  getUserDisplayName,
  getUserInitials,
  isEmbeddedIframe,
  mapSupabaseAuthError,
  sanitizeOtpInput,
  validateAuthPassword,
  validateEmailAddress,
  validateOtpCode,
} from './authHelpers';

describe('authHelpers', () => {
  it('detects embedded iframe environments safely', () => {
    const sameObj = {};
    assert.equal(isEmbeddedIframe({ self: sameObj, top: sameObj }), false);
    assert.equal(isEmbeddedIframe({ self: {}, top: {} }), true);
    assert.equal(isEmbeddedIframe(null), false);
    assert.ok(GOOGLE_IFRAME_BLOCKED_MESSAGE.includes('Vercel'));
  });

  it('validates email addresses cleanly', () => {
    assert.equal(validateEmailAddress(''), 'Please enter your email address.');
    assert.equal(validateEmailAddress('not-an-email'), 'Please enter a valid email address.');
    assert.equal(validateEmailAddress('clara@dearlymade.com'), null);
  });

  it('validates passwords for signin and signup modes', () => {
    assert.equal(validateAuthPassword('', 'signin'), 'Please enter your password.');
    assert.equal(validateAuthPassword('12345', 'signin'), null);
    assert.equal(
      validateAuthPassword('12345', 'signup'),
      'Password must be at least 6 characters.'
    );
    assert.equal(validateAuthPassword('keepsake42', 'signup'), null);
  });

  it('sanitizes, distributes, pastes, and validates 6-digit OTP codes', () => {
    assert.equal(sanitizeOtpInput(' 48-29 10 extra '), '482910');
    assert.equal(validateOtpCode('12345'), 'Please enter all 6 digits from your email.');
    assert.equal(validateOtpCode('12a456'), 'Please enter all 6 digits from your email.');
    assert.equal(validateOtpCode('482910'), null);

    // Single digit auto-advance
    const step1 = applyOtpDigitAt(['', '', '', '', '', ''], 0, '4');
    assert.deepEqual(step1.nextDigits, ['4', '', '', '', '', '']);
    assert.equal(step1.nextFocusIndex, 1);
    assert.equal(step1.completedCode, null);

    // Full 6-digit paste fills all boxes and triggers completion
    const pasted = applyOtpDigitAt(['', '', '', '', '', ''], 2, '482910');
    assert.deepEqual(pasted.nextDigits, ['4', '8', '2', '9', '1', '0']);
    assert.equal(pasted.nextFocusIndex, 5);
    assert.equal(pasted.completedCode, '482910');

    // Completing the 6th digit triggers completion
    const finalStep = applyOtpDigitAt(['4', '8', '2', '9', '1', ''], 5, '0');
    assert.deepEqual(finalStep.nextDigits, ['4', '8', '2', '9', '1', '0']);
    assert.equal(finalStep.completedCode, '482910');

    // Clearing a slot keeps focus on that slot
    const cleared = applyOtpDigitAt(['4', '8', '2', '9', '1', '0'], 3, '');
    assert.deepEqual(cleared.nextDigits, ['4', '8', '2', '', '1', '0']);
    assert.equal(cleared.nextFocusIndex, 3);
    assert.equal(cleared.completedCode, null);
  });

  it('derives display names, initials, and avatar URLs from Supabase user profiles', () => {
    const googleUser = {
      id: 'user-1',
      email: 'clara.vance@example.com',
      user_metadata: {
        full_name: 'Clara Vance',
        avatar_url: 'https://lh3.googleusercontent.com/avatar.png',
      },
    };
    assert.equal(getUserDisplayName(googleUser), 'Clara Vance');
    assert.equal(getUserInitials(googleUser), 'CV');
    assert.equal(
      getUserAvatarUrl(googleUser),
      'https://lh3.googleusercontent.com/avatar.png'
    );

    const emailOnlyUser = {
      id: 'user-2',
      email: 'julian@example.com',
    };
    assert.equal(getUserDisplayName(emailOnlyUser), 'julian');
    assert.equal(getUserInitials(emailOnlyUser), 'JU');
    assert.equal(getUserAvatarUrl(emailOnlyUser), null);
  });

  it('maps Supabase auth and OTP errors to helpful plain-language copy', () => {
    assert.ok(
      mapSupabaseAuthError('Invalid login credentials').includes('Incorrect email or password')
    );
    assert.ok(
      mapSupabaseAuthError('Token has expired or is invalid').includes('invalid or has expired')
    );
    assert.ok(
      mapSupabaseAuthError('User already registered').includes('already exists')
    );
    assert.ok(
      mapSupabaseAuthError('Email not confirmed').includes('confirm your email')
    );
  });
});
