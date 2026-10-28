import type { Photo, TrackPoint, Trip } from '@/shared/types';

export function makeTrip(overrides: Partial<Trip> = {}): Trip {
  return {
    id: 'trip-1',
    name: 'Sněžka',
    activityType: 'hike',
    status: 'finished',
    startedAt: 1_700_000_000_000,
    endedAt: 1_700_003_600_000,
    distanceMeters: 5400,
    durationMs: 3_600_000,
    note: null,
    updatedAt: 1_700_003_600_000,
    ...overrides,
  };
}

export function makePoint(overrides: Partial<TrackPoint> = {}): TrackPoint {
  return {
    tripId: 'trip-1',
    latitude: 50.7359,
    longitude: 15.7399,
    altitude: 1603,
    accuracy: 5,
    speed: 1.2,
    timestamp: 1_700_000_000_000,
    ...overrides,
  };
}

export function makePhoto(overrides: Partial<Photo> = {}): Photo {
  return {
    id: 'photo-1',
    tripId: 'trip-1',
    uri: 'file:///photos/photo-1.jpg',
    latitude: 50.7359,
    longitude: 15.7399,
    takenAt: 1_700_000_100_000,
    caption: null,
    ...overrides,
  };
}
