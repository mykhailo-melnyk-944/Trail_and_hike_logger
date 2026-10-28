import { initDatabase } from '@/shared/db/database';
import { getPhotosByTrip, insertPhoto } from '@/shared/db/photosRepository';
import { countPointsByTrip, insertPoints } from '@/shared/db/pointsRepository';
import { getTripById, insertTrip } from '@/shared/db/tripsRepository';

import { makePhoto, makePoint, makeTrip } from '../../../test-utils/fixtures';
import { createTestDb, type TestDb } from '../../../test-utils/testDb';
import { deleteTrip } from './deleteTrip';

// Stand-in for the native file system: a set of URIs of files that "exist".
const mockExistingFiles = new Set<string>();
const mockUndeletableFiles = new Set<string>();

jest.mock('expo-file-system', () => ({
  File: jest.fn().mockImplementation((uri: string) => ({
    get exists() {
      return mockExistingFiles.has(uri);
    },
    delete() {
      if (mockUndeletableFiles.has(uri)) throw new Error('Permission denied');
      mockExistingFiles.delete(uri);
    },
  })),
}));

let db: TestDb;

beforeEach(async () => {
  mockExistingFiles.clear();
  mockUndeletableFiles.clear();
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  db = createTestDb();
  await initDatabase(db);
  await insertTrip(db, makeTrip({ id: 'trip-1' }));
  await insertPoints(db, [makePoint({ tripId: 'trip-1' })]);
});

afterEach(() => {
  db.close();
  jest.restoreAllMocks();
});

test('deletes the trip, its points, photo rows and photo files', async () => {
  await insertPhoto(db, makePhoto({ id: 'a', uri: 'file:///a.jpg' }));
  await insertPhoto(db, makePhoto({ id: 'b', uri: 'file:///b.jpg' }));
  mockExistingFiles.add('file:///a.jpg').add('file:///b.jpg').add('file:///other.jpg');

  const result = await deleteTrip(db, 'trip-1');

  expect(result).toEqual({ failedFiles: 0 });
  expect(await getTripById(db, 'trip-1')).toBeNull();
  expect(await countPointsByTrip(db, 'trip-1')).toBe(0);
  expect(await getPhotosByTrip(db, 'trip-1')).toEqual([]);
  expect([...mockExistingFiles]).toEqual(['file:///other.jpg']);
});

test('a photo file that is already missing is not an error', async () => {
  await insertPhoto(db, makePhoto({ uri: 'file:///gone.jpg' }));

  expect(await deleteTrip(db, 'trip-1')).toEqual({ failedFiles: 0 });
});

test('the trip is deleted even when a photo file cannot be removed', async () => {
  await insertPhoto(db, makePhoto({ id: 'a', uri: 'file:///locked.jpg' }));
  await insertPhoto(db, makePhoto({ id: 'b', uri: 'file:///b.jpg' }));
  mockExistingFiles.add('file:///locked.jpg').add('file:///b.jpg');
  mockUndeletableFiles.add('file:///locked.jpg');

  const result = await deleteTrip(db, 'trip-1');

  expect(result).toEqual({ failedFiles: 1 });
  expect(await getTripById(db, 'trip-1')).toBeNull();
  expect(mockExistingFiles.has('file:///b.jpg')).toBe(false);
});
