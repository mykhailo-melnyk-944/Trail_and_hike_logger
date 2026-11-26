import type { ActivityType } from '@/shared/types';

// The activities offered before Start. The other types in ActivityType come from older trips.
export const RECORDED_ACTIVITIES = ['hike', 'bike', 'car'] as const;
export type RecordedActivity = (typeof RECORDED_ACTIVITIES)[number];

export type ActivityProfile = {
  label: string;
  // Min/km suits moving on foot; on a bike and in a car people think in km/h.
  measure: 'pace' | 'speed';
  // The GPS gives a fix at most this often...
  timeIntervalMs: number;
  // ...and only after moving at least this far, so standing still doesn't fill the route with jitter.
  distanceIntervalMeters: number;
  // A faster move between two fixes is a GPS jump, not real movement (see filterPoints).
  maxSpeedMps: number;
};

const KMH = 1000 / 3600;

export const ACTIVITY_PROFILES: Record<RecordedActivity, ActivityProfile> = {
  // Running downhill stays under 30 km/h; a GPS jump of 30 m in 2 s is already faster.
  hike: {
    label: 'Pěšky',
    measure: 'pace',
    timeIntervalMs: 2000,
    distanceIntervalMeters: 5,
    maxSpeedMps: 30 * KMH,
  },
  // Fast enough for a long descent on a road bike.
  bike: {
    label: 'Kolo',
    measure: 'speed',
    timeIntervalMs: 2000,
    distanceIntervalMeters: 10,
    maxSpeedMps: 80 * KMH,
  },
  // A fix each second, so curves stay round at speed, but only every 20 m.
  car: {
    label: 'Auto',
    measure: 'speed',
    timeIntervalMs: 1000,
    distanceIntervalMeters: 20,
    maxSpeedMps: 180 * KMH,
  },
};

// Types without their own profile (walk, run, other) come from older trips and count as on foot.
export function activityGroup(type: ActivityType): RecordedActivity {
  return type === 'bike' || type === 'car' ? type : 'hike';
}

export function activityProfile(type: ActivityType): ActivityProfile {
  return ACTIVITY_PROFILES[activityGroup(type)];
}
