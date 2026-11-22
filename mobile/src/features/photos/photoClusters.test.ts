import type { Feature } from 'geojson';

import { makePhoto } from '../../../test-utils/fixtures';
import { CLUSTER_MAX_ZOOM, opensGallery, photoPoints, photosOfFeatures } from './photoClusters';

function feature(properties: Record<string, unknown>): Feature {
  return { type: 'Feature', properties, geometry: { type: 'Point', coordinates: [14, 50] } };
}

describe('photoPoints', () => {
  test('makes a point for each placed photo, longitude first', () => {
    const points = photoPoints([
      makePhoto({ id: 'a', latitude: 50, longitude: 14 }),
      makePhoto({ id: 'b', latitude: 50.1, longitude: 14.2 }),
    ]);

    expect(points.features).toEqual([
      {
        type: 'Feature',
        properties: { photoId: 'a' },
        geometry: { type: 'Point', coordinates: [14, 50] },
      },
      {
        type: 'Feature',
        properties: { photoId: 'b' },
        geometry: { type: 'Point', coordinates: [14.2, 50.1] },
      },
    ]);
  });

  test('leaves out photos without a place on the route', () => {
    const points = photoPoints([
      makePhoto({ id: 'a', latitude: null, longitude: null }),
      makePhoto({ id: 'b', latitude: 50, longitude: 14 }),
    ]);

    expect(points.features.map((point) => point.properties.photoId)).toEqual(['b']);
  });
});

describe('opensGallery', () => {
  test('zooms in while zooming can still split the cluster', () => {
    expect(opensGallery(15)).toBe(false);
    expect(opensGallery(CLUSTER_MAX_ZOOM)).toBe(false);
  });

  test('opens the gallery when only the end of grouping would split it', () => {
    expect(opensGallery(CLUSTER_MAX_ZOOM + 1)).toBe(true);
  });
});

describe('photosOfFeatures', () => {
  const photos = [
    makePhoto({ id: 'late', takenAt: 300 }),
    makePhoto({ id: 'early', takenAt: 100 }),
    makePhoto({ id: 'other', takenAt: 200 }),
  ];

  test('returns the photos of the features, oldest first', () => {
    const result = photosOfFeatures(
      [feature({ photoId: 'late' }), feature({ photoId: 'early' })],
      photos,
    );

    expect(result.map((photo) => photo.id)).toEqual(['early', 'late']);
  });

  test('skips photos deleted in the meantime and features without a photo', () => {
    const result = photosOfFeatures(
      [feature({ photoId: 'gone' }), feature({ cluster_id: 7 }), feature({ photoId: 'other' })],
      photos,
    );

    expect(result.map((photo) => photo.id)).toEqual(['other']);
  });

  test('lists a photo once even if two features point to it', () => {
    const result = photosOfFeatures(
      [feature({ photoId: 'other' }), feature({ photoId: 'other' })],
      photos,
    );

    expect(result).toHaveLength(1);
  });
});
