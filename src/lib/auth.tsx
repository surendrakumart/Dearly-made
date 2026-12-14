import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { getSupabaseClient, isSupabaseConfigured } from './supabase';
import {
  EMAIL_CONFIRMATION_MESSAGE,
  GOOGLE_IFRAME_BLOCKED_MESSAGE,
  OTP_RESENT_MESSAGE,
  OTP_SENT_MESSAGE,
  PASSWORD_RESET_SENT_MESSAGE,
  SUPABASE_NOT_CONFIGURED_MESSAGE,
  isEmbeddedIframe,
  mapSupabaseAuthError,
  sanitizeOtpInput,
  validateAuthPassword,
  validateEmailAddress,
  validateOtpCode,
  type OtpVerificationFlow,
} from './authHelpers';

export interface AuthActionResult {
  ok: boolean;
  message?: string;
  needsEmailConfirmation?: boolean;
  isIframeBlocked?: boolean;
}

export interface AuthContextValue {
  user: User | null;
  session: Session | null;
  loading: boolean;
  isConfigured: boolean;
  signInWithGoogle: () => Promise<AuthActionResult>;
  signInWithEmail: (email: string, password: string) => Promise<AuthActionResult>;
  signUpWithEmail: (email: string, password: string) => Promise<AuthActionResult>;
  sendEmailOtp: (email: string) => Promise<AuthActionResult>;
  verifyEmailOtp: (
    email: string,
    token: string,
    flow: OtpVerificationFlow
  ) => Promise<AuthActionResult>;
  resendEmailOtp: (
    email: string,
    flow: OtpVerificationFlow
  ) => Promise<AuthActionResult>;
  resetPassword: (email: string) => Promise<AuthActionResult>;
  signOut: () => Promise<AuthActionResult>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const configured = isSupabaseConfigured();
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(configured);

  useEffect(() => {
    const client = getSupabaseClient();
    if (!client) {
      setSession(null);
      setUser(null);
      setLoading(false);
      return;
    }

    let mounted = true;

    void client.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        setSession(data.session ?? null);
        setUser(data.session?.user ?? null);
        setLoading(false);
      })
      .catch((err) => {
        console.error('[Dearly Made] Auth session check failed:', err);
        if (!mounted) return;
        setSession(null);
        setUser(null);
        setLoading(false);
      });

    const { data: subscriptionData } = client.auth.onAuthStateChange(
      (_event, nextSession) => {
        if (!mounted) return;
        setSession(nextSession ?? null);
        setUser(nextSession?.user ?? null);
        setLoading(false);
      }
    );

