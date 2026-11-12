import { routeLine, toLngLat, toLngLatBounds } from './geoJson';

describe('toLngLat', () => {
  test('puts longitude first', () => {
    expect(toLngLat({ latitude: 50.1, longitude: 14.4 })).toEqual([14.4, 50.1]);
  });
});

describe('toLngLatBounds', () => {
  test('orders the edges west, south, east, north', () => {
    expect(toLngLatBounds({ north: 51, south: 50, east: 15, west: 14 })).toEqual([14, 50, 15, 51]);
  });
});

describe('routeLine', () => {
  test('is null for fewer than two points', () => {
    expect(routeLine([])).toBeNull();
    expect(routeLine([{ latitude: 50, longitude: 14 }])).toBeNull();
  });

  test('is a line through the points in order', () => {
    const line = routeLine([
      { latitude: 50, longitude: 14 },
      { latitude: 50.1, longitude: 14.2 },
    ]);

    expect(line?.geometry).toEqual({
      type: 'LineString',
      coordinates: [
        [14, 50],
        [14.2, 50.1],
      ],
    });
  });
});
