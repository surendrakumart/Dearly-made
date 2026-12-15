import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  normalizeScratchCardData,
  type ScratchCardChapterData,
} from '../../utils/scratchMath';
import { FoilScratchCard } from './FoilScratchCard';

interface RecipientScratchCardChapterProps {
  data: ScratchCardChapterData;
  chapterIndex: number;
  compact?: boolean;
}

export function RecipientScratchCardChapter({
  data,
  chapterIndex,
  compact = false,
}: RecipientScratchCardChapterProps) {
  const normalized = normalizeScratchCardData(data);
  const [resetSeed, setResetSeed] = useState(0);
  const [revealed, setRevealed] = useState(false);

  return (
    <section
      data-testid="recipient-scratch-card-chapter"
      aria-label={`Foil scratch card chapter ${chapterIndex + 1}`}
      className={`mx-auto w-full max-w-xl rounded-3xl border border-[#D8C39E] bg-[#FAF7F0] shadow-[0_22px_50px_rgba(25,39,30,0.12)] ${
        compact ? 'px-3.5 py-4 sm:px-6 sm:py-5' : 'px-5 py-7 sm:px-8 sm:py-9'
      }`}
    >
      <div className={`${compact ? 'mb-3' : 'mb-5'} text-center`}>
        <p className={`font-hand font-medium text-[#7A5D3B] ${compact ? 'text-xl' : 'text-2xl'}`}>
          Gold foil keepsake
        </p>
        <h2
          className={`mt-0.5 font-serif font-semibold text-[#233329] ${
            compact ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'
          }`}
        >
          Scratch to Unveil Your Note
        </h2>
      </div>

      <FoilScratchCard
        secretMessage={normalized.secretMessage}
        coverPrompt={normalized.coverPrompt}
        resetSeed={resetSeed}
        onRevealedChange={setRevealed}
      />

      {revealed && (
        <div className="mt-4 flex justify-center">
          <button
            type="button"
            data-testid="recipient-scratch-reset-btn"
            onClick={() => {
              setRevealed(false);
              setResetSeed((s) => s + 1);
            }}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#D8C39E] bg-[#FFFDF8] px-4 py-1.5 text-xs font-semibold text-[#233329] transition-colors hover:border-[#233329]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Scratch again</span>
          </button>
        </div>
      )}
    </section>
  );
}
