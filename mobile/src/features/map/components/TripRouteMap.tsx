import { MaterialCommunityIcons } from '@expo/vector-icons';
import {
  Camera,
  type CameraRef,
  type InitialViewState,
  Marker,
} from '@maplibre/maplibre-react-native';
import { type ReactNode, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { routeBounds } from '@/shared/geo/bounds';
import type { TrackPoint } from '@/shared/types';
import { colors } from '@/shared/ui/theme';

import { toLngLat, toLngLatBounds } from '../geoJson';
import { RouteLine } from './RouteLine';
import { TripMap } from './TripMap';

// Space around the route, so the start and finish markers aren't cut off at the edge.
const ROUTE_PADDING = { top: 48, right: 48, bottom: 48, left: 48 };
// For a route that is a single spot, where there is nothing to fit.
const SPOT_ZOOM = 16;

type Props = {
  points: TrackPoint[];
  // More things drawn on the map, e.g. photo markers.
  children?: ReactNode;
};

// The camera zooms to the whole route when the map opens.
export function initialRouteView(points: TrackPoint[]): InitialViewState | undefined {
  const bounds = routeBounds(points);
  if (!bounds) {
    return undefined;
  }
  if (bounds.north === bounds.south && bounds.east === bounds.west) {
    return { center: toLngLat(points[0]), zoom: SPOT_ZOOM };
  }
  return { bounds: toLngLatBounds(bounds), padding: ROUTE_PADDING };
}

// Map of a recorded trip: the whole route with its start and finish.
export function TripRouteMap({ points, children }: Props) {
  const initialViewState = useMemo(() => initialRouteView(points), [points]);
  const start = points[0];
  const finish = points[points.length - 1];
  const cameraRef = useRef<CameraRef>(null);

  return (
    <TripMap cameraRef={cameraRef}>
      <Camera ref={cameraRef} initialViewState={initialViewState} />
      <RouteLine points={points} />
      {start && (
        <Marker id="start" lngLat={toLngLat(start)} accessibilityLabel="Start">
          <View style={[styles.marker, styles.start]}>
            <MaterialCommunityIcons name="play" size={16} color={colors.onPrimary} />
          </View>
        </Marker>
      )}
      {finish && points.length > 1 && (
        <Marker id="finish" lngLat={toLngLat(finish)} accessibilityLabel="Cíl">
          <View style={[styles.marker, styles.finish]}>
            <MaterialCommunityIcons name="flag-checkered" size={16} color={colors.onPrimary} />
          </View>
        </Marker>
      )}
      {children}
    </TripMap>
  );
}

const styles = StyleSheet.create({
  marker: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    borderWidth: 2,
    borderColor: colors.surface,
  },
  start: {
    backgroundColor: colors.primary,
  },
  finish: {
    backgroundColor: colors.accent,
  },
});
