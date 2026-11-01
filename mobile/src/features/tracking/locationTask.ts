import * as Location from 'expo-location';
import { openDatabaseAsync } from 'expo-sqlite';
import * as TaskManager from 'expo-task-manager';

import { DATABASE_NAME } from '@/shared/db/database';
import { colors } from '@/shared/ui/theme';

import { saveLocations } from './saveLocations';

export const LOCATION_TASK = 'stopa-location-updates';

const LOCATION_OPTIONS: Location.LocationTaskOptions = {
  accuracy: Location.Accuracy.High,
  // A fix at most every 2 s and only after moving 5 m, so standing still doesn't fill
  // the route with GPS jitter.
  timeInterval: 2000,
  distanceInterval: 5,
  // A foreground service with a persistent notification: Android keeps it running with the screen
  // off, and it may use the location even without the "all the time" permission.
  foregroundService: {
    notificationTitle: 'Stopa nahrává trasu',
    notificationBody: 'Poloha se zaznamenává i se zhasnutým displejem.',
    notificationColor: colors.primary,
  },
};

// Must run every time the JavaScript starts, which is why index.ts imports this file.
TaskManager.defineTask<{ locations: Location.LocationObject[] }>(
  LOCATION_TASK,
  async ({ data, error }) => {
    if (error) {
      console.warn('Location updates failed', error.message);
      return;
    }
    try {
      // Android may run this task without any screen, so it can't use the SQLiteProvider's
      // database and opens its own handle. While the app is open, both share one connection.
      const db = await openDatabaseAsync(DATABASE_NAME);
      try {
        // Foreign keys are a per-connection setting (see initDatabase).
        await db.execAsync('PRAGMA foreign_keys = ON');
        await saveLocations(db, data.locations);
      } finally {
        await db.closeAsync();
      }
    } catch (e) {
      // There is no screen to show this on; the next batch is saved as usual.
      console.warn('Saving locations failed', e);
    }
  },
);

export async function startLocationUpdates(): Promise<void> {
  await Location.startLocationUpdatesAsync(LOCATION_TASK, LOCATION_OPTIONS);
}

// Safe to call when the updates are not running.
export async function stopLocationUpdates(): Promise<void> {
  if (await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK)) {
    await Location.stopLocationUpdatesAsync(LOCATION_TASK);
  }
}
