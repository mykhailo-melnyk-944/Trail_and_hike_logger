import type { Coordinates } from './distance';

export type Bounds = {
  north: number;
  south: number;
  east: number;
  west: number;
};

// The smallest rectangle containing all points, so the map can zoom to the whole route.
// Null for no points. Routes crossing the 180° meridian aren't handled: not an issue in Europe.
export function routeBounds(points: Coordinates[]): Bounds | null {
  if (points.length === 0) {
    return null;
  }
  const bounds: Bounds = {
    north: points[0].latitude,
    south: points[0].latitude,
    east: points[0].longitude,
    west: points[0].longitude,
  };
  for (const point of points) {
    bounds.north = Math.max(bounds.north, point.latitude);
    bounds.south = Math.min(bounds.south, point.latitude);
    bounds.east = Math.max(bounds.east, point.longitude);
    bounds.west = Math.min(bounds.west, point.longitude);
  }
  return bounds;
}
