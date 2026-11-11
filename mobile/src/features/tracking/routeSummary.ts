import { pathDistance } from '@/shared/geo/distance';
import { elevationChange } from '@/shared/geo/elevation';
import { averagePace } from '@/shared/geo/pace';
import type { TrackPoint } from '@/shared/types';

export type RouteSummary = {
  distanceMeters: number;
  paceSecondsPerKm: number | null;
  elevationGain: number;
  elevationLoss: number;
  pointCount: number;
};

// What the summary after Stop shows, computed from the whole saved route.
// durationMs is the recorded time without pauses.
export function summarizeRoute(points: TrackPoint[], durationMs: number): RouteSummary {
  const distanceMeters = pathDistance(points);
  const elevation = elevationChange(points.map((point) => point.altitude));
  return {
    distanceMeters,
    paceSecondsPerKm: averagePace(distanceMeters, durationMs),
    elevationGain: elevation.gain,
    elevationLoss: elevation.loss,
    pointCount: points.length,
  };
}
