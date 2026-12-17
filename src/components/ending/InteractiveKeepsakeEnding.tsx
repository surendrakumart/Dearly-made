import { Suspense, lazy, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Check, Heart, RotateCcw, Share2, Sparkles } from 'lucide-react';
import type { PopupMascotKind } from '../../utils/giftProject';
import {
  computeRunawayPosition,
  getFinaleBannerTheme,
  pickRunawayMicroText,
  type GiftEndingConfig,
} from '../../utils/scrapbookStationery';
import { GlowingHeartExplosionCanvas } from './GlowingHeartExplosionCanvas';

const FinaleThemeBackdropCanvas = lazy(() =>
  import('./FinaleThemeBackdropCanvas').then((m) => ({
    default: m.FinaleThemeBackdropCanvas,
  }))
);

interface InteractiveKeepsakeEndingProps {
  config: GiftEndingConfig;
  createdAt?: string;
  fallbackAvatarUrl?: string;
  fallbackSenderName?: string;
  fallbackRecipientName?: string;
  surfaceMode?: 'light' | 'dark' | 'cosmic';
  replayLabel?: string;
  onReplay?: () => void;
}

function ReflectionMascotSvg({
  mascot,
}: {
  mascot: PopupMascotKind;
}) {
  if (mascot === 'kitten') {
    return (
      <svg viewBox="0 0 92 92" className="h-16 w-16 shrink-0" aria-hidden="true">
        {/* Ears */}
        <path d="M22 36 L18 14 L38 26 Z" fill="#F3E6D8" stroke="#7A6558" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M70 36 L74 14 L54 26 Z" fill="#F3E6D8" stroke="#7A6558" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M23 31 L21 19 L33 27 Z" fill="#F2BDC9" />
        <path d="M69 31 L71 19 L59 27 Z" fill="#F2BDC9" />
        {/* Head */}
        <ellipse cx="46" cy="50" rx="28" ry="24" fill="#FFF7EE" stroke="#7A6558" strokeWidth="2.2" />
        {/* Happy curved eyes */}
        <path d="M31 48 Q35 43 39 48" fill="none" stroke="#3A2D28" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M53 48 Q57 43 61 48" fill="none" stroke="#3A2D28" strokeWidth="2.4" strokeLinecap="round" />
        {/* Rosy cheeks */}
        <ellipse cx="27" cy="54" rx="5" ry="3" fill="#F2A4B6" opacity="0.65" />
        <ellipse cx="65" cy="54" rx="5" ry="3" fill="#F2A4B6" opacity="0.65" />
        {/* Nose & smile */}
        <path d="M44 53 L48 53 L46 56 Z" fill="#D98A9C" />
        <path d="M40 58 Q46 62 52 58" fill="none" stroke="#5A463E" strokeWidth="2" strokeLinecap="round" />
        {/* Little floating heart */}
        <path
          d="M74 26 C74 26 68 22 68 18.2 C68 16.2 69.7 15 71.5 15.6 C72.7 16 73.5 16.9 74 17.8 C74.5 16.9 75.3 16 76.5 15.6 C78.3 15 80 16.2 80 18.2 C80 22 74 26 74 26 Z"
          fill="#E27B93"
        />
      </svg>
    );
  }

  if (mascot === 'bunny') {
    return (
      <svg viewBox="0 0 92 92" className="h-16 w-16 shrink-0" aria-hidden="true">
        {/* Tall bunny ears */}
        <ellipse cx="33" cy="24" rx="7.5" ry="17" transform="rotate(-10 33 24)" fill="#FBF4EE" stroke="#6E5A50" strokeWidth="2.2" />
        <ellipse cx="33" cy="25" rx="4" ry="11" transform="rotate(-10 33 25)" fill="#F4B6C2" />
        <ellipse cx="59" cy="24" rx="7.5" ry="17" transform="rotate(10 59 24)" fill="#FBF4EE" stroke="#6E5A50" strokeWidth="2.2" />
        <ellipse cx="59" cy="25" rx="4" ry="11" transform="rotate(10 59 25)" fill="#F4B6C2" />
        {/* Head */}
        <ellipse cx="46" cy="54" rx="26" ry="22" fill="#FFF9F4" stroke="#6E5A50" strokeWidth="2.2" />
        {/* Happy curved eyes */}
        <path d="M32 51 Q36 46 40 51" fill="none" stroke="#3A2D28" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M52 51 Q56 46 60 51" fill="none" stroke="#3A2D28" strokeWidth="2.4" strokeLinecap="round" />
        {/* Rosy cheeks */}
        <ellipse cx="28" cy="57" rx="5" ry="3" fill="#F2A4B6" opacity="0.68" />
        <ellipse cx="64" cy="57" rx="5" ry="3" fill="#F2A4B6" opacity="0.68" />
        {/* Nose & smile */}
        <path d="M44 56 L48 56 L46 59 Z" fill="#D98A9C" />
        <path d="M40 61 Q46 65 52 61" fill="none" stroke="#5A463E" strokeWidth="2" strokeLinecap="round" />
        {/* Floating heart */}
        <path
          d="M75 30 C75 30 69 26 69 22.2 C69 20.2 70.7 19 72.5 19.6 C73.7 20 74.5 20.9 75 21.8 C75.5 20.9 76.3 20 77.5 19.6 C79.3 19 81 20.2 81 22.2 C81 26 75 30 75 30 Z"
          fill="#E27B93"
        />
      </svg>
    );
  }

  if (mascot === 'shiba') {
    return (
      <svg viewBox="0 0 92 92" className="h-16 w-16 shrink-0" aria-hidden="true">
        {/* Shiba triangle ears */}
        <path d="M21 38 L19 14 L38 26 Z" fill="#DDA163" stroke="#5A3C26" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M71 38 L73 14 L54 26 Z" fill="#DDA163" stroke="#5A3C26" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M23 32 L22 20 L34 27 Z" fill="#F2BCC2" />
        <path d="M69 32 L70 20 L58 27 Z" fill="#F2BCC2" />
        {/* Head */}
        <ellipse cx="46" cy="50" rx="28" ry="24" fill="#DDA163" stroke="#5A3C26" strokeWidth="2.2" />
        {/* Cream cheek mask & brows */}
        <path d="M20 53 C20 67, 31 74, 46 74 C61 74, 72 67, 72 53 C66 53, 61 50, 56 51 C52 53, 49 48, 46 48 C43 48, 40 53, 36 51 C31 50, 26 53, 20 53 Z" fill="#FFF6EB" />
        <ellipse cx="35" cy="39" rx="3" ry="1.8" fill="#FFF6EB" />
        <ellipse cx="57" cy="39" rx="3" ry="1.8" fill="#FFF6EB" />
        {/* Happy curved eyes */}
        <path d="M31 47 Q35 42 39 47" fill="none" stroke="#3A291F" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M53 47 Q57 42 61 47" fill="none" stroke="#3A291F" strokeWidth="2.4" strokeLinecap="round" />
        {/* Rosy cheeks */}
        <ellipse cx="26" cy="55" rx="5" ry="3" fill="#E893A6" opacity="0.65" />
        <ellipse cx="66" cy="55" rx="5" ry="3" fill="#E893A6" opacity="0.65" />
        {/* Nose & smile */}
        <ellipse cx="46" cy="54" rx="4" ry="2.8" fill="#3D2B24" />
        <path d="M40 60 Q46 64 52 60" fill="none" stroke="#3D2B24" strokeWidth="2" strokeLinecap="round" />
        {/* Floating heart */}
        <path
          d="M75 24 C75 24 69 20 69 16.2 C69 14.2 70.7 13 72.5 13.6 C73.7 14 74.5 14.9 75 15.8 C75.5 14.9 76.3 14 77.5 13.6 C79.3 13 81 14.2 81 16.2 C81 20 75 24 75 24 Z"
          fill="#E27B93"
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 92 92" className="h-16 w-16 shrink-0" aria-hidden="true">
      {/* Bear ears */}
      <circle cx="24" cy="28" r="11" fill="#C99E76" stroke="#6E4E34" strokeWidth="2.2" />
      <circle cx="68" cy="28" r="11" fill="#C99E76" stroke="#6E4E34" strokeWidth="2.2" />
      <circle cx="24" cy="28" r="6" fill="#EAC8B1" />
      <circle cx="68" cy="28" r="6" fill="#EAC8B1" />
      {/* Head */}
      <ellipse cx="46" cy="50" rx="28" ry="25" fill="#D7AF88" stroke="#6E4E34" strokeWidth="2.2" />
      {/* Muzzle */}
      <ellipse cx="46" cy="57" rx="13" ry="10" fill="#F8E9D8" />
      {/* Happy curved eyes */}
      <path d="M31 46 Q35 41 39 46" fill="none" stroke="#3A291F" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M53 46 Q57 41 61 46" fill="none" stroke="#3A291F" strokeWidth="2.4" strokeLinecap="round" />
      {/* Blush */}
      <ellipse cx="26" cy="54" rx="5" ry="3" fill="#E893A6" opacity="0.6" />
      <ellipse cx="66" cy="54" rx="5" ry="3" fill="#E893A6" opacity="0.6" />
      {/* Nose & smile */}
      <ellipse cx="46" cy="54" rx="4.2" ry="3" fill="#5A3C29" />
      <path d="M40 60 Q46 64 52 60" fill="none" stroke="#5A3C29" strokeWidth="2" strokeLinecap="round" />
      {/* Little floating heart */}
      <path
        d="M75 24 C75 24 69 20 69 16.2 C69 14.2 70.7 13 72.5 13.6 C73.7 14 74.5 14.9 75 15.8 C75.5 14.9 76.3 14 77.5 13.6 C79.3 13 81 14.2 81 16.2 C81 20 75 24 75 24 Z"
        fill="#E27B93"
      />
    </svg>
  );
}

export function InteractiveKeepsakeEnding({
  config,
  createdAt,
  fallbackAvatarUrl,
  fallbackSenderName,
  fallbackRecipientName,
  surfaceMode = 'light',
  replayLabel = 'Replay Gift',
  onReplay,
}: InteractiveKeepsakeEndingProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const arenaRef = useRef<HTMLDivElement | null>(null);
  const noBtnRef = useRef<HTMLButtonElement | null>(null);

  const [answeredYes, setAnsweredYes] = useState(false);
  const [burstActive, setBurstActive] = useState(false);
  const [dodgeAttempts, setDodgeAttempts] = useState(0);
  const [noPos, setNoPos] = useState<{ x: number; y: number } | null>(null);
  const [shareCopied, setShareCopied] = useState(false);

  const isDarkSurface = surfaceMode === 'dark' || surfaceMode === 'cosmic';

  const sender =
    config.senderName.trim() || fallbackSenderName?.trim() || 'Me';
  const recipient =
    config.recipientName.trim() || fallbackRecipientName?.trim() || 'You';
  const avatarUrl =
    config.coverAvatarUrl.trim() || fallbackAvatarUrl?.trim() || '';

  const formattedDate = (() => {
    const parsed = createdAt ? new Date(createdAt) : new Date();
    if (Number.isNaN(parsed.getTime())) {
      return new Date().toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      });
    }
    return parsed.toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  })();

  const initials = `${sender.charAt(0).toUpperCase()}${recipient.charAt(0).toUpperCase()}`;

  const dodgeNoButton = () => {
    const arena = arenaRef.current;
    const btn = noBtnRef.current;
    const cardW = arena?.clientWidth ?? 300;
    const cardH = arena?.clientHeight ?? 140;
    const btnW = btn?.offsetWidth ?? 88;
    const btnH = btn?.offsetHeight ?? 42;

    const nextAttempt = dodgeAttempts + 1;
    const next = computeRunawayPosition({
      cardWidth: cardW,
      cardHeight: cardH,
      buttonWidth: btnW,
      buttonHeight: btnH,
      prevX: noPos?.x ?? cardW * 0.65,
      prevY: noPos?.y ?? cardH * 0.5,
      seed: nextAttempt * 29.3 + Date.now() * 0.001,
    });

    setDodgeAttempts(nextAttempt);
    setNoPos(next);

    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(15);
      } catch {
        // Ignore vibrate restrictions
      }
    }
  };

  const handleSayYes = () => {
    setAnsweredYes(true);
    setBurstActive(true);
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate([18, 28, 22]);
      } catch {
        // Ignore vibrate restrictions
      }
    }
  };

  const handleShareKeepsake = async () => {
    const shareUrl = window.location.href;
    const shareTitle = `${sender} + ${recipient} · Dearly Made Keepsake`;
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({ title: shareTitle, url: shareUrl });
        return;
      }
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        setShareCopied(true);
        window.setTimeout(() => setShareCopied(false), 2400);
      }
    } catch {
      // User cancelled share sheet or clipboard unavailable
    }
  };

  const theme = getFinaleBannerTheme(config.backgroundTheme);
  const isDarkTheme = theme.isDark;

  const themedCardStyle = {
    background: theme.cardBackground,
    borderColor: theme.borderColor,
    boxShadow: theme.shadowCss,
    color: theme.primaryTextColor,
  };

  return (
    <div
      data-testid="interactive-keepsake-ending"
      data-finale-theme={theme.id}
      className="relative mx-auto flex w-full max-w-xl flex-col items-center gap-6"
    >
      {/* Matching procedural falling seasonal elements behind and around the finale card */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-4 -inset-y-6 z-0 overflow-hidden rounded-[2.5rem] sm:-inset-x-10 sm:-inset-y-8"
      >
        <Suspense fallback={null}>
          <FinaleThemeBackdropCanvas themeId={theme.id} />
        </Suspense>
      </div>

      <GlowingHeartExplosionCanvas
        active={burstActive}
        onComplete={() => setBurstActive(false)}
      />

      {/* 1. "One Last Question" with Runaway No -> Keepsake Stamp Card */}
      {!answeredYes ? (
        <section
          data-testid="one-last-question-card"
          style={themedCardStyle}
          className="relative z-10 w-full rounded-[2rem] border px-6 py-8 text-center backdrop-blur-md sm:px-9 sm:py-10"
        >
          <p
            style={{ color: theme.accentColor }}
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.22em]"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>One Last Question</span>
          </p>

          <h2 className="mt-2.5 font-serif text-3xl font-semibold sm:text-4xl">
            {config.question}
          </h2>

          <p
            data-testid="runaway-micro-text"
            style={{
              color:
                dodgeAttempts > 0
                  ? theme.accentColor
                  : theme.secondaryTextColor,
            }}
            className="mt-2 min-h-[20px] text-xs font-medium"
          >
            {dodgeAttempts > 0
              ? pickRunawayMicroText(dodgeAttempts - 1)
              : 'Choose carefully...'}
          </p>

          {/* Interactive bounded arena for Yes & dodging No buttons */}
          <div
            ref={arenaRef}
            className="relative mx-auto mt-6 flex min-h-[126px] w-full max-w-md items-center justify-center gap-4 overflow-hidden rounded-2xl border border-dashed px-4 py-6"
            style={{
              borderColor: theme.innerFrameBorderColor,
            }}
          >
            <button
              type="button"
              data-testid="ending-yes-btn"
              onClick={handleSayYes}
              style={{
                backgroundColor: theme.primaryBtnBg,
                color: theme.primaryBtnText,
              }}
              className="z-10 inline-flex min-h-[46px] items-center gap-2 rounded-full px-7 py-2.5 text-sm font-semibold shadow-md transition-transform hover:scale-105 active:scale-95"
            >
              <Heart className="h-4 w-4 fill-current" aria-hidden="true" />
              <span>{config.yesLabel}</span>
            </button>

            <button
              ref={noBtnRef}
              type="button"
              data-testid="ending-no-btn"
              data-dodge-count={dodgeAttempts}
              onPointerEnter={dodgeNoButton}
              onTouchStart={(e) => {
                e.preventDefault();
                dodgeNoButton();
              }}
              onClick={(e) => {
                e.preventDefault();
                dodgeNoButton();
              }}
              style={{
                backgroundColor: theme.secondaryBtnBg,
                borderColor: theme.secondaryBtnBorder,
                color: theme.secondaryBtnText,
                ...(noPos
                  ? {
                      position: 'absolute' as const,
                      left: `${noPos.x}px`,
                      top: `${noPos.y}px`,
                      transition: prefersReducedMotion
                        ? 'none'
                        : 'left 220ms cubic-bezier(0.22, 1, 0.36, 1), top 220ms cubic-bezier(0.22, 1, 0.36, 1)',
                    }
                  : {}),
              }}
              className="z-20 inline-flex min-h-[44px] items-center justify-center rounded-full border px-6 py-2 text-sm font-semibold backdrop-blur-xs"
            >
              {config.noLabel}
            </button>
          </div>
        </section>
      ) : (
        /* Celebratory Keepsake Stamp Card */
        <motion.section
          data-testid="keepsake-stamp-card"
          style={themedCardStyle}
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.94, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 w-full overflow-hidden rounded-[2rem] border px-6 py-8 text-center backdrop-blur-md sm:px-9 sm:py-10"
        >
          {/* Inner postage/heirloom hairline frame */}
          <div
            className="rounded-[1.45rem] border border-dashed px-5 py-7 sm:px-7"
            style={{
              borderColor: theme.innerFrameBorderColor,
            }}
          >
            {/* Cover Avatar or Embossed Initials */}
            <div
              className="mx-auto flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-2 shadow-md"
              style={{ borderColor: theme.borderColor }}
            >
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={`${sender} and ${recipient}`}
                  width={80}
                  height={80}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div
                  style={{
                    backgroundColor: theme.primaryBtnBg,
                    color: theme.primaryBtnText,
                  }}
                  className="flex h-full w-full items-center justify-center font-serif text-2xl font-semibold"
                >
                  {initials}
                </div>
              )}
            </div>

            <p
              style={{ color: theme.accentColor }}
              className="mt-4 text-[10px] font-semibold uppercase tracking-[0.26em]"
            >
              Official Keepsake Stamp
            </p>

            <h3 className="mt-1.5 font-serif text-3xl font-semibold sm:text-[2.1rem]">
              {sender} + {recipient}
            </h3>

            <p
              style={{ color: theme.secondaryTextColor }}
              className="mt-1 font-mono text-xs uppercase tracking-widest"
            >
              {formattedDate}
            </p>

            <p
              style={{ color: theme.accentColor }}
              className="mt-4 font-hand text-2xl font-medium"
            >
              &ldquo;{config.signOff}&rdquo;
            </p>

            {/* Replay + Share Actions */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {onReplay && (
                <button
                  type="button"
                  data-testid="stamp-replay-btn"
                  onClick={onReplay}
                  style={{
                    backgroundColor: theme.secondaryBtnBg,
                    borderColor: theme.secondaryBtnBorder,
                    color: theme.secondaryBtnText,
                  }}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border px-5 py-2 text-xs font-semibold transition-opacity hover:opacity-90"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{replayLabel}</span>
                </button>
              )}

              <button
                type="button"
                data-testid="stamp-share-btn"
                onClick={handleShareKeepsake}
                style={{
                  backgroundColor: theme.primaryBtnBg,
                  color: theme.primaryBtnText,
                }}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold transition-opacity hover:opacity-90"
              >
                {shareCopied ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Link Copied!</span>
                  </>
                ) : (
                  <>
                    <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Share Keepsake</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </motion.section>
      )}

      {/* 2. Optional Closing Handwritten Reflection Note + Cute Character */}
      {config.reflectionEnabled && config.reflectionText.trim() && (
        <section
          data-testid="closing-reflection-note"
          style={themedCardStyle}
          className="relative z-10 w-full rounded-[2rem] border px-6 py-7 backdrop-blur-md sm:px-8"
        >
          <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:items-start sm:text-left">
            <motion.div
              animate={prefersReducedMotion ? undefined : { y: [0, -5, 0] }}
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { duration: 2.6, repeat: Infinity, ease: 'easeInOut' }
              }
            >
              <ReflectionMascotSvg mascot={config.reflectionMascot} />
            </motion.div>

            <div className="flex-1">
              <p className="font-hand text-xl leading-relaxed sm:text-2xl">
                {config.reflectionText}
              </p>
              <p
                style={{ color: isDarkTheme ? theme.accentColor : theme.secondaryTextColor }}
                className="mt-3 font-serif text-base font-semibold italic"
              >
                From, {sender}
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
