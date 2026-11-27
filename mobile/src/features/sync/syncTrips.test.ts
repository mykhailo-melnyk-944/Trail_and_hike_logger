import { initDatabase } from '@/shared/db/database';
import { getPhotosByTrip, insertPhoto } from '@/shared/db/photosRepository';
import { getPointsByTrip, insertPoints } from '@/shared/db/pointsRepository';
import { getTripById, insertTrip } from '@/shared/db/tripsRepository';

import { makePhoto, makePoint, makeTrip } from '../../../test-utils/fixtures';
import { createTestDb, type TestDb } from '../../../test-utils/testDb';
import { sendSync } from './api';
import { resetSync, syncTrips } from './syncTrips';

jest.mock('./api', () => ({ sendSync: jest.fn() }));

const send = jest.mocked(sendSync);
let db: TestDb;

beforeEach(async () => {
  resetSync();
  send.mockReset();
  db = createTestDb();
  await initDatabase(db);
});

afterEach(() => {
  db.close();
});

test('sends finished trips with their points', async () => {
  await insertTrip(db, makeTrip({ id: 'a' }));
  await insertPoints(db, [makePoint({ tripId: 'a' })]);
  await insertTrip(db, makeTrip({ id: 'b', status: 'recording' }));
  send.mockResolvedValue({ trips: [], now: 500 });

  await syncTrips(db, 'abc');

  expect(send).toHaveBeenCalledWith('abc', 0, [
    { ...makeTrip({ id: 'a' }), points: [makePoint({ tripId: 'a' })] },
  ]);
});

test('next time sends only new changes and the server time', async () => {
  await insertTrip(db, makeTrip({ id: 'a', updatedAt: 1000 }));
  send.mockResolvedValue({ trips: [], now: 500 });
  await syncTrips(db, 'abc');

  await syncTrips(db, 'abc');

  expect(send).toHaveBeenLastCalledWith('abc', 500, []);
});

test('saves trips from the server', async () => {
  const trip = makeTrip({ id: 'a' });
  send.mockResolvedValue({ trips: [{ ...trip, points: [makePoint({ tripId: 'a' })] }], now: 1 });

  await expect(syncTrips(db, 'abc')).resolves.toBe(1);

  expect(await getTripById(db, 'a')).toEqual(trip);
  expect(await getPointsByTrip(db, 'a')).toEqual([makePoint({ tripId: 'a' })]);
});

test('updates an older trip and keeps its photos', async () => {
  await insertTrip(db, makeTrip({ id: 'a', name: 'Starý', updatedAt: 100 }));
  await insertPoints(db, [makePoint({ tripId: 'a', timestamp: 1 })]);
  await insertPhoto(db, makePhoto({ tripId: 'a' }));
  const newer = makeTrip({ id: 'a', name: 'Nový', updatedAt: 200 });
  send.mockResolvedValue({ trips: [{ ...newer, points: [makePoint({ tripId: 'a' })] }], now: 1 });

  await syncTrips(db, 'abc');

  expect(await getTripById(db, 'a')).toEqual(newer);
  expect(await getPointsByTrip(db, 'a')).toEqual([makePoint({ tripId: 'a' })]);
  expect(await getPhotosByTrip(db, 'a')).toHaveLength(1);
});

test('keeps a newer trip on the phone', async () => {
  const local = makeTrip({ id: 'a', name: 'Nový', updatedAt: 200 });
  await insertTrip(db, local);
  const older = makeTrip({ id: 'a', name: 'Starý', updatedAt: 100 });
  send.mockResolvedValue({ trips: [{ ...older, points: [] }], now: 1 });

  await syncTrips(db, 'abc');

  expect(await getTripById(db, 'a')).toEqual(local);
});
