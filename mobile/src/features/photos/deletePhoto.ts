import type { Db } from '@/shared/db/database';
import { deletePhotoById } from '@/shared/db/photosRepository';
import type { Photo } from '@/shared/types';

import { deletePhotoFile } from './photoFiles';

// Deletes the photo row, then its file. Returns false when the file could not be removed.
// Same order as deleting a trip: a leftover file only wastes space, while a row pointing to a
// deleted file would show a broken image.
export async function deletePhoto(db: Db, photo: Photo): Promise<{ fileRemoved: boolean }> {
  await deletePhotoById(db, photo.id);
  try {
    deletePhotoFile(photo.uri);
    return { fileRemoved: true };
  } catch (e) {
    console.warn('Deleting photo file failed', photo.uri, e);
    return { fileRemoved: false };
  }
}
