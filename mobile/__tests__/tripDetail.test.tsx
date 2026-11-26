import { router } from 'expo-router';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Alert } from 'react-native';

import * as pointsRepository from '@/shared/db/pointsRepository';
import { insertPoints } from '@/shared/db/pointsRepository';
import { insertTrip } from '@/shared/db/tripsRepository';

import { setMockDbSeed } from '../test-utils/expoSqliteMock';
import { makePoint, makeTrip } from '../test-utils/fixtures';

test('shows the details of a saved trip', async () => {
  setMockDbSeed(async (db) => {
    await insertTrip(
      db,
      makeTrip({
        id: 'trip-1',
        name: 'Sněžka',
        activityType: 'hike',
        startedAt: new Date(2026, 9, 28, 9, 5).getTime(),
        endedAt: new Date(2026, 9, 28, 13, 40).getTime(),
        distanceMeters: 12_300,
        durationMs: (4 * 60 + 10) * 60_000,
        note: 'Na vrcholu mlha',
      }),
    );
    await insertPoints(db, [makePoint({ timestamp: 1 }), makePoint({ timestamp: 2 })]);
  });

  await renderRouter('./app', { initialUrl: '/trip/trip-1' });

  expect(await screen.findByText('Sněžka')).toBeOnTheScreen();
  expect(screen.getByText('28. 10. 2026')).toBeOnTheScreen();
  expect(screen.getByText('9:05 – 13:40')).toBeOnTheScreen();
  expect(screen.getByText('Pěšky')).toBeOnTheScreen();
  expect(screen.getByText('12,3 km')).toBeOnTheScreen();
  expect(screen.getByText('4 h 10 min')).toBeOnTheScreen();
  expect(screen.getByText('2')).toBeOnTheScreen();
  expect(screen.getByText('Na vrcholu mlha')).toBeOnTheScreen();
  expect(screen.queryByText(/nebyl dokončen/)).toBeNull();
});

test('shows the whole route with its start and finish on the map', async () => {
  setMockDbSeed(async (db) => {
    await insertTrip(db, makeTrip({ id: 'trip-1' }));
    await insertPoints(db, [
      makePoint({ latitude: 50, longitude: 14, timestamp: 1 }),
      makePoint({ latitude: 50.02, longitude: 14.01, timestamp: 2 }),
      makePoint({ latitude: 50.01, longitude: 14.03, timestamp: 3 }),
    ]);
  });

  await renderRouter('./app', { initialUrl: '/trip/trip-1' });

  await screen.findByText('Sněžka');
  expect(screen.getByTestId('geojson-source').props.data.geometry.coordinates).toHaveLength(3);
  expect(screen.getByTestId('camera').props.initialViewState.bounds).toEqual([
    14, 50, 14.03, 50.02,
  ]);
  const markers = screen.getAllByTestId('marker');
  expect(markers.map((marker) => [marker.props.id, marker.props.lngLat])).toEqual([
    ['start', [14, 50]],
    ['finish', [14.03, 50.01]],
  ]);
});

test('says so when the trip has no route', async () => {
  setMockDbSeed(async (db) => {
    await insertTrip(db, makeTrip({ id: 'trip-1' }));
  });

  await renderRouter('./app', { initialUrl: '/trip/trip-1' });

  expect(await screen.findByText('Výlet nemá zaznamenanou trasu.')).toBeOnTheScreen();
  expect(screen.queryByTestId('trip-map')).toBeNull();
});

test('warns when the recording of the trip was interrupted', async () => {
  setMockDbSeed(async (db) => {
    await insertTrip(db, makeTrip({ id: 'trip-1', status: 'recording', endedAt: null }));
  });

  await renderRouter('./app', { initialUrl: '/trip/trip-1' });

  expect(await screen.findByText('Záznam tohoto výletu nebyl dokončen.')).toBeOnTheScreen();
});

test('says so when the trip does not exist', async () => {
  await renderRouter('./app', { initialUrl: '/trip/missing' });

  expect(await screen.findByText(/Výlet nebyl nalezen/)).toBeOnTheScreen();
});

