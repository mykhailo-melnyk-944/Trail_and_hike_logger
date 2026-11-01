import type { Trip } from '@/shared/types';

import type { Db } from './database';
import { rowToTrip, type TripRow } from './tripsRepository';

// The trip being recorded, i.e. one with status 'recording' or 'paused'. The recording screen
// offers Start only when there is none, so there is at most one.
export type ActiveRecording = {
  trip: Trip;
  // When the running part of the recording started; null while paused.
  resumedAt: number | null;
};

// Every write below is a single SQL statement, so it is atomic without a transaction. That matters:
// the background task inserts points on the same connection at any moment, and inside a transaction
// opened here those inserts would become part of it and a rollback would throw them away.

export async function getActiveRecording(db: Db): Promise<ActiveRecording | null> {
  const row = await db.getFirstAsync<TripRow & { resumed_at: number | null }>(
    "SELECT * FROM trips WHERE status != 'finished' ORDER BY started_at DESC LIMIT 1",
    [],
  );
  return row ? { trip: rowToTrip(row), resumedAt: row.resumed_at } : null;
}

// Distance, duration and the other columns start at their defaults.
export async function insertRecordingTrip(
  db: Db,
  trip: Pick<Trip, 'id' | 'name' | 'activityType' | 'startedAt'>,
): Promise<void> {
  await db.runAsync(
    `INSERT INTO trips (id, name, activity_type, status, started_at, resumed_at, updated_at)
     VALUES (?, ?, ?, 'recording', ?, ?, ?)`,
    [trip.id, trip.name, trip.activityType, trip.startedAt, trip.startedAt, trip.startedAt],
  );
}

// Adds the running part to duration_ms. The status condition makes a second tap harmless:
// without it, resumed_at would already be NULL and the duration would become NULL too.
export async function pauseTripRecording(
  db: Db,
  tripId: string,
  pausedAt: number,
  updatedAt: number = Date.now(),
): Promise<void> {
  await db.runAsync(
    `UPDATE trips
     SET status = 'paused', duration_ms = duration_ms + (? - resumed_at), resumed_at = NULL,
         ended_at = ?, updated_at = ?
     WHERE id = ? AND status = 'recording'`,
    [pausedAt, pausedAt, updatedAt, tripId],
  );
}

export async function resumeTripRecording(
  db: Db,
  tripId: string,
  resumedAt: number,
): Promise<void> {
  await db.runAsync(
    `UPDATE trips SET status = 'recording', resumed_at = ?, ended_at = NULL, updated_at = ?
     WHERE id = ? AND status = 'paused'`,
    [resumedAt, resumedAt, tripId],
  );
}

// Only a paused trip can be finished, so duration_ms and ended_at already cover all recorded time.
export async function finishTripRecording(
  db: Db,
  tripId: string,
  details: { name: string; distanceMeters: number },
  updatedAt: number = Date.now(),
): Promise<void> {
  await db.runAsync(
    `UPDATE trips SET status = 'finished', name = ?, distance_meters = ?, updated_at = ?
     WHERE id = ? AND status = 'paused'`,
    [details.name, details.distanceMeters, updatedAt, tripId],
  );
}
