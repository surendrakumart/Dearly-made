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
  PASSWORD_STRENGTH_REGEX,
  SUPABASE_NOT_CONFIGURED_MESSAGE,
  isAlreadyRegisteredSignUpResult,
  isEmbeddedIframe,
  isSignInUnregisteredCandidateError,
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
  shouldSwitchToSignUp?: boolean;
  autoSwitchedToSignUp?: boolean;
  accessToken?: string;
  userId?: string;
}

export interface AuthContextValue {
  user: User | null;
  session: Session | null;
  isAnonymous: boolean;
  loading: boolean;
  isConfigured: boolean;
  signInWithGoogle: () => Promise<AuthActionResult>;
  signInAnonymously: () => Promise<AuthActionResult>;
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
        console.error('[Adorelet] Auth session check failed:', err);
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
      console.error('[Adorelet] Google sign-in error:', err);
      return {
        ok: false,
        message: GOOGLE_IFRAME_BLOCKED_MESSAGE,
      };
    }
  }, []);

  const signInAnonymously = useCallback(async (): Promise<AuthActionResult> => {
    const client = getSupabaseClient();
    if (!client) {
      return {
        ok: false,
        message: SUPABASE_NOT_CONFIGURED_MESSAGE,
      };
    }

    try {
      const existing = await client.auth.getSession();
      if (existing.data.session?.user && existing.data.session.access_token) {
        setSession(existing.data.session);
        setUser(existing.data.session.user);
        return {
          ok: true,
          accessToken: existing.data.session.access_token,
          userId: existing.data.session.user.id,
        };
      }

      const { data, error } = await client.auth.signInAnonymously();
      if (error) {
        return {
          ok: false,
          message: mapSupabaseAuthError(error.message),
        };
      }

      const nextSession = data.session ?? null;
      const nextUser = data.user ?? nextSession?.user ?? null;
      setSession(nextSession);
      setUser(nextUser);

      if (!nextSession?.access_token || !nextUser?.id) {
        return {
          ok: false,
          message:
            'Could not start a guest checkout session right now. Please sign in or try again.',
        };
      }

      return {
        ok: true,
        accessToken: nextSession.access_token,
        userId: nextUser.id,
      };
    } catch (err) {
      console.error('[Adorelet] Anonymous checkout session error:', err);
      return {
        ok: false,
        message:
          'Unable to start guest checkout right now. Please check your connection and try again.',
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

      const cleanEmail = rawEmail.trim();

      try {
        const { data, error } = await client.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (!error) {
          setSession(data.session ?? null);
          setUser(data.user ?? null);
          return { ok: true };
        }

        const lowerMsg = (error.message ?? '').toLowerCase();

        // Account exists but still awaits 6-digit email verification: resend & open OTP screen
        if (lowerMsg.includes('email not confirmed')) {
          await client.auth.resend({ type: 'signup', email: cleanEmail }).catch(() => {});
          return {
            ok: true,
            needsEmailConfirmation: true,
            message: EMAIL_CONFIRMATION_MESSAGE,
          };
        }

        // Email may not have an account yet — seamlessly transition to Create Account or auto-signUp + 6-digit OTP
        if (isSignInUnregisteredCandidateError(error.message)) {
          if (PASSWORD_STRENGTH_REGEX.test(password)) {
            const emailRedirectTo =
              typeof window !== 'undefined' ? window.location.origin : undefined;
            const { data: signUpData, error: signUpError } =
              await client.auth.signUp({
                email: cleanEmail,
                password,
                options: {
                  emailRedirectTo,
                },
              });

            // Confirmed: account ALREADY exists and the password was wrong
            if (
              isAlreadyRegisteredSignUpResult(
                signUpError?.message,
                signUpData?.user
              )
            ) {
              return {
                ok: false,
                message: mapSupabaseAuthError(error.message),
              };
            }

            if (signUpError) {
              return {
                ok: false,
                message: mapSupabaseAuthError(signUpError.message),
              };
            }

            if (signUpData.session) {
              setSession(signUpData.session);
              setUser(signUpData.user ?? signUpData.session.user);
              return { ok: true, autoSwitchedToSignUp: true };
            }

            return {
              ok: true,
              needsEmailConfirmation: true,
              autoSwitchedToSignUp: true,
              message: EMAIL_CONFIRMATION_MESSAGE,
            };
          }

          // Password does not yet meet signup strength rule — transition smoothly to Create Account
          return {
            ok: false,
            shouldSwitchToSignUp: true,
            message:
              'New here? Set a password with at least 6 characters, 1 letter, and 1 number to create your account.',
          };
        }

        return { ok: false, message: mapSupabaseAuthError(error.message) };
      } catch (err) {
        console.error('[Adorelet] Email sign-in error:', err);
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
        if (isAlreadyRegisteredSignUpResult(error?.message, data?.user)) {
          return {
            ok: false,
            message:
              'An account with this email already exists. Try signing in instead.',
          };
        }
        if (error) {
          return { ok: false, message: mapSupabaseAuthError(error.message) };
        }
        if (data.session) {
          setSession(data.session);
          setUser(data.user ?? data.session.user);
          return { ok: true };
        }
        return {
          ok: true,
          needsEmailConfirmation: true,
          message: EMAIL_CONFIRMATION_MESSAGE,
        };
      } catch (err) {
        console.error('[Adorelet] Email sign-up error:', err);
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
        console.error('[Adorelet] Email OTP send error:', err);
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
        console.error('[Adorelet] Email OTP verify error:', err);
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
        console.error('[Adorelet] Email OTP resend error:', err);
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
        console.error('[Adorelet] Password reset error:', err);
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
      console.error('[Adorelet] Sign-out error:', err);
      return {
        ok: false,
        message: 'Could not sign out cleanly. Please refresh and try again.',
      };
    }
  }, []);

  const isAnonymous = Boolean(user?.is_anonymous);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      session,
      isAnonymous,
      loading,
      isConfigured: configured,
      signInWithGoogle,
      signInAnonymously,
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
      isAnonymous,
      loading,
      configured,
      signInWithGoogle,
      signInAnonymously,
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