    return () => {
      mounted = false;
      subscriptionData.subscription.unsubscribe();
    };
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<AuthActionResult> => {
    if (isEmbeddedIframe()) {
      return {
        ok: false,
        isIframeBlocked: true,
        message: GOOGLE_IFRAME_BLOCKED_MESSAGE,
      };
    }

    const client = getSupabaseClient();
    if (!client) {
      return {
        ok: false,
        message: SUPABASE_NOT_CONFIGURED_MESSAGE,
      };
    }

    try {
      const redirectTo =
        typeof window !== 'undefined' ? window.location.origin : undefined;
      const { error } = await client.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
        },
      });
      if (error) {
        return {
          ok: false,
          message: mapSupabaseAuthError(error.message),
        };
      }
      return { ok: true };
    } catch (err) {
      console.error('[Dearly Made] Google sign-in error:', err);
      return {
        ok: false,
        message: GOOGLE_IFRAME_BLOCKED_MESSAGE,
      };
    }
  }, []);

  const signInWithEmail = useCallback(
    async (rawEmail: string, password: string): Promise<AuthActionResult> => {
      const emailErr = validateEmailAddress(rawEmail);
      if (emailErr) return { ok: false, message: emailErr };
      const passErr = validateAuthPassword(password, 'signin');
      if (passErr) return { ok: false, message: passErr };

      const client = getSupabaseClient();
      if (!client) {
        return { ok: false, message: SUPABASE_NOT_CONFIGURED_MESSAGE };
      }

      try {
        const { data, error } = await client.auth.signInWithPassword({
          email: rawEmail.trim(),
          password,
        });
        if (error) {
          return { ok: false, message: mapSupabaseAuthError(error.message) };
        }
        setSession(data.session ?? null);
        setUser(data.user ?? null);
        return { ok: true };
      } catch (err) {
        console.error('[Dearly Made] Email sign-in error:', err);
        return {
          ok: false,
          message: 'Unable to sign in right now. Please check your connection.',
        };
      }
    },
    []
  );

  const signUpWithEmail = useCallback(
    async (rawEmail: string, password: string): Promise<AuthActionResult> => {
      const emailErr = validateEmailAddress(rawEmail);
      if (emailErr) return { ok: false, message: emailErr };
      const passErr = validateAuthPassword(password, 'signup');
      if (passErr) return { ok: false, message: passErr };

      const client = getSupabaseClient();
      if (!client) {
        return { ok: false, message: SUPABASE_NOT_CONFIGURED_MESSAGE };
      }

      try {
        const emailRedirectTo =
          typeof window !== 'undefined' ? window.location.origin : undefined;
        const { data, error } = await client.auth.signUp({
          email: rawEmail.trim(),
          password,
          options: {
            emailRedirectTo,
          },
        });
        if (error) {
          return { ok: false, message: mapSupabaseAuthError(error.message) };
        }
        if (data.session) {
          setSession(data.session);
          setUser(data.user ?? data.session.user);
          return { ok: true };
        }
        if (data.user && !data.session) {
          return {
            ok: true,
            needsEmailConfirmation: true,
            message: EMAIL_CONFIRMATION_MESSAGE,
          };
        }
        return {
          ok: true,
          needsEmailConfirmation: true,
          message: EMAIL_CONFIRMATION_MESSAGE,
        };
      } catch (err) {
        console.error('[Dearly Made] Email sign-up error:', err);
        return {
          ok: false,
          message: 'Unable to create an account right now. Please try again.',
        };
      }
    },
    []
  );

  const sendEmailOtp = useCallback(
    async (rawEmail: string): Promise<AuthActionResult> => {
      const emailErr = validateEmailAddress(rawEmail);
      if (emailErr) return { ok: false, message: emailErr };

      const client = getSupabaseClient();
      if (!client) {
        return { ok: false, message: SUPABASE_NOT_CONFIGURED_MESSAGE };
      }

      try {
        const { error } = await client.auth.signInWithOtp({
          email: rawEmail.trim(),
        });
        if (error) {
          return { ok: false, message: mapSupabaseAuthError(error.message) };
        }
        return {
          ok: true,
          needsEmailConfirmation: true,
          message: OTP_SENT_MESSAGE,
        };
      } catch (err) {
        console.error('[Dearly Made] Email OTP send error:', err);
        return {
          ok: false,
          message: 'Could not send a verification code right now. Please try again.',
        };
      }
    },
    []
  );

  const verifyEmailOtp = useCallback(
    async (
      rawEmail: string,
      rawToken: string,
      flow: OtpVerificationFlow
    ): Promise<AuthActionResult> => {
      const emailErr = validateEmailAddress(rawEmail);
      if (emailErr) return { ok: false, message: emailErr };

      const cleanToken = sanitizeOtpInput(rawToken);
      const codeErr = validateOtpCode(cleanToken);
      if (codeErr) return { ok: false, message: codeErr };

      const client = getSupabaseClient();
      if (!client) {
        return { ok: false, message: SUPABASE_NOT_CONFIGURED_MESSAGE };
      }

      try {
        const { data, error } = await client.auth.verifyOtp({
          email: rawEmail.trim(),
          token: cleanToken,
          type: flow === 'signup' ? 'signup' : 'email',
        });
        if (error) {
          return { ok: false, message: mapSupabaseAuthError(error.message) };
        }
        setSession(data.session ?? null);
        setUser(data.user ?? data.session?.user ?? null);
        return { ok: true };
      } catch (err) {
        console.error('[Dearly Made] Email OTP verify error:', err);
        return {
          ok: false,
          message: 'Could not verify that code right now. Please try again.',
        };
      }
    },
    []
  );

  const resendEmailOtp = useCallback(
    async (
      rawEmail: string,
      flow: OtpVerificationFlow
    ): Promise<AuthActionResult> => {
      const emailErr = validateEmailAddress(rawEmail);
      if (emailErr) return { ok: false, message: emailErr };

      const client = getSupabaseClient();
      if (!client) {
        return { ok: false, message: SUPABASE_NOT_CONFIGURED_MESSAGE };
      }

      try {
        const { error } =
          flow === 'signup'
            ? await client.auth.resend({
                type: 'signup',
                email: rawEmail.trim(),
              })
            : await client.auth.signInWithOtp({
                email: rawEmail.trim(),
              });
        if (error) {
          return { ok: false, message: mapSupabaseAuthError(error.message) };
        }
        return {
          ok: true,
          message: OTP_RESENT_MESSAGE,
        };
      } catch (err) {
        console.error('[Dearly Made] Email OTP resend error:', err);
        return {
          ok: false,
          message: 'Could not resend the code right now. Please wait a moment.',
        };
      }
    },
    []
  );

  const resetPassword = useCallback(
    async (rawEmail: string): Promise<AuthActionResult> => {
      const emailErr = validateEmailAddress(rawEmail);
      if (emailErr) return { ok: false, message: emailErr };

      const client = getSupabaseClient();
      if (!client) {
        return { ok: false, message: SUPABASE_NOT_CONFIGURED_MESSAGE };
      }

      try {
        const redirectTo =
          typeof window !== 'undefined' ? window.location.origin : undefined;
        const { error } = await client.auth.resetPasswordForEmail(
          rawEmail.trim(),
          { redirectTo }
        );
        if (error) {
          return { ok: false, message: mapSupabaseAuthError(error.message) };
        }
        return {
          ok: true,
          message: PASSWORD_RESET_SENT_MESSAGE,
        };
      } catch (err) {
        console.error('[Dearly Made] Password reset error:', err);
        return {
          ok: false,
          message: 'Could not send reset email right now. Please try again.',
        };
      }
    },
    []
  );

  const signOut = useCallback(async (): Promise<AuthActionResult> => {
    const client = getSupabaseClient();
    if (!client) {
      setSession(null);
      setUser(null);
      return { ok: true };
    }
    try {
      const { error } = await client.auth.signOut();
      if (error) {
        return { ok: false, message: mapSupabaseAuthError(error.message) };
      }
      setSession(null);
      setUser(null);
      return { ok: true };
    } catch (err) {
      console.error('[Dearly Made] Sign-out error:', err);
      return {
        ok: false,
        message: 'Could not sign out cleanly. Please refresh and try again.',
      };
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      session,
      loading,
      isConfigured: configured,
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      sendEmailOtp,
      verifyEmailOtp,
      resendEmailOtp,
      resetPassword,
      signOut,
    }),
    [
      user,
      session,
      loading,
      configured,
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      sendEmailOtp,
      verifyEmailOtp,
      resendEmailOtp,
      resetPassword,
      signOut,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
