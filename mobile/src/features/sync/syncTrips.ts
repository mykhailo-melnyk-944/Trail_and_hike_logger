import Storage from 'expo-sqlite/kv-store';

import type { Db } from '@/shared/db/database';
import { getPointsByTrip, insertPoints } from '@/shared/db/pointsRepository';
import { getTripById, insertTrip, rowToTrip, type TripRow } from '@/shared/db/tripsRepository';

import { sendSync, type SyncTrip } from './api';

// Server time of the last sync, the server sends only what changed after it.
const LAST_SYNC = 'lastSync';
// Phone time of the last sync, the phone sends only trips changed after it.
const LAST_UPLOAD = 'lastUpload';

// Sends changed trips to the server and saves the ones from other phones.
// Returns how many trips came from the server.
export async function syncTrips(db: Db, token: string): Promise<number> {
  const since = Number(Storage.getItemSync(LAST_SYNC) ?? 0);
  const uploadedAt = Number(Storage.getItemSync(LAST_UPLOAD) ?? 0);
  const startedAt = Date.now();

  const changed = await getTripsChangedAfter(db, uploadedAt);
  const trips: SyncTrip[] = [];
  for (const trip of changed) {
    trips.push({ ...trip, points: await getPointsByTrip(db, trip.id) });
  }

  const res = await sendSync(token, since, trips);
  await db.withTransactionAsync(async () => {
    for (const trip of res.trips) {
      await saveSyncedTrip(db, trip);
    }
  });

  Storage.setItemSync(LAST_SYNC, String(res.now));
  Storage.setItemSync(LAST_UPLOAD, String(startedAt));
  return res.trips.length;
}

// After logout the next account starts from the beginning.
export function resetSync(): void {
  Storage.removeItemSync(LAST_SYNC);
  Storage.removeItemSync(LAST_UPLOAD);
}

// Only finished trips, a trip being recorded is synced after it is saved.
async function getTripsChangedAfter(db: Db, time: number) {
  const rows = await db.getAllAsync<TripRow>(
    "SELECT * FROM trips WHERE status = 'finished' AND updated_at > ?",
    [time],
  );
  return rows.map(rowToTrip);
}

// Saves a trip from the server unless this phone has a newer version.
async function saveSyncedTrip(db: Db, synced: SyncTrip): Promise<void> {
  const { points, ...trip } = synced;
  const local = await getTripById(db, trip.id);
  if (local && local.updatedAt >= trip.updatedAt) {
    return;
  }

  if (local) {
    // Photos stay, so the trip is updated instead of deleted and inserted again.
    await db.runAsync(
      `UPDATE trips SET name = ?, activity_type = ?, status = ?, started_at = ?, ended_at = ?,
         distance_meters = ?, duration_ms = ?, note = ?, updated_at = ?
       WHERE id = ?`,
      [
        trip.name,
        trip.activityType,
        trip.status,
        trip.startedAt,
        trip.endedAt,
        trip.distanceMeters,
        trip.durationMs,
        trip.note,
        trip.updatedAt,
        trip.id,
      ],
    );
    await db.runAsync('DELETE FROM track_points WHERE trip_id = ?', [trip.id]);
  } else {
    await insertTrip(db, trip);
  }
  await insertPoints(
    db,
    points.map((point) => ({ ...point, tripId: trip.id })),
  );
}
