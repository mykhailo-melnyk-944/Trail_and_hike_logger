import * as ImagePicker from 'expo-image-picker';
import Storage from 'expo-sqlite/kv-store';
import { Platform } from 'react-native';

import type { Db } from '@/shared/db/database';
import { getPointsByTrip } from '@/shared/db/pointsRepository';
import { getTripById } from '@/shared/db/tripsRepository';

import { addPhoto } from './addPhoto';

// Android may close the app while the camera is open, when it needs the memory. The photo is not
// lost: ImagePicker hands it over on the next start. Nothing else survives, so the trip it was
// for is written down before the camera opens.
const CAMERA_TRIP_KEY = 'cameraPhotoTripId';

export function rememberCameraTrip(tripId: string): void {
  Storage.setItemSync(CAMERA_TRIP_KEY, tripId);
}

export function forgetCameraTrip(): void {
  Storage.removeItemSync(CAMERA_TRIP_KEY);
}

// Saves the photo taken while Android closed the app, without a caption; the user can add one in
// the photo preview. Returns the name of its trip, or null when there was no such photo.
export async function restoreCameraPhoto(db: Db, now: number = Date.now()): Promise<string | null> {
  if (Platform.OS !== 'android') {
    return null;
  }
  const tripId = Storage.getItemSync(CAMERA_TRIP_KEY);
  if (tripId === null) {
    return null;
  }
  // Forgotten first, so a photo that fails to save isn't tried again on every start.
  forgetCameraTrip();
  const result = await ImagePicker.getPendingResultAsync();
  // Null when the app wasn't closed, an error result when the camera failed.
  if (!result || !('canceled' in result) || result.canceled) {
    return null;
  }
  const asset = result.assets[0];
  const trip = asset ? await getTripById(db, tripId) : null;
  // The trip may have been deleted in the meantime.
  if (!asset || !trip) {
    return null;
  }
  await addPhoto(db, {
    tripId,
    picked: { uri: asset.uri, exif: asset.exif ?? null, source: 'camera' },
    caption: '',
    points: await getPointsByTrip(db, tripId),
    // The app starts again right after the camera closes, so this is close to when it was taken.
    now,
  });
  return trip.name;
}
