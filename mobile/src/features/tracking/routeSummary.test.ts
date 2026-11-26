import { distanceBetween } from '@/shared/geo/distance';

import { makePoint } from '../../../test-utils/fixtures';
import { summarizeRoute } from './routeSummary';

test('sums up distance, pace and climb of the route', () => {
  const points = [
    makePoint({ latitude: 50, altitude: 300, timestamp: 1 }),
    makePoint({ latitude: 50.01, altitude: 315, timestamp: 2 }),
    makePoint({ latitude: 50.02, altitude: 304, timestamp: 3 }),
  ];
  const distance = distanceBetween(points[0], points[1]) + distanceBetween(points[1], points[2]);

  const summary = summarizeRoute(points, 20 * 60_000);

  expect(summary.distanceMeters).toBeCloseTo(distance, 6);
  expect(summary.paceSecondsPerKm).toBeCloseTo(1200 / (distance / 1000), 6);
  expect(summary).toMatchObject({ elevationGain: 15, elevationLoss: 11, pointCount: 3 });
});

test('sums up the average and the highest speed for a car', () => {
  const points = [
    makePoint({ latitude: 50, speed: 20, timestamp: 1 }),
    makePoint({ latitude: 50.1, speed: 36, timestamp: 2 }),
  ];
  const distance = distanceBetween(points[0], points[1]);

  const summary = summarizeRoute(points, 10 * 60_000);

  expect(summary.averageSpeedMps).toBeCloseTo(distance / 600, 6);
  expect(summary.maxSpeedMps).toBe(36);
});

test('an empty route has no distance and no pace', () => {
  expect(summarizeRoute([], 60_000)).toEqual({
    distanceMeters: 0,
    paceSecondsPerKm: null,
    averageSpeedMps: null,
    maxSpeedMps: null,
    elevationGain: 0,
    elevationLoss: 0,
    pointCount: 0,
  });
});
