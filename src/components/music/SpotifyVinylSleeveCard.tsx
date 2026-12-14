import { useEffect, useId, useRef, useState } from 'react';
import {
  buildSpotifyEmbedUrl,
  type SpotifyTrackItem,
} from '../../utils/chaptersMedia';
import { audioCoordinator } from '../../utils/audioCoordinator';
import {
  loadSpotifyIframeApi,
  type SpotifyEmbedController,
} from '../../utils/spotifyIframeApi';

interface SpotifyVinylSleeveCardProps {
  track: SpotifyTrackItem;
  index: number;
  testId?: string;
}

export function SpotifyVinylSleeveCard({
  track,
  index,
  testId,
}: SpotifyVinylSleeveCardProps) {
  const uniqueId = useId();
  const controllerId = `spotify-${track.id}-${uniqueId}`;
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [embedMode, setEmbedMode] = useState<'loading' | 'api' | 'fallback'>(
    'loading'
  );
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let unregisterCoordinator: (() => void) | null = null;
    let activeController: SpotifyEmbedController | null = null;
    let isControllerPlaying = false;

    const mountHost = mountRef.current;
    if (!mountHost) return undefined;

    // Fresh container node for IFrameAPI.createController (replaces the node in DOM)
    mountHost.innerHTML = '';
    const slot = document.createElement('div');
    mountHost.appendChild(slot);

    void loadSpotifyIframeApi().then((api) => {
      if (cancelled) return;
      if (!api || !mountHost.isConnected) {
        setEmbedMode('fallback');
        return;
      }

      try {
        api.createController(
          slot,
          {
            uri: `spotify:track:${track.trackId}`,
            width: '100%',
            height: 152,
          },
          (embedController) => {
            if (cancelled) {
              embedController.destroy?.();
              return;
            }
            activeController = embedController;
            setEmbedMode('api');

            unregisterCoordinator = audioCoordinator.registerSpotify(
              controllerId,
              {
                pause: () => {
                  setIsPlaying(false);
                  if (!isControllerPlaying) return;
                  isControllerPlaying = false;
                  embedController.pause();
                },
              }
            );

            embedController.addListener('playback_update', (event) => {
              const paused = event?.data?.isPaused;
              if (paused === false) {
                isControllerPlaying = true;
                setIsPlaying(true);
                audioCoordinator.notifySpotifyPlaying(controllerId);
              } else if (paused === true) {
                isControllerPlaying = false;
                setIsPlaying(false);
                audioCoordinator.notifySpotifyPaused(controllerId);
              }
            });
          }
        );
      } catch {
        setEmbedMode('fallback');
      }
    });

    return () => {
      cancelled = true;
      unregisterCoordinator?.();
      activeController?.destroy?.();
      if (mountHost) {
        mountHost.innerHTML = '';
      }
    };
  }, [controllerId, track.trackId]);

  return (
    <div
      data-testid={testId}
      data-spotify-mode={embedMode}
      data-spotify-playing={isPlaying ? 'true' : 'false'}
      className="group relative overflow-hidden rounded-2xl border border-[#D8C39E]/90 bg-gradient-to-br from-[#FAF7F0] via-[#FCF9F2] to-[#F3ECE0] p-2.5 shadow-[0_10px_20px_-14px_rgba(25,39,30,0.24)]"
    >
      {/* Subtle sleeve header strip with tiny vinyl motif */}
      <div className="mb-2 flex items-center justify-between gap-2 px-1.5">
        <div className="flex min-w-0 items-center gap-2">
          <span
            aria-hidden="true"
            className={`relative flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#233329] ${
              isPlaying ? 'animate-spin' : ''
            }`}
            style={isPlaying ? { animationDuration: '3s' } : undefined}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#D8C39E]" />
          </span>
          <span className="truncate font-hand text-base font-medium leading-none text-ink-muted">
            {track.note?.trim() || `Side B · Track 0${index + 1}`}
          </span>
        </div>

        <span
          aria-hidden="true"
          className="text-[10px] font-medium tracking-wide text-ink-subtle tabular-nums"
        >
          {isPlaying ? 'Playing' : '33 RPM'}
        </span>
      </div>

      {/* Spotify IFrame API container (with seamless standard iframe fallback if offline) */}
      <div className="relative min-h-[152px] overflow-hidden rounded-xl border border-[#D8C39E]/60 bg-[#181515]">
        <div
          ref={mountRef}
          className={embedMode === 'fallback' ? 'hidden' : 'block w-full'}
        />

        {embedMode === 'fallback' && (
          <iframe
            title={track.note?.trim() || `Spotify track ${index + 1}`}
            src={buildSpotifyEmbedUrl(track.trackId)}
            width="100%"
            height="152"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
            className="block w-full border-0"
          />
        )}
      </div>
    </div>
  );
}
