import { randomUUID } from 'expo-crypto';

import type { Db } from '@/shared/db/database';
import {
  insertRecordingTrip,
  pauseTripRecording,
  resumeTripRecording,
} from '@/shared/db/recordingRepository';
import { deleteTripById } from '@/shared/db/tripsRepository';
import type { ActivityType, Trip } from '@/shared/types';
import { formatDate } from '@/shared/ui/format';

import { startLocationUpdates, stopLocationUpdates } from './locationTask';

// The trip is created first, so the background task has somewhere to save the very first fix.
export async function startRecording(
  db: Db,
  activity: ActivityType,
  now: number = Date.now(),
): Promise<void> {
  const id = randomUUID();
  await insertRecordingTrip(db, {
    id,
    // The user names the trip on the summary after Stop.
    name: `Výlet ${formatDate(now)}`,
    activityType: activity,
    startedAt: now,
  });
  try {
    await startLocationUpdates(activity);
  } catch (e) {
    // An empty trip without location updates would only block the next Start.
    await deleteTripById(db, id);
    throw e;
  }
}

// The GPS is switched off during a pause to save battery; the notification goes away with it.
export async function pauseRecording(
  db: Db,
  tripId: string,
  now: number = Date.now(),
): Promise<void> {
  await stopLocationUpdates();
  await pauseTripRecording(db, tripId, now);
}

// The GPS restarts with the settings of the trip's activity.
export async function resumeRecording(
  db: Db,
  trip: Pick<Trip, 'id' | 'activityType'>,
  now: number = Date.now(),
): Promise<void> {
  await resumeTripRecording(db, trip.id, now);
  try {
    await startLocationUpdates(trip.activityType);
  } catch (e) {
    // Back to paused, with no time added.
    await pauseTripRecording(db, trip.id, now);
    throw e;
  }
}
