import { useCallback, useMemo, useState } from 'react';

import type { Coordinates } from '@/shared/geo/distance';

import { useOnlineStatus } from '../useOnlineStatus';
import { parseTerrainMessage, terrainHtml } from './terrainHtml';

// loading: the page is starting; loaded: the map is drawn; failed: it couldn't be drawn at all.
// A problem after the map was drawn (e.g. one missing tile) only sets `partial`.
export type TerrainState = 'loading' | 'loaded' | 'failed';

export function useTerrainView(points: Coordinates[]) {
  const online = useOnlineStatus();
  const html = useMemo(() => terrainHtml(points), [points]);
  const [state, setState] = useState<TerrainState>('loading');
  const [partial, setPartial] = useState(false);
  // A new key makes the screen create a new WebView, so the page loads again from scratch.
  const [attempt, setAttempt] = useState(0);

  const onMessage = useCallback(
    (data: string) => {
      const message = parseTerrainMessage(data);
      if (message?.type === 'loaded') {
        setState('loaded');
      } else if (message?.type === 'error') {
        console.warn('3D map error', message.reason);
        if (state === 'loaded') {
          setPartial(true);
        } else {
          setState('failed');
        }
      }
    },
    [state],
  );

  // The WebView itself couldn't open the page.
  const onLoadError = useCallback((description: string) => {
    console.warn('3D page failed to load', description);
    setState('failed');
  }, []);

  const retry = useCallback(() => {
    setState('loading');
    setPartial(false);
    setAttempt((value) => value + 1);
  }, []);

  return {
    html,
    // Without internet neither MapLibre GL JS nor the elevation tiles can be downloaded.
    offline: online === false,
    state,
    partial,
    attempt,
    onMessage,
    onLoadError,
    retry,
  };
}
