import { activityGroup, type RecordedActivity } from '@/features/tracking/activityProfiles';
import type { Trip } from '@/shared/types';

export type ActivityFilter = RecordedActivity | 'all';

// Trips of one activity, in the order they came. Older types (walk, run, other) are shown under
// Pěšky, the same group they are recorded like.
export function filterTrips(trips: Trip[], filter: ActivityFilter): Trip[] {
  if (filter === 'all') {
    return trips;
  }
  return trips.filter((trip) => activityGroup(trip.activityType) === filter);
}
