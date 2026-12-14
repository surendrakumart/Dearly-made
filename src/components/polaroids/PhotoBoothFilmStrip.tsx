import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { RotateCcw } from 'lucide-react';
import type { PolaroidPhotoItem } from '../../utils/chaptersMedia';
import { CroppedPhotoViewport } from './PolaroidFrameParts';

interface PhotoBoothFilmStripProps {
  photos: PolaroidPhotoItem[];
  stripCaption?: string;
  stripDate?: string;
  interactiveMode?: 'studio' | 'recipient';
  onSelectPhoto?: (photo: PolaroidPhotoItem, index: number) => void;
}

const FRAME_CODES = ['01A', '02A', '03A', '04A'];

/**
 * Tactile vintage photo-booth printer dispenser:
 * Animates a vertical 4-photo film strip sliding downward from an antique-brass
 * printer slot with authentic sprocket cutouts, amber date stamp, bottom caption,
 * and flanking tilted Polaroids on desktop (stacked cleanly on mobile).
 */
export function PhotoBoothFilmStrip({
  photos,
  stripCaption = 'Captured moments, kept forever',
  stripDate = '',
  interactiveMode = 'recipient',
  onSelectPhoto,
}: PhotoBoothFilmStripProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [printCycle, setPrintCycle] = useState(0);

  // Up to 4 frames on the main vertical strip
  const stripFrames: Array<{ photo: PolaroidPhotoItem | null; sourceIndex: number }> =
    Array.from({ length: 4 }, (_, idx) => {
      if (photos.length === 0) return { photo: null, sourceIndex: idx };
      const photo = photos[idx] ?? null;
      return { photo, sourceIndex: idx };
    });

  // Flanking tilted Polaroids on desktop (use photos 4..7 if >4, else pair highlights from 0..3)
  const extraPhotos = photos.slice(4);
  const leftSidePhoto =
    extraPhotos[0] ?? (photos.length >= 2 ? photos[0] : null);
  const rightSidePhoto =
    extraPhotos[1] ?? (photos.length >= 3 ? photos[1] : photos[0] ?? null);
  const leftSideIndex = extraPhotos[0] ? 4 : 0;
  const rightSideIndex = extraPhotos[1] ? 5 : photos.length >= 3 ? 1 : 0;

  const displayDate =
    stripDate.trim() ||
    photos.find((p) => p.date.trim())?.date.trim() ||
    '35MM · DEARLY MADE';

  const renderSidePolaroid = (
    photo: PolaroidPhotoItem,
    sourceIndex: number,
    side: 'left' | 'right'
  ) => {
    const tilt = side === 'left' ? -6 : 5.5;
    const delay = side === 'left' ? 0.55 : 0.72;
    return (
      <motion.button
        key={`${side}-${photo.id}-${printCycle}`}
        type="button"
        data-testid={`film-strip-flank-${side}`}
        onClick={() => onSelectPhoto?.(photo, sourceIndex)}
        initial={
          prefersReducedMotion
            ? { opacity: 1, rotate: tilt }
            : { opacity: 0, scale: 0.86, y: 20, rotate: tilt * 1.4 }
        }
        animate={{ opacity: 1, scale: 1, y: 0, rotate: tilt }}
        whileHover={
          prefersReducedMotion ? undefined : { scale: 1.04, rotate: 0, y: -4 }
        }
        transition={{
          duration: prefersReducedMotion ? 0 : 0.55,
          delay: prefersReducedMotion ? 0 : delay,
          ease: [0.16, 1, 0.3, 1],
        }}
        className="w-full max-w-[196px] rounded-sm border border-[#E2D6C0] bg-[#FFFDF8] p-2 pb-4 text-center shadow-[0_14px_30px_-14px_rgba(25,39,30,0.34)] focus-visible:outline-2 focus-visible:outline-teal"
      >
        <CroppedPhotoViewport
          src={photo.imageUrl}
          alt={photo.caption || `Memory ${sourceIndex + 1}`}
          crop={photo.crop}
          aspectClassName="aspect-square"
        />
        {(photo.caption.trim() || photo.date.trim()) && (
          <div className="mt-2 px-1">
            {photo.caption.trim() && (
              <p className="line-clamp-2 font-hand text-base leading-tight text-[#2C2621]">
                {photo.caption}
              </p>
            )}
            {photo.date.trim() && (
              <p className="mt-0.5 text-[10px] font-medium tracking-wide text-[#756A5C]">
                {photo.date}
              </p>
            )}
          </div>
        )}
      </motion.button>
    );
  };

  return (
    <div
      data-testid="photo-booth-film-strip"
      className="flex w-full flex-col items-center py-2"
    >
      {/* Vintage Photo-Booth Printer Slot Header */}
      <div className="relative z-20 w-full max-w-[304px] rounded-2xl border border-[#49433D] bg-gradient-to-b from-[#332F2B] via-[#262320] to-[#1D1B19] px-4 pb-3.5 pt-3 shadow-[0_14px_26px_-14px_rgba(0,0,0,0.55)]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full bg-[#E5A956] shadow-[0_0_8px_rgba(229,169,86,0.8)]"
            />
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#E6D6BC]">
              Photo Booth &middot; 4-Pose
            </span>
          </div>
          <button
            type="button"
            data-testid="replay-film-strip-btn"
            onClick={() => setPrintCycle((c) => c + 1)}
            aria-label="Replay film strip dispenser"
            className="inline-flex items-center gap-1 rounded-full border border-[#60564D] bg-[#2C2824] px-2.5 py-0.5 text-[10px] font-semibold text-[#EADBC2] transition-colors hover:border-[#D8C39E] hover:text-white"
          >
            <RotateCcw className="h-2.5 w-2.5" aria-hidden="true" />
            <span>Reprint</span>
          </button>
        </div>

        {/* Recessed Dispenser Slot Mouth */}
        <div
          aria-hidden="true"
          className="mt-2.5 h-3 w-full rounded-full border border-[#5B5249]/80 bg-[#0D0C0B] shadow-[inset_0_3px_6px_rgba(0,0,0,0.9)]"
        />
      </div>

      {/* Main 3-Column Stage on Desktop (Left Polaroid | Dispensed Film Strip | Right Polaroid) */}
      <div className="relative -mt-2 grid w-full max-w-4xl grid-cols-1 items-start justify-items-center gap-7 md:grid-cols-[1fr_auto_1fr] md:gap-6">
        {/* Left Flanking Tilted Polaroid (desktop left, stacks cleanly below on mobile) */}
        <div className="order-2 hidden md:order-1 md:flex md:items-center md:justify-end md:pt-20">
          {leftSidePhoto && renderSidePolaroid(leftSidePhoto, leftSideIndex, 'left')}
        </div>

        {/* Center Dispensed Vertical 4-Photo Darkroom Film Strip */}
        <div className="order-1 w-full max-w-[264px] overflow-hidden pt-1 md:order-2">
          <motion.div
            key={`strip-${printCycle}`}
            data-testid="dispensed-film-strip-card"
            initial={
              prefersReducedMotion
                ? { y: '0%', opacity: 1 }
                : { y: '-74%', opacity: 0.35 }
            }
            animate={{ y: '0%', opacity: 1 }}
            transition={{
              duration: prefersReducedMotion ? 0 : 1.15,
              ease: [0.22, 0.88, 0.3, 1],
            }}
            className="relative mx-auto w-full rounded-b-lg border-x border-b border-[#3A3530] bg-[#1E1C1A] px-2 pb-4 pt-3 shadow-[0_22px_40px_-16px_rgba(18,16,14,0.55)]"
          >
            {/* Sprocket Hole Rails + 4 Stacked Photo Frames */}
            <div className="flex items-stretch gap-2">
              {/* Left Sprocket Rail */}
              <div
                aria-hidden="true"
                className="flex w-3 shrink-0 flex-col justify-between py-2"
              >
                {Array.from({ length: 14 }).map((_, i) => (
                  <span
                    key={`l-${i}`}
                    className="mx-auto block h-2.5 w-2 rounded-[2px] bg-[#FAF4E8]/85 shadow-[inset_0_1px_1px_rgba(0,0,0,0.35)]"
                  />
                ))}
              </div>

              {/* 4 Vertical Film Frames */}
              <div className="flex flex-1 flex-col gap-2.5">
                {stripFrames.map(({ photo, sourceIndex }, frameIdx) => (
                  <div key={`frame-${frameIdx}`} className="relative">
                    {photo ? (
                      <button
                        type="button"
                        data-testid={`film-strip-frame-${frameIdx}`}
                        onClick={() => onSelectPhoto?.(photo, sourceIndex)}
                        className="group relative block w-full overflow-hidden rounded-[3px] border border-[#3E3934] bg-[#121110] focus-visible:outline-2 focus-visible:outline-[#E5A956]"
                      >
                        <CroppedPhotoViewport
                          src={photo.imageUrl}
                          alt={photo.caption || `Film frame ${frameIdx + 1}`}
                          crop={photo.crop}
                          aspectClassName="aspect-[4/3]"
                        />
                        <span className="pointer-events-none absolute bottom-1 right-1.5 rounded bg-black/55 px-1 py-0.5 font-mono text-[9px] tracking-wider text-[#F0BE73]">
                          {FRAME_CODES[frameIdx]}
                        </span>
                      </button>
                    ) : (
                      <div
                        data-testid={`film-strip-empty-${frameIdx}`}
                        className="flex aspect-[4/3] w-full flex-col items-center justify-center rounded-[3px] border border-dashed border-[#4B453F] bg-[#262320] text-center"
                      >
                        <span className="font-mono text-[10px] tracking-widest text-[#9C9082]">
                          FRAME {FRAME_CODES[frameIdx]}
                        </span>
                        {interactiveMode === 'studio' && (
                          <span className="mt-0.5 text-[10px] text-[#7D7368]">
                            Add photo
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Right Sprocket Rail */}
              <div
                aria-hidden="true"
                className="flex w-3 shrink-0 flex-col justify-between py-2"
              >
                {Array.from({ length: 14 }).map((_, i) => (
                  <span
                    key={`r-${i}`}
                    className="mx-auto block h-2.5 w-2 rounded-[2px] bg-[#FAF4E8]/85 shadow-[inset_0_1px_1px_rgba(0,0,0,0.35)]"
                  />
                ))}
              </div>
            </div>

            {/* Film Strip Footer: Amber Date Stamp + Optional Caption */}
            <div className="mt-3.5 border-t border-[#34302C] px-3 pt-2.5 text-center">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#E5A956]">
                {displayDate}
              </p>
              {stripCaption.trim() && (
                <p className="mt-1 font-hand text-lg leading-snug text-[#F7EFE1]">
                  {stripCaption}
                </p>
              )}
            </div>
          </motion.div>
        </div>

        {/* Right Flanking Tilted Polaroid (desktop right) */}
        <div className="order-3 hidden md:flex md:items-center md:justify-start md:pt-36">
          {rightSidePhoto &&
            renderSidePolaroid(rightSidePhoto, rightSideIndex, 'right')}
        </div>

        {/* Mobile Stacked Side Polaroids (when >4 photos uploaded so none are hidden on mobile) */}
        {extraPhotos.length > 0 && (
          <div className="order-4 flex flex-wrap items-center justify-center gap-4 pt-2 md:hidden">
            {extraPhotos.map((photo, idx) =>
              renderSidePolaroid(
                photo,
                idx + 4,
                idx % 2 === 0 ? 'left' : 'right'
              )
            )}
          </div>
        )}
      </div>
    </div>
  );
}
