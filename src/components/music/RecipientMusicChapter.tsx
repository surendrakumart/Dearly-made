import { motion, useReducedMotion } from 'framer-motion';
import { Disc3 } from 'lucide-react';
import type { GiftMood } from '../../utils/giftProject';
import {
  resolveAmbientTrack,
  type MusicChapterData,
} from '../../utils/chaptersMedia';
import { getAmbientBgmOption } from '../../utils/ambientChime';
import { SpotifyVinylSleeveCard } from './SpotifyVinylSleeveCard';

interface RecipientMusicChapterProps {
  data: MusicChapterData;
  mood: GiftMood;
  chapterIndex: number;
}

export function RecipientMusicChapter({
  data,
  chapterIndex,
}: RecipientMusicChapterProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const ambientTrack = resolveAmbientTrack(data);
  const ambientLabel = getAmbientBgmOption(ambientTrack).label;

  return (
    <motion.section
      data-testid="recipient-music-chapter"
      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{
        duration: prefersReducedMotion ? 0 : 0.45,
        ease: [0.16, 1, 0.3, 1],
      }}
      className="card-paper relative overflow-hidden rounded-[2rem] border border-hairline px-4 py-7 sm:px-8 sm:py-9"
    >
      <div className="mb-5">
        <p className="font-hand text-xl text-rose-deep">
          Chapter 0{chapterIndex + 1} &middot; Soundtrack
        </p>
        <p className="text-xs text-ink-subtle">
          {data.tracks.length > 0
            ? 'Press play on any song below to listen as you explore'
            : ambientTrack !== 'none'
              ? `${ambientLabel} is playing softly in the background`
              : 'Curated songs for this keepsake'}
        </p>
      </div>

      {/* Playable Spotify "Our Top Songs" Vinyl Sleeves ONLY (no visible BGM / Personal Tape card) */}
      {data.tracks.length > 0 ? (
        <div>
          <div className="mb-3 flex items-center gap-2">
            <Disc3 className="h-4 w-4 text-teal" aria-hidden="true" />
            <h3 className="font-serif text-xl font-semibold text-ink">
              Our Top Songs
            </h3>
          </div>

          <div className="space-y-3" data-testid="recipient-spotify-stack">
            {data.tracks.map((track, idx) => (
              <SpotifyVinylSleeveCard
                key={track.id}
                track={track}
                index={idx}
                testId={`recipient-spotify-sleeve-${idx}`}
              />
            ))}
          </div>
        </div>
      ) : (
        <p className="py-5 text-center text-sm text-ink-muted">
          {ambientTrack !== 'none'
            ? `Enjoying ${ambientLabel} softly in the background.`
            : 'Add Spotify songs in the studio to fill this soundtrack.'}
        </p>
      )}
    </motion.section>
  );
}
