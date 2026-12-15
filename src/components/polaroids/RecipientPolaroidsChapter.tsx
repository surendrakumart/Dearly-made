import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';
import {
  getClotheslineSwaySpec,
  getGalleryFrameVariant,
  normalizePolaroidLayoutStyle,
  type PolaroidPhotoItem,
  type PolaroidsChapterData,
  type PolaroidWashiTone,
} from '../../utils/chaptersMedia';
import { KeepsakeGoldLocket } from './KeepsakeGoldLocket';
import {
  ClotheslineStrandSegment,
  CroppedPhotoViewport,
  GalleryWallFrame,
  PhotoStyledFrameSurface,
  WoodenClothespin,
  isDarkPhotoFrame,
} from './PolaroidFrameParts';
import { PhotoBoothFilmStrip } from './PhotoBoothFilmStrip';
import { CutoutScrapbookTitle } from '../stationery/CutoutScrapbookTitle';

interface RecipientPolaroidsChapterProps {
  data: PolaroidsChapterData;
  chapterIndex: number;
  compact?: boolean;
}

const WASHI_CLASS: Record<PolaroidWashiTone, string> = {
  rose: 'washi-rose',
  sage: 'washi-sage',
  gold: 'washi-gold',
  teal: 'washi-teal',
};

export function RecipientPolaroidsChapter({
  data,
  chapterIndex,
  compact = false,
}: RecipientPolaroidsChapterProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const layoutStyle = normalizePolaroidLayoutStyle(data.layoutStyle);
  const [enlargedState, setEnlargedState] = useState<{
    photo: PolaroidPhotoItem;
    index: number;
  } | null>(null);

  useEffect(() => {
    if (!enlargedState) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setEnlargedState(null);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [enlargedState]);

  const renderCaptionBlock = (photo: PolaroidPhotoItem, large = false) => {
    if (!photo.caption.trim() && !photo.date.trim()) return null;
    const dark = isDarkPhotoFrame(photo.frameStyle);
    return (
      <div className={large ? 'mt-4' : 'mt-3'}>
        {photo.caption.trim() && (
          <p
            className={`font-hand font-medium leading-snug ${
              large ? 'text-2xl' : 'text-xl'
            } ${dark ? 'text-[#F7F1E5]' : 'text-ink'}`}
          >
            {photo.caption}
          </p>
        )}
        {photo.date.trim() && (
          <p
            className={`mt-0.5 font-medium tracking-wide ${
              large ? 'text-xs' : 'text-[11px]'
            } ${dark ? 'text-[#D6C5AE]' : 'text-ink-subtle'}`}
          >
            {photo.date}
          </p>
        )}
      </div>
    );
  };

  return (
    <section
      data-testid="recipient-polaroids-chapter"
      data-layout-style={layoutStyle}
      className={`card-paper relative overflow-hidden rounded-[2rem] border border-hairline ${
        compact ? 'px-3 py-3.5 sm:px-5 sm:py-4' : 'px-4 py-7 sm:px-8 sm:py-9'
      }`}
    >
      <div className={`${compact ? 'mb-2.5' : 'mb-6'} flex flex-wrap items-baseline justify-between gap-2`}>
        <div>
          <p className={`font-hand text-rose-deep ${compact ? 'text-lg' : 'text-xl'}`}>
            Chapter 0{chapterIndex + 1} &middot; Memory Polaroids
          </p>
          <p className="text-xs text-ink-subtle">
            {data.photos.length > 0
              ? 'Tap any snapshot to view it up close'
              : 'No snapshots pinned yet'}
          </p>
        </div>
      </div>

      {/* Compact single-screen Polaroid grid when inside paged 74dvh frame */}
      {compact && data.photos.length > 0 ? (
        <div
          data-testid="recipient-polaroids-compact-grid"
          className={`grid items-start justify-items-center gap-2.5 ${
            data.photos.length === 1
              ? 'mx-auto max-w-[220px] grid-cols-1'
              : data.photos.length <= 4
                ? 'grid-cols-2'
                : 'grid-cols-3'
          }`}
        >
          {data.photos.map((photo, idx) => (
            <button
              key={photo.id}
              type="button"
              data-testid={`recipient-polaroid-${idx}`}
              onClick={() => setEnlargedState({ photo, index: idx })}
              aria-label={`Enlarge photo: ${photo.caption.trim() || `Memory ${idx + 1}`}`}
              style={{ transform: `rotate(${idx % 2 === 0 ? -1.4 : 1.4}deg)` }}
              className="relative w-full max-w-[165px] text-center shadow-[0_8px_18px_-10px_rgba(44,38,39,0.28)] transition-transform hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-teal"
            >
              <PhotoStyledFrameSurface
                frameStyle={photo.frameStyle}
                index={idx}
                imageSlot={
                  <CroppedPhotoViewport
                    src={photo.imageUrl}
                    alt={photo.caption || `Memory ${idx + 1}`}
                    crop={photo.crop}
                    aspectClassName={data.photos.length > 4 ? 'aspect-[4/3]' : 'aspect-square'}
                    testId={`recipient-photo-viewport-${idx}`}
                  />
                }
                captionSlot={
                  photo.caption.trim() ? (
                    <p className="mt-1 truncate font-hand text-xs font-medium text-ink">
                      {photo.caption}
                    </p>
                  ) : null
                }
              />
            </button>
          ))}
        </div>
      ) : (
        <>

      {/* Photo Layouts */}
      {data.photos.length > 0 && layoutStyle === 'scattered_wall' && (
        <div data-testid="recipient-polaroids-scattered-wall" className="py-2">
          {data.cutoutHeadlineEnabled && (data.scrapbookHeadline || '').trim() && (
            <div className="mb-6">
              <CutoutScrapbookTitle title={data.scrapbookHeadline || ''} size="md" />
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center px-2 py-3">
            {data.photos.map((photo, idx) => {
              const scatterAngles = [-7.5, 6.2, -4.8, 8.1, -6.4, 5.1, -8.2, 4.4];
              const scatterOffsets = [0, 16, -8, 20, -6, 12, -10, 8];
              const angle = scatterAngles[idx % scatterAngles.length];
              const yOffset = scatterOffsets[idx % scatterOffsets.length];

              return (
                <motion.button
                  key={photo.id}
                  type="button"
                  data-testid={`recipient-polaroid-${idx}`}
                  onClick={() => setEnlargedState({ photo, index: idx })}
                  aria-label={`Enlarge photo: ${photo.caption.trim() || `Memory ${idx + 1}`}`}
                  style={{ marginTop: yOffset }}
                  initial={
                    prefersReducedMotion
                      ? { opacity: 1 }
                      : { opacity: 0, y: 18, rotate: angle * 1.2 }
                  }
                  whileInView={{ opacity: 1, y: 0, rotate: angle }}
                  viewport={{ once: true, amount: 0.15 }}
                  whileHover={
                    prefersReducedMotion
                      ? undefined
                      : { scale: 1.05, rotate: 0, zIndex: 30 }
                  }
                  transition={{
                    duration: prefersReducedMotion ? 0 : 0.42,
                    delay: prefersReducedMotion ? 0 : Math.min(idx * 0.07, 0.35),
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="relative -mx-2 my-2 w-full max-w-[242px] text-center shadow-[0_14px_28px_-14px_rgba(44,38,39,0.34)] hover:z-30 focus-visible:outline-2 focus-visible:outline-teal sm:-mx-4"
                >
                  <PhotoStyledFrameSurface
                    frameStyle={photo.frameStyle}
                    index={idx}
                    topDecoration={
                      <span
                        aria-hidden="true"
                        className={`washi-strip pointer-events-none absolute -top-2.5 left-1/2 z-30 h-5 w-16 -translate-x-1/2 ${
                          idx % 2 === 0 ? '-rotate-6' : 'rotate-6'
                        } ${WASHI_CLASS[photo.washiTone]}`}
                      />
                    }
                    imageSlot={
                      <CroppedPhotoViewport
                        src={photo.imageUrl}
                        alt={photo.caption || `Memory ${idx + 1}`}
                        crop={photo.crop}
                        testId={`recipient-photo-viewport-${idx}`}
                      />
                    }
                    captionSlot={renderCaptionBlock(photo)}
                  />
                </motion.button>
              );
            })}
          </div>
        </div>
      )}

      {data.photos.length > 0 && layoutStyle === 'photo_booth_strip' && (
        <div data-testid="recipient-polaroids-film-strip" className="py-2">
          <PhotoBoothFilmStrip
            photos={data.photos}
            stripCaption={data.stripCaption}
            stripDate={data.stripDate}
            interactiveMode="recipient"
            onSelectPhoto={(photo, idx) => setEnlargedState({ photo, index: idx })}
          />
        </div>
      )}

      {data.photos.length > 0 && layoutStyle === 'clothesline' && (
        <div
          data-testid="recipient-polaroids-clothesline"
          className="flex flex-wrap items-start justify-center gap-x-7 gap-y-10 overflow-x-clip px-1 py-3"
        >
          {data.photos.map((photo, idx) => {
            const sway = getClotheslineSwaySpec(idx);
            return (
              <div
                key={photo.id}
                className="relative flex w-full max-w-[228px] flex-col items-center pt-5"
              >
                <ClotheslineStrandSegment index={idx} />

                <motion.button
                  type="button"
                  data-testid={`recipient-polaroid-${idx}`}
                  onClick={() => setEnlargedState({ photo, index: idx })}
                  aria-label={`Enlarge photo: ${photo.caption.trim() || `Memory ${idx + 1}`}`}
                  style={{
                    transformOrigin: 'top center',
                    marginTop: sway.dropPx,
                  }}
                  initial={
                    prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 14 }
                  }
                  animate={
                    prefersReducedMotion
                      ? { opacity: 1 }
                      : {
                          opacity: 1,
                          y: 0,
                          rotate: [sway.swayFromDeg, sway.swayToDeg],
                        }
                  }
                  whileHover={
                    prefersReducedMotion
                      ? undefined
                      : { scale: 1.03, rotate: idx % 2 === 0 ? 3 : -3 }
                  }
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.99 }}
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : {
                          opacity: { duration: 0.35, delay: Math.min(idx * 0.08, 0.35) },
                          y: { duration: 0.35, delay: Math.min(idx * 0.08, 0.35) },
                          rotate: {
                            duration: sway.durationSec,
                            repeat: Infinity,
                            repeatType: 'reverse',
                            ease: 'easeInOut',
                          },
                        }
                  }
                  className="relative z-20 w-full text-center focus-visible:outline-2 focus-visible:outline-teal"
                >
                  <PhotoStyledFrameSurface
                    frameStyle={photo.frameStyle}
                    index={idx}
                    topDecoration={
                      <span className="pointer-events-none absolute -top-5 left-1/2 z-30 -translate-x-1/2">
                        <WoodenClothespin />
                      </span>
                    }
                    imageSlot={
                      <CroppedPhotoViewport
                        src={photo.imageUrl}
                        alt={photo.caption || `Memory ${idx + 1}`}
                        crop={photo.crop}
                        testId={`recipient-photo-viewport-${idx}`}
                      />
                    }
                    captionSlot={renderCaptionBlock(photo)}
                  />
                </motion.button>
              </div>
            );
          })}
        </div>
      )}

      {data.photos.length > 0 && layoutStyle === 'gallery_wall' && (
        <div
          data-testid="recipient-polaroids-gallery-wall"
          className="rounded-3xl border border-[#E4D8C3] bg-[#F5F0E8] px-4 py-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] sm:px-6 sm:py-8"
        >
          <div className="grid grid-cols-1 items-start justify-items-center gap-7 sm:grid-cols-2">
            {data.photos.map((photo, idx) => {
              const variant = getGalleryFrameVariant(idx);
              const salonStagger = idx % 2 === 1 ? 'sm:mt-6' : 'sm:mt-0';
              return (
                <motion.button
                  key={photo.id}
                  type="button"
                  data-testid={`recipient-polaroid-${idx}`}
                  onClick={() => setEnlargedState({ photo, index: idx })}
                  aria-label={`Enlarge framed photo: ${photo.caption.trim() || `Memory ${idx + 1}`}`}
                  initial={
                    prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 14 }
                  }
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  whileHover={prefersReducedMotion ? undefined : { y: -3, scale: 1.015 }}
                  transition={{
                    duration: prefersReducedMotion ? 0 : 0.4,
                    delay: prefersReducedMotion ? 0 : Math.min(idx * 0.08, 0.36),
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className={`flex w-full max-w-[248px] flex-col items-center text-center focus-visible:outline-2 focus-visible:outline-teal ${salonStagger}`}
                >
                  <GalleryWallFrame
                    variant={variant}
                    frameStyle={photo.frameStyle}
                    index={idx}
                  >
                    <CroppedPhotoViewport
                      src={photo.imageUrl}
                      alt={photo.caption || `Memory ${idx + 1}`}
                      crop={photo.crop}
                      aspectClassName="h-full"
                      testId={`recipient-photo-viewport-${idx}`}
                    />
                  </GalleryWallFrame>

                  {(photo.caption.trim() || photo.date.trim()) && (
                    <span className="mt-2.5 block w-full max-w-[216px] rounded-md border border-[#D7C5A3] bg-[#FFFDF7] px-3 py-1.5 shadow-[0_4px_10px_-6px_rgba(44,38,39,0.22)]">
                      {photo.caption.trim() && (
                        <span className="block font-hand text-lg font-medium leading-tight text-ink">
                          {photo.caption}
                        </span>
                      )}
                      {photo.date.trim() && (
                        <span className="mt-0.5 block text-[10px] font-medium tracking-wide text-ink-subtle">
                          {photo.date}
                        </span>
                      )}
                    </span>
                  )}
                </motion.button>
              );
            })}
          </div>
        </div>
      )}

      {data.photos.length > 0 && layoutStyle === 'scrapbook' && (
        <div
          data-testid="recipient-polaroids-scrapbook"
          className="flex flex-wrap items-start justify-center gap-6"
        >
          {data.photos.map((photo, idx) => (
            <motion.button
              key={photo.id}
              type="button"
              data-testid={`recipient-polaroid-${idx}`}
              onClick={() => setEnlargedState({ photo, index: idx })}
              aria-label={`Enlarge photo: ${photo.caption.trim() || `Memory ${idx + 1}`}`}
              initial={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { opacity: 0, y: 18, rotate: photo.tiltDeg * 1.25 }
              }
              whileInView={{ opacity: 1, y: 0, rotate: photo.tiltDeg }}
              viewport={{ once: true, amount: 0.15 }}
              whileHover={prefersReducedMotion ? undefined : { scale: 1.03, rotate: 0 }}
              transition={{
                duration: prefersReducedMotion ? 0 : 0.42,
                delay: prefersReducedMotion ? 0 : Math.min(idx * 0.08, 0.4),
                ease: [0.16, 1, 0.3, 1],
              }}
              className="relative w-full max-w-[260px] text-center focus-visible:outline-2 focus-visible:outline-teal"
            >
              <PhotoStyledFrameSurface
                frameStyle={photo.frameStyle}
                index={idx}
                topDecoration={
                  <span
                    aria-hidden="true"
                    className={`washi-strip pointer-events-none absolute -top-2.5 left-1/2 z-30 h-5 w-16 -translate-x-1/2 -rotate-2 ${
                      WASHI_CLASS[photo.washiTone]
                    }`}
                  />
                }
                imageSlot={
                  <CroppedPhotoViewport
                    src={photo.imageUrl}
                    alt={photo.caption || `Memory ${idx + 1}`}
                    crop={photo.crop}
                    testId={`recipient-photo-viewport-${idx}`}
                  />
                }
                captionSlot={renderCaptionBlock(photo)}
              />
            </motion.button>
          ))}
        </div>
      )}
        </>
      )}

      {/* Interactive Keepsake Gold Locket */}
      {data.locket.enabled && (
        <div
          className={`border-t border-hairline/75 text-center ${
            compact ? 'mt-3 pt-3' : 'mt-8 pt-7'
          }`}
        >
          <p className={`font-hand text-gold-deep ${compact ? 'text-lg' : 'text-2xl'}`}>
            A Keepsake Locket for You
          </p>
          <KeepsakeGoldLocket locket={data.locket} />
        </div>
      )}

      {/* Tap-to-Enlarge Lightbox Modal */}
      <AnimatePresence>
        {enlargedState && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Enlarged Polaroid photo"
            data-testid="polaroid-lightbox"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
            onClick={() => setEnlargedState(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-ink/75 p-4"
          >
            <motion.div
              initial={prefersReducedMotion ? { scale: 1 } : { scale: 0.94, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { scale: 0.94, opacity: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md text-center"
            >
              <button
                type="button"
                onClick={() => setEnlargedState(null)}
                aria-label="Close enlarged photo"
                className="absolute -right-3 -top-3 z-40 inline-flex h-10 w-10 items-center justify-center rounded-full border border-hairline bg-ivory text-ink shadow-md hover:bg-parchment"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>

              <PhotoStyledFrameSurface
                frameStyle={enlargedState.photo.frameStyle}
                index={enlargedState.index}
                imageSlot={
                  <CroppedPhotoViewport
                    src={enlargedState.photo.imageUrl}
                    alt={enlargedState.photo.caption || 'Enlarged Polaroid photo'}
                    crop={enlargedState.photo.crop}
                    aspectClassName="aspect-square max-h-[62vh]"
                    testId="lightbox-photo-viewport"
                  />
                }
                captionSlot={renderCaptionBlock(enlargedState.photo, true)}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
