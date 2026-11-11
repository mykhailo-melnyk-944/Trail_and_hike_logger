import type { ActivityType, Trip, TripStatus } from '@/shared/types';

import type { Db } from './database';

export type TripRow = {
  id: string;
  name: string;
  activity_type: string;
  status: string;
  started_at: number;
  ended_at: number | null;
  distance_meters: number;
  duration_ms: number;
  note: string | null;
  updated_at: number;
};

export function rowToTrip(row: TripRow): Trip {
  return {
    id: row.id,
    name: row.name,
    // Only this repository writes these columns, always from the typed values.
    activityType: row.activity_type as ActivityType,
    status: row.status as TripStatus,
    startedAt: row.started_at,
    endedAt: row.ended_at,
    distanceMeters: row.distance_meters,
    durationMs: row.duration_ms,
    note: row.note,
    updatedAt: row.updated_at,
  };
}

// Newest trip first, as the trip list shows them. A trip still being recorded is left out:
// it belongs to the recording screen until it is saved.
export async function getFinishedTrips(db: Db): Promise<Trip[]> {
  const rows = await db.getAllAsync<TripRow>(
    "SELECT * FROM trips WHERE status = 'finished' ORDER BY started_at DESC",
    [],
  );
  return rows.map(rowToTrip);
}

export async function getTripById(db: Db, id: string): Promise<Trip | null> {
  const row = await db.getFirstAsync<TripRow>('SELECT * FROM trips WHERE id = ?', [id]);
  return row ? rowToTrip(row) : null;
}

export async function insertTrip(db: Db, trip: Trip): Promise<void> {
  await db.runAsync(
    `INSERT INTO trips (id, name, activity_type, status, started_at, ended_at,
       distance_meters, duration_ms, note, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      trip.id,
      trip.name,
      trip.activityType,
      trip.status,
      trip.startedAt,
      trip.endedAt,
      trip.distanceMeters,
      trip.durationMs,
      trip.note,
      trip.updatedAt,
    ],
  );
}

export async function updateTripDetails(
  db: Db,
  id: string,
  details: { name: string; note: string | null },
  updatedAt: number = Date.now(),
): Promise<void> {
  await db.runAsync('UPDATE trips SET name = ?, note = ?, updated_at = ? WHERE id = ?', [
    details.name,
    details.note,
    updatedAt,
    id,
  ]);
}

// Track points and photo rows are removed by ON DELETE CASCADE; photo files are not (see deleteTrip service).
export async function deleteTripById(db: Db, id: string): Promise<void> {
  await db.runAsync('DELETE FROM trips WHERE id = ?', [id]);
}
