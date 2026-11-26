import * as simplify from '@/shared/geo/simplify';

import { PART_SIZE, simplifyGrowingRoute, simplifyRoute } from './growingRoute';

const TOLERANCE = 3;

// A walk with GPS noise, the same every time.
function walk(count: number, seed = 1) {
  let latitude = 50;
  let longitude = 14;
  let heading = 0;
  let state = seed;
  const random = () => (state = (state * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: count }, () => {
    heading += (random() - 0.5) * 0.3;
    latitude += Math.cos(heading) * 0.00002 + (random() - 0.5) * 0.00002;
    longitude += Math.sin(heading) * 0.00003 + (random() - 0.5) * 0.00003;
    return { latitude, longitude };
  });
}

afterEach(() => {
  jest.restoreAllMocks();
});

test('is empty for no points and the point itself for one', () => {
  expect(simplifyGrowingRoute(null, [], TOLERANCE).line).toEqual([]);
  const [point] = walk(1);
  expect(simplifyGrowingRoute(null, [point], TOLERANCE).line).toEqual([point]);
});

test('a short route is simplified like a whole', () => {
  const points = walk(PART_SIZE);

  expect(simplifyGrowingRoute(null, points, TOLERANCE).line).toEqual(
    simplify.simplifyLine(points, TOLERANCE),
  );
});

test('a long route keeps its start, its end and the original points, in order', () => {
  const points = walk(3 * PART_SIZE + 123);

  const { line } = simplifyGrowingRoute(null, points, TOLERANCE);

  expect(line[0]).toBe(points[0]);
  expect(line[line.length - 1]).toBe(points[points.length - 1]);
  const indexes = line.map((point) => points.indexOf(point));
  expect(indexes.every((index, i) => index >= 0 && (i === 0 || index > indexes[i - 1]))).toBe(true);
  // Far fewer points to draw, as with simplifying it whole.
  expect(line.length).toBeLessThan(points.length / 10);
});

test('growing a route point by point gives the same line as simplifying it at once', () => {
  const all = walk(2 * PART_SIZE + 50);
  let route = null;
  let line: typeof all = [];
  for (let end = 1; end <= all.length; end += 37) {
    ({ route, line } = simplifyGrowingRoute(route, all.slice(0, end), TOLERANCE));
  }
  ({ route, line } = simplifyGrowingRoute(route, all, TOLERANCE));

  expect(line).toEqual(simplifyGrowingRoute(null, all, TOLERANCE).line);
});

test('simplifies only the unfinished end again when points are added', () => {
  const all = walk(4 * PART_SIZE + 10);
  const { route } = simplifyGrowingRoute(null, all.slice(0, 4 * PART_SIZE + 5), TOLERANCE);
  const spy = jest.spyOn(simplify, 'simplifyLine');

  simplifyGrowingRoute(route, all, TOLERANCE);

  expect(spy).toHaveBeenCalledTimes(1);
  expect(spy.mock.calls[0][0].length).toBeLessThanOrEqual(PART_SIZE + 1);
});

test('starts again for another route', () => {
  const first = walk(2 * PART_SIZE + 10, 1);
  const second = walk(2 * PART_SIZE + 10, 2);
  const { route } = simplifyGrowingRoute(null, first, TOLERANCE);

  expect(simplifyGrowingRoute(route, second, TOLERANCE).line).toEqual(
    simplifyGrowingRoute(null, second, TOLERANCE).line,
  );
});

test('remembers a drawn route, so drawing it with more points redoes only the end', () => {
  const all = walk(3 * PART_SIZE + 10);
  simplifyRoute(all.slice(0, 3 * PART_SIZE + 5), TOLERANCE);
  const spy = jest.spyOn(simplify, 'simplifyLine');

  const line = simplifyRoute(all, TOLERANCE);

  expect(spy).toHaveBeenCalledTimes(1);
  expect(line).toEqual(simplifyGrowingRoute(null, all, TOLERANCE).line);
});

test('does not reuse a route simplified with another tolerance', () => {
  const points = walk(2 * PART_SIZE + 10);
  simplifyRoute(points, 1);

  expect(simplifyRoute(points, 10)).toEqual(simplifyGrowingRoute(null, points, 10).line);
});
