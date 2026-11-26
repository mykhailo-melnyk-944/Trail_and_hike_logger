import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useState } from 'react';

import { getPointsByTrip } from '@/shared/db/pointsRepository';
import { getTripById } from '@/shared/db/tripsRepository';
import type { TrackPoint, Trip } from '@/shared/types';

import { tripStats } from './tripStats';

// One trip with its route for the detail screen. trip stays null both while loading and when it
// doesn't exist; `loading` tells the two apart.
export function useTrip(id: string) {
  const db = useSQLiteContext();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [points, setPoints] = useState<TrackPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const [loadedTrip, loadedPoints] = await Promise.all([
        getTripById(db, id),
        getPointsByTrip(db, id),
      ]);
      setTrip(loadedTrip);
      setPoints(loadedPoints);
      setError(null);
    } catch (e) {
      console.warn('Loading trip failed', e);
      setError('Výlet se nepodařilo načíst. Zkuste to znovu.');
    } finally {
      setLoading(false);
    }
  }, [db, id]);

  // Like the trip list, reload when the screen is shown again after visiting another one.
  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const stats = useMemo(() => (trip ? tripStats(trip, points) : null), [trip, points]);

  return { trip, points, pointCount: points.length, stats, loading, error, reload };
}
