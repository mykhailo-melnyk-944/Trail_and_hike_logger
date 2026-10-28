import { File } from 'expo-file-system';

import type { Db } from '@/shared/db/database';
import { getPhotosByTrip } from '@/shared/db/photosRepository';
import { deleteTripById } from '@/shared/db/tripsRepository';

// Deletes the trip with its track points, photo rows and photo files.
// Returns how many photo files could not be removed.
export async function deleteTrip(db: Db, tripId: string): Promise<{ failedFiles: number }> {
  // Read the file paths first: after the delete, the photo rows are gone.
  const photos = await getPhotosByTrip(db, tripId);

  // One DELETE statement is atomic on its own, and ON DELETE CASCADE removes the points
  // and photo rows within it, so the database can't end up with half a trip.
  await deleteTripById(db, tripId);

  // Files go after the database: a leftover file only wastes space, while a photo row
  // pointing to a deleted file would show a broken image.
  let failedFiles = 0;
  for (const photo of photos) {
    try {
      const file = new File(photo.uri);
      if (file.exists) {
        file.delete();
      }
    } catch (e) {
      console.warn('Deleting photo file failed', photo.uri, e);
      failedFiles++;
    }
  }
  return { failedFiles };
}
