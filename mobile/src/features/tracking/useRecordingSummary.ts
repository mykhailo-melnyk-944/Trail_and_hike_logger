import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Alert } from 'react-native';

import { deleteTrip } from '@/features/trips/deleteTrip';
import { validateTripForm } from '@/features/trips/validateTripForm';
import { getPointsByTrip } from '@/shared/db/pointsRepository';
import { finishTripRecording, getActiveRecording } from '@/shared/db/recordingRepository';
import type { Trip } from '@/shared/types';

import { activityProfile } from './activityProfiles';
import { type RouteSummary, summarizeRoute } from './routeSummary';

type Recorded = {
  trip: Trip;
  summary: RouteSummary;
};

// The stopped recording shown after Stop, and the name the user gives it before saving.
export function useRecordingSummary() {
  const db = useSQLiteContext();
  const [recorded, setRecorded] = useState<Recorded | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const recording = await getActiveRecording(db);
      // Stop pauses the recording, and only a paused one can be finished (see finishTripRecording).
      if (recording?.trip.status === 'paused') {
        const points = await getPointsByTrip(db, recording.trip.id);
        setRecorded({
          trip: recording.trip,
          summary: summarizeRoute(points, recording.trip.durationMs),
        });
        // The suggested name, unless the user has already typed one.
        setName((current) => current || recording.trip.name);
      } else {
        setRecorded(null);
      }
      setLoadError(null);
    } catch (e) {
      console.warn('Loading the recorded trip failed', e);
      setLoadError('Záznam se nepodařilo načíst. Zkuste to znovu.');
    } finally {
      setLoading(false);
    }
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  async function save() {
    if (!recorded) {
      return;
    }
    // The same name rules as when renaming a saved trip.
    const result = validateTripForm({ name, note: '' });
    if (!result.ok) {
      setNameError(result.errors.name ?? null);
      return;
    }

    setNameError(null);
    setBusy(true);
    try {
      await finishTripRecording(db, recorded.trip.id, {
        name: result.details.name,
        distanceMeters: recorded.summary.distanceMeters,
      });
      router.replace(`/trip/${recorded.trip.id}`);
    } catch (e) {
      console.warn('Saving the recorded trip failed', e);
      setBusy(false);
      Alert.alert('Výlet se nepodařilo uložit', 'Zkuste to prosím znovu.');
    }
  }

  async function discard(tripId: string) {
    setBusy(true);
    try {
      await deleteTrip(db, tripId);
      router.back();
    } catch (e) {
      console.warn('Discarding the recording failed', e);
      setBusy(false);
      Alert.alert('Záznam se nepodařilo zahodit', 'Zkuste to prosím znovu.');
    }
  }

  function confirmDiscard() {
    if (!recorded) {
      return;
    }
    const tripId = recorded.trip.id;
    Alert.alert('Zahodit záznam?', 'Trasa se smaže a nepůjde ji obnovit.', [
      { text: 'Zrušit', style: 'cancel' },
      { text: 'Zahodit', style: 'destructive', onPress: () => void discard(tripId) },
    ]);
  }

  return {
    loading,
    loadError,
    recorded,
    measure: recorded ? activityProfile(recorded.trip.activityType).measure : 'pace',
    name,
    setName,
    nameError,
    busy,
    save,
    confirmDiscard,
  };
}
