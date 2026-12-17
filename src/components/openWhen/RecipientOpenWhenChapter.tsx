import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, Check } from 'lucide-react';
import {
  getOpenWhenMoodMeta,
  type OpenWhenChapterData,
  type OpenWhenEnvelopeItem,
} from '../../utils/openWhen';
import { OpenWhenCharacterSvg } from './OpenWhenCharacterSvg';

interface RecipientOpenWhenChapterProps {
  data: OpenWhenChapterData;
  isDark?: boolean;
  compact?: boolean;
}

export function RecipientOpenWhenChapter({
  data,
  isDark = false,
  compact = false,
}: RecipientOpenWhenChapterProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [activeEnvelopeId, setActiveEnvelopeId] = useState<string | null>(null);
  const [openedIds, setOpenedIds] = useState<Record<string, boolean>>({});

  const activeEnvelope: OpenWhenEnvelopeItem | null = activeEnvelopeId
    ? data.envelopes.find((env) => env.id === activeEnvelopeId) ?? null
    : null;

  const handleOpenEnvelope = (id: string) => {
    setActiveEnvelopeId(id);
    setOpenedIds((prev) => ({ ...prev, [id]: true }));
  };

  return (
    <section
      data-testid="recipient-open-when-chapter"
      className="mx-auto w-full max-w-3xl"
    >
      <AnimatePresence mode="wait">
        {!activeEnvelope ? (
          <motion.div
            key="open-when-hub"
            data-testid="open-when-hub"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
            transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
            className={`relative overflow-hidden rounded-[26px] border border-[#D8C39E] bg-[#FAF4E8] shadow-[0_24px_56px_-26px_rgba(24,18,16,0.34)] ${
              compact ? 'px-3.5 py-3.5 sm:px-5 sm:py-4' : 'px-5 py-7 sm:px-8 sm:py-9'
            }`}
            style={{
              backgroundImage:
                'radial-gradient(circle at 14% 12%, rgba(255,253,248,0.85) 0%, transparent 55%), repeating-linear-gradient(0deg, rgba(164,136,96,0.03) 0px, rgba(164,136,96,0.03) 1px, transparent 1px, transparent 28px)',
            }}
          >
            {/* Subtle torn-paper deckled top edge accent */}
            <svg
              aria-hidden="true"
              viewBox="0 0 400 10"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-x-0 top-0 h-2.5 w-full opacity-45"
            >
              <path
                d="M0 0 L400 0 L400 5 Q375 9 350 4 T300 5 T250 4 T200 6 T150 4 T100 6 T50 4 T0 6 Z"
                fill="#E8DAC1"
              />
            </svg>

            <div className="relative z-10 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#5C6F61] sm:text-[11px]">
                Wax-Sealed Envelope Library
              </p>
              <h2
                className={`mt-1 font-serif font-semibold text-[#233329] ${
                  compact ? 'text-xl sm:text-2xl' : 'text-3xl sm:text-4xl'
                }`}
              >
                {data.heading}
              </h2>
              {data.subtitle && !compact && (
                <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-[#5C5349]">
                  {data.subtitle}
                </p>
              )}
            </div>

            {/* Wax-Sealed Envelope Grid */}
            <div
              className={`relative z-10 grid ${
                compact ? 'mt-3 grid-cols-2 gap-2.5' : 'mt-7 grid-cols-1 gap-4 sm:grid-cols-2'
              }`}
            >
              {data.envelopes.map((env, idx) => {
                const moodMeta = getOpenWhenMoodMeta(env.mood);
                const wasOpened = Boolean(openedIds[env.id]);
                const tilt = idx % 2 === 0 ? -0.9 : 0.9;

                return (
                  <motion.button
                    key={env.id}
                    type="button"
                    data-testid={`open-when-envelope-card-${idx}`}
                    whileHover={
                      prefersReducedMotion ? undefined : { y: -4, rotate: 0, scale: 1.015 }
                    }
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                    onClick={() => handleOpenEnvelope(env.id)}
                    style={{ rotate: `${tilt}deg` }}
                    className="group relative overflow-hidden rounded-2xl border border-[#D8C39E] bg-[#FFFDF8] text-left shadow-[0_12px_24px_-16px_rgba(35,51,41,0.28)] transition-shadow hover:shadow-[0_18px_32px_-16px_rgba(35,51,41,0.38)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#233529]"
                  >
                    {/* Envelope triangular flap */}
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 320 74"
                      preserveAspectRatio="none"
                      className={`block w-full ${compact ? 'h-8' : 'h-14'}`}
                    >
                      <polygon points="0,0 320,0 160,64" fill="#F2E7D3" />
                      <polyline
                        points="0,0 160,64 320,0"
                        fill="none"
                        stroke="#D8C39E"
                        strokeWidth="1.5"
                      />
                    </svg>

                    {/* Centered sculpted wax seal */}
                    <div
                      aria-hidden="true"
                      className={`mx-auto flex items-center justify-center rounded-full border-2 text-[#FAF7F0] shadow-md transition-transform duration-200 group-hover:scale-105 ${
                        compact ? '-mt-4 h-7 w-7' : '-mt-6 h-10 w-10'
                      }`}
                      style={{
                        backgroundColor: moodMeta.sealColor,
                        borderColor: moodMeta.sealBorder,
                      }}
                    >
                      {wasOpened ? (
                        <Check className={compact ? 'h-3 w-3' : 'h-4 w-4'} />
                      ) : (
                        <svg viewBox="0 0 20 20" className={compact ? 'h-3 w-3' : 'h-4 w-4'} fill="currentColor">
                          <path d="M10 16.2 C10 16.2 3.5 11.8 3.5 7.6 C3.5 5.4 5.2 3.8 7.2 3.8 C8.6 3.8 9.6 4.6 10 5.6 C10.4 4.6 11.4 3.8 12.8 3.8 C14.8 3.8 16.5 5.4 16.5 7.6 C16.5 11.8 10 16.2 10 16.2 Z" />
                        </svg>
                      )}
                    </div>

                    <div className={compact ? 'px-2.5 pb-2.5 pt-1.5 text-center' : 'px-5 pb-5 pt-2.5 text-center'}>
                      <p
                        className={`font-handwritten font-semibold leading-snug text-[#233329] ${
                          compact ? 'line-clamp-2 text-sm sm:text-base' : 'text-xl sm:text-2xl'
                        }`}
                      >
                        {env.label}
                      </p>
                      {!compact && (
                        <p className="mt-1.5 text-[11px] font-medium tracking-wide text-[#756A5C]">
                          {wasOpened ? 'Unsealed — tap to read again' : 'Tap wax seal to unseal'}
                        </p>
                      )}
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </motion.div>
        ) : (
          <motion.article
            key={`open-when-letter-${activeEnvelope.id}`}
            data-testid="open-when-letter-view"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -10 }}
            transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
            className={`relative overflow-hidden rounded-[26px] border border-[#D8C39E] bg-[#FFFDF8] shadow-[0_26px_58px_-26px_rgba(24,18,16,0.36)] ${
              compact ? 'px-4 py-4 sm:px-6 sm:py-5' : 'px-6 py-7 sm:px-10 sm:py-9'
            }`}
          >
            {/* Top Bar: Back to Envelopes */}
            <div
              className={`flex flex-wrap items-center justify-between gap-3 border-b border-[#E8DAC1] ${
                compact ? 'pb-2.5' : 'pb-4'
              }`}
            >
              <button
                type="button"
                data-testid="open-when-back-btn"
                onClick={() => setActiveEnvelopeId(null)}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[#D8C39E] bg-[#FAF4E8] px-3.5 py-1 text-xs font-semibold text-[#233329] transition-colors hover:bg-[#F1E7D5]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Back to Envelopes</span>
              </button>

              <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#6B7D6F] sm:text-[11px]">
                {getOpenWhenMoodMeta(activeEnvelope.mood).captionHint}
              </span>
            </div>

            {/* Character + Letter Body */}
            <div className={`${compact ? 'mt-3' : 'mt-6'} flex flex-col items-center text-center`}>
              <OpenWhenCharacterSvg mood={activeEnvelope.mood} size={compact ? 80 : 132} />

              <h3
                className={`mt-1.5 font-serif font-semibold text-[#233329] ${
                  compact ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'
                }`}
              >
                {activeEnvelope.label}
              </h3>

              <div
                className={`w-full max-w-xl rounded-2xl border border-[#ECE0CB] bg-[#FAF6EC]/75 text-left ${
                  compact ? 'mt-2.5 px-4 py-3' : 'mt-5 px-5 py-5 sm:px-7 sm:py-6'
                }`}
              >
                <p
                  className={`whitespace-pre-line font-serif leading-relaxed text-[#2C2621] ${
                    compact
                      ? 'text-[clamp(0.85rem,2.1vh,1rem)]'
                      : 'text-lg sm:text-[19px]'
                  }`}
                >
                  {activeEnvelope.note}
                </p>
              </div>

              {/* Optional Tucked Polaroid */}
              {activeEnvelope.photoUrl && (
                <figure
                  className={`rotate-[-1.8deg] rounded-sm border border-[#E2D6C0] bg-white shadow-[0_14px_28px_-14px_rgba(25,39,30,0.3)] ${
                    compact ? 'mt-3 w-full max-w-[125px] p-1.5 pb-2.5' : 'mt-6 w-full max-w-[260px] p-2.5 pb-5'
                  }`}
                >
                  <img
                    src={activeEnvelope.photoUrl}
                    alt={activeEnvelope.photoCaption || activeEnvelope.label}
                    loading="lazy"
                    decoding="async"
                    className="aspect-square w-full object-cover"
                  />
                  {activeEnvelope.photoCaption && (
                    <figcaption
                      className={`font-handwritten text-[#2C2621] ${
                        compact ? 'mt-1 text-sm' : 'mt-2.5 text-lg'
                      }`}
                    >
                      {activeEnvelope.photoCaption}
                    </figcaption>
                  )}
                </figure>
              )}
            </div>
          </motion.article>
        )}
      </AnimatePresence>

      {/* Subtle grounding caption on dark themes if needed */}
      {isDark && <span className="sr-only">Open When Envelope Library</span>}
    </section>
  );
}
