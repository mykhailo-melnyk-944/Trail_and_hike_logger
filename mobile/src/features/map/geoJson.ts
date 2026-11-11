import type { LngLat, LngLatBounds } from '@maplibre/maplibre-react-native';
import type { Feature, LineString } from 'geojson';

import type { Bounds } from '@/shared/geo/bounds';
import type { Coordinates } from '@/shared/geo/distance';

// MapLibre (like GeoJSON) puts longitude first, the app's types name both fields instead.
export function toLngLat(point: Coordinates): LngLat {
  return [point.longitude, point.latitude];
}

export function toLngLatBounds(bounds: Bounds): LngLatBounds {
  return [bounds.west, bounds.south, bounds.east, bounds.north];
}

// The route as one line. Null below two points: a line needs a start and an end.
export function routeLine(points: Coordinates[]): Feature<LineString> | null {
  if (points.length < 2) {
    return null;
  }
  return {
    type: 'Feature',
    properties: {},
    geometry: { type: 'LineString', coordinates: points.map(toLngLat) },
  };
}
