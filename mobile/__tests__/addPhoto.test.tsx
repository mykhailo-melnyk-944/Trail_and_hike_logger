import * as ImagePicker from 'expo-image-picker';
import Storage from 'expo-sqlite/kv-store';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Alert } from 'react-native';

import { copyToAppStorage } from '@/features/photos/photoFiles';
import { insertPoints } from '@/shared/db/pointsRepository';
import { insertTrip } from '@/shared/db/tripsRepository';

import { setMockDbSeed } from '../test-utils/expoSqliteMock';
import { makePoint, makeTrip } from '../test-utils/fixtures';

jest.mock('@/features/photos/photoFiles', () => ({
  copyToAppStorage: jest.fn((_source: string, id: string) =>
    Promise.resolve(`file:///documents/photos/${id}.jpg`),
  ),
  deletePhotoFile: jest.fn(),
}));

type AlertButtons = Parameters<typeof Alert.alert>[2];

// Alert is a native dialog; the test reads its buttons and presses one itself.
function pressAlertButton(text: string) {
  const buttons: AlertButtons = jest.mocked(Alert.alert).mock.lastCall?.[2];
  const button = buttons?.find((candidate) => candidate.text === text);
  if (!button?.onPress) throw new Error(`Alert has no button "${text}"`);
  button.onPress();
}

function picked(uri: string): ImagePicker.ImagePickerResult {
  return {
    canceled: false,
    assets: [{ uri, width: 100, height: 100, exif: null }],
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  setMockDbSeed(async (db) => {
    await insertTrip(db, makeTrip({ id: 'trip-1', name: 'Sněžka' }));
    await insertPoints(db, [makePoint({ tripId: 'trip-1' })]);
  });
});

afterEach(() => {
  jest.restoreAllMocks();
});

test('adds a photo from the gallery with a caption to the trip', async () => {
  jest
    .mocked(ImagePicker.launchImageLibraryAsync)
    .mockResolvedValue(picked('file:///gallery/a.jpg'));
  await renderRouter('./app', { initialUrl: '/trip/trip-1' });

  await fireEvent.press(await screen.findByText('Přidat fotku'));
  await act(async () => pressAlertButton('Z galerie'));
  await fireEvent.changeText(await screen.findByLabelText('Poznámka k fotce'), 'Vrchol');
  await fireEvent.press(screen.getByText('Uložit fotku'));

  expect(copyToAppStorage).toHaveBeenCalledWith('file:///gallery/a.jpg', expect.any(String));
  expect(screen.queryByLabelText('Poznámka k fotce')).toBeNull();
});

test('remembers the trip only while the camera is open', async () => {
  jest.mocked(ImagePicker.requestCameraPermissionsAsync).mockResolvedValue({
    granted: true,
  } as ImagePicker.CameraPermissionResponse);
  let tripWhileOpen: string | null = null;
  jest.mocked(ImagePicker.launchCameraAsync).mockImplementation(async () => {
    tripWhileOpen = Storage.getItemSync('cameraPhotoTripId');
    return picked('file:///cache/camera.jpg');
  });
  await renderRouter('./app', { initialUrl: '/trip/trip-1' });

  await fireEvent.press(await screen.findByText('Přidat fotku'));
  await act(async () => pressAlertButton('Vyfotit'));

  expect(tripWhileOpen).toBe('trip-1');
  expect(Storage.getItemSync('cameraPhotoTripId')).toBeNull();
  expect(await screen.findByLabelText('Poznámka k fotce')).toBeOnTheScreen();
});

test('cancelling the caption saves nothing', async () => {
  jest
    .mocked(ImagePicker.launchImageLibraryAsync)
    .mockResolvedValue(picked('file:///gallery/a.jpg'));
  await renderRouter('./app', { initialUrl: '/trip/trip-1' });

  await fireEvent.press(await screen.findByText('Přidat fotku'));
  await act(async () => pressAlertButton('Z galerie'));
  await fireEvent.press(await screen.findByText('Zrušit'));

  expect(copyToAppStorage).not.toHaveBeenCalled();
  expect(screen.queryByLabelText('Poznámka k fotce')).toBeNull();
});

test('explains when the camera is not allowed', async () => {
  jest
    .mocked(ImagePicker.requestCameraPermissionsAsync)
    .mockResolvedValue({ granted: false } as ImagePicker.CameraPermissionResponse);
  await renderRouter('./app', { initialUrl: '/trip/trip-1' });

  await fireEvent.press(await screen.findByText('Přidat fotku'));
  await act(async () => pressAlertButton('Vyfotit'));

  expect(Alert.alert).toHaveBeenLastCalledWith(
    'Přístup k fotoaparátu není povolený',
    expect.any(String),
    expect.any(Array),
  );
  expect(ImagePicker.launchCameraAsync).not.toHaveBeenCalled();
});
