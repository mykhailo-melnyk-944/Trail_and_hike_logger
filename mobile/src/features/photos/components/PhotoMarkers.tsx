import { GeoJSONSource, Layer, Marker } from '@maplibre/maplibre-react-native';
import { Image, StyleSheet, View } from 'react-native';

import type { Photo } from '@/shared/types';
import { colors } from '@/shared/ui/theme';

import { CLUSTER_MAX_ZOOM } from '../photoClusters';
import { SINGLE_PHOTO_LAYER, usePhotoClusters } from '../usePhotoClusters';

type Props = {
  photos: Photo[];
  onSelect: (photo: Photo) => void;
  onOpenGallery: (photos: Photo[]) => void;
};

// Photos that have a place on the route: a circle with a count where several are close together,
// a small thumbnail for a photo on its own.
export function PhotoMarkers({ photos, onSelect, onOpenGallery }: Props) {
  const { sourceRef, points, singles, handlePress } = usePhotoClusters(
    photos,
    onSelect,
    onOpenGallery,
  );

  if (points.features.length === 0) {
    return null;
  }

  return (
    <>
      <GeoJSONSource
        ref={sourceRef}
        id="photos"
        data={points}
        cluster
        clusterRadius={40}
        clusterMaxZoom={CLUSTER_MAX_ZOOM}
        // Grouping can only go on below the source's own maximum zoom.
        maxzoom={CLUSTER_MAX_ZOOM + 1}
        onPress={(event) => void handlePress(event)}
      >
        <Layer
          id="photo-clusters"
          type="circle"
          filter={['has', 'point_count']}
          style={{
            circleColor: colors.accent,
            circleRadius: 18,
            circleStrokeColor: colors.surface,
            circleStrokeWidth: 2,
          }}
        />
        <Layer
          id="photo-cluster-count"
          type="symbol"
          filter={['has', 'point_count']}
          style={{
            textField: ['get', 'point_count_abbreviated'],
            textFont: ['Noto Sans Bold'],
            textSize: 14,
            textColor: colors.onPrimary,
            textAllowOverlap: true,
            textIgnorePlacement: true,
          }}
        />
        <Layer
          id={SINGLE_PHOTO_LAYER}
          type="circle"
          filter={['!', ['has', 'point_count']]}
          style={{ circleColor: colors.accent, circleRadius: 6 }}
        />
      </GeoJSONSource>
      {singles.map((photo) =>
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
      )}
    </>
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