describe('editing', () => {
  beforeEach(() => {
    setMockDbSeed(async (db) => {
      await insertTrip(db, makeTrip({ id: 'trip-1', name: 'Sněžka', note: null }));
    });
  });

  test('renames the trip and adds a note', async () => {
    await renderRouter('./app', { initialUrl: '/trip/trip-1' });
    await fireEvent.press(await screen.findByText('Upravit název a poznámku'));

    await fireEvent.changeText(screen.getByLabelText('Název'), '  Sněžka z Pece  ');
    await fireEvent.changeText(screen.getByLabelText('Poznámka'), 'Krásný výhled');
    await fireEvent.press(screen.getByText('Uložit'));

    expect(await screen.findByText('Sněžka z Pece')).toBeOnTheScreen();
    expect(screen.getByText('Krásný výhled')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Název')).toBeNull();
  });

  test('shows an error and keeps the form open when the name is empty', async () => {
    await renderRouter('./app', { initialUrl: '/trip/trip-1' });
    await fireEvent.press(await screen.findByText('Upravit název a poznámku'));

    await fireEvent.changeText(screen.getByLabelText('Název'), '   ');
    await fireEvent.press(screen.getByText('Uložit'));

    expect(screen.getByText('Zadejte název výletu.')).toBeOnTheScreen();
    expect(screen.getByLabelText('Název')).toBeOnTheScreen();
  });

  test('cancel discards the changes', async () => {
    await renderRouter('./app', { initialUrl: '/trip/trip-1' });
    await fireEvent.press(await screen.findByText('Upravit název a poznámku'));

    await fireEvent.changeText(screen.getByLabelText('Název'), 'Jiný název');
    await fireEvent.press(screen.getByText('Zrušit'));

    expect(screen.getByText('Sněžka')).toBeOnTheScreen();
    expect(screen.queryByText('Jiný název')).toBeNull();
  });
});

describe('deleting', () => {
  type AlertButtons = Parameters<typeof Alert.alert>[2];

  // Alert is a native dialog; the test reads its buttons and presses one itself.
  function pressAlertButton(text: string) {
    const buttons: AlertButtons = jest.mocked(Alert.alert).mock.lastCall?.[2];
    const button = buttons?.find((candidate) => candidate.text === text);
    if (!button?.onPress) throw new Error(`Alert has no button "${text}"`);
    button.onPress();
  }

  beforeEach(() => {
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    setMockDbSeed(async (db) => {
      await insertTrip(db, makeTrip({ id: 'trip-1', name: 'Sněžka' }));
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('asks first, then deletes the trip and returns to the list', async () => {
    await renderRouter('./app', { initialUrl: '/' });
    await fireEvent.press(await screen.findByText('Sněžka'));
    await fireEvent.press(await screen.findByText('Smazat výlet'));

    expect(Alert.alert).toHaveBeenCalledWith(
      'Smazat výlet?',
      expect.stringContaining('Sněžka'),
      expect.any(Array),
    );

    await act(async () => pressAlertButton('Smazat'));

    expect(await screen.findByText('Zatím žádné výlety')).toBeOnTheScreen();
    expect(screen).toHavePathname('/');
  });

  test('cancelling the dialog keeps the trip', async () => {
    await renderRouter('./app', { initialUrl: '/trip/trip-1' });
    await fireEvent.press(await screen.findByText('Smazat výlet'));

    expect(jest.mocked(Alert.alert).mock.lastCall?.[2]).toContainEqual(
      expect.objectContaining({ text: 'Zrušit', style: 'cancel' }),
    );
    expect(screen.getByText('Sněžka')).toBeOnTheScreen();
  });
});

test('shows the average and the highest speed of a car trip instead of the pace', async () => {
  setMockDbSeed(async (db) => {
    await insertTrip(
      db,
      makeTrip({
        id: 'trip-1',
        activityType: 'car',
        distanceMeters: 54_000,
        durationMs: 3_600_000,
      }),
    );
    await insertPoints(db, [
      makePoint({ speed: 25, timestamp: 1 }),
      makePoint({ speed: 33, timestamp: 2 }),
    ]);
  });

  await renderRouter('./app', { initialUrl: '/trip/trip-1' });

  expect(await screen.findByText('54 km/h')).toBeOnTheScreen();
  // 33 m/s
  expect(screen.getByText('119 km/h')).toBeOnTheScreen();
  expect(screen.queryByText('Tempo')).toBeNull();
});

test('reads the route only once when coming back to the trip', async () => {
  setMockDbSeed(async (db) => {
    await insertTrip(db, makeTrip({ id: 'trip-1', name: 'Sněžka' }));
    await insertPoints(db, [makePoint({ timestamp: 1 }), makePoint({ timestamp: 2 })]);
  });
  const readRoute = jest.spyOn(pointsRepository, 'getPointsByTrip');
  await renderRouter('./app', { initialUrl: '/trip/trip-1' });
  expect(await screen.findByText('Sněžka')).toBeOnTheScreen();

  // Away to another screen and back on the detail.
  await act(async () => router.push('/offline-maps'));
  expect(screen).toHavePathname('/offline-maps');
  await act(async () => router.back());
  expect(screen).toHavePathname('/trip/trip-1');

  expect(await screen.findByText('Sněžka')).toBeOnTheScreen();
  expect(screen.getByTestId('trip-map')).toBeOnTheScreen();
  expect(readRoute).toHaveBeenCalledTimes(1);
  readRoute.mockRestore();
});
