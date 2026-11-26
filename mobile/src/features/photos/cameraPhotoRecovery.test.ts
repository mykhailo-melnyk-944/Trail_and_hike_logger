import * as ImagePicker from 'expo-image-picker';
import Storage from 'expo-sqlite/kv-store';
import { Platform } from 'react-native';

import { initDatabase } from '@/shared/db/database';
import { getPhotosByTrip } from '@/shared/db/photosRepository';
import { insertPoints } from '@/shared/db/pointsRepository';
import { insertTrip } from '@/shared/db/tripsRepository';

import { makePoint, makeTrip } from '../../../test-utils/fixtures';
import { createTestDb, type TestDb } from '../../../test-utils/testDb';
import { forgetCameraTrip, rememberCameraTrip, restoreCameraPhoto } from './cameraPhotoRecovery';

jest.mock('./photoFiles', () => ({
  copyToAppStorage: jest.fn((_source: string, id: string) =>
    Promise.resolve(`file:///documents/photos/${id}.jpg`),
  ),
  deletePhotoFile: jest.fn(),
}));

const NOW = new Date(2026, 10, 1, 10, 0).getTime();
const pendingResult = jest.mocked(ImagePicker.getPendingResultAsync);

let db: TestDb;

beforeEach(async () => {
  jest.clearAllMocks();
  jest.replaceProperty(Platform, 'OS', 'android');
  forgetCameraTrip();
  db = createTestDb();
  await initDatabase(db);
  await insertTrip(db, makeTrip({ id: 'trip-1', name: 'Sněžka' }));
  await insertPoints(db, [makePoint({ tripId: 'trip-1', latitude: 50.7, timestamp: NOW - 1000 })]);
});

afterEach(() => {
  db.close();
  jest.restoreAllMocks();
});

test('saves the photo Android handed over after closing the app', async () => {
  rememberCameraTrip('trip-1');
  pendingResult.mockResolvedValueOnce({
    canceled: false,
    assets: [{ uri: 'file:///cache/camera.jpg', width: 100, height: 100, exif: null }],
  });

  expect(await restoreCameraPhoto(db, NOW)).toBe('Sněžka');

  const [photo] = await getPhotosByTrip(db, 'trip-1');
  expect(photo).toEqual(expect.objectContaining({ caption: null, takenAt: NOW, latitude: 50.7 }));
  expect(Storage.getItemSync('cameraPhotoTripId')).toBeNull();
});

test('does nothing when no camera was open', async () => {
  expect(await restoreCameraPhoto(db, NOW)).toBeNull();
  expect(pendingResult).not.toHaveBeenCalled();
});

test('does nothing when the camera was canceled or failed', async () => {
  rememberCameraTrip('trip-1');
  pendingResult.mockResolvedValueOnce({ canceled: true, assets: null });
  expect(await restoreCameraPhoto(db, NOW)).toBeNull();

  rememberCameraTrip('trip-1');
  pendingResult.mockResolvedValueOnce({ code: 'ERR', message: 'Camera failed' });
  expect(await restoreCameraPhoto(db, NOW)).toBeNull();

  expect(await getPhotosByTrip(db, 'trip-1')).toEqual([]);
});

test('drops the photo of a trip deleted in the meantime', async () => {
  rememberCameraTrip('deleted-trip');
  pendingResult.mockResolvedValueOnce({
    canceled: false,
    assets: [{ uri: 'file:///cache/camera.jpg', width: 100, height: 100, exif: null }],
  });

  expect(await restoreCameraPhoto(db, NOW)).toBeNull();
});

test('tries only once, even when saving fails', async () => {
  rememberCameraTrip('trip-1');
  pendingResult.mockRejectedValueOnce(new Error('native failure'));

  await expect(restoreCameraPhoto(db, NOW)).rejects.toThrow('native failure');
  expect(await restoreCameraPhoto(db, NOW)).toBeNull();
});

test('does nothing outside Android', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  rememberCameraTrip('trip-1');

  expect(await restoreCameraPhoto(db, NOW)).toBeNull();
  expect(pendingResult).not.toHaveBeenCalled();
});
