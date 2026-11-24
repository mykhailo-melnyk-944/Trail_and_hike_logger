import { makeTrip } from '../../../test-utils/fixtures';
import { distanceByActivity, distanceByWeek, getTotals, startOfWeek } from './stats';

// Wednesday 19. 11. 2025, 10:00 local time.
const now = new Date(2025, 10, 19, 10).getTime();

test('adds up all trips', () => {
  const trips = [
    makeTrip({ distanceMeters: 5000, durationMs: 3_600_000 }),
    makeTrip({ distanceMeters: 12000, durationMs: 7_200_000 }),
  ];

  expect(getTotals(trips)).toEqual({
    count: 2,
    distanceMeters: 17000,
    durationMs: 10_800_000,
    longestMeters: 12000,
  });
});

test('totals of no trips are zero', () => {
  expect(getTotals([])).toEqual({ count: 0, distanceMeters: 0, durationMs: 0, longestMeters: 0 });
});

test('sums distance per activity, biggest first', () => {
  const trips = [
    makeTrip({ activityType: 'run', distanceMeters: 3000 }),
    makeTrip({ activityType: 'hike', distanceMeters: 8000 }),
    makeTrip({ activityType: 'run', distanceMeters: 4000 }),
  ];

  const labels = {
    hike: 'Pěšky',
    walk: 'Procházka',
    run: 'Běh',
    bike: 'Kolo',
    car: 'Auto',
    other: 'Jiné',
  };

  expect(distanceByActivity(trips, labels)).toEqual([
    { label: 'Pěšky', value: 8000 },
    { label: 'Běh', value: 7000 },
  ]);
});

test('week starts on Monday at midnight', () => {
  expect(startOfWeek(now)).toEqual(new Date(2025, 10, 17));
  // Sunday still belongs to the week before.
  expect(startOfWeek(new Date(2025, 10, 23, 22).getTime())).toEqual(new Date(2025, 10, 17));
});

test('sums distance per week, oldest first', () => {
  const trips = [
    makeTrip({ startedAt: new Date(2025, 10, 18).getTime(), distanceMeters: 5000 }),
    makeTrip({ startedAt: new Date(2025, 10, 17).getTime(), distanceMeters: 2000 }),
    makeTrip({ startedAt: new Date(2025, 10, 9).getTime(), distanceMeters: 7000 }),
    // Too old for the chart.
    makeTrip({ startedAt: new Date(2025, 9, 1).getTime(), distanceMeters: 9000 }),
  ];

  expect(distanceByWeek(trips, now, 3)).toEqual([
    { label: '3. 11.', value: 7000 },
    { label: '10. 11.', value: 0 },
    { label: '17. 11.', value: 7000 },
  ]);
});
