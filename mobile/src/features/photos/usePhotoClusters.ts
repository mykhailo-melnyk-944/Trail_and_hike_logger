import type {
  GeoJSONSourceRef,
  LngLat,
  PressEventWithFeatures,
} from '@maplibre/maplibre-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, type NativeSyntheticEvent } from 'react-native';

import { useMapControls } from '@/features/map/mapControls';
import type { Photo } from '@/shared/types';

import { opensGallery, photoPoints, photosOfFeatures } from './photoClusters';

// The layer with one dot per photo that is not in a cluster; its thumbnail is drawn over the dot.
export const SINGLE_PHOTO_LAYER = 'photo-singles';

// Photos on a map, grouped by MapLibre into clusters. Single photos get a thumbnail; a tapped
// cluster zooms in until it falls apart, or opens a gallery when the photos share one place.
export function usePhotoClusters(
  photos: Photo[],
  onSelect: (photo: Photo) => void,
  onOpenGallery: (photos: Photo[]) => void,
) {
  const map = useMapControls();
  const sourceRef = useRef<GeoJSONSourceRef>(null);
  const points = useMemo(() => photoPoints(photos), [photos]);
  const [singles, setSingles] = useState<Photo[]>([]);

  // Only MapLibre knows which photos are in a cluster at the current zoom, so after each drawing
  // the thumbnails follow the dots it drew for single photos.
  useEffect(() => {
    if (points.features.length === 0) {
      return;
    }
    let active = true;
    map
      .renderedFeatures(SINGLE_PHOTO_LAYER)
      .then((features) => {
        if (active) {
          const next = photosOfFeatures(features, photos);
          setSingles((current) => (sameIds(current, next) ? current : next));
        }
      })
      .catch((e: unknown) => console.warn('Reading photos drawn on the map failed', e));
    return () => {
      active = false;
    };
  }, [map, points, photos]);

  async function handlePress(event: NativeSyntheticEvent<PressEventWithFeatures>) {
    const feature = event.nativeEvent.features[0];
    if (!feature) {
      return;
    }
    const clusterId: unknown = feature.properties?.cluster_id;
    if (typeof clusterId !== 'number') {
      // A dot of a single photo whose thumbnail isn't shown yet.
      const [photo] = photosOfFeatures([feature], photos);
      if (photo) {
        onSelect(photo);
      }
      return;
    }
    const source = sourceRef.current;
    if (!source || feature.geometry.type !== 'Point') {
      return;
    }
    try {
      const zoom = await source.getClusterExpansionZoom(clusterId);
      if (!opensGallery(zoom)) {
        map.easeTo(feature.geometry.coordinates as LngLat, zoom);
        return;
      }
      const count: unknown = feature.properties?.point_count;
      const leaves = await source.getClusterLeaves(
        clusterId,
        typeof count === 'number' ? count : photos.length,
        0,
      );
      onOpenGallery(photosOfFeatures(leaves, photos));
    } catch (e) {
      console.warn('Opening a photo cluster failed', e);
      Alert.alert('Fotky se nepodařilo otevřít', 'Zkuste mapu přiblížit ručně.');
    }
  }

  return {
    sourceRef,
    points,
    // Without placed photos there is nothing left from an earlier query to show.
    singles: points.features.length === 0 ? [] : singles,
    handlePress,
  };
}

function sameIds(a: Photo[], b: Photo[]): boolean {
  return a.length === b.length && a.every((photo, i) => photo.id === b[i].id);
}
