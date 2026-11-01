export type Coordinates = {
  latitude: number;
  longitude: number;
};

// Mean Earth radius. Treating the Earth as a sphere is off by under 0.5 %, far less than GPS error.
const EARTH_RADIUS_METERS = 6_371_000;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

// Shortest distance over the Earth's surface in meters (haversine formula).
export function distanceBetween(a: Coordinates, b: Coordinates): number {
  const latitudeDelta = toRadians(b.latitude - a.latitude);
  const longitudeDelta = toRadians(b.longitude - a.longitude);
  const h =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(toRadians(a.latitude)) *
      Math.cos(toRadians(b.latitude)) *
      Math.sin(longitudeDelta / 2) ** 2;
  // Rounding can push h a tiny bit above 1 for opposite points, and asin(>1) is NaN.
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.min(1, Math.sqrt(h)));
}

// Length of a route through the points in the given order.
export function pathDistance(points: Coordinates[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += distanceBetween(points[i - 1], points[i]);
  }
  return total;
}
