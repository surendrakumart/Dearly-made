import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Check } from 'lucide-react';
import {
  resolveLetterMode,
  type ChapterType,
  type GiftChapter,
} from '../../utils/giftProject';
import type { GiftBackgroundPreset } from '../../utils/giftBackgrounds';
import {
  getChapterEntranceMotion,
  getChapterFlowMeta,
  type GiftRevealFlow,
} from '../../utils/revealFlow';

interface MadeJustForYouHubProps {
  chapters: GiftChapter[];
  bgPreset: GiftBackgroundPreset;
  revealFlow: GiftRevealFlow;
  speedMultiplier: number;
  prefersReducedMotion: boolean;
  activeIndex: number | null;
  openedIndices: number[];
  onSelectChapter: (index: number) => void;
  onBackToHub: () => void;
  renderChapter: (chapter: GiftChapter, index: number) => ReactNode;
  continueLabel?: string;
  onContinueToFinale?: () => void;
}

/**
 * Custom heirloom SVG illustrations for each keepsake chapter tile (zero emojis).
 */
function KeepsakeTileIllustration({ type }: { type: ChapterType }) {
  switch (type) {
    case 'letter':
      return (
        <svg viewBox="0 0 88 64" className="h-14 w-20" aria-hidden="true">
          <rect
            x="10"
            y="10"
            width="68"
            height="44"
            rx="6"
            fill="#FAF4E8"
            stroke="#C9B08A"
            strokeWidth="1.6"
          />
          <path
            d="M12 13 L44 36 L76 13"
            fill="none"
            stroke="#C9B08A"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M12 52 L34 33 M76 52 L54 33"
            fill="none"
            stroke="#DFCBB0"
            strokeWidth="1.2"
          />
          <circle cx="44" cy="35" r="7.5" fill="#9E3B4A" />
          <circle
            cx="44"
            cy="35"
            r="5.2"
            fill="none"
            stroke="#E8C988"
            strokeWidth="0.9"
            strokeOpacity="0.8"
          />
          <path
            d="M44 38.2 C41.6 36.4 40.8 35.1 40.8 33.9 C40.8 32.9 41.6 32.2 42.5 32.2 C43.2 32.2 43.7 32.6 44 33.1 C44.3 32.6 44.8 32.2 45.5 32.2 C46.4 32.2 47.2 32.9 47.2 33.9 C47.2 35.1 46.4 36.4 44 38.2 Z"
            fill="#F6E2B3"
          />
        </svg>
      );

    case 'open_when':
      return (
        <svg viewBox="0 0 88 64" className="h-14 w-20" aria-hidden="true">
          <g transform="rotate(-9 34 36)">
            <rect
              x="12"
              y="14"
              width="48"
              height="32"
              rx="4"
              fill="#EFE4CE"
              stroke="#C4AA83"
              strokeWidth="1.3"
            />
            <path d="M13 16 L36 31 L59 16" fill="none" stroke="#C4AA83" strokeWidth="1.2" />
          </g>
          <g transform="rotate(8 54 36)">
            <rect
              x="28"
              y="14"
              width="48"
              height="32"
              rx="4"
              fill="#F5ECD9"
              stroke="#C4AA83"
              strokeWidth="1.3"
            />
            <path d="M29 16 L52 31 L75 16" fill="none" stroke="#C4AA83" strokeWidth="1.2" />
          </g>
          <rect
            x="19"
            y="19"
            width="50"
            height="34"
            rx="4.5"
            fill="#FAF7F0"
            stroke="#B99C72"
            strokeWidth="1.5"
          />
          <path d="M20 21 L44 37 L68 21" fill="none" stroke="#B99C72" strokeWidth="1.3" />
          <line x1="19" y1="36" x2="69" y2="36" stroke="#9E3B4A" strokeWidth="2.2" strokeOpacity="0.85" />
          <circle cx="44" cy="36" r="5.5" fill="#9E3B4A" />
          <circle cx="44" cy="36" r="2.2" fill="#F2D9A0" />
        </svg>
      );

    case 'bouquet':
      return (
        <svg viewBox="0 0 88 64" className="h-14 w-20" aria-hidden="true">
          <path
            d="M44 55 L32 34 M44 55 L44 26 M44 55 L56 34"
            stroke="#4E7358"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <ellipse cx="32" cy="40" rx="6.5" ry="3.2" transform="rotate(-30 32 40)" fill="#6D9476" />
          <ellipse cx="56" cy="40" rx="6.5" ry="3.2" transform="rotate(30 56 40)" fill="#6D9476" />
          <circle cx="31" cy="26" r="8" fill="#E39AA8" />
          <circle cx="31" cy="26" r="3.4" fill="#F8E1A6" />
          <circle cx="57" cy="26" r="8" fill="#DFB285" />
          <circle cx="57" cy="26" r="3.4" fill="#FFF3D4" />
          <circle cx="44" cy="19" r="9.5" fill="#C85D72" />
          <circle cx="44" cy="19" r="4" fill="#F6D88C" />
          <path
            d="M32 36 L56 36 L50 56 L38 56 Z"
            fill="#EFE3CD"
            stroke="#BFA47B"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M36 44 Q44 47 52 44" fill="none" stroke="#9E3B4A" strokeWidth="1.8" />
        </svg>
      );

    case 'polaroids':
      return (
        <svg viewBox="0 0 88 64" className="h-14 w-20" aria-hidden="true">
          <g transform="rotate(-9 34 34)">
            <rect
              x="16"
              y="10"
              width="34"
              height="42"
              rx="2.5"
              fill="#FAF7F0"
              stroke="#C9B491"
              strokeWidth="1.3"
            />
            <rect x="20" y="14" width="26" height="24" rx="1.5" fill="#C9D7CB" />
            <circle cx="28" cy="22" r="3.2" fill="#F6E0A8" />
            <path d="M20 35 L29 27 L36 33 L41 29 L46 35 Z" fill="#6F8C78" />
          </g>
          <g transform="rotate(8 54 34)">
            <rect
              x="38"
              y="12"
              width="34"
              height="42"
              rx="2.5"
              fill="#FFFDF8"
              stroke="#C9B491"
              strokeWidth="1.4"
            />
            <rect x="42" y="16" width="26" height="24" rx="1.5" fill="#E8C7CC" />
            <circle cx="59" cy="23" r="3" fill="#FFF2D6" />
            <path d="M42 38 L52 28 L60 35 L68 30 L68 40 L42 40 Z" fill="#9E5B68" opacity="0.7" />
          </g>
        </svg>
      );

    case 'spotify_songs':
      return (
        <svg viewBox="0 0 88 64" className="h-14 w-20" aria-hidden="true">
          <circle cx="44" cy="32" r="22" fill="#233329" stroke="#D8C39E" strokeWidth="1.5" />
          <circle cx="44" cy="32" r="16" fill="none" stroke="#FAF7F0" strokeOpacity="0.18" strokeWidth="1" />
          <circle cx="44" cy="32" r="12" fill="none" stroke="#FAF7F0" strokeOpacity="0.16" strokeWidth="0.9" />
          <circle cx="44" cy="32" r="7.5" fill="#C65C71" />
          <circle cx="44" cy="32" r="2.2" fill="#FAF7F0" />
          <path
            d="M58 14 L58 29 M58 14 L68 11 L68 25"
            fill="none"
            stroke="#D8A756"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="55.5" cy="29.5" r="2.6" fill="#D8A756" />
          <circle cx="65.5" cy="25.5" r="2.6" fill="#D8A756" />
        </svg>
      );

    case 'drawing':
      return (
        <svg viewBox="0 0 88 64" className="h-14 w-20" aria-hidden="true">
          <rect
            x="16"
            y="10"
            width="52"
            height="44"
            rx="5"
            fill="#FAF6EC"
            stroke="#C8B08A"
            strokeWidth="1.5"
          />
          <path
            d="M25 40 C30 24, 42 20, 44 33 C46 43, 55 24, 60 28"
            fill="none"
            stroke="#B44D63"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M54 45 L72 22 L76 25 L58 48 L52 50 Z"
            fill="#233329"
            stroke="#FAF7F0"
            strokeWidth="0.9"
          />
          <path d="M52 50 L54.5 45 L58 48 Z" fill="#D8B372" />
        </svg>
      );

    case 'balloons':
      return (
        <svg viewBox="0 0 88 64" className="h-14 w-20" aria-hidden="true">
          <path d="M32 38 Q30 48 36 56" fill="none" stroke="#BFA57D" strokeWidth="1.2" />
          <path d="M56 38 Q58 48 52 56" fill="none" stroke="#BFA57D" strokeWidth="1.2" />
          <path d="M44 35 Q44 46 44 57" fill="none" stroke="#BFA57D" strokeWidth="1.3" />
          <ellipse cx="32" cy="25" rx="10" ry="12" fill="#E39EA9" stroke="#C57B89" strokeWidth="1.1" />
          <ellipse cx="56" cy="26" rx="9.5" ry="11.5" fill="#C4D4C6" stroke="#8CA691" strokeWidth="1.1" />
          <ellipse cx="44" cy="21" rx="11" ry="13.5" fill="#C4536A" stroke="#9B394E" strokeWidth="1.2" />
          <ellipse cx="40.5" cy="16" rx="2.5" ry="4" transform="rotate(-18 40.5 16)" fill="#FFFFFF" fillOpacity="0.4" />
        </svg>
      );

    case 'love_notes':
      return (
        <svg viewBox="0 0 88 64" className="h-14 w-20" aria-hidden="true">
          <rect
            x="22"
            y="14"
            width="46"
            height="34"
            rx="4"
            transform="rotate(-5 45 31)"
            fill="#F2E7D3"
            stroke="#C7AE87"
            strokeWidth="1.2"
          />
          <rect
            x="20"
            y="16"
            width="48"
            height="34"
            rx="4"
            fill="#FAF7F0"
            stroke="#C4AA83"
            strokeWidth="1.5"
          />
          <line x1="28" y1="26" x2="60" y2="26" stroke="#D5C0A0" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="28" y1="33" x2="54" y2="33" stroke="#D5C0A0" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="28" y1="40" x2="46" y2="40" stroke="#D5C0A0" strokeWidth="1.6" strokeLinecap="round" />
          <path
            d="M58 43.2 C55.2 41 54.2 39.4 54.2 38 C54.2 36.8 55.2 35.9 56.3 35.9 C57.1 35.9 57.7 36.4 58 37 C58.3 36.4 58.9 35.9 59.7 35.9 C60.8 35.9 61.8 36.8 61.8 38 C61.8 39.4 60.8 41 58 43.2 Z"
            fill="#B5495E"
          />
        </svg>
      );

    case 'scratch_card':
      return (
        <svg viewBox="0 0 88 64" className="h-14 w-20" aria-hidden="true">
          <rect
            x="13"
            y="13"
            width="62"
            height="38"
            rx="7"
            fill="#FAF4E7"
            stroke="#C9AE82"
            strokeWidth="1.5"
          />
          <rect
            x="20"
            y="20"
            width="48"
            height="24"
            rx="4.5"
            fill="url(#hubGoldFoilGrad)"
          />
          <defs>
            <linearGradient id="hubGoldFoilGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#DFC287" />
              <stop offset="50%" stopColor="#F1DCAA" />
              <stop offset="100%" stopColor="#C39E5C" />
            </linearGradient>
          </defs>
          <path
            d="M27 32 L32 27 L37 32 L43 26 L49 33 L56 27 L61 32"
            fill="none"
            stroke="#FFFDF7"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeOpacity="0.8"
          />
          <circle cx="67" cy="18" r="3" fill="#D8A756" />
        </svg>
      );

    case 'finale':
      return (
        <svg viewBox="0 0 88 64" className="h-14 w-20" aria-hidden="true">
          <rect
            x="22"
            y="24"
            width="44"
            height="28"
            rx="4"
            fill="#F6ECDA"
            stroke="#C4A97E"
            strokeWidth="1.5"
          />
          <rect
            x="19"
            y="19"
            width="50"
            height="9"
            rx="3"
            fill="#FAF5EA"
            stroke="#C4A97E"
            strokeWidth="1.5"
          />
          <rect x="41" y="19" width="6" height="33" fill="#A63E52" />
          <path
            d="M44 19 C38 11, 29 12, 33 19 C36 20, 41 19, 44 19 Z M44 19 C50 11, 59 12, 55 19 C52 20, 47 19, 44 19 Z"
            fill="#B74C60"
          />
        </svg>
      );
  }
}

