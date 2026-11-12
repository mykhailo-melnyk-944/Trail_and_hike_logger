import { Marker } from '@maplibre/maplibre-react-native';
import { Image, StyleSheet, View } from 'react-native';

import type { Photo } from '@/shared/types';
import { colors } from '@/shared/ui/theme';

type Props = {
  photos: Photo[];
  onSelect: (photo: Photo) => void;
};

// A small thumbnail on the map for each photo that has a place on the route.
export function PhotoMarkers({ photos, onSelect }: Props) {
  return photos.map((photo) =>
    photo.latitude === null || photo.longitude === null ? null : (
      <Marker
        key={photo.id}
        id={`photo-${photo.id}`}
        lngLat={[photo.longitude, photo.latitude]}
        onPress={() => onSelect(photo)}
        accessibilityLabel={photo.caption ?? 'Fotka'}
      >
        <View style={styles.marker}>
          <Image source={{ uri: photo.uri }} style={styles.image} />
        </View>
      </Marker>
    ),
  );
}

const styles = StyleSheet.create({
  marker: {
    width: 40,
    height: 40,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.surface,
    overflow: 'hidden',
    backgroundColor: colors.border,
  },
  image: {
    width: '100%',
    height: '100%',
  },
});
