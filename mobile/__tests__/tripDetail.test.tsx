import { renderRouter, screen } from 'expo-router/testing-library';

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
  expect(screen.getByText('Turistika')).toBeOnTheScreen();
  expect(screen.getByText('12,3 km')).toBeOnTheScreen();
  expect(screen.getByText('4 h 10 min')).toBeOnTheScreen();
  expect(screen.getByText('2')).toBeOnTheScreen();
  expect(screen.getByText('Na vrcholu mlha')).toBeOnTheScreen();
  expect(screen.queryByText(/nebyl dokončen/)).toBeNull();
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
