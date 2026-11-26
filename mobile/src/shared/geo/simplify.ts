import type { Coordinates } from './distance';

const METERS_PER_DEGREE = 111_320;

// Douglas–Peucker: keeps the first and last point, then the point farthest from the line between
// them if it is farther than the tolerance, and repeats on both halves. Points closer than the
// tolerance are dropped, so a long route draws smoothly while its shape stays the same.
//
// Written for speed, because a route has tens of thousands of points and the phone's JavaScript
// engine has no JIT: positions go into flat x/y arrays in meters (around the latitude of the
// start; on the few kilometers of one trip the error is far below the tolerance), distances are
// compared squared (no square roots), nothing is allocated in the inner loop, and a stack is used
// instead of recursion, so a long route can't overflow it.
export function simplifyLine<T extends Coordinates>(points: T[], toleranceMeters: number): T[] {
  const count = points.length;
  if (count <= 2) {
    return points;
  }
  const xScale = METERS_PER_DEGREE * Math.cos((points[0].latitude * Math.PI) / 180);
  const xs = new Float64Array(count);
  const ys = new Float64Array(count);
  for (let i = 0; i < count; i++) {
    xs[i] = points[i].longitude * xScale;
    ys[i] = points[i].latitude * METERS_PER_DEGREE;
  }

  const toleranceSquared = toleranceMeters * toleranceMeters;
  const keep = new Uint8Array(count);
  keep[0] = 1;
  keep[count - 1] = 1;
  // Pairs of (first, last) index of the parts still to check.
  const stack: number[] = [0, count - 1];
  while (stack.length > 0) {
    const last = stack.pop()!;
    const first = stack.pop()!;
    const ax = xs[first];
    const ay = ys[first];
    const dx = xs[last] - ax;
    const dy = ys[last] - ay;
    const lengthSquared = dx * dx + dy * dy;
    let farthestIndex = -1;
    let farthestSquared = toleranceSquared;
    for (let i = first + 1; i < last; i++) {
      let px = xs[i] - ax;
      let py = ys[i] - ay;
      // Distance to the segment, not the infinite line: a route can turn back on itself.
      if (lengthSquared > 0) {
        const t = Math.max(0, Math.min(1, (px * dx + py * dy) / lengthSquared));
        px -= t * dx;
        py -= t * dy;
      }
      const distanceSquared = px * px + py * py;
      if (distanceSquared > farthestSquared) {
        farthestIndex = i;
        farthestSquared = distanceSquared;
      }
    }
    if (farthestIndex !== -1) {
      keep[farthestIndex] = 1;
      stack.push(first, farthestIndex, farthestIndex, last);
    }
  }

  const simplified: T[] = [];
  for (let i = 0; i < count; i++) {
    if (keep[i]) {
      simplified.push(points[i]);
    }
  }
  return simplified;
}
