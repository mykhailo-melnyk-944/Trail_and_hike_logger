import { randomUUID } from 'expo-crypto';

import type { Db } from '@/shared/db/database';
import { insertPoints } from '@/shared/db/pointsRepository';
import { insertTrip } from '@/shared/db/tripsRepository';
import type { TrackPoint, Trip } from '@/shared/types';

// Development helper: a believable trip to test the list and detail without going outside.

const CENTER = { latitude: 50.0833, longitude: 14.3953 }; // Petřín, Prague
const RADIUS_METERS = 1000;
const POINT_COUNT = 200;
const POINT_INTERVAL_MS = 30_000;
const METERS_PER_DEGREE_LATITUDE = 111_320;

// Points on a circle around CENTER, one every 30 s. A circle is used because its length is known
// (2πr) without the distance calculation, which comes with GPS recording in a later phase.
export function buildSampleTrip(id: string, now: number): { trip: Trip; points: TrackPoint[] } {
  const durationMs = (POINT_COUNT - 1) * POINT_INTERVAL_MS;
  const startedAt = now - durationMs;
  const metersPerDegreeLongitude =
    METERS_PER_DEGREE_LATITUDE * Math.cos((CENTER.latitude * Math.PI) / 180);

  const points: TrackPoint[] = [];
  for (let i = 0; i < POINT_COUNT; i++) {
    const angle = (2 * Math.PI * i) / (POINT_COUNT - 1);
    points.push({
      tripId: id,
      latitude: CENTER.latitude + (RADIUS_METERS * Math.sin(angle)) / METERS_PER_DEGREE_LATITUDE,
      longitude: CENTER.longitude + (RADIUS_METERS * Math.cos(angle)) / metersPerDegreeLongitude,
      altitude: 300 + 25 * Math.sin(angle),
      accuracy: 5,
      speed: (2 * Math.PI * RADIUS_METERS) / (durationMs / 1000),
      timestamp: startedAt + i * POINT_INTERVAL_MS,
    });
  }

  const trip: Trip = {
    id,
    name: 'Ukázkový výlet – Petřín',
    activityType: 'walk',
    status: 'finished',
    startedAt,
    endedAt: now,
    distanceMeters: Math.round(2 * Math.PI * RADIUS_METERS),
    durationMs,
    note: null,
    updatedAt: now,
  };
  return { trip, points };
}

// One transaction: either the whole trip with all points is saved, or nothing.
export async function insertSampleTrip(db: Db, now: number = Date.now()): Promise<Trip> {
  const { trip, points } = buildSampleTrip(randomUUID(), now);
  await db.withTransactionAsync(async () => {
    await insertTrip(db, trip);
    await insertPoints(db, points);
  });
  return trip;
}
