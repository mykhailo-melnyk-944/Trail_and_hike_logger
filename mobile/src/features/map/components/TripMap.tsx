import { Map, type ViewStateChangeEvent } from '@maplibre/maplibre-react-native';
import { type ReactNode, useState } from 'react';
import { type NativeSyntheticEvent, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, typography } from '@/shared/ui/theme';

import { MAP_STYLE_URL } from '../mapStyle';

type Props = {
  children?: ReactNode;
  // Called when the user moves the map by hand, not when the app moves the camera.
  onUserMove?: () => void;
};

// The base map shared by the recording screen and the trip detail. The screens put the camera,
// route and markers inside it as children.
export function TripMap({ children, onUserMove }: Props) {
  const [failed, setFailed] = useState(false);

  function handleRegionWillChange(event: NativeSyntheticEvent<ViewStateChangeEvent>) {
    if (event.nativeEvent.userInteraction) {
      onUserMove?.();
    }
  }

  return (
    <View style={styles.container}>
      <Map
        testID="trip-map"
        style={styles.map}
        mapStyle={MAP_STYLE_URL}
        logo={false}
        compass
        compassHiddenFacingNorth
        onRegionWillChange={handleRegionWillChange}
        onDidFinishLoadingMap={() => setFailed(false)}
        // MapLibre keeps tiles it has shown in its own cache, so without internet the map still
        // works where the user has already looked. It only fails when there is nothing to show.
        onDidFailLoadingMap={() => setFailed(true)}
      >
        {children}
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
