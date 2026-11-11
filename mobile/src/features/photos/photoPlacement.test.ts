import { makePoint } from '../../../test-utils/fixtures';
import { photoPosition, photoTakenAt, placeOnRoute, TIME_MARGIN_MS } from './photoPlacement';

describe('photoTakenAt', () => {
  test('reads the local time of the photo', () => {
    expect(photoTakenAt({ DateTimeOriginal: '2026:11:01 10:15:30' })).toBe(
      new Date(2026, 10, 1, 10, 15, 30).getTime(),
    );
  });

  test('uses the time zone offset when the camera saved it', () => {
    expect(
      photoTakenAt({ DateTimeOriginal: '2026:11:01 10:15:30', OffsetTimeOriginal: '+01:00' }),
    ).toBe(Date.UTC(2026, 10, 1, 9, 15, 30));
  });

  test('falls back to DateTime', () => {
    expect(photoTakenAt({ DateTime: '2026:11:01 10:15:30' })).toBe(
      new Date(2026, 10, 1, 10, 15, 30).getTime(),
    );
  });

  test('is null without a readable date', () => {
    expect(photoTakenAt(null)).toBeNull();
    expect(photoTakenAt({})).toBeNull();
    expect(photoTakenAt({ DateTimeOriginal: '0000:00:00 00:00:00x' })).toBeNull();
    expect(photoTakenAt({ DateTimeOriginal: 42 })).toBeNull();
  });
});

describe('photoPosition', () => {
  test('reads Android GPS values with their hemisphere', () => {
    expect(
      photoPosition({
        GPSLatitude: 50.08,
        GPSLatitudeRef: 'N',
        GPSLongitude: 74.0,
        GPSLongitudeRef: 'W',
      }),
    ).toEqual({ latitude: 50.08, longitude: -74 });
  });

  test('reads the iOS GPS group', () => {
    expect(
      photoPosition({
        '{GPS}': { Latitude: 33.9, LatitudeRef: 'S', Longitude: 18.4, LongitudeRef: 'E' },
      }),
    ).toEqual({ latitude: -33.9, longitude: 18.4 });
  });

  test('is null without a position or with the empty 0,0 one', () => {
    expect(photoPosition(null)).toBeNull();
    expect(photoPosition({ GPSLatitude: 50 })).toBeNull();
    expect(photoPosition({ GPSLatitude: 0, GPSLongitude: 0 })).toBeNull();
  });
});

describe('placeOnRoute', () => {
  const route = [
    makePoint({ latitude: 50, longitude: 14, timestamp: 1_000_000 }),
    makePoint({ latitude: 50.01, longitude: 14, timestamp: 2_000_000 }),
    // Back at the start: the same place as the first point, later.
    makePoint({ latitude: 50, longitude: 14, timestamp: 3_000_000 }),
  ];

  test('is null without a route', () => {
    expect(placeOnRoute([], 1_000_000, { latitude: 50, longitude: 14 })).toBeNull();
  });

  test('prefers the time, which tells apart two passes of the same place', () => {
    expect(placeOnRoute(route, 2_900_000, { latitude: 50, longitude: 14 })).toBe(route[2]);
  });

  test('accepts a time shortly before the start or after the end', () => {
    expect(placeOnRoute(route, 1_000_000 - TIME_MARGIN_MS, null)).toBe(route[0]);
    expect(placeOnRoute(route, 3_000_000 + TIME_MARGIN_MS, null)).toBe(route[2]);
  });

  test('uses the position for a photo taken outside the recording', () => {
    expect(placeOnRoute(route, 99_000_000, { latitude: 50.0098, longitude: 14 })).toBe(route[1]);
    expect(placeOnRoute(route, null, { latitude: 50.0098, longitude: 14 })).toBe(route[1]);
  });

  test('is null when neither the time nor the position fits', () => {
    expect(placeOnRoute(route, 99_000_000, null)).toBeNull();
    expect(placeOnRoute(route, null, null)).toBeNull();
  });
});
