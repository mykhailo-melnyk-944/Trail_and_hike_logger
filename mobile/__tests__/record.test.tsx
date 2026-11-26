import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import Storage from 'expo-sqlite/kv-store';
import { Alert, AppState, type AppStateStatus } from 'react-native';

import * as battery from '@/features/tracking/batteryOptimization';
import { setFreshStart } from '@/features/tracking/recovery';
import { insertPoints } from '@/shared/db/pointsRepository';
import { insertRecordingTrip } from '@/shared/db/recordingRepository';

import { setMockDbSeed } from '../test-utils/expoSqliteMock';
import { makePoint } from '../test-utils/fixtures';
import { mockLocationAllowed, permission } from '../test-utils/location';

const NOW = new Date(2026, 10, 1, 10, 0).getTime();
const MINUTE = 60_000;

beforeEach(() => {
  jest.clearAllMocks();
  mockLocationAllowed();
  // The app has been running for a while, past the check for an interrupted recording.
  setFreshStart(false);
  // A fixed clock, so the running time on the screen is known.
  jest.spyOn(Date, 'now').mockReturnValue(NOW);
});

afterEach(() => {
  jest.restoreAllMocks();
});

// Started ten minutes ago; the two points are 0.01° of latitude (1.1 km) apart.
function seedRunningRecording() {
  setMockDbSeed(async (db) => {
    await insertRecordingTrip(db, {
      id: 'rec',
      name: 'Výlet',
      activityType: 'hike',
      startedAt: NOW - 10 * MINUTE,
    });
    await insertPoints(db, [
      makePoint({ tripId: 'rec', latitude: 50, altitude: 400, timestamp: NOW - 9 * MINUTE }),
      makePoint({ tripId: 'rec', latitude: 50.01, altitude: 412.4, timestamp: NOW - MINUTE }),
    ]);
  });
}

test('starts a recording after checking the permissions', async () => {
  await renderRouter('./app', { initialUrl: '/record' });

  await fireEvent.press(await screen.findByText('Start'));

  expect(await screen.findByText('Nahrává se')).toBeOnTheScreen();
  expect(screen.getByText('0:00:00')).toBeOnTheScreen();
  expect(screen.getByText('Čekám na signál GPS…')).toBeOnTheScreen();
  expect(Location.startLocationUpdatesAsync).toHaveBeenCalledTimes(1);
});

test('records the activity chosen before Start', async () => {
  await renderRouter('./app', { initialUrl: '/record' });

  expect(await screen.findByRole('radio', { name: 'Pěšky', checked: true })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('radio', { name: 'Kolo' }));
  expect(screen.getByRole('radio', { name: 'Kolo', checked: true })).toBeOnTheScreen();
  await fireEvent.press(screen.getByText('Start'));

  expect(await screen.findByText('Nahrává se')).toBeOnTheScreen();
  expect(screen.getByText('Kolo')).toBeOnTheScreen();
  expect(Location.startLocationUpdatesAsync).toHaveBeenCalledWith(
    expect.any(String),
    expect.objectContaining({ distanceInterval: 10 }),
  );
});

test('shows the time, distance, pace and altitude of a running recording', async () => {
  seedRunningRecording();

  await renderRouter('./app', { initialUrl: '/record' });

  expect(await screen.findByText('0:10:00')).toBeOnTheScreen();
  expect(screen.getByText('1,1 km')).toBeOnTheScreen();
  expect(screen.getByText('9:00 min/km')).toBeOnTheScreen();
  expect(screen.getByText('412 m')).toBeOnTheScreen();
  expect(screen.queryByText('Čekám na signál GPS…')).toBeNull();
});

test('shows the average and the highest speed in km/h when driving', async () => {
  setMockDbSeed(async (db) => {
    await insertRecordingTrip(db, {
      id: 'rec',
      name: 'Výlet',
      activityType: 'car',
      startedAt: NOW - 10 * MINUTE,
    });
    await insertPoints(db, [
      makePoint({ tripId: 'rec', latitude: 50, speed: 2.5, timestamp: NOW - 9 * MINUTE }),
      makePoint({ tripId: 'rec', latitude: 50.01, speed: 3, timestamp: NOW - MINUTE }),
    ]);
  });

  await renderRouter('./app', { initialUrl: '/record' });

  expect(await screen.findByText('Auto')).toBeOnTheScreen();
  // 1.1 km in 10 min, and 3 m/s at most.
  expect(screen.getByText('7 km/h')).toBeOnTheScreen();
  expect(screen.getByText('11 km/h')).toBeOnTheScreen();
  expect(screen.queryByText('Tempo')).toBeNull();
});

