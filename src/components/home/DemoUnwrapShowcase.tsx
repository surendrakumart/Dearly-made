import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Flower2, Gift, Heart, MailOpen, Sparkles } from 'lucide-react';

const DEMO_SCENES = [
  {
    id: 'box',
    badge: '1. Tap to Unwrap',
    title: 'A ribboned keepsake box opens',
    caption: 'Pick a gift box, book, mailer, or wax seal',
    accentColor: 'text-rose-deep',
    bgClass: 'from-[#FBF5EC] via-[#FAF2E6] to-[#F3E7D4]',
  },
  {
    id: 'chapters',
    badge: '2. Inside the Gift',
    title: 'Letters, flowers, photos & music',
    caption: 'Combine as many surprises as you like',
    accentColor: 'text-teal-dark',
    bgClass: 'from-[#EFF5F0] via-[#FAF7F0] to-[#F5EFE3]',
  },
  {
    id: 'share',
    badge: '3. One Private Link',
    title: 'Ready to open on any phone',
    caption: 'Works for birthdays, friendships & moments',
    accentColor: 'text-gold-deep',
    bgClass: 'from-[#FAF6EE] via-[#FDFBF7] to-[#EFE6D4]',
  },
] as const;

export function DemoUnwrapShowcase() {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [videoReady, setVideoReady] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [sceneIndex, setSceneIndex] = useState(0);

  useEffect(() => {
    if (videoReady && !videoError) return;
    if (prefersReducedMotion) return;
    const timer = window.setInterval(() => {
      setSceneIndex((prev) => (prev + 1) % DEMO_SCENES.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [prefersReducedMotion, videoError, videoReady]);

  const activeScene = DEMO_SCENES[sceneIndex];

  return (
    <div
      data-testid="hero-demo-showcase"
      className="mx-auto mt-8 w-full max-w-md overflow-hidden rounded-3xl border border-[#D8C39E] bg-ivory/95 p-2 shadow-[var(--shadow-card)] sm:mt-10"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-hairline bg-[#FAF7F0]">
        {!videoError && (
          <video
            data-testid="hero-demo-video"
            src="/demo-unwrap.mp4"
            autoPlay
            muted
            loop
            playsInline
            aria-label="Gift unwrapping preview video"
            onLoadedData={() => setVideoReady(true)}
            onError={() => setVideoError(true)}
            className={
              videoReady
                ? 'h-full w-full object-cover'
                : 'pointer-events-none absolute inset-0 h-full w-full object-cover opacity-0'
            }
          />
        )}

        {/* Interactive Animated Unwrapping Fallback when /demo-unwrap.mp4 is not hosted */}
        {(!videoReady || videoError) && (
          <div
            data-testid="hero-demo-fallback"
            className={`relative flex h-full w-full flex-col justify-between bg-gradient-to-br p-4 text-left transition-colors duration-500 sm:p-5 ${activeScene.bgClass}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border border-hairline bg-ivory/90 px-3 py-1 text-xs font-semibold ${activeScene.accentColor}`}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{activeScene.badge}</span>
              </span>

              <div className="flex items-center gap-1.5" aria-hidden="true">
                {DEMO_SCENES.map((scene, idx) => (
                  <button
                    key={scene.id}
                    type="button"
                    aria-label={`Show preview step ${idx + 1}`}
                    onClick={() => setSceneIndex(idx)}
                    className={`h-2 rounded-full transition-all ${
                      idx === sceneIndex ? 'w-5 bg-teal' : 'w-2 bg-[#D8C39E]'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Animated Keepsake Trio Visual */}
            <motion.div
              key={activeScene.id}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.3 }}
              className="flex items-center gap-4 py-2"
            >
              <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-[#D8C39E] bg-ivory shadow-xs sm:h-20 sm:w-20">
                {activeScene.id === 'box' && (
                  <Gift className="h-8 w-8 text-rose-deep sm:h-9 sm:w-9" aria-hidden="true" />
                )}
                {activeScene.id === 'chapters' && (
                  <Flower2 className="h-8 w-8 text-teal sm:h-9 sm:w-9" aria-hidden="true" />
                )}
                {activeScene.id === 'share' && (
                  <MailOpen className="h-8 w-8 text-gold-deep sm:h-9 sm:w-9" aria-hidden="true" />
                )}
                <Heart
                  className="absolute -right-1.5 -top-1.5 h-5 w-5 fill-rose-soft text-rose-deep"
                  aria-hidden="true"
                />
              </div>

              <div className="min-w-0 flex-1">
                <p className="font-serif text-lg font-semibold leading-snug text-ink sm:text-xl">
                  {activeScene.title}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted sm:text-sm">
                  {activeScene.caption}
                </p>
              </div>
            </motion.div>

            <p className="text-xs font-medium text-ink-subtle">
              Unwrap preview &middot; Works on mobile &amp; desktop
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
