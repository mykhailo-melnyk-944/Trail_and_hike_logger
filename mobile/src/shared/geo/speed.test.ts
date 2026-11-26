import { makePoint } from '../../../test-utils/fixtures';
import { MIN_DISTANCE_FOR_PACE_METERS } from './pace';
import { averageSpeed, maxSpeed } from './speed';

describe('averageSpeed', () => {
  test('divides the distance by the recorded time', () => {
    // 54 km in an hour is 15 m/s.
    expect(averageSpeed(54_000, 3_600_000)).toBe(15);
  });

  test('is null over the first meters, where GPS error dominates', () => {
    expect(averageSpeed(MIN_DISTANCE_FOR_PACE_METERS - 1, 10_000)).toBeNull();
  });

  test('is null without recorded time', () => {
    expect(averageSpeed(1000, 0)).toBeNull();
  });
});

describe('maxSpeed', () => {
  test('is the highest speed the GPS reported', () => {
    const points = [makePoint({ speed: 12 }), makePoint({ speed: 31.5 }), makePoint({ speed: 20 })];

    expect(maxSpeed(points)).toBe(31.5);
  });

  test('skips points without a speed and invalid negative ones', () => {
    const points = [makePoint({ speed: null }), makePoint({ speed: -1 }), makePoint({ speed: 3 })];

    expect(maxSpeed(points)).toBe(3);
  });

  test('is null when no point has a speed', () => {
    expect(maxSpeed([])).toBeNull();
    expect(maxSpeed([makePoint({ speed: null })])).toBeNull();
  });
});

describe('edge cases', () => {
  test('starts giving a speed exactly at the minimum distance', () => {
    expect(averageSpeed(MIN_DISTANCE_FOR_PACE_METERS - 0.1, 10_000)).toBeNull();
    expect(averageSpeed(MIN_DISTANCE_FOR_PACE_METERS, 10_000)).toBe(5);
  });

  test('a standing car has a highest speed of zero, not none', () => {
    expect(maxSpeed([makePoint({ speed: 0 }), makePoint({ speed: 0 })])).toBe(0);
  });

  test('is null for no points', () => {
    expect(maxSpeed([])).toBeNull();
  });
});
