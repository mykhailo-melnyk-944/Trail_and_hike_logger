import { GeoJSONSource, Layer } from '@maplibre/maplibre-react-native';
import { useMemo } from 'react';

import type { Coordinates } from '@/shared/geo/distance';
import { simplifyLine } from '@/shared/geo/simplify';
import { colors } from '@/shared/ui/theme';

import { routeLine } from '../geoJson';

// Smaller than the GPS error and than the line width at walking zoom, so the simplified route
// looks the same, while a route of several hours has far fewer points to draw.
export const ROUTE_TOLERANCE_METERS = 3;

type Props = {
  points: Coordinates[];
};

// Draws the route as a line. Nothing is drawn until there are two points.
export function RouteLine({ points }: Props) {
  const line = useMemo(() => routeLine(simplifyLine(points, ROUTE_TOLERANCE_METERS)), [points]);
  if (!line) {
    return null;
  }
  return (
    <GeoJSONSource id="route" data={line}>
      <Layer
        id="route-line"
        type="line"
        style={{
          lineColor: colors.primary,
          lineWidth: 5,
          lineJoin: 'round',
          lineCap: 'round',
        }}
      />
    </GeoJSONSource>
  );
}
