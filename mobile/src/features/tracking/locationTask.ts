import * as Location from 'expo-location';
import { openDatabaseAsync } from 'expo-sqlite';
import * as TaskManager from 'expo-task-manager';

import { DATABASE_NAME } from '@/shared/db/database';
import type { ActivityType } from '@/shared/types';
import { colors } from '@/shared/ui/theme';

import { activityProfile } from './activityProfiles';
import { saveLocations } from './saveLocations';

export const LOCATION_TASK = 'stopa-location-updates';

export function locationOptions(activity: ActivityType): Location.LocationTaskOptions {
  const profile = activityProfile(activity);
  return {
    accuracy: Location.Accuracy.High,
    timeInterval: profile.timeIntervalMs,
    distanceInterval: profile.distanceIntervalMeters,
    // A foreground service with a persistent notification: Android keeps it running with the screen
    // off, and it may use the location even without the "all the time" permission.
    // The notification says which activity is being recorded and where to end it, so a recording
    // started by mistake (e.g. Auto instead of Kolo) is noticed from the notification shade.
    foregroundService: {
      notificationTitle: `Stopa nahrává trasu · ${profile.label}`,
      notificationBody:
        'Poloha se zaznamenává i se zhasnutým displejem. Pauza a Stop jsou v aplikaci na kartě Nahrávání.',
      notificationColor: colors.primary,
    },
    // iOS: keeps recording with the screen off and shows the blue location bar.
    activityType:
      activity === 'car'
        ? Location.ActivityType.AutomotiveNavigation
        : Location.ActivityType.Fitness,
    pausesUpdatesAutomatically: false,
    showsBackgroundLocationIndicator: true,
  };
}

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

export async function startLocationUpdates(activity: ActivityType): Promise<void> {
  await Location.startLocationUpdatesAsync(LOCATION_TASK, locationOptions(activity));
}

// Safe to call when the updates are not running.
export async function stopLocationUpdates(): Promise<void> {
  if (await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK)) {
    await Location.stopLocationUpdatesAsync(LOCATION_TASK);
  }
}
