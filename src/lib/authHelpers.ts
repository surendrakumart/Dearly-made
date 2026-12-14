export const GOOGLE_IFRAME_BLOCKED_MESSAGE =
  'Google Sign-In works on your live Vercel link or full browser tab.';

export const EMAIL_CONFIRMATION_MESSAGE =
  'Enter the 6-digit verification code we sent to your email.';

export const OTP_SENT_MESSAGE =
  'We sent a 6-digit code to your email. Enter it below to continue.';

export const OTP_RESENT_MESSAGE =
  'A fresh 6-digit code has been sent to your email.';

export const PASSWORD_RESET_SENT_MESSAGE =
  'Password reset link sent — check your inbox.';

export const SUPABASE_NOT_CONFIGURED_MESSAGE =
  'Cloud sign-in is not configured in this preview yet. You can continue crafting as a guest anytime.';

export const OTP_LENGTH = 6;
export const OTP_RESEND_COOLDOWN_SEC = 30;

export type OtpVerificationFlow = 'signup' | 'email';

export interface AuthUserSummary {
  id: string;
  email?: string | null;
  user_metadata?: {
    full_name?: string;
    name?: string;
    avatar_url?: string;
    picture?: string;
  } | null;
}

/**
 * Safely detects whether the app is running inside a cross-origin or embedded
 * sandbox iframe (where Google OAuth redirects are blocked by X-Frame-Options).
 */
export function isEmbeddedIframe(
  win: { self?: unknown; top?: unknown } | null = typeof window !== 'undefined'
    ? window
    : null
): boolean {
  if (!win) return false;
  try {
    return win.self !== win.top;
  } catch {
    return true;
  }
}

export function validateEmailAddress(rawEmail: string): string | null {
  const email = rawEmail.trim();
  if (!email) {
    return 'Please enter your email address.';
  }
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(email)) {
    return 'Please enter a valid email address.';
  }
  return null;
}

export const PASSWORD_REQUIREMENT_HINT =
  'At least 6 characters, with at least 1 letter and 1 number';

export const PASSWORD_STRENGTH_REGEX = /^(?=.*[A-Za-z])(?=.*\d).{6,}$/;

export interface PasswordStrengthChecks {
  hasMinLength: boolean;
  hasLetter: boolean;
  hasNumber: boolean;
  isValid: boolean;
}

export function getPasswordStrengthChecks(
  password: string
): PasswordStrengthChecks {
  const hasMinLength = password.length >= 6;
  const hasLetter = /[A-Za-z]/.test(password);
  const hasNumber = /\d/.test(password);
  return {
    hasMinLength,
    hasLetter,
    hasNumber,
    isValid: PASSWORD_STRENGTH_REGEX.test(password),
  };
}

export function validateAuthPassword(
  password: string,
  mode: 'signin' | 'signup'
): string | null {
  if (!password) {
    return 'Please enter your password.';
  }
  if (mode === 'signup' && !PASSWORD_STRENGTH_REGEX.test(password)) {
    return 'Password must be at least 6 characters, with at least 1 letter and 1 number.';
  }
  return null;
}

/**
 * Returns true when a Supabase sign-in error indicates the email may not have
 * an account yet (allowing seamless transition to Create Account / signUp).
 */
export function isSignInUnregisteredCandidateError(
  message?: string | null
): boolean {
  const lower = (message ?? '').trim().toLowerCase();
  return (
    lower.includes('invalid login credentials') ||
    lower.includes('user not found') ||
    lower.includes('no user found')
  );
}

/**
 * Detects whether a Supabase signUp response indicates the email is ALREADY
 * registered (either via explicit error or Supabase's anti-enumeration
 * obfuscated user with empty `identities: []`).
 */
export function isAlreadyRegisteredSignUpResult(
  errorMessage?: string | null,
  user?: { identities?: unknown[] | null } | null
): boolean {
  const lower = (errorMessage ?? '').trim().toLowerCase();
  if (lower.includes('user already registered') || lower.includes('already exists')) {
    return true;
  }
  if (user && Array.isArray(user.identities) && user.identities.length === 0) {
    return true;
  }
  return false;
}

/**
 * Strips all non-ASCII digits and truncates to at most 6 digits.
 */
export function sanitizeOtpInput(raw: string): string {
  return raw.replace(/\D+/g, '').slice(0, OTP_LENGTH);
}

