// GPS altitude wanders by several meters even when standing still. Adding up every small change
// would count that noise as climbing, so a change counts only once it reaches this threshold.
export const ELEVATION_THRESHOLD_METERS = 10;

// Total climb and descent in meters. Points without an altitude are skipped.
export function elevationChange(
  altitudes: (number | null)[],
  threshold: number = ELEVATION_THRESHOLD_METERS,
): { gain: number; loss: number } {
  let gain = 0;
  let loss = 0;
  // Altitude where the last counted climb or descent ended; changes are measured from here.
  let reference: number | null = null;

  for (const altitude of altitudes) {
    if (altitude === null) {
      continue;
    }
    if (reference === null) {
      reference = altitude;
      continue;
    }
    const change = altitude - reference;
    if (change >= threshold) {
      gain += change;
      reference = altitude;
    } else if (change <= -threshold) {
      loss -= change;
      reference = altitude;
    }
  }

  return { gain, loss };
}
