import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Alert } from 'react-native';

import { deletePhotoFile } from '@/features/photos/photoFiles';
import { insertPhoto } from '@/shared/db/photosRepository';
import { insertPoints } from '@/shared/db/pointsRepository';
import { insertTrip } from '@/shared/db/tripsRepository';

import { setMockDbSeed } from '../test-utils/expoSqliteMock';
import { makePhoto, makePoint, makeTrip } from '../test-utils/fixtures';
import { cameraMethods, mapMethods, sourceMethods } from '../test-utils/maplibreMock';

jest.mock('@/features/photos/photoFiles', () => ({
  copyToAppStorage: jest.fn(),
  deletePhotoFile: jest.fn(),
}));

type AlertButtons = Parameters<typeof Alert.alert>[2];

function pressAlertButton(text: string) {
  const buttons: AlertButtons = jest.mocked(Alert.alert).mock.lastCall?.[2];
  const button = buttons?.find((candidate) => candidate.text === text);
  if (!button?.onPress) throw new Error(`Alert has no button "${text}"`);
  button.onPress();
}

function photoPoint(photoId: string) {
  return {
    type: 'Feature',
    properties: { photoId },
    geometry: { type: 'Point', coordinates: [14.01, 50.01] },
  };
}

const cluster = {
  type: 'Feature',
  properties: { cluster: true, cluster_id: 7, point_count: 2 },
  geometry: { type: 'Point', coordinates: [14.01, 50.01] },
};

// The map has loaded; only then may anything ask it what it drew or move its camera.
async function mapLoaded() {
  await act(() => screen.getByTestId('trip-map').props.onDidFinishLoadingMap());
}

// The map has drawn the given photos on their own (not in a cluster).
async function mapDrew(photoIds: string[]) {
  mapMethods.queryRenderedFeatures.mockResolvedValue(photoIds.map(photoPoint) as never);
  await mapLoaded();
  await fireEvent(screen.getByTestId('trip-map'), 'onDidFinishRenderingMapFully');
}

function photoMarker(id: string) {
  const marker = screen.getAllByTestId('marker').find((m) => m.props.id === `photo-${id}`);
  if (!marker) throw new Error(`No marker for photo ${id}`);
  return marker;
}

function photoSource() {
  const source = screen.getAllByTestId('geojson-source').find((s) => s.props.id === 'photos');
  if (!source) throw new Error('No photo source on the map');
  return source;
}

beforeEach(() => {
  jest.clearAllMocks();
  mapMethods.queryRenderedFeatures.mockResolvedValue([]);
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  // Saved earlier: the screen has to read the photos back from the database, as after a restart.
  setMockDbSeed(async (db) => {
    await insertTrip(db, makeTrip({ id: 'trip-1', name: 'Sněžka' }));
    await insertPoints(db, [
      makePoint({ tripId: 'trip-1', latitude: 50, longitude: 14, timestamp: 1 }),
      makePoint({ tripId: 'trip-1', latitude: 50.01, longitude: 14.01, timestamp: 2 }),
    ]);
    await insertPhoto(
      db,
      makePhoto({ id: 'p1', latitude: 50.01, longitude: 14.01, caption: 'Vrchol' }),
    );
    await insertPhoto(db, makePhoto({ id: 'p2', latitude: null, longitude: null, takenAt: 5 }));
  });
});

afterEach(() => {
  jest.restoreAllMocks();
});

test('shows placed photos on the map and lists all of them', async () => {
  await renderRouter('./app', { initialUrl: '/trip/trip-1' });

  expect(await screen.findByText('Fotky (2)')).toBeOnTheScreen();
  expect(photoSource().props.data.features).toEqual([photoPoint('p1')]);
  await mapDrew(['p1']);
  expect(photoMarker('p1').props.lngLat).toEqual([14.01, 50.01]);
  expect(screen.getAllByTestId('marker').some((m) => m.props.id === 'photo-p2')).toBe(false);
  expect(screen.getByText('Bez místa na trase (není na mapě): 1')).toBeOnTheScreen();
});

test('shows no thumbnail for a photo the map drew inside a cluster', async () => {
  await renderRouter('./app', { initialUrl: '/trip/trip-1' });
  await screen.findByText('Fotky (2)');

  await mapDrew([]);

  expect(screen.getAllByTestId('marker').some((m) => m.props.id === 'photo-p1')).toBe(false);
});

