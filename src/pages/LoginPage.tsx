import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent,
} from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LogOut,
  MailCheck,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../lib/auth';
import {
  OTP_LENGTH,
  OTP_RESEND_COOLDOWN_SEC,
  PASSWORD_REQUIREMENT_HINT,
  getPasswordStrengthChecks,
  getUserAvatarUrl,
  getUserDisplayName,
  getUserInitials,
  validateAuthPassword,
  type OtpVerificationFlow,
} from '../lib/authHelpers';
import { LoginDeskCollage } from '../components/auth/LoginDeskCollage';
import { OtpCodeInput } from '../components/auth/OtpCodeInput';
import { Footer } from '../components/Footer';

type AuthMode = 'signin' | 'signup';
type CardStage = 'credentials' | 'verify_otp';

const EMPTY_OTP_DIGITS = (): string[] =>
  Array.from({ length: OTP_LENGTH }, () => '');

function GoogleGIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4.5 w-4.5 shrink-0"
      aria-hidden="true"
    >
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3.02h3.88c2.27-2.09 3.54-5.17 3.54-8.89Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.88-3.02c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.27v3.12A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.27A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.27V6.61H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.39l4.01-3.12Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.78c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.61l4.01 3.12c.95-2.84 3.6-4.95 6.72-4.95Z"
      />
    </svg>
  );
}

/**
 * Embossed Antique Gold "A" Wax Seal with pressed eucalyptus sprig tucked behind.
 */
function AntiqueGoldASeal() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -top-9 left-1/2 flex -translate-x-1/2 items-center justify-center"
    >
      {/* Pressed eucalyptus sprig tucked gently behind the gold seal */}
      <img
        src="/flowers/greenery/eucalyptus.png"
        alt=""
        width={80}
        height={64}
        decoding="async"
        className="absolute -left-11 -top-2 h-16 w-20 -rotate-[56deg] object-contain opacity-90 drop-shadow-[0_4px_6px_rgba(25,39,30,0.18)]"
        draggable={false}
      />
      <img
        src="/flowers/greenery/eucalyptus.png"
        alt=""
        width={72}
        height={56}
        decoding="async"
        className="absolute -right-11 -top-1 h-14 w-18 rotate-[58deg] scale-x-[-1] object-contain opacity-85 drop-shadow-[0_4px_6px_rgba(25,39,30,0.16)]"
        draggable={false}
      />

      {/* Organic Embossed Antique Gold Wax Seal with serif "D" */}
      <div className="relative flex h-[68px] w-[68px] items-center justify-center drop-shadow-[0_8px_16px_rgba(25,39,30,0.28)]">
        <svg viewBox="0 0 76 76" fill="none" className="h-full w-full">
          <defs>
            <radialGradient id="goldWaxGrad" cx="38%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#DFC48A" />
              <stop offset="52%" stopColor="#C4A468" />
              <stop offset="100%" stopColor="#9B7B42" />
            </radialGradient>
          </defs>
          <path
            d="M38.8 4.4C50.6 3.9 62.6 10.1 67.2 21.8C71.6 33.1 68.4 49.4 58.1 58.6C47.7 67.8 30.2 69.2 18.8 60.4C7.4 51.6 4.1 35.1 9.6 22.1C14.7 10.2 27.1 4.9 38.8 4.4Z"
            fill="url(#goldWaxGrad)"
            stroke="#8E6F3A"
            strokeWidth="1.6"
          />
          <circle
            cx="38"
            cy="37"
            r="23.5"
            stroke="#EFE0BC"
            strokeWidth="1.35"
            strokeOpacity="0.8"
          />
          <circle
            cx="38"
            cy="37"
            r="20"
            stroke="#8E6F3A"
            strokeWidth="0.9"
            strokeOpacity="0.55"
          />
        </svg>
        <span className="absolute -mt-0.5 font-serif text-[29px] font-semibold tracking-tight text-[#FCF9F2] drop-shadow-[0_1px_1px_rgba(92,68,28,0.55)]">
          A
        </span>
      </div>
    </div>
  );
}

