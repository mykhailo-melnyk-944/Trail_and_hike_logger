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
