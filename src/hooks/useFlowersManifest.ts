import { useEffect, useState } from 'react';
import type { FlowersManifest } from '../utils/bouquet';

let cachedManifest: FlowersManifest | null = null;
let inflightPromise: Promise<FlowersManifest> | null = null;

async function fetchFlowersManifest(): Promise<FlowersManifest> {
  if (cachedManifest) return cachedManifest;
  if (!inflightPromise) {
    inflightPromise = fetch('/flowers/manifest.json')
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Failed to load flowers manifest (${res.status})`);
        }
        return res.json() as Promise<FlowersManifest>;
      })
      .then((json) => {
        cachedManifest = json;
        return json;
      })
      .catch((err) => {
        inflightPromise = null;
        throw err;
      });
  }
  return inflightPromise;
}

export function useFlowersManifest(enabled = true) {
  const [manifest, setManifest] = useState<FlowersManifest | null>(cachedManifest);
  const [loading, setLoading] = useState<boolean>(enabled && !cachedManifest);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }

    if (cachedManifest) {
      setManifest(cachedManifest);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    fetchFlowersManifest()
      .then((data) => {
        if (!active) return;
        setManifest(data);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load flowers');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [enabled]);

  return { manifest, loading, error };
}
