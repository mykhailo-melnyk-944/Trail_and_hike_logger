import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import { getAllTrips } from '@/shared/db/tripsRepository';
import type { Trip } from '@/shared/types';

export function useTrips() {
  const db = useSQLiteContext();
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setTrips(await getAllTrips(db));
      setError(null);
    } catch (e) {
      console.warn('Loading trips failed', e);
      setError('Výlety se nepodařilo načíst. Zkuste to znovu.');
    } finally {
      setLoading(false);
    }
  }, [db]);

  // Reload whenever the tab is shown again, so renamed or deleted trips are up to date.
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  return { trips, loading, refreshing, error, refresh };
}
