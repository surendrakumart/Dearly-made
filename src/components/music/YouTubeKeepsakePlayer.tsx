import { useEffect, useId, useRef, useState } from 'react';
import { PlayCircle } from 'lucide-react';
import {
  DEFAULT_YOUTUBE_LABEL,
  type YouTubeEmbedData,
} from '../../utils/chaptersMedia';
import { audioCoordinator } from '../../utils/audioCoordinator';
import {
  loadYouTubeIframeApi,
  type YTPlayerInstance,
} from '../../utils/youtubeIframeApi';

interface YouTubeKeepsakePlayerProps {
  track: YouTubeEmbedData;
  testId?: string;
}

/**
 * Stylized heirloom stationery YouTube player card backed by the YouTube IFrame
 * Player API (`YT.Player`, `enablejsapi=1`) and strictly synchronized with the
 * global `audioCoordinator` single-audio lock.
 */
export function YouTubeKeepsakePlayer({
  track,
  testId = 'youtube-keepsake-player',
}: YouTubeKeepsakePlayerProps) {
  const uid = useId();
  const playerId = `yt-${track.videoId}-${uid}`;
  const hostRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const [fallbackMode, setFallbackMode] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const unregister = audioCoordinator.registerYouTube(playerId, {
      pause: () => {
        try {
          playerRef.current?.pauseVideo?.();
        } catch {
          // Ignore disposed iframe errors
        }
      },
    });

    const mountPlayer = async () => {
      const YT = await loadYouTubeIframeApi();
      if (cancelled) return;

      if (!YT || !hostRef.current) {
        setFallbackMode(true);
        return;
      }

      setFallbackMode(false);
      // Clear any prior mount target and create a fresh inner div for YT.Player
      hostRef.current.innerHTML = '';
      const targetEl = document.createElement('div');
      targetEl.style.width = '100%';
      targetEl.style.height = '100%';
      hostRef.current.appendChild(targetEl);

      try {
        playerRef.current = new YT.Player(targetEl, {
          videoId: track.videoId,
          width: '100%',
          height: '100%',
          playerVars: {
            enablejsapi: 1,
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
            origin:
              typeof window !== 'undefined' ? window.location.origin : undefined,
          } as Record<string, string | number>,
          events: {
            onStateChange: (event) => {
              // 1 = YT.PlayerState.PLAYING
              if (event.data === 1) {
                audioCoordinator.notifyYouTubePlaying(playerId);
              } else if (event.data === 2 || event.data === 0) {
                audioCoordinator.notifyYouTubePaused(playerId);
              }
            },
          },
        });
      } catch {
        setFallbackMode(true);
      }
    };

    void mountPlayer();

    return () => {
      cancelled = true;
      unregister();
      try {
        playerRef.current?.destroy?.();
      } catch {
        // Ignore teardown errors
      }
      playerRef.current = null;
    };
  }, [playerId, track.videoId]);

  const displayLabel = track.label.trim() || DEFAULT_YOUTUBE_LABEL;

  return (
    <div
      data-testid={testId}
      data-youtube-video-id={track.videoId}
      className="overflow-hidden rounded-2xl border border-[#D8C39E] bg-[#FAF7F0] p-3.5 shadow-[0_12px_26px_-18px_rgba(35,51,41,0.28)] sm:p-4"
    >
      {/* Stationery Header */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#D8C39E] bg-[#FFFDF8] text-[#8E2A3C]">
            <PlayCircle className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#5C6F61]">
              Dedicated YouTube Track
            </p>
            <p className="truncate font-serif text-base font-semibold text-[#233329] sm:text-lg">
              {displayLabel}
            </p>
          </div>
        </div>
      </div>

      {/* 16:9 Framed Video / Song Embed */}
      <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-[#D8C39E]/80 bg-[#1B1D1B]">
        {fallbackMode ? (
          <iframe
            title={displayLabel}
            src={`https://www.youtube.com/embed/${encodeURIComponent(
              track.videoId
            )}?enablejsapi=1&rel=0&modestbranding=1`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="h-full w-full border-0"
          />
        ) : (
          <div ref={hostRef} className="h-full w-full" />
        )}
      </div>
    </div>
  );
}
