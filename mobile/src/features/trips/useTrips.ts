import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Alert } from 'react-native';

import { getFinishedTrips } from '@/shared/db/tripsRepository';
import type { Trip } from '@/shared/types';

import { insertSampleTrip } from './sampleTrip';

export function useTrips() {
  const db = useSQLiteContext();
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setTrips(await getFinishedTrips(db));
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

  // Development only; the button that calls this is hidden in release builds.
  const addSampleTrip = useCallback(async () => {
    try {
      await insertSampleTrip(db);
      await load();
    } catch (e) {
      console.warn('Adding sample trip failed', e);
      Alert.alert('Ukázkový výlet se nepodařilo vložit', 'Zkuste to prosím znovu.');
    }
  }, [db, load]);

  return { trips, loading, refreshing, error, refresh, addSampleTrip };
}
