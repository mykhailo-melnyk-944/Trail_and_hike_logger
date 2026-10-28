import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert } from 'react-native';

import type { Trip } from '@/shared/types';

import { deleteTrip } from './deleteTrip';

export function useDeleteTrip(trip: Trip) {
  const db = useSQLiteContext();
  const [deleting, setDeleting] = useState(false);

  async function runDelete() {
    setDeleting(true);
    try {
      const { failedFiles } = await deleteTrip(db, trip.id);
      router.back();
      if (failedFiles > 0) {
        Alert.alert(
          'Výlet byl smazán',
          `Některé fotky (${failedFiles}) se nepodařilo odstranit z úložiště telefonu.`,
        );
      }
    } catch (e) {
      console.warn('Deleting trip failed', e);
      setDeleting(false);
      Alert.alert('Výlet se nepodařilo smazat', 'Zkuste to prosím znovu.');
    }
  }

  function confirmDelete() {
    Alert.alert(
      'Smazat výlet?',
      `Výlet „${trip.name}“ se smaže i s trasou a fotkami. Tuto akci nelze vrátit.`,
      [
        { text: 'Zrušit', style: 'cancel' },
        { text: 'Smazat', style: 'destructive', onPress: () => void runDelete() },
      ],
    );
  }

  return { confirmDelete, deleting };
}
