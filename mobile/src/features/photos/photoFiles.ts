import { Directory, File, Paths } from 'expo-file-system';

const PHOTOS_DIRECTORY = 'photos';
const KNOWN_EXTENSION = /\.(jpe?g|png|heic|webp)$/i;

// Copies the picked image into the app's own storage. The picker's URI points to a temporary
// file or the gallery, which can disappear; the copy stays until the app deletes it.
export async function copyToAppStorage(sourceUri: string, photoId: string): Promise<string> {
  const directory = new Directory(Paths.document, PHOTOS_DIRECTORY);
  directory.create({ intermediates: true, idempotent: true });
  const extension = KNOWN_EXTENSION.exec(sourceUri)?.[1].toLowerCase() ?? 'jpg';
  const target = new File(directory, `${photoId}.${extension}`);
  await new File(sourceUri).copy(target);
  return target.uri;
}

export function deletePhotoFile(uri: string): void {
  const file = new File(uri);
  if (file.exists) {
    file.delete();
  }
}