function resolveSafeNextPath(raw: string | null): string {
  if (!raw) return '/create';
  const trimmed = raw.trim();
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.startsWith('/login')
  ) {
    return '/create';
  }
  return trimmed;
}

export function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const postLoginPath = resolveSafeNextPath(searchParams.get('next'));
  const prefersReducedMotion = Boolean(useReducedMotion());
  const {
    user,
    isAnonymous,
    loading: authLoading,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    sendEmailOtp,
    verifyEmailOtp,
    resendEmailOtp,
    resetPassword,
    signOut,
  } = useAuth();
  const isSignedInAccount = Boolean(user && !isAnonymous);

  const [mode, setMode] = useState<AuthMode>('signin');
  const [useEmailOtpSignIn, setUseEmailOtpSignIn] = useState(false);
  const [cardStage, setCardStage] = useState<CardStage>('credentials');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const passwordInputRef = useRef<HTMLInputElement | null>(null);
  const passwordChecks = getPasswordStrengthChecks(password);

  // 6-digit OTP verification state
  const [otpEmail, setOtpEmail] = useState('');
  const [otpFlow, setOtpFlow] = useState<OtpVerificationFlow>('email');
  const [otpDigits, setOtpDigits] = useState<string[]>(EMPTY_OTP_DIGITS);
  const [resendCountdown, setResendCountdown] = useState<number>(0);
  const [resendingOtp, setResendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    tone: 'error' | 'info' | 'success';
    text: string;
  } | null>(null);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  // 30-second countdown timer for OTP resend
  useEffect(() => {
    if (cardStage !== 'verify_otp' || resendCountdown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCountdown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cardStage, resendCountdown]);

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const normX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    const normY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    setParallax({ x: normX, y: normY });
  };

  const enterOtpVerificationView = (
    targetEmail: string,
    flow: OtpVerificationFlow
  ) => {
    setOtpEmail(targetEmail.trim());
    setOtpFlow(flow);
    setOtpDigits(EMPTY_OTP_DIGITS());
    setResendCountdown(OTP_RESEND_COOLDOWN_SEC);
    setFeedback(null);
    setCardStage('verify_otp');
  };

  const handleGoogleAuth = async () => {
    setFeedback(null);
    setGoogleLoading(true);
    try {
      const res = await signInWithGoogle();
      if (!res.ok && res.message) {
        setFeedback({
          tone: res.isIframeBlocked ? 'info' : 'error',
          text: res.message,
        });
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmitCredentials = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    try {
      // Passwordless 6-digit email OTP sign-in
      if (mode === 'signin' && useEmailOtpSignIn) {
        const otpRes = await sendEmailOtp(email);
        if (!otpRes.ok) {
          setFeedback({
            tone: 'error',
            text:
              otpRes.message ||
              'Unable to send a 6-digit code. Please check your email.',
          });
          return;
        }
        enterOtpVerificationView(email, 'email');
        return;
      }

      // Client-side validation guard for Create Account password rule
      if (mode === 'signup') {
        const passValidationErr = validateAuthPassword(password, 'signup');
        if (passValidationErr) {
          setFeedback({
            tone: 'error',
            text: passValidationErr,
          });
          passwordInputRef.current?.focus();
          return;
        }
      }

      const result =
        mode === 'signin'
          ? await signInWithEmail(email, password)
          : await signUpWithEmail(email, password);

      if (!result.ok) {
        if (result.shouldSwitchToSignUp) {
          setMode('signup');
          setUseEmailOtpSignIn(false);
          setFeedback({
            tone: 'info',
            text:
              result.message ||
              'Create your account — choose a password with at least 6 characters, 1 letter, and 1 number.',
          });
          window.requestAnimationFrame(() => {
            passwordInputRef.current?.focus();
          });
          return;
        }

        setFeedback({
          tone: 'error',
          text: result.message || 'Unable to authenticate. Please try again.',
        });
        return;
      }

      if (result.needsEmailConfirmation) {
        enterOtpVerificationView(email, 'signup');
        return;
      }

      navigate(postLoginPath);
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtpCode = useCallback(
    async (codeToVerify: string) => {
      if (verifyingOtp) return;
      setFeedback(null);
      setVerifyingOtp(true);
      try {
        const res = await verifyEmailOtp(otpEmail, codeToVerify, otpFlow);
        if (!res.ok) {
          setFeedback({
            tone: 'error',
            text:
              res.message ||
              'That 6-digit code is invalid or has expired. Please try again.',
          });
          return;
        }
        navigate(postLoginPath);
      } finally {
        setVerifyingOtp(false);
      }
    },
    [verifyingOtp, verifyEmailOtp, otpEmail, otpFlow, navigate, postLoginPath]
  );

  const handleOtpFormSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await handleVerifyOtpCode(otpDigits.join(''));
  };

  const handleResendOtp = async () => {
    if (resendCountdown > 0 || resendingOtp) return;
    setFeedback(null);
    setResendingOtp(true);
    try {
      const res = await resendEmailOtp(otpEmail, otpFlow);
      setFeedback({
        tone: res.ok ? 'success' : 'error',
        text:
          res.message ||
          (res.ok
            ? 'A fresh 6-digit code is on its way.'
            : 'Could not resend the code right now.'),
      });
      if (res.ok) {
        setOtpDigits(EMPTY_OTP_DIGITS());
        setResendCountdown(OTP_RESEND_COOLDOWN_SEC);
      }
    } finally {
      setResendingOtp(false);
    }
  };

  const handleChangeEmailFromOtp = () => {
    setCardStage('credentials');
    setOtpDigits(EMPTY_OTP_DIGITS());
    setFeedback(null);
  };

  const handleForgotPassword = async () => {
    setFeedback(null);
    setResetLoading(true);
    try {
      const res = await resetPassword(email);
      setFeedback({
        tone: res.ok ? 'success' : 'error',
        text:
          res.message ||
          (res.ok
            ? 'Password reset link sent — check your inbox.'
            : 'Please enter your email address first.'),
      });
    } finally {
      setResetLoading(false);
    }
  };

  const handleToggleMode = () => {
    setMode((prev) => (prev === 'signin' ? 'signup' : 'signin'));
    setUseEmailOtpSignIn(false);
    setFeedback(null);
  };

  const userDisplayName = getUserDisplayName(user);
  const userInitials = getUserInitials(user);
  const userAvatarUrl = getUserAvatarUrl(user);

  return (
    <div
      data-testid="login-page"
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setParallax({ x: 0, y: 0 })}
      className="paper-texture relative flex min-h-dvh flex-col items-center justify-center overflow-x-hidden px-4 pb-28 pt-6 sm:px-6 sm:pb-28 lg:py-6"
    >
      {/* Top-Left quiet return link */}
      <div className="fixed left-3 top-3 z-20 sm:left-6 sm:top-5">
        <Link
          to="/"
          data-testid="login-back-home"
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#D8C39E]/85 bg-[#FAF7F0]/94 px-3.5 py-1.5 text-xs font-semibold text-ink shadow-xs backdrop-blur-xs transition-colors hover:border-teal/60 hover:bg-[#FCF9F2] whitespace-nowrap sm:min-h-[40px] sm:text-sm"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Home</span>
        </Link>
      </div>

      {/* Responsive Flat-Lay Corner Keepsakes (mobile, tablet & desktop) */}
      <LoginDeskCollage parallaxX={parallax.x} parallaxY={parallax.y} />

      {/* Centered Stationery Login Card */}
      <motion.section
        aria-labelledby="login-card-heading"
        data-testid="login-stationery-card"
        initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: prefersReducedMotion ? 0 : 0.35,
          ease: [0.16, 1, 0.3, 1],
        }}
        className="relative z-10 my-16 w-full max-w-[440px] rounded-[24px] border border-[#D8C39E]/90 bg-[#FAF7F0] px-6 pb-8 pt-12 shadow-[0_28px_60px_-24px_rgba(25,39,30,0.36),0_10px_22px_-10px_rgba(25,39,30,0.12)] sm:my-20 sm:px-9 sm:pb-9 sm:pt-14 lg:my-10"
      >
        {/* Delicate Inset Antique-Gold Hairline Border */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-3 rounded-[16px] border border-[#D8C39E]/80"
        />

        {/* Overlapping Embossed Gold "A" Wax Seal + Pressed Eucalyptus Sprig */}
        <AntiqueGoldASeal />

        <div className="relative z-10">
          {authLoading ? (
            <>
              <div className="text-center">
                <h1
                  id="login-card-heading"
                  className="font-serif text-4xl font-semibold tracking-tight text-ink sm:text-[2.6rem]"
                >
                  Adorelet
                </h1>
              </div>
              <div className="flex flex-col items-center justify-center py-10 text-ink-muted">
                <Loader2
                  className="h-5 w-5 animate-spin text-teal"
                  aria-hidden="true"
                />
                <p className="mt-2.5 text-xs font-medium">
                  Checking your desk session&hellip;
                </p>
              </div>
            </>
          ) : isSignedInAccount && user ? (
            /* Signed-in Account Confirmation View */
            <>
              <div className="text-center">
                <h1
                  id="login-card-heading"
                  className="font-serif text-4xl font-semibold tracking-tight text-ink sm:text-[2.6rem]"
                >
                  Adorelet
                </h1>
                <p className="mt-1.5 font-serif text-lg italic leading-snug text-ink-muted">
                  Welcome back to your keepsake desk
                </p>
              </div>

              <div
                data-testid="login-signed-in-panel"
                className="mt-7 space-y-5 text-center"
              >
                <div className="flex flex-col items-center rounded-2xl border border-[#D8C39E]/75 bg-[#FCF9F2] px-4 py-5">
                  {userAvatarUrl ? (
                    <img
                      src={userAvatarUrl}
                      alt={userDisplayName}
                      width={56}
                      height={56}
                      loading="lazy"
                      decoding="async"
                      className="h-14 w-14 rounded-full border-2 border-[#D8C39E] object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-teal font-serif text-xl font-semibold text-ivory">
                      {userInitials}
                    </span>
                  )}
                  <p className="mt-3 font-serif text-2xl font-semibold text-ink">
                    {userDisplayName}
                  </p>
                  {user.email && (
                    <p className="mt-0.5 text-xs text-ink-muted">{user.email}</p>
                  )}
                </div>

                <div className="flex flex-col gap-2.5">
                  <Link
                    to="/dashboard"
                    className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#233529] px-5 py-2.5 text-sm font-semibold text-[#FAF7F0] shadow-xs transition-colors hover:bg-[#19271E]"
                  >
                    <span>Open My Gifts</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link
                    to="/create"
                    className="inline-flex min-h-[44px] w-full items-center justify-center rounded-full border border-[#CFD7CE] bg-[#FCF9F2] px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-[#D8C39E]"
                  >
                    Open Craft Studio
                  </Link>
                  <button
                    type="button"
                    onClick={() => void signOut()}
                    className="mt-1 inline-flex min-h-[40px] items-center justify-center gap-1.5 text-xs font-semibold text-ink-muted underline underline-offset-4 transition-colors hover:text-ink"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            </>
          ) : (
            <AnimatePresence mode="wait">
              {cardStage === 'verify_otp' ? (
                /* 6-DIGIT EMAIL OTP VERIFICATION VIEW */
                <motion.div
                  key="verify-otp-stage"
                  data-testid="login-otp-verify-panel"
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                  transition={{ duration: prefersReducedMotion ? 0 : 0.22 }}
                >
                  <div className="text-center">
                    <div className="mx-auto mb-3 inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#D8C39E] bg-[#FCF9F2] text-[#233329]">
                      <MailCheck className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h1
                      id="login-card-heading"
                      className="font-serif text-3xl font-semibold tracking-tight text-ink sm:text-[2.2rem]"
                    >
                      Verify Your Email
                    </h1>
                    <p className="mt-2 text-xs leading-relaxed text-ink-muted sm:text-sm">
                      We sent a 6-digit code to{' '}
                      <span
                        data-testid="otp-target-email"
                        className="font-semibold text-ink"
                      >
                        {otpEmail}
                      </span>
                    </p>
                  </div>

                  {feedback && (
                    <div
                      role={feedback.tone === 'error' ? 'alert' : 'status'}
                      aria-live="polite"
                      data-testid="login-feedback-banner"
                      className={`mt-5 flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed ${
                        feedback.tone === 'error'
                          ? 'border-rose/70 bg-rose-soft/80 text-crimson-deep'
                          : feedback.tone === 'success'
                            ? 'border-[#B0C6B4] bg-[#E5EDE6] text-ink'
                            : 'border-[#D8C39E] bg-[#F3ECDC] text-gold-deep'
                      }`}
                    >
                      {feedback.tone === 'success' ? (
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 shrink-0 text-teal"
                          aria-hidden="true"
                        />
                      ) : (
                        <AlertCircle
                          className="mt-0.5 h-4 w-4 shrink-0"
                          aria-hidden="true"
                        />
                      )}
                      <span>{feedback.text}</span>
                    </div>
                  )}

                  <form
                    onSubmit={(e) => void handleOtpFormSubmit(e)}
                    className="mt-6 space-y-5"
                  >
                    <OtpCodeInput
                      digits={otpDigits}
                      disabled={verifyingOtp}
                      onChangeDigits={(next) => {
                        setOtpDigits(next);
                        if (feedback?.tone === 'error') {
                          setFeedback(null);
                        }
                      }}
                      onComplete={(code) => {
                        void handleVerifyOtpCode(code);
                      }}
                    />

                    <button
                      type="submit"
                      data-testid="otp-verify-submit-btn"
                      disabled={
                        verifyingOtp || otpDigits.join('').length < OTP_LENGTH
                      }
                      className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#233529] px-5 py-2.5 text-sm font-semibold text-[#FAF7F0] shadow-xs transition-all hover:bg-[#19271E] active:scale-[0.99] disabled:opacity-60"
                    >
                      {verifyingOtp ? (
                        <>
                          <Loader2
                            className="h-4 w-4 animate-spin"
                            aria-hidden="true"
                          />
                          <span>Verifying code&hellip;</span>
                        </>
                      ) : (
                        <span>Verify &amp; Enter Studio</span>
                      )}
                    </button>
                  </form>

                  {/* 30-second countdown & Resend code */}
                  <div className="mt-5 flex flex-col items-center gap-2 text-center">
                    <button
                      type="button"
                      data-testid="otp-resend-btn"
                      disabled={resendCountdown > 0 || resendingOtp}
                      onClick={() => void handleResendOtp()}
                      className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-ink transition-colors hover:text-gold-deep disabled:cursor-not-allowed disabled:text-ink-muted"
                    >
                      {resendingOtp ? (
                        <Loader2
                          className="h-3.5 w-3.5 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>
                        {resendCountdown > 0
                          ? `Resend code in ${resendCountdown}s`
                          : 'Resend code'}
                      </span>
                    </button>

                    <p className="text-[11px] leading-relaxed text-ink-muted">
                      Don&rsquo;t see it? Check your Spam or Promotions folder.
                    </p>
                  </div>

                  {/* <- Change email */}
                  <div className="mt-5 border-t border-[#D8C39E]/65 pt-4 text-center">
                    <button
                      type="button"
                      data-testid="otp-change-email-btn"
                      onClick={handleChangeEmailFromOtp}
                      className="inline-flex min-h-[38px] items-center justify-center gap-1 text-xs font-semibold text-ink-muted underline underline-offset-4 transition-colors hover:text-ink"
                    >
                      <span aria-hidden="true">&larr;</span>
                      <span>Change email</span>
                    </button>
                  </div>
                </motion.div>
              ) : (
                /* CREDENTIALS STAGE: Google OAuth + Email/Password OR 6-Digit Email Code */
                <motion.div
                  key="credentials-stage"
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                  transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
                >
                  {/* Editorial Serif Brand Header */}
                  <div className="text-center">
                    <h1
                      id="login-card-heading"
                      className="font-serif text-4xl font-semibold tracking-tight text-ink sm:text-[2.6rem]"
                    >
                      Adorelet
                    </h1>
                    <p className="mt-1.5 font-serif text-lg italic leading-snug text-ink-muted">
                      Welcome back to your keepsake desk
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                      Keep your letters, bouquets, and memories across devices
                    </p>
                  </div>

                  <div className="mt-6">
                    {/* Google Sign-In Button */}
                    <button
                      type="button"
                      data-testid="login-google-btn"
                      disabled={googleLoading || submitting}
                      onClick={() => void handleGoogleAuth()}
                      className="inline-flex min-h-[46px] w-full items-center justify-center gap-2.5 rounded-xl border border-[#CFD7CE] bg-[#FCF9F2] px-4 py-2.5 text-sm font-semibold text-ink shadow-2xs transition-all hover:border-[#D8C39E] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#233529] disabled:opacity-65"
                    >
                      {googleLoading ? (
                        <Loader2
                          className="h-4 w-4 animate-spin text-teal"
                          aria-hidden="true"
                        />
                      ) : (
                        <GoogleGIcon />
                      )}
                      <span>Continue with Google</span>
                    </button>

                    {/* Soft Botanical Divider */}
                    <div className="my-5 flex items-center gap-3">
                      <span
                        className="h-px flex-1 bg-[#D8C39E]/75"
                        aria-hidden="true"
                      />
                      <span className="text-[11px] font-medium tracking-wide text-ink-muted whitespace-nowrap">
                        {mode === 'signin'
                          ? useEmailOtpSignIn
                            ? 'or sign in with a 6-digit code'
                            : 'or sign in with email'
                          : 'or create account with email'}
                      </span>
                      <span
                        className="h-px flex-1 bg-[#D8C39E]/75"
                        aria-hidden="true"
                      />
                    </div>

                    {/* Feedback Banner (iframe notice, error, or info) */}
                    {feedback && (
                      <div
                        role={feedback.tone === 'error' ? 'alert' : 'status'}
                        aria-live="polite"
                        data-testid="login-feedback-banner"
                        className={`mb-4 flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed ${
                          feedback.tone === 'error'
                            ? 'border-rose/70 bg-rose-soft/80 text-crimson-deep'
                            : feedback.tone === 'success'
                              ? 'border-[#B0C6B4] bg-[#E5EDE6] text-ink'
                              : 'border-[#D8C39E] bg-[#F3ECDC] text-gold-deep'
                        }`}
                      >
                        {feedback.tone === 'success' ? (
                          <CheckCircle2
                            className="mt-0.5 h-4 w-4 shrink-0 text-teal"
                            aria-hidden="true"
                          />
                        ) : (
                          <AlertCircle
                            className="mt-0.5 h-4 w-4 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        <span>{feedback.text}</span>
                      </div>
                    )}

                    {/* Email & Password / Email OTP Form */}
                    <form
                      onSubmit={(e) => void handleSubmitCredentials(e)}
                      noValidate
                      className="space-y-4"
                    >
                      <div>
                        <label
                          htmlFor="login-email-input"
                          className="block text-xs font-semibold tracking-wide text-ink"
                        >
                          Email
                        </label>
                        <input
                          id="login-email-input"
                          data-testid="login-email-input"
                          type="email"
                          autoComplete="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="name@example.com"
                          className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#CFD7CE] bg-[#FCF9F2] px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle/75 transition-colors focus:border-[#233529] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#D8C39E]/50"
                        />
                      </div>

                      {/* Password input hidden when user chooses 6-digit email OTP sign-in */}
                      {!(mode === 'signin' && useEmailOtpSignIn) && (
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <label
                              htmlFor="login-password-input"
                              className="block text-xs font-semibold tracking-wide text-ink"
                            >
                              Password
                            </label>
                            {mode === 'signin' && (
                              <button
                                type="button"
                                data-testid="login-forgot-btn"
                                disabled={resetLoading}
                                onClick={() => void handleForgotPassword()}
                                className="text-xs font-medium text-ink-muted underline-offset-4 transition-colors hover:text-ink hover:underline disabled:opacity-60"
                              >
                                {resetLoading ? 'Sending…' : 'Forgot?'}
                              </button>
                            )}
                          </div>

                          <div className="relative mt-1.5">
                            <input
                              ref={passwordInputRef}
                              id="login-password-input"
                              data-testid="login-password-input"
                              type={showPassword ? 'text' : 'password'}
                              autoComplete={
                                mode === 'signin'
                                  ? 'current-password'
                                  : 'new-password'
                              }
                              aria-describedby={
                                mode === 'signup'
                                  ? 'login-password-requirements'
                                  : undefined
                              }
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              placeholder={
                                mode === 'signin'
                                  ? 'Enter your password'
                                  : 'Create a password'
                              }
                              className="min-h-[44px] w-full rounded-xl border border-[#CFD7CE] bg-[#FCF9F2] pl-3.5 pr-11 py-2.5 text-sm text-ink placeholder:text-ink-subtle/75 transition-colors focus:border-[#233529] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#D8C39E]/50"
                            />
                            <button
                              type="button"
                              data-testid="login-toggle-password"
                              onClick={() => setShowPassword((prev) => !prev)}
                              aria-label={
                                showPassword ? 'Hide password' : 'Show password'
                              }
                              className="absolute right-1.5 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-teal-soft/60 hover:text-ink"
                            >
                              {showPassword ? (
                                <EyeOff className="h-4 w-4" aria-hidden="true" />
                              ) : (
                                <Eye className="h-4 w-4" aria-hidden="true" />
                              )}
                            </button>
                          </div>

                          {/* Password requirement hint & subtle live inline indicator on Create Account */}
                          {mode === 'signup' && (
                            <div
                              id="login-password-requirements"
                              data-testid="password-requirement-hint"
                              data-valid={passwordChecks.isValid ? 'true' : 'false'}
                              className="mt-2 space-y-1.5"
                            >
                              <p
                                className={`text-[11px] leading-snug transition-colors ${
                                  password.length === 0
                                    ? 'text-ink-muted'
                                    : passwordChecks.isValid
                                      ? 'font-medium text-[#233329]'
                                      : 'text-ink-muted'
                                }`}
                              >
                                {PASSWORD_REQUIREMENT_HINT}
                              </p>
                              <div
                                aria-live="polite"
                                className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]"
                              >
                                {(
                                  [
                                    {
                                      id: 'len',
                                      label: '6+ characters',
                                      met: passwordChecks.hasMinLength,
                                    },
                                    {
                                      id: 'letter',
                                      label: '1 letter',
                                      met: passwordChecks.hasLetter,
                                    },
                                    {
                                      id: 'number',
                                      label: '1 number',
                                      met: passwordChecks.hasNumber,
                                    },
                                  ] as const
                                ).map((req) => (
                                  <span
                                    key={req.id}
                                    data-testid={`password-check-${req.id}`}
                                    data-met={req.met ? 'true' : 'false'}
                                    className={`inline-flex items-center gap-1 transition-colors ${
                                      req.met
                                        ? 'font-semibold text-[#233329]'
                                        : 'text-ink-subtle'
                                    }`}
                                  >
                                    <span
                                      aria-hidden="true"
                                      className={`inline-flex h-3.5 w-3.5 items-center justify-center rounded-full border ${
                                        req.met
                                          ? 'border-[#233329] bg-[#233329] text-[#FAF7F0]'
                                          : 'border-[#CFD7CE] bg-transparent'
                                      }`}
                                    >
                                      {req.met && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
                                    </span>
                                    <span>{req.label}</span>
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Deep Forest Green Primary Submit */}
                      <button
                        type="submit"
                        data-testid="login-submit-btn"
                        disabled={submitting || googleLoading}
                        className="mt-1 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#233529] px-5 py-2.5 text-sm font-semibold text-[#FAF7F0] shadow-xs transition-all hover:bg-[#19271E] active:scale-[0.99] disabled:opacity-65"
                      >
                        {submitting && (
                          <Loader2
                            className="h-4 w-4 animate-spin"
                            aria-hidden="true"
                          />
                        )}
                        <span>
                          {mode === 'signin'
                            ? useEmailOtpSignIn
                              ? 'Send 6-Digit Code'
                              : 'Sign In'
                            : 'Create Account'}
                        </span>
                      </button>
                    </form>

                    {/* Subtle 6-Digit Email Code Toggle on Sign In Tab */}
                    {mode === 'signin' && (
                      <div className="mt-3.5 text-center">
                        <button
                          type="button"
                          data-testid="login-otp-mode-toggle"
                          onClick={() => {
                            setUseEmailOtpSignIn((prev) => !prev);
                            setFeedback(null);
                          }}
                          className="inline-flex min-h-[34px] items-center justify-center gap-1.5 text-xs font-medium text-ink-muted underline-offset-4 transition-colors hover:text-ink hover:underline"
                        >
                          <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {useEmailOtpSignIn
                              ? 'Sign in with password instead'
                              : 'Sign in with a 6-digit email code instead'}
                          </span>
                        </button>
                      </div>
                    )}

                    {/* Inline Sign In / Create Account Mode Toggle */}
                    <div className="mt-4 text-center text-xs text-ink-muted">
                      {mode === 'signin' ? (
                        <>
                          <span>Don&rsquo;t have an account? </span>
                          <button
                            type="button"
                            data-testid="login-mode-toggle"
                            onClick={handleToggleMode}
                            className="font-semibold text-ink underline underline-offset-4 transition-colors hover:text-gold-deep"
                          >
                            Create one
                          </button>
                        </>
                      ) : (
                        <>
                          <span>Already have an account? </span>
                          <button
                            type="button"
                            data-testid="login-mode-toggle"
                            onClick={handleToggleMode}
                            className="font-semibold text-ink underline underline-offset-4 transition-colors hover:text-gold-deep"
                          >
                            Sign in
                          </button>
                        </>
                      )}
                    </div>

                    {/* Continue as Guest Escape Hatch */}
                    <div className="mt-5 border-t border-[#D8C39E]/65 pt-4 text-center">
                      <Link
                        to="/create"
                        data-testid="login-guest-link"
                        className="inline-flex min-h-[38px] items-center justify-center gap-1 text-xs font-semibold text-ink-muted underline underline-offset-4 transition-colors hover:text-ink"
                      >
                        <span>Continue as Guest</span>
                        <span aria-hidden="true">&rarr;</span>
                      </Link>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          )}
        </div>
      </motion.section>

      <div className="relative z-10 w-full">
        <Footer variant="floating" />
      </div>
    </div>
  );
}
