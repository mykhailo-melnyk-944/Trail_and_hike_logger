import type { LocationObject } from 'expo-location';

import type { Db } from '@/shared/db/database';
import { getLastPoint, insertPoints } from '@/shared/db/pointsRepository';
import { getActiveRecording } from '@/shared/db/recordingRepository';
import { filterPoints } from '@/shared/geo/filterPoints';
import type { TrackPoint } from '@/shared/types';

import { activityProfile } from './activityProfiles';

export function toTrackPoint(tripId: string, location: LocationObject): TrackPoint {
  return {
    tripId,
    latitude: location.coords.latitude,
    longitude: location.coords.longitude,
    altitude: location.coords.altitude,
    accuracy: location.coords.accuracy,
    speed: location.coords.speed,
    timestamp: location.timestamp,
  };
}

// Saves one batch of fixes from the background task to the running recording. Everything it needs
// is read from the database, because the task may run without any screen and keeps nothing in memory.
export async function saveLocations(db: Db, locations: LocationObject[]): Promise<void> {
  const recording = await getActiveRecording(db);
  // A few fixes can still arrive right after a pause; they don't belong to the route.
  if (recording?.trip.status !== 'recording') {
    return;
  }

  const tripId = recording.trip.id;
  const previous = await getLastPoint(db, tripId);
  const points = filterPoints(
    previous,
    locations.map((location) => toTrackPoint(tripId, location)),
    activityProfile(recording.trip.activityType).maxSpeedMps,
  );
  // No transaction on purpose: each point is a valid part of the route on its own, and the screen
  // may be writing on the same connection (see recordingRepository).
  await insertPoints(db, points);
}
