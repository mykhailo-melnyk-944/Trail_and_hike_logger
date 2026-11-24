import type { ActivityType, Trip } from '@/shared/types';

export type Totals = {
  count: number;
  distanceMeters: number;
  durationMs: number;
  longestMeters: number;
};

export type Bar = {
  label: string;
  value: number;
};

export function getTotals(trips: Trip[]): Totals {
  let distanceMeters = 0;
  let durationMs = 0;
  let longestMeters = 0;
  for (const trip of trips) {
    distanceMeters += trip.distanceMeters;
    durationMs += trip.durationMs;
    longestMeters = Math.max(longestMeters, trip.distanceMeters);
  }
  return { count: trips.length, distanceMeters, durationMs, longestMeters };
}

// Distance per activity, the biggest first.
export function distanceByActivity(trips: Trip[], labels: Record<ActivityType, string>): Bar[] {
  const sums = new Map<ActivityType, number>();
  for (const trip of trips) {
    sums.set(trip.activityType, (sums.get(trip.activityType) ?? 0) + trip.distanceMeters);
  }
  return [...sums]
    .map(([activity, value]) => ({ label: labels[activity], value }))
    .sort((a, b) => b.value - a.value);
}

// Monday 00:00 of the week the timestamp is in.
export function startOfWeek(timestamp: number): Date {
  const date = new Date(timestamp);
  const daysSinceMonday = (date.getDay() + 6) % 7;
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - daysSinceMonday);
  return date;
}

// Distance in each of the last few weeks, the oldest first. Labeled by the week's Monday.
export function distanceByWeek(trips: Trip[], now: number, weeks: number): Bar[] {
  const bars: Bar[] = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const start = startOfWeek(now);
    start.setDate(start.getDate() - i * 7);
    const end = new Date(start);
    end.setDate(end.getDate() + 7);

    let value = 0;
    for (const trip of trips) {
      if (trip.startedAt >= start.getTime() && trip.startedAt < end.getTime()) {
        value += trip.distanceMeters;
      }
    }
    bars.push({ label: `${start.getDate()}. ${start.getMonth() + 1}.`, value });
  }
  return bars;
}
