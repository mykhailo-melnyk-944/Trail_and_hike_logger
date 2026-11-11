import * as Location from 'expo-location';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Alert, type AlertButton } from 'react-native';

import { setFreshStart } from '@/features/tracking/recovery';
import type { Db } from '@/shared/db/database';
import { insertPoints } from '@/shared/db/pointsRepository';
import { insertRecordingTrip, pauseTripRecording } from '@/shared/db/recordingRepository';

import { setMockDbSeed } from '../test-utils/expoSqliteMock';
import { makePoint } from '../test-utils/fixtures';
import { mockLocationAllowed } from '../test-utils/location';

const NOW = new Date(2026, 10, 1, 10, 0).getTime();
const MINUTE = 60_000;

beforeEach(() => {
  jest.clearAllMocks();
  mockLocationAllowed();
  // The app has been running for a while, past the check for an interrupted recording.
  setFreshStart(false);
  jest.spyOn(Date, 'now').mockReturnValue(NOW);
});

afterEach(() => {
  jest.restoreAllMocks();
});

// Started ten minutes ago with 1.1 km (0.01° of latitude) and a 12 m climb.
async function seedRecording(db: Db) {
  await insertRecordingTrip(db, {
    id: 'rec',
    name: 'Výlet 1. 11. 2026',
    activityType: 'hike',
    startedAt: NOW - 10 * MINUTE,
  });
  await insertPoints(db, [
    makePoint({ tripId: 'rec', latitude: 50, altitude: 400, timestamp: NOW - 9 * MINUTE }),
    makePoint({ tripId: 'rec', latitude: 50.01, altitude: 412.4, timestamp: NOW - MINUTE }),
  ]);
}

test('Stop pauses the recording and shows its summary', async () => {
  setMockDbSeed(seedRecording);
  jest.mocked(Location.hasStartedLocationUpdatesAsync).mockResolvedValue(true);
  await renderRouter('./app', { initialUrl: '/record' });

  await fireEvent.press(await screen.findByText('Stop'));

  expect(await screen.findByText('1,1 km')).toBeOnTheScreen();
  expect(screen).toHavePathname('/recording-summary');
  expect(Location.stopLocationUpdatesAsync).toHaveBeenCalledTimes(1);
  expect(screen.getByText('10 min')).toBeOnTheScreen();
  expect(screen.getByText('9:00 min/km')).toBeOnTheScreen();
  expect(screen.getByText('12 m')).toBeOnTheScreen();
  expect(screen.getByLabelText('Název výletu').props.value).toBe('Výlet 1. 11. 2026');
});

test('saves the trip under the given name and opens its detail', async () => {
  setMockDbSeed(async (db) => {
    await seedRecording(db);
    await pauseTripRecording(db, 'rec', NOW);
  });
  await renderRouter('./app', { initialUrl: '/recording-summary' });

  await fireEvent.changeText(await screen.findByLabelText('Název výletu'), 'Okruh kolem Petřína');
  await fireEvent.press(screen.getByText('Uložit výlet'));

  expect(await screen.findByText('Okruh kolem Petřína')).toBeOnTheScreen();
  expect(screen).toHavePathname('/trip/rec');
  expect(screen.getByText('1,1 km')).toBeOnTheScreen();
  expect(screen.queryByText(/nebyl dokončen/)).toBeNull();
});

test('does not save a trip without a name', async () => {
  setMockDbSeed(async (db) => {
    await seedRecording(db);
    await pauseTripRecording(db, 'rec', NOW);
  });
  await renderRouter('./app', { initialUrl: '/recording-summary' });

  await fireEvent.changeText(await screen.findByLabelText('Název výletu'), '   ');
  await fireEvent.press(screen.getByText('Uložit výlet'));

  expect(await screen.findByText('Zadejte název výletu.')).toBeOnTheScreen();
  expect(screen).toHavePathname('/recording-summary');
});

test('discards the recording after confirmation', async () => {
  setMockDbSeed(async (db) => {
    await seedRecording(db);
    await pauseTripRecording(db, 'rec', NOW);
  });
  const alert = jest.spyOn(Alert, 'alert');
  await renderRouter('./app', { initialUrl: '/record' });
  await fireEvent.press(await screen.findByText('Stop'));

  await fireEvent.press(await screen.findByText('Zahodit záznam'));
  const buttons: AlertButton[] = alert.mock.calls[0][2] ?? [];
  await act(async () => {
    buttons.find((button) => button.text === 'Zahodit')?.onPress?.();
  });

  expect(await screen.findByText('Start')).toBeOnTheScreen();
  expect(screen).toHavePathname('/record');
});
