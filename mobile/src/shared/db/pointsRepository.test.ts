import { makePoint, makeTrip } from '../../../test-utils/fixtures';
import { createTestDb, type TestDb } from '../../../test-utils/testDb';
import { initDatabase } from './database';
import {
  countPointsByTrip,
  getLastPoint,
  getPointsAfter,
  getPointsByTrip,
  insertPoints,
} from './pointsRepository';
import { insertTrip } from './tripsRepository';

let db: TestDb;

beforeEach(async () => {
  db = createTestDb();
  await initDatabase(db);
  await insertTrip(db, makeTrip({ id: 'trip-1' }));
});

afterEach(() => {
  db.close();
});

test('saves points and reads them back in time order', async () => {
  const later = makePoint({ timestamp: 2000, latitude: 50.1 });
  const earlier = makePoint({ timestamp: 1000, latitude: 50.0, altitude: null, speed: null });

  await insertPoints(db, [later, earlier]);

  expect(await getPointsByTrip(db, 'trip-1')).toEqual([earlier, later]);
});

test('counts only the points of the given trip', async () => {
  await insertTrip(db, makeTrip({ id: 'trip-2' }));
  await insertPoints(db, [
    makePoint({ tripId: 'trip-1', timestamp: 1 }),
    makePoint({ tripId: 'trip-1', timestamp: 2 }),
    makePoint({ tripId: 'trip-2', timestamp: 3 }),
  ]);

  expect(await countPointsByTrip(db, 'trip-1')).toBe(2);
  expect(await countPointsByTrip(db, 'missing')).toBe(0);
});

test('reads only the points newer than the given time', async () => {
  const points = [1000, 2000, 3000].map((timestamp) => makePoint({ timestamp }));
  await insertTrip(db, makeTrip({ id: 'trip-2' }));
  await insertPoints(db, [...points, makePoint({ tripId: 'trip-2', timestamp: 4000 })]);

  expect(await getPointsAfter(db, 'trip-1', 1000)).toEqual([points[1], points[2]]);
  expect(await getPointsAfter(db, 'trip-1', 3000)).toEqual([]);
});

test('finds the newest point of a trip', async () => {
  const newest = makePoint({ timestamp: 3000, latitude: 50.2 });
  await insertTrip(db, makeTrip({ id: 'trip-2' }));
  await insertPoints(db, [
    makePoint({ timestamp: 1000 }),
    newest,
    makePoint({ timestamp: 2000 }),
    makePoint({ tripId: 'trip-2', timestamp: 4000 }),
  ]);

  expect(await getLastPoint(db, 'trip-1')).toEqual(newest);
  expect(await getLastPoint(db, 'missing')).toBeNull();
});

test('rejects a point of a trip that does not exist', async () => {
  await expect(insertPoints(db, [makePoint({ tripId: 'missing' })])).rejects.toThrow(/FOREIGN KEY/);
});

test('a failed transaction leaves no points behind', async () => {
  await expect(
    db.withTransactionAsync(async () => {
      await insertPoints(db, [makePoint({ timestamp: 1 }), makePoint({ tripId: 'missing' })]);
    }),
  ).rejects.toThrow();

  expect(await countPointsByTrip(db, 'trip-1')).toBe(0);
});

describe('edge cases', () => {
  test('saving an empty batch does nothing', async () => {
    await insertPoints(db, []);

    expect(await countPointsByTrip(db, 'trip-1')).toBe(0);
  });

  test('a trip without points has no last point', async () => {
    expect(await getLastPoint(db, 'trip-1')).toBeNull();
    expect(await getPointsByTrip(db, 'trip-1')).toEqual([]);
    expect(await getPointsAfter(db, 'trip-1', 0)).toEqual([]);
  });

  test('keeps points with the same time in the order they were saved', async () => {
    const first = makePoint({ timestamp: 1000, latitude: 50.1 });
    const second = makePoint({ timestamp: 1000, latitude: 50.2 });

    await insertPoints(db, [first, second]);

    const points = await getPointsByTrip(db, 'trip-1');
    expect(points.map((p) => p.latitude)).toEqual([50.1, 50.2]);
    expect((await getLastPoint(db, 'trip-1'))?.latitude).toBe(50.2);
  });

  test('a point at exactly the given time is not read again as newer', async () => {
    await insertPoints(db, [makePoint({ timestamp: 1000 }), makePoint({ timestamp: 2000 })]);

    const after = await getPointsAfter(db, 'trip-1', 2000);

    expect(after).toEqual([]);
  });

  test('saves and reads back a route of 10 000 points', async () => {
    const points = Array.from({ length: 10_000 }, (_, i) =>
      makePoint({ timestamp: i * 2000, latitude: 50 + i * 0.00001 }),
    );

    await insertPoints(db, points);

    const read = await getPointsByTrip(db, 'trip-1');
    expect(read).toHaveLength(10_000);
    expect(read[9_999].timestamp).toBe(9_999 * 2000);
    expect(await countPointsByTrip(db, 'trip-1')).toBe(10_000);
  });
});