test('draws the recorded route on a map that follows the user', async () => {
  seedRunningRecording();

  await renderRouter('./app', { initialUrl: '/record' });

  await screen.findByText('0:10:00');
  expect(screen.getByTestId('geojson-source').props.data.geometry.coordinates).toEqual([
    [15.7399, 50],
    [15.7399, 50.01],
  ]);
  expect(screen.getByTestId('user-location')).toBeOnTheScreen();
  expect(screen.getByTestId('camera').props.trackUserLocation).toBe('default');
});

test('stops following when the map is moved and Vycentrovat follows again', async () => {
  seedRunningRecording();
  await renderRouter('./app', { initialUrl: '/record' });
  await screen.findByText('0:10:00');
  expect(screen.queryByText('Vycentrovat')).toBeNull();

  await fireEvent(screen.getByTestId('trip-map'), 'onRegionWillChange', {
    nativeEvent: { userInteraction: true },
  });

  expect(screen.getByTestId('camera').props.trackUserLocation).toBeUndefined();
  await fireEvent.press(screen.getByText('Vycentrovat'));

  expect(screen.getByTestId('camera').props.trackUserLocation).toBe('default');
  expect(screen.queryByText('Vycentrovat')).toBeNull();
});

test('pauses and continues the recording', async () => {
  seedRunningRecording();
  jest.mocked(Location.hasStartedLocationUpdatesAsync).mockResolvedValue(true);
  await renderRouter('./app', { initialUrl: '/record' });

  await fireEvent.press(await screen.findByText('Pauza'));

  expect(await screen.findByText('Pozastaveno')).toBeOnTheScreen();
  expect(Location.stopLocationUpdatesAsync).toHaveBeenCalledTimes(1);

  await fireEvent.press(screen.getByText('Pokračovat'));

  expect(await screen.findByText('Nahrává se')).toBeOnTheScreen();
  expect(Location.startLocationUpdatesAsync).toHaveBeenCalledTimes(1);
});

test('explains the background location once, then records either way', async () => {
  jest.mocked(Location.getBackgroundPermissionsAsync).mockResolvedValue(permission(false));
  await renderRouter('./app', { initialUrl: '/record' });

  await fireEvent.press(await screen.findByText('Start'));
  expect(await screen.findByText('Nahrávání se zhasnutým displejem')).toBeOnTheScreen();
  expect(Location.startLocationUpdatesAsync).not.toHaveBeenCalled();

  await fireEvent.press(screen.getByText('Teď ne'));
  await fireEvent.press(await screen.findByText('Pauza'));
  await fireEvent.press(await screen.findByText('Pokračovat'));

  expect(await screen.findByText('Nahrává se')).toBeOnTheScreen();
  expect(screen.queryByText('Nahrávání se zhasnutým displejem')).toBeNull();
  expect(Location.startLocationUpdatesAsync).toHaveBeenCalledTimes(2);
});

test('shows how to allow the location when it is denied', async () => {
  jest
    .mocked(Location.getForegroundPermissionsAsync)
    .mockResolvedValue(permission(false, { canAskAgain: false }));
  await renderRouter('./app', { initialUrl: '/record' });

  await fireEvent.press(await screen.findByText('Start'));

  expect(await screen.findByText('Přístup k poloze není povolený')).toBeOnTheScreen();
  expect(screen.getByText('Otevřít nastavení')).toBeOnTheScreen();
  expect(Location.startLocationUpdatesAsync).not.toHaveBeenCalled();

  await fireEvent.press(screen.getByText('Zpět'));

  expect(await screen.findByText('Start')).toBeOnTheScreen();
});

test('warns when the location is turned off during a recording', async () => {
  seedRunningRecording();
  jest.mocked(Location.hasServicesEnabledAsync).mockResolvedValue(false);

  await renderRouter('./app', { initialUrl: '/record' });

  expect(await screen.findByText(/Poloha v telefonu je vypnutá/)).toBeOnTheScreen();
});

