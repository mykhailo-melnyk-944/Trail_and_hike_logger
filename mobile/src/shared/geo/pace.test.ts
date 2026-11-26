import { averagePace, MIN_DISTANCE_FOR_PACE_METERS } from './pace';

test('5 km in 30 minutes is 6 minutes per kilometer', () => {
  expect(averagePace(5000, 30 * 60_000)).toBe(360);
});

test('works for distances shorter than a kilometer', () => {
  expect(averagePace(500, 5 * 60_000)).toBe(600);
});

test('gives no pace before the minimum distance', () => {
  expect(averagePace(MIN_DISTANCE_FOR_PACE_METERS - 1, 60_000)).toBeNull();
  expect(averagePace(MIN_DISTANCE_FOR_PACE_METERS, 60_000)).not.toBeNull();
});

test('gives no pace when no time was recorded', () => {
  expect(averagePace(1000, 0)).toBeNull();
});

describe('edge cases', () => {
  test('starts giving a pace exactly at the minimum distance', () => {
    expect(averagePace(MIN_DISTANCE_FOR_PACE_METERS - 0.1, 60_000)).toBeNull();
    // 50 m in 30 s is 10 minutes per kilometer.
    expect(averagePace(MIN_DISTANCE_FOR_PACE_METERS, 30_000)).toBe(600);
  });

  test('gives no pace for a negative time, e.g. after a clock change', () => {
    expect(averagePace(1000, -1)).toBeNull();
  });
});
