import type { LngLatBounds } from '@maplibre/maplibre-react-native';

// From a whole region down to single streets. OpenFreeMap's tiles end at zoom 14; when the user
// zooms in further, MapLibre enlarges those, so nothing more needs downloading.
export const OFFLINE_MIN_ZOOM = 8;
export const OFFLINE_MAX_ZOOM = 14;

// OpenFreeMap's terms for one offline download: at most 3,000 tiles and 50 MB.
export const MAX_TILES = 3000;
export const MAX_BYTES = 50_000_000;

// A zoom 14 tile measured 14–22 kB in the countryside and 240–440 kB in a city centre
// (November 2026). The estimate leans to the countryside, where trips mostly go; the size is
// checked again while downloading (see exceedsSizeLimit).
export const AVERAGE_TILE_BYTES = 50_000;

// Web Mercator, the tile grid of the map, stops here.
const MAX_LATITUDE = 85.0511;

export type AreaProblem = 'tooManyTiles' | 'tooLarge';

export type AreaCheck = {
  tiles: number;
  estimatedBytes: number;
  // Null when the area may be downloaded.
  problem: AreaProblem | null;
};

function tileX(longitude: number, zoom: number): number {
  const n = 2 ** zoom;
  return Math.min(n - 1, Math.max(0, Math.floor(((longitude + 180) / 360) * n)));
}

function tileY(latitude: number, zoom: number): number {
  const n = 2 ** zoom;
  const radians = (Math.max(-MAX_LATITUDE, Math.min(MAX_LATITUDE, latitude)) * Math.PI) / 180;
  const y = ((1 - Math.log(Math.tan(radians) + 1 / Math.cos(radians)) / Math.PI) / 2) * n;
  return Math.min(n - 1, Math.max(0, Math.floor(y)));
}

// Tiles covering the bounds at every zoom from minZoom to maxZoom. Bounds are [west, south, east,
// north]; the tile rows count from the north, so north gives the smaller y.
export function tileCount(bounds: LngLatBounds, minZoom: number, maxZoom: number): number {
  const [west, south, east, north] = bounds;
  let count = 0;
  for (let zoom = minZoom; zoom <= maxZoom; zoom++) {
    const columns = tileX(east, zoom) - tileX(west, zoom) + 1;
    const rows = tileY(south, zoom) - tileY(north, zoom) + 1;
    count += columns * rows;
  }
  return count;
}

// Whether the visible part of the map may be downloaded, and roughly how big it is.
export function checkArea(bounds: LngLatBounds): AreaCheck {
  const tiles = tileCount(bounds, OFFLINE_MIN_ZOOM, OFFLINE_MAX_ZOOM);
  const estimatedBytes = tiles * AVERAGE_TILE_BYTES;
  let problem: AreaProblem | null = null;
  if (tiles > MAX_TILES) {
    problem = 'tooManyTiles';
  } else if (estimatedBytes > MAX_BYTES) {
    problem = 'tooLarge';
  }
  return { tiles, estimatedBytes, problem };
}

// The estimate can be wrong in a city, so a download that grows over the limit is stopped.
export function exceedsSizeLimit(downloadedBytes: number): boolean {
  return downloadedBytes > MAX_BYTES;
}
