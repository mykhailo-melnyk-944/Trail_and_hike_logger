import {
  AVERAGE_TILE_BYTES,
  checkArea,
  exceedsSizeLimit,
  MAX_BYTES,
  MAX_TILES,
  OFFLINE_MAX_ZOOM,
  OFFLINE_MIN_ZOOM,
  tileCount,
} from './offlineArea';

// Around Sněžka, about 5 × 5 km.
const SNEZKA: [number, number, number, number] = [15.7, 50.71, 15.77, 50.75];
// The whole of Czechia.
const CZECHIA: [number, number, number, number] = [12.09, 48.55, 18.86, 51.06];

describe('tileCount', () => {
  test('counts one tile for the whole world at zoom 0', () => {
    expect(tileCount([-180, -85, 180, 85], 0, 0)).toBe(1);
  });

  test('counts 4 × 4 tiles for the whole world at zoom 2', () => {
    expect(tileCount([-180, -85, 180, 85], 2, 2)).toBe(16);
  });

  test('sums the tiles of every zoom in the range', () => {
    const perZoom = [12, 13, 14].map((zoom) => tileCount(SNEZKA, zoom, zoom));

    expect(tileCount(SNEZKA, 12, 14)).toBe(perZoom[0] + perZoom[1] + perZoom[2]);
  });

  test('a small area at zoom 14 takes a few tiles across', () => {
    // A zoom 14 tile is about 1.5 km wide here.
    const tiles = tileCount(SNEZKA, 14, 14);

    expect(tiles).toBeGreaterThanOrEqual(9);
    expect(tiles).toBeLessThanOrEqual(30);
  });

  test('does not fail at the poles, where the tile grid ends', () => {
    expect(tileCount([0, -90, 1, 90], 3, 3)).toBe(8);
  });
});

describe('checkArea', () => {
  test('allows an area for a day trip and estimates its size', () => {
    const check = checkArea(SNEZKA);

    expect(check.problem).toBeNull();
    expect(check.tiles).toBe(tileCount(SNEZKA, OFFLINE_MIN_ZOOM, OFFLINE_MAX_ZOOM));
    expect(check.estimatedBytes).toBe(check.tiles * AVERAGE_TILE_BYTES);
  });

  test('refuses more tiles than OpenFreeMap allows in one download', () => {
    const check = checkArea(CZECHIA);

    expect(check.tiles).toBeGreaterThan(MAX_TILES);
    expect(check.problem).toBe('tooManyTiles');
  });

  test('refuses an area whose estimate is over the size limit', () => {
    // Fewer tiles than the limit, but more than 50 MB at the average tile size.
    const bounds: [number, number, number, number] = [14, 49.8, 14.9, 50.3];
    const check = checkArea(bounds);

    expect(check.tiles).toBeLessThanOrEqual(MAX_TILES);
    expect(check.estimatedBytes).toBeGreaterThan(MAX_BYTES);
    expect(check.problem).toBe('tooLarge');
  });
});

test('stops a download only once it is over the size limit', () => {
  expect(exceedsSizeLimit(MAX_BYTES)).toBe(false);
  expect(exceedsSizeLimit(MAX_BYTES + 1)).toBe(true);
});
