import { randomUUID } from 'expo-crypto';

import type { Db } from '@/shared/db/database';
import {
  insertRecordingTrip,
  pauseTripRecording,
  resumeTripRecording,
} from '@/shared/db/recordingRepository';
import { deleteTripById } from '@/shared/db/tripsRepository';
import { formatDate } from '@/shared/ui/format';

import { startLocationUpdates, stopLocationUpdates } from './locationTask';

// The trip is created first, so the background task has somewhere to save the very first fix.
export async function startRecording(db: Db, now: number = Date.now()): Promise<void> {
  const id = randomUUID();
  await insertRecordingTrip(db, {
    id,
    // The user names the trip on the summary after Stop.
    name: `Výlet ${formatDate(now)}`,
    // The activity isn't chosen before recording yet.
    activityType: 'hike',
    startedAt: now,
  });
  try {
    await startLocationUpdates();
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

export async function resumeRecording(
  db: Db,
  tripId: string,
  now: number = Date.now(),
): Promise<void> {
  await resumeTripRecording(db, tripId, now);
  try {
    await startLocationUpdates();
  } catch (e) {
    // Back to paused, with no time added.
    await pauseTripRecording(db, tripId, now);
    throw e;
  }
}
