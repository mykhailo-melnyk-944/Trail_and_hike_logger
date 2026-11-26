import { routeBounds } from './bounds';

describe('routeBounds', () => {
  test('is null for no points', () => {
    expect(routeBounds([])).toBeNull();
  });

  test('is a single point for one point', () => {
    expect(routeBounds([{ latitude: 50, longitude: 14 }])).toEqual({
      north: 50,
      south: 50,
      east: 14,
      west: 14,
    });
  });

  test('contains every point of the route', () => {
    const bounds = routeBounds([
      { latitude: 50.1, longitude: 14.2 },
      { latitude: 50.3, longitude: 14.1 },
      { latitude: 50.2, longitude: 14.4 },
    ]);

    expect(bounds).toEqual({ north: 50.3, south: 50.1, east: 14.4, west: 14.1 });
  });
});

test('works with negative coordinates on both sides of 0°', () => {
  expect(
    routeBounds([
      { latitude: -1, longitude: 2 },
      { latitude: 1, longitude: -2 },
    ]),
  ).toEqual({ north: 1, south: -1, east: 2, west: -2 });
});
