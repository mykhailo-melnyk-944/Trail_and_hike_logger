import type { Feature, FeatureCollection, Point } from 'geojson';

import type { Photo } from '@/shared/types';

// Photos are grouped up to this zoom. At zoom 20 a cluster covers only a few meters, so photos
// still grouped there were taken at practically the same place.
export const CLUSTER_MAX_ZOOM = 20;

type PhotoProperties = { photoId: string };

// The photos that have a place on the route, as points for the clustered map source.
export function photoPoints(photos: Photo[]): FeatureCollection<Point, PhotoProperties> {
  const features: Feature<Point, PhotoProperties>[] = [];
  for (const photo of photos) {
    if (photo.latitude !== null && photo.longitude !== null) {
      features.push({
        type: 'Feature',
        properties: { photoId: photo.id },
        geometry: { type: 'Point', coordinates: [photo.longitude, photo.latitude] },
      });
    }
  }
  return { type: 'FeatureCollection', features };
}

// A cluster that only falls apart once grouping stops can't be split by zooming in.
export function opensGallery(expansionZoom: number): boolean {
  return expansionZoom > CLUSTER_MAX_ZOOM;
}

// The photos behind map features (single points or the leaves of a cluster), oldest first.
// Features of photos that were deleted in the meantime are skipped.
export function photosOfFeatures(features: Feature[], photos: Photo[]): Photo[] {
  const ids = new Set<string>();
  for (const feature of features) {
    const id: unknown = feature.properties?.photoId;
    if (typeof id === 'string') {
      ids.add(id);
    }
  }
  return photos.filter((photo) => ids.has(photo.id)).sort((a, b) => a.takenAt - b.takenAt);
}
