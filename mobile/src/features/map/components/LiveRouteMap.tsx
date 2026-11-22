import {
  Camera,
  type CameraRef,
  type TrackUserLocationChangeEvent,
  UserLocation,
} from '@maplibre/maplibre-react-native';
import { type ReactNode, useCallback, useRef, useState } from 'react';
import { type NativeSyntheticEvent, StyleSheet, View } from 'react-native';

import type { TrackPoint } from '@/shared/types';
import { Button } from '@/shared/ui/Button';
import { spacing } from '@/shared/ui/theme';

import { toLngLat } from '../geoJson';
import { RouteLine } from './RouteLine';
import { TripMap } from './TripMap';

// Close enough to see paths and the route of the last few hundred meters.
const WALKING_ZOOM = 16;

type Props = {
  points: TrackPoint[];
  // More things drawn on the map, e.g. photo markers.
  children?: ReactNode;
};

// Map of the running recording. It follows the user until they move the map by hand, so they can
// look around; Vycentrovat turns following back on.
export function LiveRouteMap({ points, children }: Props) {
  const [following, setFollowing] = useState(true);
  // Read only when the map is created; after that the camera follows the user.
  const [start] = useState(() => points[points.length - 1] ?? null);
  const cameraRef = useRef<CameraRef>(null);
  const stopFollowing = useCallback(() => setFollowing(false), []);

  // MapLibre itself also stops following when the map is dragged.
  function handleTrackingChange(event: NativeSyntheticEvent<TrackUserLocationChangeEvent>) {
    if (event.nativeEvent.trackUserLocation === null) {
      setFollowing(false);
    }
  }

  return (
    <View style={styles.container}>
      <TripMap onUserMove={stopFollowing} cameraRef={cameraRef}>
        <Camera
          ref={cameraRef}
          initialViewState={
            start ? { center: toLngLat(start), zoom: WALKING_ZOOM } : { zoom: WALKING_ZOOM }
          }
          trackUserLocation={following ? 'default' : undefined}
          onTrackUserLocationChange={handleTrackingChange}
        />
        <RouteLine points={points} />
        <UserLocation accuracy />
        {children}
      </TripMap>
      {!following && (
        <View style={styles.centerButton}>
          <Button title="Vycentrovat" variant="secondary" onPress={() => setFollowing(true)} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centerButton: {
    position: 'absolute',
    right: spacing.sm,
    bottom: spacing.lg,
  },
});
