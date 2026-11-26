import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect } from 'react';
import { Alert } from 'react-native';

import { restoreCameraPhoto } from '@/features/photos/cameraPhotoRecovery';
import type { Db } from '@/shared/db/database';
import { getActiveRecording } from '@/shared/db/recordingRepository';

import { resumeRecording } from './recording';
import { claimStartupCheck, interruptLeftoverRecording } from './recovery';

// When the app starts after Android closed it, saves what was left: a photo taken while the camera
// was open, and an unfinished recording, which the user can continue or save.
export function useInterruptedRecording() {
  const db = useSQLiteContext();

  useEffect(() => {
    if (!claimStartupCheck()) {
      return;
    }
    void (async () => {
      // Before the recording check: both are told in one alert, because a second alert on
      // Android closes the first.
      const photoNote = await restorePhotoNote(db);
      try {
        if (await interruptLeftoverRecording(db)) {
          Alert.alert(
            'Nedokončený záznam',
            'Nahrávání výletu nebylo dokončeno, aplikace se mezitím zavřela. ' +
              'Trasa zaznamenaná do té chvíle je uložená.' +
              (photoNote ? `\n\n${photoNote}` : ''),
            [
              { text: 'Uložit', onPress: () => router.push('/recording-summary') },
              { text: 'Pokračovat', onPress: () => void continueRecording(db) },
            ],
            // Android closes an alert on a tap outside it; the user has to pick one of the two.
            { cancelable: false },
          );
          return;
        }
      } catch (e) {
        console.warn('Checking for an interrupted recording failed', e);
      }
      if (photoNote) {
        Alert.alert('Fotka z fotoaparátu', photoNote);
      }
    })();
  }, [db]);
}

// What happened to a photo taken while Android closed the app, or null when there was none.
async function restorePhotoNote(db: Db): Promise<string | null> {
  try {
    const tripName = await restoreCameraPhoto(db);
    return tripName === null
      ? null
      : `Android mezitím aplikaci zavřel. Fotka z fotoaparátu je uložená k výletu „${tripName}“ bez popisku, popisek doplníte po klepnutí na fotku.`;
  } catch (e) {
    console.warn('Restoring the camera photo failed', e);
    return 'Fotku pořízenou před zavřením aplikace se nepodařilo uložit. Vyfoťte ji prosím znovu.';
  }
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
