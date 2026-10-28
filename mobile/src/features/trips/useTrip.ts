import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import { countPointsByTrip } from '@/shared/db/pointsRepository';
import { getTripById } from '@/shared/db/tripsRepository';
import type { Trip } from '@/shared/types';

// One trip for the detail screen. trip stays null both while loading and when it doesn't exist;
// `loading` tells the two apart.
export function useTrip(id: string) {
  const db = useSQLiteContext();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [pointCount, setPointCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const [loadedTrip, loadedPointCount] = await Promise.all([
        getTripById(db, id),
        countPointsByTrip(db, id),
      ]);
      setTrip(loadedTrip);
      setPointCount(loadedPointCount);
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

  return { trip, pointCount, loading, error, reload };
}
