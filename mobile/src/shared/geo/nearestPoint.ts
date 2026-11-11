import { type Coordinates, distanceBetween } from './distance';

type Timed = { timestamp: number };

// The point recorded closest in time. Null for no points.
// A linear scan is enough: it runs once per added photo, not on every render.
export function nearestByTime<T extends Timed>(points: T[], timestamp: number): T | null {
  let nearest: T | null = null;
  for (const point of points) {
    if (
      nearest === null ||
      Math.abs(point.timestamp - timestamp) < Math.abs(nearest.timestamp - timestamp)
    ) {
      nearest = point;
    }
  }
  return nearest;
}

// The point closest on the ground. Null for no points.
export function nearestByPosition<T extends Coordinates>(
  points: T[],
  position: Coordinates,
): T | null {
  let nearest: T | null = null;
  let nearestDistance = Infinity;
  for (const point of points) {
    const distance = distanceBetween(point, position);
    if (distance < nearestDistance) {
      nearest = point;
      nearestDistance = distance;
    }
  }
  return nearest;
}
