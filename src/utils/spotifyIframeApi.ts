/**
 * Official Spotify IFrame API dynamic loader (`https://open.spotify.com/embed/iframe-api/v1`).
 *
 * Loads the script once per browser session, resolves `IFrameAPI.createController`
 * cleanly, and falls back gracefully if blocked or offline so Spotify sleeves
 * always remain playable.
 */

export interface SpotifyPlaybackUpdateEvent {
  data?: {
    isPaused?: boolean;
    isBuffering?: boolean;
    duration?: number;
    position?: number;
    playingURI?: string;
  };
}

export interface SpotifyEmbedController {
  play: () => void;
  pause: () => void;
  resume?: () => void;
  togglePlay?: () => void;
  loadUri?: (uri: string) => void;
  destroy?: () => void;
  addListener: (
    event: 'playback_update' | 'ready',
    callback: (event: SpotifyPlaybackUpdateEvent) => void
  ) => void;
}

export interface SpotifyIframeApi {
  createController: (
    element: HTMLElement,
    options: {
      uri: string;
      width?: string | number;
      height?: string | number;
    },
    callback: (controller: SpotifyEmbedController) => void
  ) => void;
}

declare global {
  interface Window {
    onSpotifyIframeApiReady?: (api: SpotifyIframeApi) => void;
    __dearlySpotifyIframeApi?: SpotifyIframeApi;
  }
}

const SPOTIFY_IFRAME_API_SRC = 'https://open.spotify.com/embed/iframe-api/v1';
const LOAD_TIMEOUT_MS = 4500;

let apiPromise: Promise<SpotifyIframeApi | null> | null = null;

export function loadSpotifyIframeApi(): Promise<SpotifyIframeApi | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(null);
  }

  if (window.__dearlySpotifyIframeApi) {
    return Promise.resolve(window.__dearlySpotifyIframeApi);
  }

  if (apiPromise) {
    return apiPromise;
  }

  apiPromise = new Promise<SpotifyIframeApi | null>((resolve) => {
    let settled = false;

    const finish = (api: SpotifyIframeApi | null) => {
      if (settled) return;
      settled = true;
      if (api) {
        window.__dearlySpotifyIframeApi = api;
      } else {
        // Allow retry if script failed transiently
        apiPromise = null;
      }
      resolve(api);
    };

    const timeoutId = window.setTimeout(() => {
      finish(null);
    }, LOAD_TIMEOUT_MS);

    const prevReady = window.onSpotifyIframeApiReady;
    window.onSpotifyIframeApiReady = (api: SpotifyIframeApi) => {
      window.clearTimeout(timeoutId);
      if (typeof prevReady === 'function') {
        try {
          prevReady(api);
        } catch {
          // Ignore prior callback errors
        }
      }
      finish(api);
    };

    const existingScript = document.querySelector<HTMLScriptElement>(
      `script[src="${SPOTIFY_IFRAME_API_SRC}"]`
    );

    if (!existingScript) {
      const script = document.createElement('script');
      script.src = SPOTIFY_IFRAME_API_SRC;
      script.async = true;
      script.onerror = () => {
        window.clearTimeout(timeoutId);
        finish(null);
      };
      document.head.appendChild(script);
    }
  });

  return apiPromise;
}
