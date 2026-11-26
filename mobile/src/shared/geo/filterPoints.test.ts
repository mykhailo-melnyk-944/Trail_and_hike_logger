import type { TrackPoint } from '@/shared/types';

import { makePoint } from '../../../test-utils/fixtures';
import { filterPoints, MAX_ACCURACY_METERS } from './filterPoints';

// 50 m/s, the limit of a car.
const LIMIT = 50;
const START = makePoint();
const METERS_PER_DEGREE_LATITUDE = 111_195;

// A fix `meters` north of START, `seconds` after it.
function pointAt(meters: number, seconds: number, overrides: Partial<TrackPoint> = {}) {
  return makePoint({
    latitude: START.latitude + meters / METERS_PER_DEGREE_LATITUDE,
    timestamp: START.timestamp + seconds * 1000,
    ...overrides,
  });
}

test('keeps accurate points at walking speed in order', () => {
  const points = [pointAt(5, 4), pointAt(10, 8), pointAt(15, 12)];

  expect(filterPoints(START, points, LIMIT)).toEqual(points);
});

test('keeps the first point of a trip, when there is nothing to compare it with', () => {
  expect(filterPoints(null, [START], LIMIT)).toEqual([START]);
});

test('drops points less accurate than the limit', () => {
  const atLimit = pointAt(5, 4, { accuracy: MAX_ACCURACY_METERS });
  const overLimit = pointAt(10, 8, { accuracy: MAX_ACCURACY_METERS + 1 });

  expect(filterPoints(START, [atLimit, overLimit], LIMIT)).toEqual([atLimit]);
});

test('drops points that do not say how accurate they are', () => {
  expect(filterPoints(START, [pointAt(5, 4, { accuracy: null })], LIMIT)).toEqual([]);
});

test('drops a jump faster than the speed limit and compares the next point with the last kept one', () => {
  // 600 m in 3 s is 200 m/s.
  const jump = pointAt(600, 3);
  const next = pointAt(10, 6);

  expect(filterPoints(START, [jump, next], LIMIT)).toEqual([next]);
});

test('accepts a long real move after a gap in the signal', () => {
  // 1 km in 60 s is 60 km/h, e.g. a car coming out of a tunnel.
  const afterTunnel = pointAt(1000, 60);

  expect(filterPoints(START, [afterTunnel], LIMIT)).toEqual([afterTunnel]);
});

test('recovers when the position really changed', () => {
  // The first fix at the new place came too fast to be believable; later ones there pass.
  const tooSoon = pointAt(600, 3);
  const later = pointAt(600, 30);

  expect(filterPoints(START, [tooSoon, later], LIMIT)).toEqual([later]);
});

test('drops repeated and older fixes', () => {
  const point = pointAt(5, 4);
  const older = pointAt(3, 2);

  expect(filterPoints(START, [point, { ...point }, older], LIMIT)).toEqual([point]);
});

test('uses the speed limit it is given', () => {
  // 100 m in 10 s is 10 m/s: fine on a bike, a jump when walking.
  const point = pointAt(100, 10);

  expect(filterPoints(START, [point], 20)).toEqual([point]);
  expect(filterPoints(START, [point], 5)).toEqual([]);
});

describe('edge cases', () => {
  test('keeps a fix exactly at the accuracy limit', () => {
    const point = pointAt(10, 5, { accuracy: MAX_ACCURACY_METERS });

    expect(filterPoints(START, [point], LIMIT)).toEqual([point]);
  });

  test('keeps a move exactly at the speed limit', () => {
    const point = pointAt(LIMIT * 10, 10);

    expect(filterPoints(START, [point], LIMIT)).toEqual([point]);
  });

  test('drops a fix with the same time but another position', () => {
    expect(filterPoints(START, [pointAt(5, 0)], LIMIT)).toEqual([]);
  });

  test('returns nothing for an empty batch', () => {
    expect(filterPoints(START, [], LIMIT)).toEqual([]);
    expect(filterPoints(null, [], LIMIT)).toEqual([]);
  });
});
