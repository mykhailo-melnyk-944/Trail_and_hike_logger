import type { Coordinates } from './distance';

const METERS_PER_DEGREE = 111_320;

type Meters = { x: number; y: number };

// Flat x/y in meters around a reference latitude. On the few kilometers of one trip the error
// is far below the tolerance, and it is much cheaper than haversine for every comparison.
function toMeters(point: Coordinates, cosLatitude: number): Meters {
  return {
    x: point.longitude * METERS_PER_DEGREE * cosLatitude,
    y: point.latitude * METERS_PER_DEGREE,
  };
}

// Distance from p to the segment a–b (not the infinite line: a route can turn back on itself).
function distanceToSegment(p: Meters, a: Meters, b: Meters): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared === 0) {
    return Math.hypot(p.x - a.x, p.y - a.y);
  }
  // Position of the closest point along the segment, clamped to its ends.
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lengthSquared));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

// Douglas–Peucker: keeps the first and last point, then the point farthest from the line between
// them if it is farther than the tolerance, and repeats on both halves. Points closer than the
// tolerance are dropped, so a long route draws smoothly while its shape stays the same.
// Uses a stack instead of recursion, so a route of tens of thousands of points can't overflow it.
export function simplifyLine<T extends Coordinates>(points: T[], toleranceMeters: number): T[] {
  if (points.length <= 2) {
    return points;
  }
  const cosLatitude = Math.cos((points[0].latitude * Math.PI) / 180);
  const projected = points.map((point) => toMeters(point, cosLatitude));
  const keep = new Array<boolean>(points.length).fill(false);
  keep[0] = true;
  keep[points.length - 1] = true;

  const ranges: [number, number][] = [[0, points.length - 1]];
  while (ranges.length > 0) {
    const [first, last] = ranges.pop()!;
    let farthestIndex = -1;
    let farthestDistance = toleranceMeters;
    for (let i = first + 1; i < last; i++) {
      const distance = distanceToSegment(projected[i], projected[first], projected[last]);
      if (distance > farthestDistance) {
        farthestIndex = i;
        farthestDistance = distance;
      }
    }
    if (farthestIndex !== -1) {
      keep[farthestIndex] = true;
      ranges.push([first, farthestIndex], [farthestIndex, last]);
    }
  }
  return points.filter((_, i) => keep[i]);
}
