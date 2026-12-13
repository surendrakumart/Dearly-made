export const GOOGLE_IFRAME_BLOCKED_MESSAGE =
  'Google Sign-In works on your live Vercel link or full browser tab.';

export const EMAIL_CONFIRMATION_MESSAGE =
  'Check your inbox to confirm your email and sign in.';

export const PASSWORD_RESET_SENT_MESSAGE =
  'Password reset link sent — check your inbox.';

export const SUPABASE_NOT_CONFIGURED_MESSAGE =
  'Cloud sign-in is not configured in this preview yet. You can continue crafting as a guest anytime.';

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

export function validateAuthPassword(
  password: string,
  mode: 'signin' | 'signup'
): string | null {
  if (!password) {
    return 'Please enter your password.';
  }
  if (mode === 'signup' && password.length < 6) {
    return 'Password must be at least 6 characters.';
  }
  return null;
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
  if (lower.includes('email not confirmed')) {
    return 'Please confirm your email address using the link we sent to your inbox.';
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
