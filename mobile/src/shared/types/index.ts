export type ActivityType = 'hike' | 'walk' | 'run' | 'bike' | 'car' | 'other';

// A trip still 'recording' or 'paused' after an app restart means the recording was interrupted.
export type TripStatus = 'recording' | 'paused' | 'finished';

export type Trip = {
  // UUID generated on the phone, so trips can be created offline and never clash during sync.
  id: string;
  name: string;
  activityType: ActivityType;
  status: TripStatus;
  // All timestamps are Unix time in milliseconds, the format expo-location and Date.now() use.
  startedAt: number;
  endedAt: number | null;
  // Kept on the trip so lists and stats don't have to recompute it from all track points.
  distanceMeters: number;
  // Recorded time without pauses.
  durationMs: number;
  note: string | null;
  // Lets sync tell which copy of a trip is newer.
  updatedAt: number;
};

export type TrackPoint = {
  tripId: string;
  latitude: number;
  longitude: number;
  // A GPS fix doesn't always include these values.
  altitude: number | null; // meters
  accuracy: number | null; // meters
  speed: number | null; // meters per second
  timestamp: number;
};

export type Photo = {
  id: string;
  tripId: string;
  // Copy of the image in the app's own storage, so it survives deletion from the gallery.
  uri: string;
  // Null when there was no GPS fix at the time the photo was added.
  latitude: number | null;
  longitude: number | null;
  takenAt: number;
  caption: string | null;
};
