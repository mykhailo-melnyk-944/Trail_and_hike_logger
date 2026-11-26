import { makePoint } from '../../../test-utils/fixtures';

import { nearestByPosition, nearestByTime } from './nearestPoint';

const route = [
  makePoint({ latitude: 50, longitude: 14, timestamp: 1000 }),
  makePoint({ latitude: 50.001, longitude: 14, timestamp: 2000 }),
  makePoint({ latitude: 50.002, longitude: 14, timestamp: 3000 }),
];

describe('nearestByTime', () => {
  test('is null for no points', () => {
    expect(nearestByTime([], 1000)).toBeNull();
  });

  test('finds the point recorded closest to the time', () => {
    expect(nearestByTime(route, 2400)).toBe(route[1]);
    expect(nearestByTime(route, 2600)).toBe(route[2]);
  });

  test('picks the first or last point for times outside the route', () => {
    expect(nearestByTime(route, 0)).toBe(route[0]);
    expect(nearestByTime(route, 99_000)).toBe(route[2]);
  });
});

describe('nearestByPosition', () => {
  test('is null for no points', () => {
    expect(nearestByPosition([], { latitude: 50, longitude: 14 })).toBeNull();
  });

  test('finds the point closest on the ground', () => {
    expect(nearestByPosition(route, { latitude: 50.0011, longitude: 14.0003 })).toBe(route[1]);
  });

  test('works for a position away from the route', () => {
    expect(nearestByPosition(route, { latitude: 50.1, longitude: 14 })).toBe(route[2]);
  });
});

describe('edge cases', () => {
  test('picks the earlier point when a time lies exactly between two', () => {
    const points = [makePoint({ timestamp: 1000 }), makePoint({ timestamp: 3000 })];

    expect(nearestByTime(points, 2000)).toBe(points[0]);
  });

  test('picks the earlier point when two points are equally far on the ground', () => {
    const points = [
      makePoint({ latitude: 50, longitude: 14 }),
      makePoint({ latitude: 50, longitude: 14 }),
    ];

    expect(nearestByPosition(points, { latitude: 50.001, longitude: 14 })).toBe(points[0]);
  });
});
