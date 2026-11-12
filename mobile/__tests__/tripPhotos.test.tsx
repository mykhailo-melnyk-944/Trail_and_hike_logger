import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Alert } from 'react-native';

import { deletePhotoFile } from '@/features/photos/photoFiles';
import { insertPhoto } from '@/shared/db/photosRepository';
import { insertPoints } from '@/shared/db/pointsRepository';
import { insertTrip } from '@/shared/db/tripsRepository';

import { setMockDbSeed } from '../test-utils/expoSqliteMock';
import { makePhoto, makePoint, makeTrip } from '../test-utils/fixtures';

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

function photoMarker(id: string) {
  const marker = screen.getAllByTestId('marker').find((m) => m.props.id === `photo-${id}`);
  if (!marker) throw new Error(`No marker for photo ${id}`);
  return marker;
}

beforeEach(() => {
  jest.clearAllMocks();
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
  expect(photoMarker('p1').props.lngLat).toEqual([14.01, 50.01]);
  expect(screen.getAllByTestId('marker').some((m) => m.props.id === 'photo-p2')).toBe(false);
  expect(screen.getByText('Bez místa na trase (není na mapě): 1')).toBeOnTheScreen();
});

test('opens the preview from the map and changes the caption', async () => {
  await renderRouter('./app', { initialUrl: '/trip/trip-1' });
  await screen.findByText('Fotky (2)');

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