describe('vibration', () => {
  test('confirms Start with a success vibration', async () => {
    await renderRouter('./app', { initialUrl: '/record' });

    await fireEvent.press(await screen.findByText('Start'));

    expect(await screen.findByText('Nahrává se')).toBeOnTheScreen();
    expect(Haptics.notificationAsync).toHaveBeenCalledWith(
      Haptics.NotificationFeedbackType.Success,
    );
  });

  test('confirms Pauza, Pokračovat and Stop', async () => {
    seedRunningRecording();
    jest.mocked(Location.hasStartedLocationUpdatesAsync).mockResolvedValue(true);
    await renderRouter('./app', { initialUrl: '/record' });

    await fireEvent.press(await screen.findByText('Pauza'));
    expect(await screen.findByText('Pozastaveno')).toBeOnTheScreen();
    expect(Haptics.impactAsync).toHaveBeenLastCalledWith(Haptics.ImpactFeedbackStyle.Medium);

    await fireEvent.press(screen.getByText('Pokračovat'));
    expect(await screen.findByText('Nahrává se')).toBeOnTheScreen();
    expect(Haptics.notificationAsync).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByText('Stop'));
    expect(screen).toHavePathname('/recording-summary');
    expect(Haptics.impactAsync).toHaveBeenLastCalledWith(Haptics.ImpactFeedbackStyle.Heavy);
  });

  test('does not vibrate when Start fails', async () => {
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    jest.mocked(Location.startLocationUpdatesAsync).mockRejectedValueOnce(new Error('no GPS'));
    await renderRouter('./app', { initialUrl: '/record' });

    await fireEvent.press(await screen.findByText('Start'));

    expect(Alert.alert).toHaveBeenCalledWith('Nahrávání se nepodařilo spustit', expect.any(String));
    expect(Haptics.notificationAsync).not.toHaveBeenCalled();
  });
});

describe('battery optimization', () => {
  beforeEach(() => {
    Storage.removeItemSync('batteryWarningDismissed');
  });

  test('warns before Start and opens the battery settings', async () => {
    jest.spyOn(battery, 'isBatteryOptimized').mockReturnValue(true);
    const open = jest.spyOn(battery, 'openBatterySettings').mockResolvedValue();
    await renderRouter('./app', { initialUrl: '/record' });

    expect(await screen.findByText('Úspora baterie může záznam ukončit')).toBeOnTheScreen();
    await fireEvent.press(screen.getByText('Otevřít nastavení baterie'));

    expect(open).toHaveBeenCalledTimes(1);
  });

  test('says nothing when the app may run without limits', async () => {
    jest.spyOn(battery, 'isBatteryOptimized').mockReturnValue(false);
    await renderRouter('./app', { initialUrl: '/record' });

    expect(await screen.findByText('Start')).toBeOnTheScreen();
    expect(screen.queryByText('Úspora baterie může záznam ukončit')).toBeNull();
  });

  test('hides the warning after the user turned the optimization off in the settings', async () => {
    const optimized = jest.spyOn(battery, 'isBatteryOptimized').mockReturnValue(true);
    let onChange: ((state: AppStateStatus) => void) | undefined;
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
      onChange = listener as (state: AppStateStatus) => void;
      return { remove: jest.fn() } as never;
    });
    await renderRouter('./app', { initialUrl: '/record' });
    expect(await screen.findByText('Úspora baterie může záznam ukončit')).toBeOnTheScreen();

    optimized.mockReturnValue(false);
    await act(async () => onChange?.('active'));

    expect(screen.queryByText('Úspora baterie může záznam ukončit')).toBeNull();
  });

  test('Nepřipomínat hides it for good', async () => {
    jest.spyOn(battery, 'isBatteryOptimized').mockReturnValue(true);
    await renderRouter('./app', { initialUrl: '/record' });

    await fireEvent.press(await screen.findByText('Nepřipomínat'));

    expect(screen.queryByText('Úspora baterie může záznam ukončit')).toBeNull();
    expect(Storage.getItemSync('batteryWarningDismissed')).toBe('true');
  });
});
