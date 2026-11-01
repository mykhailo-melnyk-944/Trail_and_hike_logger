// Over the first meters a few meters of GPS error change the pace wildly, so none is shown yet.
export const MIN_DISTANCE_FOR_PACE_METERS = 50;

// Average pace in seconds per kilometer (shown as min/km), or null while it would be meaningless.
// durationMs is the recorded time without pauses.
export function averagePace(distanceMeters: number, durationMs: number): number | null {
  if (distanceMeters < MIN_DISTANCE_FOR_PACE_METERS || durationMs <= 0) {
    return null;
  }
  return durationMs / 1000 / (distanceMeters / 1000);
}
