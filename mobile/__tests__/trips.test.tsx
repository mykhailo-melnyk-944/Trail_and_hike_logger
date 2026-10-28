import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import { insertTrip } from '@/shared/db/tripsRepository';

import { setMockDbSeed } from '../test-utils/expoSqliteMock';
import { makeTrip } from '../test-utils/fixtures';

test('shows the empty state when there are no trips', async () => {
  await renderRouter('./app', { initialUrl: '/' });

  expect(await screen.findByText('Zatím žádné výlety')).toBeOnTheScreen();
});

test('lists saved trips newest first with their details', async () => {
  setMockDbSeed(async (db) => {
    await insertTrip(
      db,
      makeTrip({ id: 'old', name: 'Ještěd', startedAt: 1000, distanceMeters: 800 }),
    );
    await insertTrip(
      db,
      makeTrip({
        id: 'new',
        name: 'Sněžka',
        startedAt: new Date(2026, 9, 28).getTime(),
        distanceMeters: 5400,
        durationMs: 65 * 60_000,
      }),
    );
  });

  await renderRouter('./app', { initialUrl: '/' });

  const names = await screen.findAllByText(/Sněžka|Ještěd/);
  expect(names.map((node) => node.props.children)).toEqual(['Sněžka', 'Ještěd']);
  expect(screen.getByText('28. 10. 2026')).toBeOnTheScreen();
  expect(screen.getByText('5,4 km')).toBeOnTheScreen();
  expect(screen.getByText('1 h 05 min')).toBeOnTheScreen();
});

test('opens the trip detail when a trip is tapped', async () => {
  setMockDbSeed(async (db) => {
    await insertTrip(db, makeTrip({ id: 'trip-42', name: 'Sněžka' }));
  });
  await renderRouter('./app', { initialUrl: '/' });

  await fireEvent.press(await screen.findByText('Sněžka'));

  expect(screen).toHavePathname('/trip/trip-42');
});

test('the dev button inserts a sample trip into the list', async () => {
  await renderRouter('./app', { initialUrl: '/' });

  await fireEvent.press(await screen.findByText('Vložit ukázkový výlet (dev)'));

  expect(await screen.findByText('Ukázkový výlet – Petřín')).toBeOnTheScreen();
  expect(screen.getByText('6,3 km')).toBeOnTheScreen();
});
