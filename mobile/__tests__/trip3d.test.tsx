import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import { insertPoints } from '@/shared/db/pointsRepository';
import { insertTrip } from '@/shared/db/tripsRepository';

import { setMockDbSeed } from '../test-utils/expoSqliteMock';
import { makePoint, makeTrip } from '../test-utils/fixtures';

function seedTrip(pointCount = 3) {
  setMockDbSeed(async (db) => {
    await insertTrip(db, makeTrip({ id: 'trip-1' }));
    await insertPoints(
      db,
      Array.from({ length: pointCount }, (_, i) =>
        makePoint({ latitude: 50 + i * 0.01, longitude: 14 + (i % 2) * 0.01, timestamp: i + 1 }),
      ),
    );
  });
}

// What the page inside the WebView would send to the app.
async function pageSends(message: object) {
  const webView = screen.getByTestId('terrain-webview');
  await act(() => webView.props.onMessage({ nativeEvent: { data: JSON.stringify(message) } }));
}

beforeEach(() => {
  jest.mocked(fetch).mockResolvedValue({ ok: true } as Response);
});

test('opens the route in 3D from the trip detail', async () => {
  seedTrip();
  await renderRouter('./app', { initialUrl: '/trip/trip-1' });

  await fireEvent.press(await screen.findByText('Zobrazit ve 3D'));
  expect(screen).toHavePathname('/trip/3d/trip-1');

  const webView = await screen.findByTestId('terrain-webview');
  expect(webView.props.source.html).toContain('[[14,50],[14.01,50.01],[14,50.02]]');
});

test('has no 3D button for a trip without a route line', async () => {
  seedTrip(1);
  await renderRouter('./app', { initialUrl: '/trip/trip-1' });

  await screen.findByText('Sněžka');
  expect(screen.queryByText('Zobrazit ve 3D')).toBeNull();
});

test('covers the map until the page says it is drawn', async () => {
  seedTrip();
  await renderRouter('./app', { initialUrl: '/trip/3d/trip-1' });

  expect(await screen.findByText('Načítám 3D mapu…')).toBeOnTheScreen();
  await pageSends({ type: 'loaded' });
  expect(screen.queryByText('Načítám 3D mapu…')).toBeNull();
});

test('explains a failed map and loads it again on retry', async () => {
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  seedTrip();
  await renderRouter('./app', { initialUrl: '/trip/3d/trip-1' });

  await screen.findByTestId('terrain-webview');
  await pageSends({ type: 'error', reason: 'script' });
  expect(screen.getByText(/3D mapu se nepodařilo načíst/)).toBeOnTheScreen();
  expect(screen.queryByTestId('terrain-webview')).toBeNull();

  await fireEvent.press(screen.getByText('Zkusit znovu'));
  expect(screen.getByTestId('terrain-webview')).toBeOnTheScreen();
  expect(screen.getByText('Načítám 3D mapu…')).toBeOnTheScreen();
});

test('keeps a drawn map and only warns when some tiles fail later', async () => {
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  seedTrip();
  await renderRouter('./app', { initialUrl: '/trip/3d/trip-1' });

  await screen.findByTestId('terrain-webview');
  await pageSends({ type: 'loaded' });
  await pageSends({ type: 'error', reason: 'tile' });

  expect(screen.getByTestId('terrain-webview')).toBeOnTheScreen();
  expect(screen.getByText(/Část mapy se nenačetla/)).toBeOnTheScreen();
});

test('says that 3D needs internet when offline', async () => {
  jest.mocked(fetch).mockRejectedValue(new TypeError('Network request failed'));
  seedTrip();
  await renderRouter('./app', { initialUrl: '/trip/3d/trip-1' });

  expect(await screen.findByText(/3D pohled potřebuje internet/)).toBeOnTheScreen();
  expect(screen.queryByTestId('terrain-webview')).toBeNull();
});
