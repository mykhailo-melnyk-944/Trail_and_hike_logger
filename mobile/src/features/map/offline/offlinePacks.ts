import {
  type LngLatBounds,
  OfflineManager,
  type OfflinePack,
  type OfflinePackStatus,
} from '@maplibre/maplibre-react-native';

import { MAP_STYLE_URL } from '../mapStyle';
import { exceedsSizeLimit, OFFLINE_MAX_ZOOM, OFFLINE_MIN_ZOOM } from './offlineArea';

// A downloaded (or downloading) part of the map, as the offline maps screen shows it.
export type OfflineArea = {
  id: string;
  name: string;
  createdAt: number;
  // complete, downloading, or stopped before the end (e.g. the app was closed).
  state: 'complete' | 'downloading' | 'stopped';
  percentage: number;
  bytes: number;
};

export type DownloadListeners = {
  onProgress: (area: OfflineArea) => void;
  // A message for the user; the download has stopped.
  onError: (message: string) => void;
};

// MapLibre keeps the metadata as it was given, but it is typed loosely, so it is checked here.
function readMetadata(pack: OfflinePack): { name: string; createdAt: number } {
  const { name, createdAt } = pack.metadata;
  return {
    name: typeof name === 'string' ? name : 'Oblast',
    createdAt: typeof createdAt === 'number' ? createdAt : 0,
  };
}

function toArea(pack: OfflinePack, status: OfflinePackStatus): OfflineArea {
  let state: OfflineArea['state'] = 'stopped';
  if (status.state === 'complete') {
    state = 'complete';
  } else if (status.state === 'active') {
    state = 'downloading';
  }
  return {
    id: pack.id,
    ...readMetadata(pack),
    state,
    percentage: Math.round(status.percentage),
    bytes: status.completedResourceSize,
  };
}

// Newest first.
export async function listAreas(): Promise<OfflineArea[]> {
  const packs = await OfflineManager.getPacks();
  const areas = await Promise.all(packs.map(async (pack) => toArea(pack, await pack.status())));
  return areas.sort((a, b) => b.createdAt - a.createdAt);
}

// Follows a download: reports progress and stops a pack that grows over the size limit.
function listen(listeners: DownloadListeners) {
  return {
    progress: (pack: OfflinePack, status: OfflinePackStatus) => {
      if (exceedsSizeLimit(status.completedResourceSize)) {
        OfflineManager.removeListener(pack.id);
        OfflineManager.deletePack(pack.id).catch((e: unknown) =>
          console.warn('Deleting an oversized offline pack failed', e),
        );
        listeners.onError(
          'Oblast je větší než 50 MB, víc OpenFreeMap na jedno stažení nedovoluje. Zvolte menší výřez.',
        );
        return;
      }
      if (status.state === 'complete') {
        OfflineManager.removeListener(pack.id);
      }
      listeners.onProgress(toArea(pack, status));
    },
    error: (pack: OfflinePack, error: { message: string }) => {
      console.warn('Offline download failed', error.message);
      OfflineManager.removeListener(pack.id);
      pack.pause().catch((e: unknown) => console.warn('Pausing the offline pack failed', e));
      listeners.onError(
        'Stahování se přerušilo. Zkontrolujte připojení k internetu a pokračujte v seznamu oblastí.',
      );
    },
  };
}

export async function downloadArea(
  name: string,
  bounds: LngLatBounds,
  listeners: DownloadListeners,
  now: number = Date.now(),
): Promise<void> {
  const { progress, error } = listen(listeners);
  await OfflineManager.createPack(
    {
      mapStyle: MAP_STYLE_URL,
      bounds,
      minZoom: OFFLINE_MIN_ZOOM,
      maxZoom: OFFLINE_MAX_ZOOM,
      metadata: { name, createdAt: now },
    },
    progress,
    error,
  );
}

// Continues a download that stopped, e.g. when the app was closed or the internet dropped.
export async function resumeArea(id: string, listeners: DownloadListeners): Promise<void> {
  const { progress, error } = listen(listeners);
  const pack = await OfflineManager.getPack(id);
  await OfflineManager.addListener(id, progress, error);
  await pack.resume();
}

export async function deleteArea(id: string): Promise<void> {
  OfflineManager.removeListener(id);
  await OfflineManager.deletePack(id);
}

// For when the screen closes; the download itself goes on in MapLibre.
export function stopListening(id: string): void {
  OfflineManager.removeListener(id);
}
