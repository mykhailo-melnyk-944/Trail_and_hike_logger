import type { TrackPoint } from '@/shared/types';

import type { Db } from './database';

type TrackPointRow = {
  trip_id: string;
  latitude: number;
  longitude: number;
  altitude: number | null;
  accuracy: number | null;
  speed: number | null;
  timestamp: number;
};

function rowToPoint(row: TrackPointRow): TrackPoint {
  return {
    tripId: row.trip_id,
    latitude: row.latitude,
    longitude: row.longitude,
    altitude: row.altitude,
    accuracy: row.accuracy,
    speed: row.speed,
    timestamp: row.timestamp,
  };
}

// Doesn't open its own transaction: SQLite can't nest them, and callers often
// insert points together with the trip. Wrap many inserts in db.withTransactionAsync.
export async function insertPoints(db: Db, points: TrackPoint[]): Promise<void> {
  for (const point of points) {
    await db.runAsync(
      `INSERT INTO track_points (trip_id, latitude, longitude, altitude, accuracy, speed, timestamp)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        point.tripId,
        point.latitude,
        point.longitude,
        point.altitude,
        point.accuracy,
        point.speed,
        point.timestamp,
      ],
    );
  }
}

// In recording order, so the points can be drawn as a line.
export async function getPointsByTrip(db: Db, tripId: string): Promise<TrackPoint[]> {
  const rows = await db.getAllAsync<TrackPointRow>(
    'SELECT * FROM track_points WHERE trip_id = ? ORDER BY timestamp, id',
    [tripId],
  );
  return rows.map(rowToPoint);
}

// Newer points only, so the recording screen reads just what was added since it last looked.
// The point filter keeps timestamps of a trip strictly increasing, so no point is skipped.
export async function getPointsAfter(
  db: Db,
  tripId: string,
  timestamp: number,
): Promise<TrackPoint[]> {
  const rows = await db.getAllAsync<TrackPointRow>(
    'SELECT * FROM track_points WHERE trip_id = ? AND timestamp > ? ORDER BY timestamp, id',
    [tripId, timestamp],
  );
  return rows.map(rowToPoint);
}

export async function getLastPoint(db: Db, tripId: string): Promise<TrackPoint | null> {
  const row = await db.getFirstAsync<TrackPointRow>(
    'SELECT * FROM track_points WHERE trip_id = ? ORDER BY timestamp DESC, id DESC LIMIT 1',
    [tripId],
  );
  return row ? rowToPoint(row) : null;
}

export async function countPointsByTrip(db: Db, tripId: string): Promise<number> {
  const row = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) AS count FROM track_points WHERE trip_id = ?',
    [tripId],
  );
  return row?.count ?? 0;
}
