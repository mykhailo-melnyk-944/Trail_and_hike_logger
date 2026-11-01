import type { TrackPoint } from '@/shared/types';

import { distanceBetween } from './distance';

// A fix with a larger accuracy radius is too unreliable to draw the route with.
export const MAX_ACCURACY_METERS = 30;

// 180 km/h. The activity isn't chosen before recording, so the limit has to let a car through;
// a faster move between two fixes is a GPS jump, not real movement.
export const MAX_SPEED_MPS = 50;

// Returns the new fixes worth saving, in order. `previous` is the last point already saved.
// Each fix is compared with the last kept one, so a rejected jump never becomes the base of the next
// check. The check uses speed rather than distance, so after a real move (e.g. out of a tunnel)
// the route recovers by itself: as time passes, the speed needed to get there drops under the limit.
export function filterPoints(previous: TrackPoint | null, candidates: TrackPoint[]): TrackPoint[] {
  const kept: TrackPoint[] = [];
  let last = previous;
  for (const point of candidates) {
    if (isAccurate(point) && (last === null || isPlausibleMove(last, point))) {
      kept.push(point);
      last = point;
    }
  }
  return kept;
}

function isAccurate(point: TrackPoint): boolean {
  // A fix that doesn't say how accurate it is can't be trusted either.
  return point.accuracy !== null && point.accuracy <= MAX_ACCURACY_METERS;
}

function isPlausibleMove(from: TrackPoint, to: TrackPoint): boolean {
  const seconds = (to.timestamp - from.timestamp) / 1000;
  // The same or an older fix delivered again adds nothing to the route.
  if (seconds <= 0) {
    return false;
  }
  return distanceBetween(from, to) / seconds <= MAX_SPEED_MPS;
}
