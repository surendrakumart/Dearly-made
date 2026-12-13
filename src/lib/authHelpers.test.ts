import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  GOOGLE_IFRAME_BLOCKED_MESSAGE,
  getUserAvatarUrl,
  getUserDisplayName,
  getUserInitials,
  isEmbeddedIframe,
  mapSupabaseAuthError,
  validateAuthPassword,
  validateEmailAddress,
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

  it('maps Supabase auth errors to helpful plain-language copy', () => {
    assert.ok(
      mapSupabaseAuthError('Invalid login credentials').includes('Incorrect email or password')
    );
    assert.ok(
      mapSupabaseAuthError('User already registered').includes('already exists')
    );
    assert.ok(
      mapSupabaseAuthError('Email not confirmed').includes('confirm your email')
    );
  });
});
