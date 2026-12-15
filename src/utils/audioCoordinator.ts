/**
 * Strict Single-Audio Mutual Exclusion Coordinator.
 *
 * Guarantees across the entire app:
 * 1. Whenever any Spotify track starts playing (`isPaused === false`), the
 *    ambient BGM immediately fades out & pauses, all YouTube players pause,
 *    AND every other Spotify embed controller is paused.
 * 2. Whenever any YouTube player starts playing (`YT.PlayerState.PLAYING`),
 *    ambient BGM immediately pauses, all Spotify controllers pause, AND every
 *    other YouTube player pauses.
 * 3. Whenever ambient BGM is started/unmuted manually, all Spotify AND YouTube
 *    embed controllers are paused so audio sources never overlap.
 */

export interface PausableAudioSource {
  pause: () => void;
}

export interface AudioCoordinator {
  registerBgm: (controller: PausableAudioSource | null) => () => void;
  registerSpotify: (id: string, controller: PausableAudioSource) => () => void;
  registerYouTube: (id: string, controller: PausableAudioSource) => () => void;
  notifySpotifyPlaying: (id: string) => void;
  notifySpotifyPaused: (id: string) => void;
  notifyYouTubePlaying: (id: string) => void;
  notifyYouTubePaused: (id: string) => void;
  notifyBgmStarted: () => void;
  pauseAllSpotify: () => void;
  pauseAllYouTube: () => void;
  pauseAllMedia: () => void;
  getActiveSpotifyId: () => string | null;
  getActiveYouTubeId: () => string | null;
  getRegisteredSpotifyCount: () => number;
  getRegisteredYouTubeCount: () => number;
  setAudioMuted: (muted: boolean) => void;
  isAudioMuted: () => boolean;
}

export function createAudioCoordinator(): AudioCoordinator {
  let bgmController: PausableAudioSource | null = null;
  const spotifyControllers = new Map<string, PausableAudioSource>();
  const youtubeControllers = new Map<string, PausableAudioSource>();
  let activeSpotifyId: string | null = null;
  let activeYouTubeId: string | null = null;
  let audioMuted = false;

  const safePause = (source: PausableAudioSource | null | undefined) => {
    if (!source) return;
    try {
      source.pause();
    } catch {
      // Ignore transient iframe or disposed AudioContext errors
    }
  };

  const pauseAllSpotify = () => {
    activeSpotifyId = null;
    spotifyControllers.forEach((ctrl) => {
      safePause(ctrl);
    });
  };

  const pauseAllYouTube = () => {
    activeYouTubeId = null;
    youtubeControllers.forEach((ctrl) => {
      safePause(ctrl);
    });
  };

  const pauseAllMedia = () => {
    safePause(bgmController);
    pauseAllSpotify();
    pauseAllYouTube();
  };

  const registerBgm = (controller: PausableAudioSource | null) => {
    bgmController = controller;
    return () => {
      if (bgmController === controller) {
        bgmController = null;
      }
    };
  };

  const registerSpotify = (id: string, controller: PausableAudioSource) => {
    spotifyControllers.set(id, controller);
    return () => {
      if (spotifyControllers.get(id) === controller) {
        spotifyControllers.delete(id);
      }
      if (activeSpotifyId === id) {
        activeSpotifyId = null;
      }
    };
  };

  const registerYouTube = (id: string, controller: PausableAudioSource) => {
    youtubeControllers.set(id, controller);
    return () => {
      if (youtubeControllers.get(id) === controller) {
        youtubeControllers.delete(id);
      }
      if (activeYouTubeId === id) {
        activeYouTubeId = null;
      }
    };
  };

  const notifySpotifyPlaying = (id: string) => {
    activeSpotifyId = id;
    // Immediately fade out and pause ambient BGM
    safePause(bgmController);
    // Immediately pause all YouTube embeds
    pauseAllYouTube();
    // Pause every other Spotify embed controller so only 1 song plays at a time
    spotifyControllers.forEach((ctrl, otherId) => {
      if (otherId !== id) {
        safePause(ctrl);
      }
    });
  };

  const notifySpotifyPaused = (id: string) => {
    if (activeSpotifyId === id) {
      activeSpotifyId = null;
    }
  };

  const notifyYouTubePlaying = (id: string) => {
    activeYouTubeId = id;
    // Immediately fade out and pause ambient BGM
    safePause(bgmController);
    // Immediately pause all Spotify embeds
    pauseAllSpotify();
    // Pause any other YouTube embed so only 1 video/song plays at a time
    youtubeControllers.forEach((ctrl, otherId) => {
      if (otherId !== id) {
        safePause(ctrl);
      }
    });
  };

  const notifyYouTubePaused = (id: string) => {
    if (activeYouTubeId === id) {
      activeYouTubeId = null;
    }
  };

  const notifyBgmStarted = () => {
    pauseAllSpotify();
    pauseAllYouTube();
  };

  return {
    registerBgm,
    registerSpotify,
    registerYouTube,
    notifySpotifyPlaying,
    notifySpotifyPaused,
    notifyYouTubePlaying,
    notifyYouTubePaused,
    notifyBgmStarted,
    pauseAllSpotify,
    pauseAllYouTube,
    pauseAllMedia,
    getActiveSpotifyId: () => activeSpotifyId,
    getActiveYouTubeId: () => activeYouTubeId,
    getRegisteredSpotifyCount: () => spotifyControllers.size,
    getRegisteredYouTubeCount: () => youtubeControllers.size,
    setAudioMuted: (muted: boolean) => {
      audioMuted = Boolean(muted);
    },
    isAudioMuted: () => audioMuted,
  };
}

export const audioCoordinator = createAudioCoordinator();
