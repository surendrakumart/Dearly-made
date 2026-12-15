import { useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { StoryChapterScreen } from '../../utils/scrapbookStationery';

interface StoryChaptersPagerProps {
  screens: StoryChapterScreen[];
  isDark?: boolean;
  renderScreen: (screen: StoryChapterScreen) => ReactNode;
  finalStepLabel?: string;
  onFinishStory?: () => void;
}

export function StoryChaptersPager({
  screens,
  isDark = false,
  renderScreen,
  finalStepLabel = 'Continue to Final Surprise →',
  onFinishStory,
}: StoryChaptersPagerProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [activeIndex, setActiveIndex] = useState(0);

  const safeIndex = Math.min(activeIndex, Math.max(0, screens.length - 1));
  const currentScreen = screens[safeIndex];
  const isFirst = safeIndex === 0;
  const isLast = safeIndex >= screens.length - 1;

  if (!currentScreen) return null;

  const goTo = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(screens.length - 1, nextIdx));
    setActiveIndex(clamped);
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  };

  return (
    <div data-testid="story-chapters-pager" className="w-full">
      {/* Chapter progress strip */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2">
          <span
            className={`font-mono text-xs font-semibold uppercase tracking-[0.16em] ${
              isDark ? 'text-[#E3CFA9]' : 'text-[#7D6644]'
            }`}
          >
            Part {safeIndex + 1} of {screens.length}
          </span>
          <span
            className={`text-xs ${
              isDark ? 'text-white/55' : 'text-[#6E625B]'
            }`}
          >
            &middot; {currentScreen.label}
          </span>
        </div>

        <div className="flex items-center gap-1.5" aria-hidden="true">
          {screens.map((scr, idx) => (
            <span
              key={scr.id}
              className={`h-1.5 rounded-full transition-all ${
                idx === safeIndex
                  ? isDark
                    ? 'w-7 bg-[#E3CFA9]'
                    : 'w-7 bg-[#2C3B31]'
                  : idx < safeIndex
                    ? isDark
                      ? 'w-3 bg-[#E3CFA9]/55'
                      : 'w-3 bg-[#2C3B31]/45'
                    : isDark
                      ? 'w-2 bg-white/20'
                      : 'w-2 bg-[#2C2627]/15'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Focused active screen */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentScreen.id}
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.32 }}
          className="space-y-8"
        >
          {renderScreen(currentScreen)}
        </motion.div>
      </AnimatePresence>

      {/* Bottom Next >> / ← Back navigation bar */}
      <div className="mt-8 flex items-center justify-between gap-3">
        <button
          type="button"
          data-testid="story-chapters-back-btn"
          disabled={isFirst}
          onClick={() => goTo(safeIndex - 1)}
          className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border px-5 py-2 text-sm font-semibold transition-colors disabled:pointer-events-none disabled:opacity-35 ${
            isDark
              ? 'border-white/25 bg-white/10 text-[#FAF7F0] hover:bg-white/20'
              : 'border-[#D8C39E] bg-[#FAF7F0] text-[#2C2627] hover:bg-[#F3ECE0]'
          }`}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>← Back</span>
        </button>

        {!isLast ? (
          <button
            type="button"
            data-testid="story-chapters-next-btn"
            onClick={() => goTo(safeIndex + 1)}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-full px-6 py-2 text-sm font-semibold shadow-sm transition-colors ${
              isDark
                ? 'bg-[#E3CFA9] text-[#1D1B1A] hover:bg-[#EFE0C3]'
                : 'bg-[#2C3B31] text-[#FAF7F0] hover:bg-[#1F2C24]'
            }`}
          >
            <span>Next &gt;&gt;</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : onFinishStory ? (
          <button
            type="button"
            data-testid="story-chapters-finish-btn"
            onClick={onFinishStory}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-full px-6 py-2 text-sm font-semibold shadow-sm transition-colors ${
              isDark
                ? 'bg-[#E3CFA9] text-[#1D1B1A] hover:bg-[#EFE0C3]'
                : 'bg-[#2C3B31] text-[#FAF7F0] hover:bg-[#1F2C24]'
            }`}
          >
            <span>{finalStepLabel}</span>
          </button>
        ) : (
          <span
            className={`text-xs font-medium ${
              isDark ? 'text-white/60' : 'text-[#6E625B]'
            }`}
          >
            End of Story
          </span>
        )}
      </div>
    </div>
  );
}