export function MadeJustForYouHub({
  chapters,
  bgPreset,
  revealFlow,
  speedMultiplier,
  prefersReducedMotion,
  activeIndex,
  openedIndices,
  onSelectChapter,
  onBackToHub,
  renderChapter,
  continueLabel = 'Continue to Final Surprise →',
  onContinueToFinale,
}: MadeJustForYouHubProps) {
  const darkSurface = bgPreset.isDark;
  const allUnwrapped = chapters.length > 0 && openedIndices.length >= chapters.length;

  if (activeIndex !== null) {
    const safeIndex = Math.min(activeIndex, Math.max(0, chapters.length - 1));
    const activeChapter = chapters[safeIndex];
    const motionSpec = getChapterEntranceMotion(revealFlow.transition, {
      reducedMotion: prefersReducedMotion,
      index: 0,
      pacing: revealFlow.pacing,
      speedMultiplier,
    });

    return (
      <div
        data-testid="gift-box-hub"
        data-hub-view="chapter"
        className="space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            data-testid="hub-back-btn"
            onClick={onBackToHub}
            className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold shadow-xs transition-colors whitespace-nowrap ${bgPreset.controlSurfaceClass}`}
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Gift Box</span>
          </button>

          <span
            className={`text-xs font-medium tabular-nums ${bgPreset.secondaryTextClass}`}
          >
            {openedIndices.length} of {chapters.length} unwrapped
          </span>
        </div>

        <motion.div
          key={activeChapter.id}
          data-testid={`revealed-chapter-${activeChapter.type}`}
          data-chapter-index={safeIndex}
          initial={motionSpec.initial}
          animate={motionSpec.animate}
          transition={motionSpec.transition}
        >
          {renderChapter(activeChapter, safeIndex)}
        </motion.div>
      </div>
    );
  }

  return (
    <div
      data-testid="gift-box-hub"
      data-hub-view="grid"
      className="space-y-6"
    >
      <div className="space-y-1.5 text-center">
        <p className={`font-hand text-2xl ${bgPreset.accentTextClass}`}>
          Tap any keepsake to unwrap
        </p>
        <h2
          data-testid="hub-title"
          className={`font-serif text-3xl font-semibold tracking-tight sm:text-4xl ${bgPreset.primaryTextClass}`}
        >
          Made Just For You
        </h2>
        <p
          className={`text-xs font-medium tabular-nums ${bgPreset.secondaryTextClass}`}
        >
          {openedIndices.length} of {chapters.length} unwrapped
        </p>
      </div>

      <div
        className={`grid gap-4 ${
          chapters.length === 1
            ? 'mx-auto max-w-sm grid-cols-1'
            : 'grid-cols-1 sm:grid-cols-2'
        }`}
      >
        {chapters.map((chapter, idx) => {
          const meta = getChapterFlowMeta(chapter);
          const isOpened = openedIndices.includes(idx);

          return (
            <motion.button
              key={chapter.id}
              type="button"
              data-testid={`hub-box-${chapter.type}`}
              data-opened={isOpened ? 'true' : 'false'}
              onClick={() => onSelectChapter(idx)}
              whileHover={
                prefersReducedMotion
                  ? undefined
                  : { y: -3, rotate: idx % 2 === 0 ? -0.55 : 0.55 }
              }
              whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
              className={`group relative flex flex-col items-center overflow-hidden rounded-[26px] border px-5 py-6 text-center transition-all ${
                isOpened
                  ? darkSurface
                    ? 'border-[#E8C988]/55 bg-[#FAF7F0] shadow-[0_18px_36px_-18px_rgba(0,0,0,0.5)]'
                    : 'border-[#4D7860]/55 bg-[#F4F8F4] shadow-[0_14px_30px_-16px_rgba(35,51,41,0.16)]'
                  : darkSurface
                    ? 'border-[#D8C39E]/80 bg-[#FAF7F0] shadow-[0_20px_40px_-18px_rgba(0,0,0,0.55)] hover:border-[#E8C988]'
                    : 'border-[#D8C39E] bg-[#FAF7F0] shadow-[0_14px_30px_-16px_rgba(35,51,41,0.14)] hover:border-[#233329]/55'
              }`}
            >
              {/* Subtle heirloom inner frame */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-2 rounded-[19px] border border-[#D8C39E]/45"
              />

              {/* Opened checkmark badge */}
              {isOpened && (
                <span
                  aria-label="Opened"
                  className="absolute top-3.5 right-3.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#233329] text-[#FAF7F0] shadow-xs"
                >
                  <Check className="h-3.5 w-3.5" strokeWidth={2.6} />
                </span>
              )}

              {/* Bespoke illustrated heirloom keepsake SVG */}
              <div className="relative z-10 mb-3 flex h-16 w-24 items-center justify-center rounded-2xl border border-[#E5D7BC] bg-[#F5EFE2]/80 transition-transform duration-300 group-hover:scale-[1.04]">
                <KeepsakeTileIllustration
                  type={
                    chapter.type === 'letter' &&
                    resolveLetterMode(chapter.data) === 'open_when'
                      ? 'open_when'
                      : chapter.type
                  }
                />
              </div>

              {/* Handwritten parcel tag */}
              <span className="relative z-10 font-hand text-2xl leading-none text-[#8B3E4F]">
                {meta.parcelTag}
              </span>

              {/* Crisp serif chapter title */}
              <p className="relative z-10 mt-1.5 font-serif text-lg font-semibold text-[#1F2E24]">
                {meta.label}
              </p>

              <span
                className={`relative z-10 mt-2 text-[11px] font-semibold tracking-wide ${
                  isOpened ? 'text-[#2F5942]' : 'text-[#6A756D]'
                }`}
              >
                {isOpened ? 'Unwrapped · Open again' : 'Tap to open'}
              </span>
            </motion.button>
          );
        })}
      </div>

      {onContinueToFinale && (
        <div className="pt-2 text-center">
          <button
            type="button"
            data-testid="hub-continue-finale-btn"
            onClick={onContinueToFinale}
            className={`inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full px-7 py-2.5 text-sm font-semibold shadow-md transition-transform hover:scale-[1.02] active:scale-[0.98] ${
              darkSurface
                ? allUnwrapped
                  ? 'animate-pulse bg-[#E8C988] text-[#1A1A28] hover:bg-[#F2D99F]'
                  : 'border border-[#E8C988]/55 bg-[#FAF7F0]/12 text-[#FAF7F0] hover:bg-[#FAF7F0]/20'
                : allUnwrapped
                  ? 'animate-pulse bg-[#233329] text-[#FAF7F0] hover:bg-[#19261E]'
                  : 'border border-[#233329]/30 bg-[#FAF7F0] text-[#233329] hover:bg-[#EFE7D6]'
            }`}
          >
            <span>{continueLabel}</span>
          </button>
        </div>
      )}
    </div>
  );
}
