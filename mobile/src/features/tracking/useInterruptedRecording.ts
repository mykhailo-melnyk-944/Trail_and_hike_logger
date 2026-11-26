import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect } from 'react';
import { Alert } from 'react-native';

import type { Db } from '@/shared/db/database';
import { getActiveRecording } from '@/shared/db/recordingRepository';

import { resumeRecording } from './recording';
import { claimStartupCheck, interruptLeftoverRecording } from './recovery';

// When the app starts with an unfinished recording from before, offers to continue or save it.
export function useInterruptedRecording() {
  const db = useSQLiteContext();

  useEffect(() => {
    if (!claimStartupCheck()) {
      return;
    }
    void (async () => {
      try {
        if (await interruptLeftoverRecording(db)) {
          Alert.alert(
            'Nedokončený záznam',
            'Nahrávání výletu nebylo dokončeno, aplikace se mezitím zavřela. ' +
              'Trasa zaznamenaná do té chvíle je uložená.',
            [
              { text: 'Uložit', onPress: () => router.push('/recording-summary') },
              { text: 'Pokračovat', onPress: () => void continueRecording(db) },
            ],
            // Android closes an alert on a tap outside it; the user has to pick one of the two.
            { cancelable: false },
          );
        }
      } catch (e) {
        console.warn('Checking for an interrupted recording failed', e);
      }
    })();
  }, [db]);
}

async function continueRecording(db: Db) {
  try {
    const recording = await getActiveRecording(db);
    if (recording) {
      await resumeRecording(db, recording.trip);
    }
  } catch (e) {
    // E.g. the location permission was taken away meanwhile; the recording screen asks for it.
    console.warn('Continuing the interrupted recording failed', e);
    Alert.alert(
      'Nahrávání se nepodařilo obnovit',
      'Zkuste to na kartě Nahrávání tlačítkem Pokračovat.',
    );
  }
  router.navigate('/record');
}
