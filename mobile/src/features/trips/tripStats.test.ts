import { makePoint, makeTrip } from '../../../test-utils/fixtures';
import { tripStats } from './tripStats';

test('a car trip is measured by speed from the saved distance, time and route', () => {
  const trip = makeTrip({ activityType: 'car', distanceMeters: 54_000, durationMs: 3_600_000 });

  expect(tripStats(trip, [makePoint({ speed: 25 }), makePoint({ speed: 33 })])).toEqual({
    measure: 'speed',
    paceSecondsPerKm: expect.any(Number),
    averageSpeedMps: 15,
    maxSpeedMps: 33,
  });
});

test('a trip on foot is measured by pace', () => {
  const trip = makeTrip({ activityType: 'hike', distanceMeters: 5000, durationMs: 3_000_000 });

  const stats = tripStats(trip, []);

  expect(stats.measure).toBe('pace');
  // 50 min for 5 km is 10 min/km.
  expect(stats.paceSecondsPerKm).toBe(600);
  expect(stats.maxSpeedMps).toBeNull();
});
