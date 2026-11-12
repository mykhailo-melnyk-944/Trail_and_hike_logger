import type { Photo } from '@/shared/types';

import type { Db } from './database';

type PhotoRow = {
  id: string;
  trip_id: string;
  uri: string;
  latitude: number | null;
  longitude: number | null;
  taken_at: number;
  caption: string | null;
};

function rowToPhoto(row: PhotoRow): Photo {
  return {
    id: row.id,
    tripId: row.trip_id,
    uri: row.uri,
    latitude: row.latitude,
    longitude: row.longitude,
    takenAt: row.taken_at,
    caption: row.caption,
  };
}

export async function insertPhoto(db: Db, photo: Photo): Promise<void> {
  await db.runAsync(
    `INSERT INTO photos (id, trip_id, uri, latitude, longitude, taken_at, caption)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      photo.id,
      photo.tripId,
      photo.uri,
      photo.latitude,
      photo.longitude,
      photo.takenAt,
      photo.caption,
    ],
  );
}

export async function getPhotoById(db: Db, id: string): Promise<Photo | null> {
  const row = await db.getFirstAsync<PhotoRow>('SELECT * FROM photos WHERE id = ?', [id]);
  return row ? rowToPhoto(row) : null;
}

export async function updatePhotoCaption(
  db: Db,
  id: string,
  caption: string | null,
): Promise<void> {
  await db.runAsync('UPDATE photos SET caption = ? WHERE id = ?', [caption, id]);
}

export async function deletePhotoById(db: Db, id: string): Promise<void> {
  await db.runAsync('DELETE FROM photos WHERE id = ?', [id]);
}

export async function getPhotosByTrip(db: Db, tripId: string): Promise<Photo[]> {
  const rows = await db.getAllAsync<PhotoRow>(
    'SELECT * FROM photos WHERE trip_id = ? ORDER BY taken_at, id',
    [tripId],
  );
  return rows.map(rowToPhoto);
}
