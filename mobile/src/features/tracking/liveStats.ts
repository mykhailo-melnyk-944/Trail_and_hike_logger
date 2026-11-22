import type { ActiveRecording } from '@/shared/db/recordingRepository';
import { pathDistance } from '@/shared/geo/distance';
import { maxSpeed } from '@/shared/geo/speed';
import type { TrackPoint } from '@/shared/types';

// The route of the running recording as far as the screen has read it. New points are added to it,
// so each refresh reads only the points saved since the last one, not the whole route again.
export type LiveTrack = {
  tripId: string;
  distanceMeters: number;
  // Null until the GPS has reported a speed.
  maxSpeedMps: number | null;
  // All points read so far, in order, for drawing the route on the map.
  points: TrackPoint[];
  lastPoint: TrackPoint | null;
};

export function emptyTrack(tripId: string): LiveTrack {
  return { tripId, distanceMeters: 0, maxSpeedMps: null, points: [], lastPoint: null };
}

export function extendTrack(track: LiveTrack, newPoints: TrackPoint[]): LiveTrack {
  if (newPoints.length === 0) {
    return track;
  }
  const path = track.lastPoint ? [track.lastPoint, ...newPoints] : newPoints;
  return {
    tripId: track.tripId,
    distanceMeters: track.distanceMeters + pathDistance(path),
    maxSpeedMps: higher(track.maxSpeedMps, maxSpeed(newPoints)),
    // A new array, so the map sees that the route changed.
    points: [...track.points, ...newPoints],
    lastPoint: newPoints[newPoints.length - 1],
  };
}

function higher(a: number | null, b: number | null): number | null {
  if (a === null) {
    return b;
  }
  return b === null ? a : Math.max(a, b);
}

// Recorded time without pauses: the finished parts plus the one running now.
export function elapsedTime(recording: ActiveRecording, now: number): number {
  const running = recording.resumedAt === null ? 0 : Math.max(0, now - recording.resumedAt);
  return recording.trip.durationMs + running;
}
