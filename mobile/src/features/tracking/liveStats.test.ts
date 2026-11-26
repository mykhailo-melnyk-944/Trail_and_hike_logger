import { distanceBetween } from '@/shared/geo/distance';

import { makePoint, makeTrip } from '../../../test-utils/fixtures';
import { elapsedTime, emptyTrack, extendTrack } from './liveStats';

const a = makePoint({ latitude: 50, timestamp: 1000 });
const b = makePoint({ latitude: 50.001, timestamp: 5000 });
const c = makePoint({ latitude: 50.002, timestamp: 9000 });

describe('extendTrack', () => {
  test('the first points of a route make its distance', () => {
    const track = extendTrack(emptyTrack('trip-1'), [a, b]);

    expect(track.distanceMeters).toBeCloseTo(distanceBetween(a, b), 6);
    expect(track.lastPoint).toEqual(b);
  });

  test('new points continue from the last known one', () => {
    const track = extendTrack(extendTrack(emptyTrack('trip-1'), [a, b]), [c]);

    expect(track.distanceMeters).toBeCloseTo(distanceBetween(a, b) + distanceBetween(b, c), 6);
    expect(track.lastPoint).toEqual(c);
  });

  test('keeps all points in order for the map', () => {
    const track = extendTrack(extendTrack(emptyTrack('trip-1'), [a, b]), [c]);

    expect(track.points).toEqual([a, b, c]);
  });

  test('keeps the highest GPS speed across refreshes', () => {
    const slow = makePoint({ speed: 10, timestamp: 1000 });
    const fast = makePoint({ speed: 25, timestamp: 2000 });
    const unknown = makePoint({ speed: null, timestamp: 3000 });

    const first = extendTrack(emptyTrack('trip-1'), [unknown]);
    expect(first.maxSpeedMps).toBeNull();

    const track = extendTrack(extendTrack(extendTrack(first, [slow]), [fast]), [slow]);
    expect(track.maxSpeedMps).toBe(25);
  });

  test('no new points change nothing', () => {
    const track = extendTrack(emptyTrack('trip-1'), [a]);

    expect(extendTrack(track, [])).toBe(track);
  });
});

describe('elapsedTime', () => {
  const trip = makeTrip({ status: 'recording', durationMs: 60_000 });

  test('adds the running part to the time recorded before', () => {
    expect(elapsedTime({ trip, resumedAt: 100_000 }, 130_000)).toBe(90_000);
  });

  test('is just the recorded time while paused', () => {
    expect(elapsedTime({ trip, resumedAt: null }, 130_000)).toBe(60_000);
  });

  test('never goes back when the clock is behind the start of the running part', () => {
    expect(elapsedTime({ trip, resumedAt: 100_000 }, 90_000)).toBe(60_000);
  });
});
