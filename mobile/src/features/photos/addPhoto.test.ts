import { initDatabase } from '@/shared/db/database';
import { getPhotosByTrip } from '@/shared/db/photosRepository';
import { insertTrip } from '@/shared/db/tripsRepository';

import { makePoint, makeTrip } from '../../../test-utils/fixtures';
import { createTestDb, type TestDb } from '../../../test-utils/testDb';
import { addPhoto, normalizeCaption } from './addPhoto';
import { copyToAppStorage, deletePhotoFile } from './photoFiles';

jest.mock('./photoFiles', () => ({
  copyToAppStorage: jest.fn((_source: string, id: string) =>
    Promise.resolve(`file:///documents/photos/${id}.jpg`),
  ),
  deletePhotoFile: jest.fn(),
}));

const route = [
  makePoint({ latitude: 50, longitude: 14, timestamp: 1_000_000 }),
  makePoint({ latitude: 50.01, longitude: 14.01, timestamp: 2_000_000 }),
];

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

test('saves a camera photo at the route point recorded closest to now', async () => {
  const photo = await addPhoto(db, {
    tripId: 'trip-1',
    picked: { uri: 'file:///cache/picked.jpg', exif: null, source: 'camera' },
    caption: '  Výhled  ',
    points: route,
    now: 1_900_000,
  });

  expect(copyToAppStorage).toHaveBeenCalledWith('file:///cache/picked.jpg', photo.id);
  expect(await getPhotosByTrip(db, 'trip-1')).toEqual([
    {
      id: photo.id,
      tripId: 'trip-1',
      uri: `file:///documents/photos/${photo.id}.jpg`,
      latitude: 50.01,
      longitude: 14.01,
      takenAt: 1_900_000,
      caption: 'Výhled',
    },
  ]);
});

test('places a gallery photo by the position in its EXIF', async () => {
  const photo = await addPhoto(db, {
    tripId: 'trip-1',
    picked: {
      uri: 'file:///gallery/old.jpg',
      exif: { GPSLatitude: 50.0001, GPSLongitude: 14.0001 },
      source: 'gallery',
    },
    caption: '',
    points: route,
    now: 99_000_000,
  });

  expect(photo).toMatchObject({ latitude: 50, longitude: 14, takenAt: 1_000_000, caption: null });
});

test('keeps a photo without a known place, with no position', async () => {
  const photo = await addPhoto(db, {
    tripId: 'trip-1',
    picked: { uri: 'file:///gallery/old.jpg', exif: null, source: 'gallery' },
    caption: '',
    points: route,
    now: 99_000_000,
  });

  expect(photo).toMatchObject({ latitude: null, longitude: null, takenAt: 99_000_000 });
});

test('removes the copied file when the row can not be saved', async () => {
  jest.spyOn(console, 'warn').mockImplementation(() => {});

  await expect(
    addPhoto(db, {
      tripId: 'missing-trip',
      picked: { uri: 'file:///cache/picked.jpg', exif: null, source: 'camera' },
      caption: '',
      points: route,
      now: 1_900_000,
    }),
  ).rejects.toThrow();

  expect(deletePhotoFile).toHaveBeenCalledTimes(1);
});

test('normalizeCaption trims and turns an empty caption into null', () => {
  expect(normalizeCaption('  a  ')).toBe('a');
  expect(normalizeCaption('   ')).toBeNull();
});
