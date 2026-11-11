import { initDatabase } from '@/shared/db/database';
import { getPhotosByTrip, insertPhoto } from '@/shared/db/photosRepository';
import { insertTrip } from '@/shared/db/tripsRepository';

import { makePhoto, makeTrip } from '../../../test-utils/fixtures';
import { createTestDb, type TestDb } from '../../../test-utils/testDb';
import { deletePhoto } from './deletePhoto';
import { deletePhotoFile } from './photoFiles';

jest.mock('./photoFiles', () => ({
  deletePhotoFile: jest.fn(),
}));

let db: TestDb;

beforeEach(async () => {
  jest.clearAllMocks();
  db = createTestDb();
  await initDatabase(db);
  await insertTrip(db, makeTrip({ id: 'trip-1' }));
});

afterEach(() => {
  db.close();
  jest.restoreAllMocks();
});

test('deletes the row and the file', async () => {
  const photo = makePhoto({ id: 'a' });
  await insertPhoto(db, photo);

  expect(await deletePhoto(db, photo)).toEqual({ fileRemoved: true });
  expect(await getPhotosByTrip(db, 'trip-1')).toEqual([]);
  expect(deletePhotoFile).toHaveBeenCalledWith(photo.uri);
});

test('still deletes the row when the file can not be removed', async () => {
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  jest.mocked(deletePhotoFile).mockImplementation(() => {
    throw new Error('Permission denied');
  });
  const photo = makePhoto({ id: 'a' });
  await insertPhoto(db, photo);

  expect(await deletePhoto(db, photo)).toEqual({ fileRemoved: false });
  expect(await getPhotosByTrip(db, 'trip-1')).toEqual([]);
});
