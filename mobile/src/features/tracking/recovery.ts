import type { Db } from '@/shared/db/database';
import { getLastPoint } from '@/shared/db/pointsRepository';
import { getActiveRecording, pauseTripRecording } from '@/shared/db/recordingRepository';

import { stopLocationUpdates } from './locationTask';

// A module variable lives exactly as long as the JavaScript runtime. When Android kills the app,
// the next start begins with false again, which is how a fresh start is recognized.
let startupCheckDone = false;

// True only the first time in this run of the app.
export function claimStartupCheck(): boolean {
  if (startupCheckDone) {
    return false;
  }
  startupCheckDone = true;
  return true;
}

// For tests: whether the next render counts as a fresh start of the app.
export function setFreshStart(fresh: boolean): void {
  startupCheckDone = !fresh;
}

// A recording still in the database when the app starts was interrupted: the system or the user
// closed the app. Its location updates may still be registered, so they are stopped first, and a
// running recording is paused at its last saved point, the last moment it is known to have run.
// Returns whether there was such a recording.
export async function interruptLeftoverRecording(db: Db): Promise<boolean> {
  await stopLocationUpdates();
  const recording = await getActiveRecording(db);
  if (!recording) {
    return false;
  }
  if (recording.resumedAt !== null) {
    const lastPoint = await getLastPoint(db, recording.trip.id);
    // A point from before the last Pokračovat says nothing about the running part.
    const pausedAt = Math.max(lastPoint?.timestamp ?? 0, recording.resumedAt);
    await pauseTripRecording(db, recording.trip.id, pausedAt);
  }
  return true;
}
