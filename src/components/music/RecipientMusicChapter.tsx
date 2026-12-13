import { motion, useReducedMotion } from 'framer-motion';
import { Disc3 } from 'lucide-react';
import type { GiftMood } from '../../utils/giftProject';
import type { MusicChapterData } from '../../utils/chaptersMedia';
import {
  VintageCassettePlayer,
  type ExternalCassettePlayback,
} from './VintageCassettePlayer';
import { SpotifyVinylSleeveCard } from './SpotifyVinylSleeveCard';

interface RecipientMusicChapterProps {
  data: MusicChapterData;
  mood: GiftMood;
  chapterIndex: number;
  externalPlayback?: ExternalCassettePlayback;
}

export function RecipientMusicChapter({
  data,
  mood,
  chapterIndex,
  externalPlayback,
}: RecipientMusicChapterProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const showPlayer = Boolean(data.voiceNote || data.ambientEnabled);

  return (
    <motion.section
      data-testid="recipient-music-chapter"
      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="card-paper relative overflow-hidden rounded-[2rem] border border-hairline px-4 py-7 sm:px-8 sm:py-9"
    >
      <div className="mb-6">
        <p className="font-hand text-xl text-rose-deep">
          Chapter 0{chapterIndex + 1} &middot; Music &amp; Voice
        </p>
        <p className="text-xs text-ink-subtle">
          Press play to listen along as you flip through the gift
        </p>
      </div>

      {/* Vintage Cassette Player for personal voice/audio note & optional chime */}
      {showPlayer && (
        <div className="flex justify-center">
          <VintageCassettePlayer
            voiceNote={data.voiceNote}
            mood={mood}
            ambientEnabled={data.ambientEnabled}
            externalPlayback={externalPlayback}
          />
        </div>
      )}

      {/* Playable Spotify "Soundtrack of Us" Vinyl Sleeves */}
      {data.tracks.length > 0 && (
        <div className={showPlayer ? 'mt-7' : ''}>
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
      )}

      {!showPlayer && data.tracks.length === 0 && (
        <p className="py-6 text-center text-sm text-ink-muted">
          Add a voice note or Spotify song in the studio to fill this soundtrack.
        </p>
      )}
    </motion.section>
  );
}
