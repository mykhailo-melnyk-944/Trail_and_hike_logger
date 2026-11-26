import * as Location from 'expo-location';
import { act, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { Alert, type AlertButton } from 'react-native';

import { setFreshStart } from '@/features/tracking/recovery';
import { insertPoints } from '@/shared/db/pointsRepository';
import { insertRecordingTrip } from '@/shared/db/recordingRepository';

import { setMockDbSeed } from '../test-utils/expoSqliteMock';
import { makePoint } from '../test-utils/fixtures';
import { mockLocationAllowed } from '../test-utils/location';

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
