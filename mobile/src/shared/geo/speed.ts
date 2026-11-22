import type { TrackPoint } from '@/shared/types';

import { MIN_DISTANCE_FOR_PACE_METERS } from './pace';

// Average speed in meters per second, or null while it would be meaningless (same rule as the pace).
// durationMs is the recorded time without pauses.
export function averageSpeed(distanceMeters: number, durationMs: number): number | null {
  if (distanceMeters < MIN_DISTANCE_FOR_PACE_METERS || durationMs <= 0) {
    return null;
  }
  return distanceMeters / (durationMs / 1000);
}

// The highest speed the GPS reported, in meters per second, or null when no point has one.
// The GPS measures speed from the Doppler shift of the satellite signal, not from positions, so
// a jump in position doesn't show up as a burst of speed the way distance / time between points would.
export function maxSpeed(points: TrackPoint[]): number | null {
  let max: number | null = null;
  for (const point of points) {
    if (point.speed !== null && point.speed >= 0 && (max === null || point.speed > max)) {
      max = point.speed;
    }
  }
  return max;
}
