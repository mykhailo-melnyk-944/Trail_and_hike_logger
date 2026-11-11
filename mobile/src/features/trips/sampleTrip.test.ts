import { initDatabase } from '@/shared/db/database';
import { countPointsByTrip } from '@/shared/db/pointsRepository';
import { getFinishedTrips } from '@/shared/db/tripsRepository';

import { createTestDb, type TestDb } from '../../../test-utils/testDb';
import { buildSampleTrip, insertSampleTrip } from './sampleTrip';

const NOW = 1_800_000_000_000;

test('builds a finished trip whose points are in time order and end now', () => {
  const { trip, points } = buildSampleTrip('trip-1', NOW);

  expect(trip).toMatchObject({ id: 'trip-1', status: 'finished', endedAt: NOW });
  expect(points).toHaveLength(200);
  expect(points[0].timestamp).toBe(trip.startedAt);
  expect(points[points.length - 1].timestamp).toBe(NOW);
  expect(trip.durationMs).toBe(NOW - trip.startedAt);
  for (let i = 1; i < points.length; i++) {
    expect(points[i].timestamp).toBeGreaterThan(points[i - 1].timestamp);
  }
});

test('the route is a closed loop about 6.3 km long', () => {
  const { trip, points } = buildSampleTrip('trip-1', NOW);

  expect(trip.distanceMeters).toBe(6283);
  expect(points[0].latitude).toBeCloseTo(points[points.length - 1].latitude, 6);
  expect(points[0].longitude).toBeCloseTo(points[points.length - 1].longitude, 6);
});

describe('insertSampleTrip', () => {
  let db: TestDb;

  beforeEach(async () => {
    db = createTestDb();
    await initDatabase(db);
  });

  afterEach(() => {
    db.close();
  });

  test('saves the trip with all its points under a new id each time', async () => {
    const first = await insertSampleTrip(db, NOW);
    const second = await insertSampleTrip(db, NOW);

    expect(first.id).not.toBe(second.id);
    expect(await getFinishedTrips(db)).toHaveLength(2);
    expect(await countPointsByTrip(db, first.id)).toBe(200);
  });
});
