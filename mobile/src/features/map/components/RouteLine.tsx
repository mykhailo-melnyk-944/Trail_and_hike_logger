import { GeoJSONSource, Layer } from '@maplibre/maplibre-react-native';
import { useMemo } from 'react';

import type { Coordinates } from '@/shared/geo/distance';
import { colors } from '@/shared/ui/theme';

import { routeLine } from '../geoJson';

type Props = {
  points: Coordinates[];
};

// Draws the route as a line. Nothing is drawn until there are two points.
export function RouteLine({ points }: Props) {
  const line = useMemo(() => routeLine(points), [points]);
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
