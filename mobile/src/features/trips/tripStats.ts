import { type ActivityProfile, activityProfile } from '@/features/tracking/activityProfiles';
import { averagePace } from '@/shared/geo/pace';
import { averageSpeed, maxSpeed } from '@/shared/geo/speed';
import type { TrackPoint, Trip } from '@/shared/types';

export type TripStats = {
  measure: ActivityProfile['measure'];
  paceSecondsPerKm: number | null;
  averageSpeedMps: number | null;
  maxSpeedMps: number | null;
};

// The pace or speed figures of a saved trip. Distance and time come from the trip as saved,
// the highest speed from its route.
export function tripStats(trip: Trip, points: TrackPoint[]): TripStats {
  return {
    measure: activityProfile(trip.activityType).measure,
    paceSecondsPerKm: averagePace(trip.distanceMeters, trip.durationMs),
    averageSpeedMps: averageSpeed(trip.distanceMeters, trip.durationMs),
    maxSpeedMps: maxSpeed(points),
  };
}