test('asks the map what it drew only after it has loaded', async () => {
  await renderRouter('./app', { initialUrl: '/trip/trip-1' });
  await screen.findByText('Fotky (2)');

  await fireEvent(screen.getByTestId('trip-map'), 'onDidFinishRenderingMapFully');
  expect(mapMethods.queryRenderedFeatures).not.toHaveBeenCalled();

  await mapLoaded();
  expect(mapMethods.queryRenderedFeatures).toHaveBeenCalledWith({ layers: ['photo-singles'] });
});

test('zooms in on a tapped cluster that zooming can split', async () => {
  sourceMethods.getClusterExpansionZoom.mockResolvedValue(15);
  await renderRouter('./app', { initialUrl: '/trip/trip-1' });
  await screen.findByText('Fotky (2)');
  await mapLoaded();

  await fireEvent(photoSource(), 'onPress', { nativeEvent: { features: [cluster] } });

  expect(sourceMethods.getClusterExpansionZoom).toHaveBeenCalledWith(7);
  expect(cameraMethods.easeTo).toHaveBeenCalledWith(
    expect.objectContaining({ center: [14.01, 50.01], zoom: 15 }),
  );
  expect(screen.queryByText(/Fotky z jednoho místa/)).toBeNull();
});

test('opens a gallery for photos at one place and the preview from it', async () => {
  setMockDbSeed(async (db) => {
    await insertTrip(db, makeTrip({ id: 'trip-1' }));
    await insertPoints(db, [
      makePoint({ tripId: 'trip-1', latitude: 50, longitude: 14, timestamp: 1 }),
      makePoint({ tripId: 'trip-1', latitude: 50.01, longitude: 14.01, timestamp: 2 }),
    ]);
    await insertPhoto(db, makePhoto({ id: 'p1', latitude: 50.01, longitude: 14.01, takenAt: 2 }));
    await insertPhoto(
      db,
      makePhoto({ id: 'p3', latitude: 50.01, longitude: 14.01, takenAt: 1, caption: 'Rozhledna' }),
    );
  });
  sourceMethods.getClusterExpansionZoom.mockResolvedValue(21);
  sourceMethods.getClusterLeaves.mockResolvedValue([photoPoint('p1'), photoPoint('p3')]);
  await renderRouter('./app', { initialUrl: '/trip/trip-1' });
  await screen.findByText('Fotky (2)');

  await fireEvent(photoSource(), 'onPress', { nativeEvent: { features: [cluster] } });

  expect(sourceMethods.getClusterLeaves).toHaveBeenCalledWith(7, 2, 0);
  expect(cameraMethods.easeTo).not.toHaveBeenCalled();
  expect(await screen.findByText('Fotky z jednoho místa (2)')).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('button', { name: 'Rozhledna' }));

  expect(screen.queryByText(/Fotky z jednoho místa/)).toBeNull();
  expect((await screen.findByLabelText('Poznámka k fotce')).props.value).toBe('Rozhledna');
});

test('opens the preview from the map and changes the caption', async () => {
  await renderRouter('./app', { initialUrl: '/trip/trip-1' });
  await screen.findByText('Fotky (2)');
  await mapDrew(['p1']);

  await fireEvent(photoMarker('p1'), 'onPress');
  const caption = await screen.findByLabelText('Poznámka k fotce');
  expect(caption.props.value).toBe('Vrchol');

  await fireEvent.changeText(caption, 'Vrchol v mlze');
  await fireEvent.press(screen.getByText('Uložit poznámku'));

  expect((await screen.findAllByLabelText('Vrchol v mlze')).length).toBeGreaterThan(0);
});

test('deletes a photo after confirming', async () => {
  await renderRouter('./app', { initialUrl: '/trip/trip-1' });
  await screen.findByText('Fotky (2)');
  await mapDrew(['p1']);

  await fireEvent(photoMarker('p1'), 'onPress');
  await fireEvent.press(await screen.findByText('Smazat fotku'));
  expect(Alert.alert).toHaveBeenLastCalledWith(
    'Smazat fotku?',
    expect.any(String),
    expect.any(Array),
  );
  await act(async () => pressAlertButton('Smazat'));

  expect(await screen.findByText('Fotky (1)')).toBeOnTheScreen();
  expect(screen.queryByText('Smazat fotku')).toBeNull();
  expect(deletePhotoFile).toHaveBeenCalledWith(makePhoto().uri);
});