/**
 * Validates that an OTP token consists of exactly 6 numeric digits.
 */
export function validateOtpCode(rawCode: string): string | null {
  const clean = rawCode.trim();
  if (!/^\d{6}$/.test(clean)) {
    return 'Please enter all 6 digits from your email.';
  }
  return null;
}

/**
 * Applies a single typed digit or a pasted multi-digit code into a 6-slot OTP
 * array, returning the updated digits, the next slot index to focus, and the
 * completed 6-digit code once all 6 slots are filled.
 */
export function applyOtpDigitAt(
  currentDigits: readonly string[],
  slotIndex: number,
  rawInput: string
): {
  nextDigits: string[];
  nextFocusIndex: number;
  completedCode: string | null;
} {
  const safeIndex = Math.max(0, Math.min(OTP_LENGTH - 1, slotIndex));
  const nextDigits = Array.from({ length: OTP_LENGTH }, (_, i) => {
    const existing = currentDigits[i] ?? '';
    return /^\d$/.test(existing) ? existing : '';
  });

  const clean = sanitizeOtpInput(rawInput);

  if (clean.length === 0) {
    nextDigits[safeIndex] = '';
    return {
      nextDigits,
      nextFocusIndex: safeIndex,
      completedCode: null,
    };
  }

  if (clean.length === 1) {
    nextDigits[safeIndex] = clean;
    const joined = nextDigits.join('');
    const completedCode = joined.length === OTP_LENGTH ? joined : null;
    return {
      nextDigits,
      nextFocusIndex: Math.min(OTP_LENGTH - 1, safeIndex + 1),
      completedCode,
    };
  }

  // Multi-digit paste (e.g. full 6-digit code): fill from slot 0 if >= 6 digits, else from safeIndex
  const startAt = clean.length >= OTP_LENGTH ? 0 : safeIndex;
  let lastWritten = startAt;
  for (let offset = 0; offset < clean.length && startAt + offset < OTP_LENGTH; offset += 1) {
    nextDigits[startAt + offset] = clean[offset];
    lastWritten = startAt + offset;
  }

  const joined = nextDigits.join('');
  const completedCode = joined.length === OTP_LENGTH ? joined : null;
  return {
    nextDigits,
    nextFocusIndex: completedCode
      ? OTP_LENGTH - 1
      : Math.min(OTP_LENGTH - 1, lastWritten + 1),
    completedCode,
  };
}

export function getUserDisplayName(
  user: AuthUserSummary | null | undefined
): string {
  if (!user) return 'Guest';
  const metaName =
    user.user_metadata?.full_name?.trim() ||
    user.user_metadata?.name?.trim() ||
    '';
  if (metaName) return metaName;
  const email = user.email?.trim() ?? '';
  if (email.includes('@')) {
    return email.split('@')[0];
  }
  return email || 'Keepsake Maker';
}

export function getUserInitials(
  user: AuthUserSummary | null | undefined
): string {
  const name = getUserDisplayName(user).trim();
  if (!name) return 'D';
  const parts = name.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export function getUserAvatarUrl(
  user: AuthUserSummary | null | undefined
): string | null {
  const url =
    user?.user_metadata?.avatar_url?.trim() ||
    user?.user_metadata?.picture?.trim() ||
    '';
  if (url && /^https?:\/\//i.test(url)) {
    return url;
  }
  return null;
}

export function mapSupabaseAuthError(message?: string | null): string {
  const raw = (message ?? '').trim();
  if (!raw) return 'Something went wrong. Please try again.';
  const lower = raw.toLowerCase();

  if (lower.includes('invalid login credentials')) {
    return 'Incorrect email or password. Please try again or reset your password.';
  }
  if (
    lower.includes('otp_expired') ||
    lower.includes('token has expired') ||
    lower.includes('invalid otp') ||
    lower.includes('invalid token') ||
    lower.includes('expired or is invalid')
  ) {
    return 'That 6-digit code is invalid or has expired. Double-check the digits or request a new code.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Please confirm your email address using the 6-digit code we sent to your inbox.';
  }
  if (lower.includes('user already registered')) {
    return 'An account with this email already exists. Try signing in instead.';
  }
  if (lower.includes('provider is not enabled')) {
    return 'Google Sign-In is not enabled on this Supabase project yet. Use email sign-in or enable Google in Supabase Auth.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Too many attempts right now. Please wait a moment and try again.';
  }
  return raw;
}
