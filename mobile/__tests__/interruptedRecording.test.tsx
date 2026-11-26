import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { act, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { Alert, type AlertButton, Platform } from 'react-native';

import { rememberCameraTrip } from '@/features/photos/cameraPhotoRecovery';
import { setFreshStart } from '@/features/tracking/recovery';
import { insertPoints } from '@/shared/db/pointsRepository';
import { insertRecordingTrip } from '@/shared/db/recordingRepository';
import { insertTrip } from '@/shared/db/tripsRepository';

import { setMockDbSeed } from '../test-utils/expoSqliteMock';
import { makePoint, makeTrip } from '../test-utils/fixtures';
import { mockLocationAllowed } from '../test-utils/location';

jest.mock('@/features/photos/photoFiles', () => ({
  copyToAppStorage: jest.fn((_source: string, id: string) =>
    Promise.resolve(`file:///documents/photos/${id}.jpg`),
  ),
  deletePhotoFile: jest.fn(),
}));

const NOW = new Date(2026, 10, 1, 10, 0).getTime();
const MINUTE = 60_000;

let alert: jest.SpiedFunction<typeof Alert.alert>;

beforeEach(() => {
  jest.clearAllMocks();
  mockLocationAllowed();
  // The app starts again while the location updates of a recording are still registered.
  setFreshStart(true);
  jest.mocked(Location.hasStartedLocationUpdatesAsync).mockResolvedValue(true);
  jest.spyOn(Date, 'now').mockReturnValue(NOW);
  alert = jest.spyOn(Alert, 'alert');
  // Started 30 minutes ago, but the last point was saved 20 minutes ago.
  setMockDbSeed(async (db) => {
    await insertRecordingTrip(db, {
      id: 'rec',
      name: 'Výlet 1. 11. 2026',
      activityType: 'hike',
      startedAt: NOW - 30 * MINUTE,
    });
    await insertPoints(db, [
      makePoint({ tripId: 'rec', latitude: 50, timestamp: NOW - 29 * MINUTE }),
      makePoint({ tripId: 'rec', latitude: 50.01, timestamp: NOW - 20 * MINUTE }),
    ]);
  });
});

afterEach(() => {
  jest.restoreAllMocks();
});

async function answerPrompt(answer: string) {
  await waitFor(() => expect(alert).toHaveBeenCalled());
  expect(alert.mock.calls[0][0]).toBe('Nedokončený záznam');
  const buttons: AlertButton[] = alert.mock.calls[0][2] ?? [];
  await act(async () => {
    buttons.find((button) => button.text === answer)?.onPress?.();
  });
}

test('offers to save a recording that the app was closed during', async () => {
  await renderRouter('./app', { initialUrl: '/' });

  await answerPrompt('Uložit');

  expect(screen).toHavePathname('/recording-summary');
  // Paused at the last saved point: 10 minutes of recording, not 30.
  expect(await screen.findByText('10 min')).toBeOnTheScreen();
  expect(Location.stopLocationUpdatesAsync).toHaveBeenCalledTimes(1);
});

test('does not let the prompt be dismissed without an answer', async () => {
  await renderRouter('./app', { initialUrl: '/' });

  await waitFor(() => expect(alert).toHaveBeenCalled());
  expect(alert.mock.calls[0][3]).toEqual({ cancelable: false });
});

test('continues an interrupted recording', async () => {
  await renderRouter('./app', { initialUrl: '/' });

  await answerPrompt('Pokračovat');

  expect(await screen.findByText('Nahrává se')).toBeOnTheScreen();
  expect(screen).toHavePathname('/record');
  expect(screen.getByText('0:10:00')).toBeOnTheScreen();
  expect(Location.startLocationUpdatesAsync).toHaveBeenCalledTimes(1);
});

// Android closed the app while its camera was open for the given trip, and hands the photo over.
function cameraPhotoLeft(tripId: string) {
  jest.replaceProperty(Platform, 'OS', 'android');
  rememberCameraTrip(tripId);
  jest.mocked(ImagePicker.getPendingResultAsync).mockResolvedValueOnce({
    canceled: false,
    assets: [{ uri: 'file:///cache/camera.jpg', width: 100, height: 100, exif: null }],
  });
}

test('saves a photo taken while Android closed the app and says so', async () => {
  setMockDbSeed(async (db) => {
    await insertTrip(db, makeTrip({ id: 'trip-1', name: 'Sněžka' }));
  });
  cameraPhotoLeft('trip-1');
  await renderRouter('./app', { initialUrl: '/' });

  await waitFor(() => expect(alert).toHaveBeenCalled());
  expect(alert).toHaveBeenCalledTimes(1);
  expect(alert.mock.calls[0][0]).toBe('Fotka z fotoaparátu');
  expect(alert.mock.calls[0][1]).toContain('k výletu „Sněžka“ bez popisku');
});

test('tells about the saved photo in the prompt of the interrupted recording', async () => {
  cameraPhotoLeft('rec');
  await renderRouter('./app', { initialUrl: '/' });

  await answerPrompt('Uložit');

  expect(alert).toHaveBeenCalledTimes(1);
  expect(alert.mock.calls[0][1]).toContain('Fotka z fotoaparátu je uložená k výletu');
  expect(screen).toHavePathname('/recording-summary');
});
