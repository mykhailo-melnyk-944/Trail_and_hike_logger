import { makePhoto, makePoint, makeTrip } from '../../../test-utils/fixtures';
import { createTestDb, type TestDb } from '../../../test-utils/testDb';
import { initDatabase } from './database';
import { getPhotosByTrip, insertPhoto } from './photosRepository';
import { countPointsByTrip, insertPoints } from './pointsRepository';
import {
  deleteTripById,
  getFinishedTrips,
  getTripById,
  insertTrip,
  updateTripDetails,
} from './tripsRepository';

let db: TestDb;

beforeEach(async () => {
  db = createTestDb();
  await initDatabase(db);
});

afterEach(() => {
  db.close();
});

test('saves a trip and reads it back unchanged', async () => {
  const trip = makeTrip({ note: 'Mlha na hřebeni', endedAt: null, status: 'recording' });

  await insertTrip(db, trip);

  expect(await getTripById(db, trip.id)).toEqual(trip);
});

test('returns null for an unknown trip', async () => {
  expect(await getTripById(db, 'missing')).toBeNull();
});

test('lists trips newest first', async () => {
  await insertTrip(db, makeTrip({ id: 'old', startedAt: 1000 }));
  await insertTrip(db, makeTrip({ id: 'new', startedAt: 3000 }));
  await insertTrip(db, makeTrip({ id: 'middle', startedAt: 2000 }));

  const trips = await getFinishedTrips(db);

  expect(trips.map((trip) => trip.id)).toEqual(['new', 'middle', 'old']);
});

test('returns an empty list when there are no trips', async () => {
  expect(await getFinishedTrips(db)).toEqual([]);
});

test('leaves out trips that are still being recorded', async () => {
  await insertTrip(db, makeTrip({ id: 'done' }));
  await insertTrip(db, makeTrip({ id: 'running', status: 'recording' }));
  await insertTrip(db, makeTrip({ id: 'on-hold', status: 'paused' }));

  const trips = await getFinishedTrips(db);

  expect(trips.map((trip) => trip.id)).toEqual(['done']);
});

test('updates name, note and updatedAt of one trip only', async () => {
  await insertTrip(db, makeTrip({ id: 'a' }));
  await insertTrip(db, makeTrip({ id: 'b', name: 'Ještěd' }));

  await updateTripDetails(db, 'a', { name: 'Sněžka z Pece', note: 'Krásný výhled' }, 99);

  expect(await getTripById(db, 'a')).toMatchObject({
    name: 'Sněžka z Pece',
    note: 'Krásný výhled',
    updatedAt: 99,
  });
  expect(await getTripById(db, 'b')).toMatchObject({ name: 'Ještěd', note: null });
});

test('deleting a trip removes its points and photo rows, but not other trips', async () => {
  await insertTrip(db, makeTrip({ id: 'a' }));
  await insertTrip(db, makeTrip({ id: 'b' }));
  await insertPoints(db, [makePoint({ tripId: 'a' }), makePoint({ tripId: 'b' })]);
  await insertPhoto(db, makePhoto({ id: 'pa', tripId: 'a' }));
  await insertPhoto(db, makePhoto({ id: 'pb', tripId: 'b' }));

  await deleteTripById(db, 'a');

  expect(await getTripById(db, 'a')).toBeNull();
  expect(await countPointsByTrip(db, 'a')).toBe(0);
  expect(await getPhotosByTrip(db, 'a')).toEqual([]);
  expect(await countPointsByTrip(db, 'b')).toBe(1);
  expect(await getPhotosByTrip(db, 'b')).toHaveLength(1);
});

describe('edge cases', () => {
  test('keeps quotes, emoji and Czech letters in the name and note', async () => {
    const trip = makeTrip({
      id: 'trip-quotes',
      name: `Říp "na kole" '; DROP TABLE trips; -- 🚲`,
      note: 'Žluťoučký kůň\núpěl ďábelské ódy',
    });

    await insertTrip(db, trip);

    expect(await getTripById(db, 'trip-quotes')).toEqual(trip);
    expect(await getFinishedTrips(db)).toHaveLength(1);
  });

  test('deleting an unknown trip does nothing', async () => {
    await insertTrip(db, makeTrip({ id: 'trip-kept' }));

    await deleteTripById(db, 'no-such-trip');

    expect(await getTripById(db, 'trip-kept')).not.toBeNull();
  });
});
