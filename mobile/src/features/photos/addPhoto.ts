import { randomUUID } from 'expo-crypto';

import type { Db } from '@/shared/db/database';
import { insertPhoto } from '@/shared/db/photosRepository';
import type { Photo, TrackPoint } from '@/shared/types';

import { copyToAppStorage, deletePhotoFile } from './photoFiles';
import { type Exif, photoPosition, photoTakenAt, placeOnRoute } from './photoPlacement';

export type PickedPhoto = {
  uri: string;
  exif: Exif | null;
  source: 'camera' | 'gallery';
};

export const CAPTION_MAX_LENGTH = 500;

type AddPhotoInput = {
  tripId: string;
  picked: PickedPhoto;
  caption: string;
  // The route of the trip, to find the point the photo belongs to.
  points: TrackPoint[];
  now: number;
};

export function normalizeCaption(caption: string): string | null {
  const trimmed = caption.trim();
  return trimmed === '' ? null : trimmed;
}

// Saves a picked photo to the trip: copies the file into the app's storage and adds its row.
// The photo gets the position of the route point it belongs to, so its marker sits on the route.
export async function addPhoto(db: Db, input: AddPhotoInput): Promise<Photo> {
  const { tripId, picked, caption, points, now } = input;
  // A photo from the camera was taken just now; a gallery photo only knows its EXIF time.
  const exifTime = picked.source === 'camera' ? now : photoTakenAt(picked.exif);
  const point = placeOnRoute(points, exifTime, photoPosition(picked.exif));

  const id = randomUUID();
  const uri = await copyToAppStorage(picked.uri, id);
  const photo: Photo = {
    id,
    tripId,
    uri,
    latitude: point?.latitude ?? null,
    longitude: point?.longitude ?? null,
    takenAt: exifTime ?? point?.timestamp ?? now,
    caption: normalizeCaption(caption),
  };

  try {
    await insertPhoto(db, photo);
  } catch (e) {
    // Without its row nothing would ever show or delete the copied file.
    try {
      deletePhotoFile(uri);
    } catch (cleanupError) {
      console.warn('Removing the copied photo failed', uri, cleanupError);
    }
    throw e;
  }
  return photo;
}
