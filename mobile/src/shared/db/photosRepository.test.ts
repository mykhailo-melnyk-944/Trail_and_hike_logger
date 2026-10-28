import { makePhoto, makeTrip } from '../../../test-utils/fixtures';
import { createTestDb, type TestDb } from '../../../test-utils/testDb';
import { initDatabase } from './database';
import { getPhotosByTrip, insertPhoto } from './photosRepository';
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

test('saves photos and reads them back in the order they were taken', async () => {
  const second = makePhoto({ id: 'b', takenAt: 2000, caption: 'Vrchol' });
  const first = makePhoto({ id: 'a', takenAt: 1000, latitude: null, longitude: null });

  await insertPhoto(db, second);
  await insertPhoto(db, first);

  expect(await getPhotosByTrip(db, 'trip-1')).toEqual([first, second]);
});

test('returns only the photos of the given trip', async () => {
  await insertTrip(db, makeTrip({ id: 'trip-2' }));
  await insertPhoto(db, makePhoto({ id: 'a', tripId: 'trip-1' }));
  await insertPhoto(db, makePhoto({ id: 'b', tripId: 'trip-2' }));

  const photos = await getPhotosByTrip(db, 'trip-2');

  expect(photos.map((photo) => photo.id)).toEqual(['b']);
});
