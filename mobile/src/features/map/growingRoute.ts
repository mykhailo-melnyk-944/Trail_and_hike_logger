import type { Coordinates } from '@/shared/geo/distance';
import { simplifyLine } from '@/shared/geo/simplify';

// Points of the route in one part. Small enough that simplifying a part takes a few milliseconds
// even on the phone, large enough that the parts join up into a line with few extra points.
export const PART_SIZE = 500;

// A route simplified part by part. The finished parts are simplified once and kept; when points are
// added (every second while recording) only the last, unfinished part is simplified again. Without
// this, a two-hour recording would simplify all its points again every second.
export type SimplifiedRoute<T> = {
  toleranceMeters: number;
  // The first point and the last point of the finished parts, to recognize the same route again.
  first: T;
  lastFinished: T;
  // Index of lastFinished in the points.
  finishedUntil: number;
  // The finished parts, simplified, ending with lastFinished.
  finished: T[];
};

export function simplifyGrowingRoute<T extends Coordinates>(
  previous: SimplifiedRoute<T> | null,
  points: T[],
  toleranceMeters: number,
): { route: SimplifiedRoute<T> | null; line: T[] } {
  if (points.length === 0) {
    return { route: null, line: [] };
  }
  // The same route with points added keeps the very same point objects at the start.
  const reusable =
    previous !== null &&
    previous.toleranceMeters === toleranceMeters &&
    points[0] === previous.first &&
    points[previous.finishedUntil] === previous.lastFinished;
  let finishedUntil = reusable ? previous.finishedUntil : 0;
  let finished = reusable ? previous.finished : [points[0]];

  // Each part shares its first point with the end of the previous one, so the line has no gap.
  while (points.length - 1 - finishedUntil > PART_SIZE) {
    const part = simplifyLine(
      points.slice(finishedUntil, finishedUntil + PART_SIZE + 1),
      toleranceMeters,
    );
    finished = finished.concat(part.slice(1));
    finishedUntil += PART_SIZE;
  }

  const rest = simplifyLine(points.slice(finishedUntil), toleranceMeters);
  return {
    route: {
      toleranceMeters,
      first: points[0],
      lastFinished: points[finishedUntil],
      finishedUntil,
      finished,
    },
    line: finished.concat(rest.slice(1)),
  };
}

// The last simplified state of each route, found by its first point: while recording, the first
// point stays the same object as the route grows. A WeakMap, so a route no longer shown is freed.
const routesByFirstPoint = new WeakMap<object, SimplifiedRoute<Coordinates>>();

// For drawing: the route simplified, reusing the parts finished the last time it was drawn.
export function simplifyRoute<T extends Coordinates>(points: T[], toleranceMeters: number): T[] {
  if (points.length === 0) {
    return [];
  }
  const previous = (routesByFirstPoint.get(points[0]) ?? null) as SimplifiedRoute<T> | null;
  const { route, line } = simplifyGrowingRoute(previous, points, toleranceMeters);
  if (route) {
    routesByFirstPoint.set(points[0], route);
  }
  return line;
}
