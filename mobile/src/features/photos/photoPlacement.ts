import type { Coordinates } from '@/shared/geo/distance';
import { nearestByPosition, nearestByTime } from '@/shared/geo/nearestPoint';
import type { TrackPoint } from '@/shared/types';

// EXIF metadata as expo-image-picker returns it; the keys depend on the camera and the platform.
export type Exif = Record<string, unknown>;

// A photo taken a little before Start or after the last fix still belongs to that end of the route.
export const TIME_MARGIN_MS = 5 * 60_000;

const EXIF_DATE = /^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})$/;
const EXIF_OFFSET = /^([+-])(\d{2}):(\d{2})$/;

// When the photo was taken, from EXIF ("2026:11:01 10:15:30"). EXIF stores the camera's local
// time; newer phones add the time zone offset, without it the phone's own time zone is assumed.
export function photoTakenAt(exif: Exif | null | undefined): number | null {
  const date = exif?.DateTimeOriginal ?? exif?.DateTime;
  const match = typeof date === 'string' ? EXIF_DATE.exec(date.trim()) : null;
  if (!match) {
    return null;
  }
  const [year, month, day, hour, minute, second] = match.slice(1).map(Number);
  const offset = exif?.OffsetTimeOriginal ?? exif?.OffsetTime;
  const offsetMatch = typeof offset === 'string' ? EXIF_OFFSET.exec(offset.trim()) : null;
  if (offsetMatch) {
    const sign = offsetMatch[1] === '+' ? 1 : -1;
    const offsetMs = (Number(offsetMatch[2]) * 60 + Number(offsetMatch[3])) * 60_000;
    return Date.UTC(year, month - 1, day, hour, minute, second) - sign * offsetMs;
  }
  const local = new Date(year, month - 1, day, hour, minute, second).getTime();
  return Number.isNaN(local) ? null : local;
}

function signedDegrees(value: unknown, ref: unknown, negativeRef: string): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return null;
  }
  return ref === negativeRef ? -Math.abs(value) : value;
}

// Where the photo was taken, if the camera saved it. Android puts GPS values at the top level,
// iOS in a "{GPS}" group.
export function photoPosition(exif: Exif | null | undefined): Coordinates | null {
  if (!exif) {
    return null;
  }
  const gps = exif['{GPS}'];
  const group = typeof gps === 'object' && gps !== null ? (gps as Exif) : null;
  const latitude = group
    ? signedDegrees(group.Latitude, group.LatitudeRef, 'S')
    : signedDegrees(exif.GPSLatitude, exif.GPSLatitudeRef, 'S');
  const longitude = group
    ? signedDegrees(group.Longitude, group.LongitudeRef, 'W')
    : signedDegrees(exif.GPSLongitude, exif.GPSLongitudeRef, 'W');
  // 0,0 is what some cameras write when they had no fix.
  if (latitude === null || longitude === null || (latitude === 0 && longitude === 0)) {
    return null;
  }
  return { latitude, longitude };
}

// The route point the photo belongs to. The time is preferred: on a route that passes the same
// place twice, the position alone can't tell which pass it was. The position is used for photos
// taken outside the recording, e.g. picked from the gallery later. Null when neither is known.
export function placeOnRoute(
  points: TrackPoint[],
  takenAt: number | null,
  position: Coordinates | null,
): TrackPoint | null {
  if (points.length === 0) {
    return null;
  }
  const first = points[0].timestamp - TIME_MARGIN_MS;
  const last = points[points.length - 1].timestamp + TIME_MARGIN_MS;
  if (takenAt !== null && takenAt >= first && takenAt <= last) {
    return nearestByTime(points, takenAt);
  }
  if (position) {
    return nearestByPosition(points, position);
  }
  return null;
}
