import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import type { TrackPoint, Trip } from '@/shared/types';

import { gpxFileName, toGpx } from './gpx';

// Saves the GPX into the cache and opens the share sheet (mail, Drive, Mapy.cz…).
export async function exportGpx(trip: Trip, points: TrackPoint[]): Promise<void> {
  const file = new File(Paths.cache, gpxFileName(trip));
  file.create({ overwrite: true });
  await file.write(toGpx(trip, points));

  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/gpx+xml',
    UTI: 'com.topografix.gpx',
    dialogTitle: 'Exportovat GPX',
  });
}
