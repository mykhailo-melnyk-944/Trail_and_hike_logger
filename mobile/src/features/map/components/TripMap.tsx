import {
  type CameraRef,
  type LngLat,
  type LngLatBounds,
  Map,
  type MapRef,
  type ViewStateChangeEvent,
} from '@maplibre/maplibre-react-native';
import { type ReactNode, type RefObject, useEffect, useMemo, useRef, useState } from 'react';
import { type NativeSyntheticEvent, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, typography } from '@/shared/ui/theme';

import { type MapControls, MapControlsContext } from '../mapControls';
import { MAP_STYLE_URL } from '../mapStyle';

type Props = {
  children?: ReactNode;
  // Called when the user moves the map, by hand or by tapping something that moves it.
  onUserMove?: () => void;
  // The camera the screen put inside the map, for moves the map content asks for.
  cameraRef?: RefObject<CameraRef | null>;
  // The part of the map on the screen, after it loads and after each move.
  onViewChange?: (bounds: LngLatBounds) => void;
};

type CameraMove = { center: LngLat; zoom: number };

// The base map shared by the recording screen and the trip detail. The screens put the camera,
// route and markers inside it as children.
export function TripMap({ children, onUserMove, cameraRef, onViewChange }: Props) {
  const [failed, setFailed] = useState(false);
  const mapRef = useRef<MapRef>(null);
  const [renderCount, setRenderCount] = useState(0);
  const pendingMove = useRef<CameraMove | null>(null);
  const [moveCount, setMoveCount] = useState(0);

  // Runs after the screen has reacted to onUserMove, e.g. stopped following the user, so the
  // camera isn't pulled straight back.
  useEffect(() => {
    if (pendingMove.current) {
      cameraRef?.current?.easeTo({ ...pendingMove.current, duration: 500 });
      pendingMove.current = null;
    }
  }, [moveCount, cameraRef]);

  const controls = useMemo<MapControls>(
    () => ({
      easeTo: (center, zoom) => {
        onUserMove?.();
        pendingMove.current = { center, zoom };
        setMoveCount((count) => count + 1);
      },
      renderedFeatures: async (layerId) =>
        (await mapRef.current?.queryRenderedFeatures({ layers: [layerId] })) ?? [],
      renderCount,
    }),
    [onUserMove, renderCount],
  );

  function handleRegionWillChange(event: NativeSyntheticEvent<ViewStateChangeEvent>) {
    if (event.nativeEvent.userInteraction) {
      onUserMove?.();
    }
  }

  return (
    <View style={styles.container}>
      <Map
        ref={mapRef}
        testID="trip-map"
        style={styles.map}
        mapStyle={MAP_STYLE_URL}
        logo={false}
        compass
        compassHiddenFacingNorth
        onRegionWillChange={handleRegionWillChange}
        onDidFinishLoadingMap={() => {
          setFailed(false);
          if (onViewChange) {
            mapRef.current
              ?.getBounds()
              .then(onViewChange)
              .catch((e: unknown) => console.warn('Reading the map bounds failed', e));
          }
        }}
        onRegionDidChange={(event) => onViewChange?.(event.nativeEvent.bounds)}
        // MapLibre keeps tiles it has shown in its own cache, so without internet the map still
        // works where the user has already looked. It only fails when there is nothing to show.
        onDidFailLoadingMap={() => setFailed(true)}
        onDidFinishRenderingMapFully={() => setRenderCount((count) => count + 1)}
      >
        <MapControlsContext value={controls}>{children}</MapControlsContext>
      </Map>
      {failed && (
        <View style={styles.banner}>
          <Text style={styles.bannerText}>
            Mapový podklad se nepodařilo načíst. Zkontrolujte připojení k internetu, trasa i fotky
            se ukládají dál.
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'hidden',
    borderRadius: radius.md,
    backgroundColor: colors.border,
  },
  map: {
    flex: 1,
  },
  banner: {
    position: 'absolute',
    left: spacing.sm,
    right: spacing.sm,
    top: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
  },
  bannerText: {
    ...typography.caption,
    color: colors.danger,
  },
});
