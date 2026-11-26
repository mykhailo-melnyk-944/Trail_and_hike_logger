import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Alert } from 'react-native';

import { canDownloadOffline } from '@/features/map/offline/mapHttpClient';

import { mapMethods, OfflineManager } from '../test-utils/maplibreMock';

type AlertButtons = Parameters<typeof Alert.alert>[2];

function pressAlertButton(text: string) {
  const buttons: AlertButtons = jest.mocked(Alert.alert).mock.lastCall?.[2];
  const button = buttons?.find((candidate) => candidate.text === text);
  if (!button?.onPress) throw new Error(`Alert has no button "${text}"`);
  button.onPress();
}

function status(state: 'inactive' | 'active' | 'complete', percentage: number, bytes = 0) {
  return {
    id: 'pack-1',
    state,
    percentage,
    completedResourceCount: 0,
    completedResourceSize: bytes,
    completedTileCount: 0,
    completedTileSize: 0,
    requiredResourceCount: 0,
  };
}

function fakePack(name: string, packStatus: ReturnType<typeof status>) {
  return {
    id: packStatus.id,
    metadata: { name, createdAt: new Date(2026, 10, 20).getTime() },
    bounds: [15.7, 50.71, 15.77, 50.75],
    status: () => Promise.resolve(packStatus),
    pause: jest.fn(() => Promise.resolve()),
    resume: jest.fn(() => Promise.resolve()),
  };
}

// The map has loaded and reports what is on the screen.
async function mapLoaded() {
  await act(() => screen.getByTestId('trip-map').props.onDidFinishLoadingMap());
}

// The progress listener the screen gave to createPack.
function progressListener() {
  const listener = (OfflineManager.createPack.mock.lastCall as unknown[] | undefined)?.[1];
  if (typeof listener !== 'function') throw new Error('No download was started');
  return listener as (pack: unknown, packStatus: unknown) => void;
}

beforeEach(() => {
  jest.clearAllMocks();
  OfflineManager.getPacks.mockResolvedValue([]);
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

test('Nastavení leads to the offline maps', async () => {
  await renderRouter('./app', { initialUrl: '/settings' });

  await fireEvent.press(await screen.findByText('Offline mapy'));

  expect(screen).toHavePathname('/offline-maps');
});

test('estimates the visible area and downloads it with its name', async () => {
  await renderRouter('./app', { initialUrl: '/offline-maps' });
  await screen.findByText('Stáhnout oblast');

  await mapLoaded();
  expect(screen.getByText(/^Přibližně .* dlaždic\)/)).toBeOnTheScreen();

  await fireEvent.changeText(screen.getByLabelText('Název oblasti'), 'Krkonoše');
  await fireEvent.press(screen.getByText('Stáhnout oblast'));

  expect(OfflineManager.createPack).toHaveBeenCalledWith(
    expect.objectContaining({
      mapStyle: 'https://tiles.openfreemap.org/styles/liberty',
      bounds: [15.7, 50.71, 15.77, 50.75],
      minZoom: 8,
      maxZoom: 14,
      metadata: expect.objectContaining({ name: 'Krkonoše' }),
    }),
    expect.any(Function),
    expect.any(Function),
  );

  await act(async () =>
    progressListener()(fakePack('Krkonoše', status('active', 40)), status('active', 40)),
  );
  expect(screen.getByText(/Stahuje se · 40 %/)).toBeOnTheScreen();
  expect(screen.getByText('Stahuje se…')).toBeOnTheScreen();
});

test('refuses an area too big for one download', async () => {
  await renderRouter('./app', { initialUrl: '/offline-maps' });
  await screen.findByText('Stáhnout oblast');

  // The whole of Czechia.
  await fireEvent(screen.getByTestId('trip-map'), 'onRegionDidChange', {
    nativeEvent: { bounds: [12.09, 48.55, 18.86, 51.06] },
  });

  expect(screen.getByText(/Výřez je příliš velký/)).toBeOnTheScreen();
  await fireEvent.press(screen.getByText('Stáhnout oblast'));
  expect(OfflineManager.createPack).not.toHaveBeenCalled();
});

test('stops and removes a download that grows over 50 MB', async () => {
  await renderRouter('./app', { initialUrl: '/offline-maps' });
  await screen.findByText('Stáhnout oblast');
  await mapLoaded();
  await fireEvent.press(screen.getByText('Stáhnout oblast'));

  const tooBig = status('active', 70, 50_000_001);
  await act(async () => progressListener()(fakePack('Praha', tooBig), tooBig));

  expect(OfflineManager.deletePack).toHaveBeenCalledWith('pack-1');
  expect(Alert.alert).toHaveBeenCalledWith(
    'Stahování se nepodařilo',
    expect.stringContaining('50 MB'),
  );
});

test('lists downloaded areas and deletes one after confirming', async () => {
  OfflineManager.getPacks.mockResolvedValue([
    fakePack('Krkonoše', status('complete', 100, 12_300_000)),
  ] as never);
  await renderRouter('./app', { initialUrl: '/offline-maps' });

  expect(await screen.findByText('Krkonoše')).toBeOnTheScreen();
  expect(screen.getByText('20. 11. 2026 · Staženo · 12,3 MB')).toBeOnTheScreen();

  await fireEvent.press(screen.getByText('Smazat'));
  OfflineManager.getPacks.mockResolvedValue([]);
  await act(async () => pressAlertButton('Smazat'));

  expect(OfflineManager.deletePack).toHaveBeenCalledWith('pack-1');
  expect(await screen.findByText(/Zatím žádné/)).toBeOnTheScreen();
});

test('offers no downloads when the map HTTP client is not set', async () => {
  jest.mocked(canDownloadOffline).mockReturnValueOnce(false);
  OfflineManager.getPacks.mockResolvedValue([
    fakePack('Krkonoše', status('inactive', 30)),
  ] as never);
  await renderRouter('./app', { initialUrl: '/offline-maps' });

  expect(await screen.findByText('Krkonoše')).toBeOnTheScreen();
  await mapLoaded();
  expect(screen.getByText(/Stahování oblastí teď nejde/)).toBeOnTheScreen();
  expect(screen.queryByText('Pokračovat')).not.toBeOnTheScreen();

  await fireEvent.press(screen.getByText('Stáhnout oblast'));
  expect(OfflineManager.createPack).not.toHaveBeenCalled();
});
