/**
 * Strict Single-Audio Mutual Exclusion Coordinator.
 *
 * Guarantees across the entire app:
 * 1. Whenever any Spotify track starts playing (`isPaused === false`), the
 *    ambient BGM immediately fades out & pauses AND every other Spotify embed
 *    controller is paused so two Spotify tracks can never overlap.
 * 2. Whenever ambient BGM is started/unmuted manually, all Spotify embed
 *    controllers are paused so BGM and Spotify never play simultaneously.
 */

export interface PausableAudioSource {
  pause: () => void;
}

export interface AudioCoordinator {
  registerBgm: (controller: PausableAudioSource | null) => () => void;
  registerSpotify: (id: string, controller: PausableAudioSource) => () => void;
  notifySpotifyPlaying: (id: string) => void;
  notifySpotifyPaused: (id: string) => void;
  notifyBgmStarted: () => void;
  pauseAllSpotify: () => void;
  getActiveSpotifyId: () => string | null;
  getRegisteredSpotifyCount: () => number;
}

export function createAudioCoordinator(): AudioCoordinator {
  let bgmController: PausableAudioSource | null = null;
  const spotifyControllers = new Map<string, PausableAudioSource>();
  let activeSpotifyId: string | null = null;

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

  const notifySpotifyPlaying = (id: string) => {
    activeSpotifyId = id;
    // Immediately fade out and pause ambient BGM
    safePause(bgmController);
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

  const notifyBgmStarted = () => {
    pauseAllSpotify();
  };

  return {
    registerBgm,
    registerSpotify,
    notifySpotifyPlaying,
    notifySpotifyPaused,
    notifyBgmStarted,
    pauseAllSpotify,
    getActiveSpotifyId: () => activeSpotifyId,
    getRegisteredSpotifyCount: () => spotifyControllers.size,
  };
}

export const audioCoordinator = createAudioCoordinator();
