import * as ImagePicker from 'expo-image-picker';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert, Linking } from 'react-native';

import type { TrackPoint } from '@/shared/types';

import { addPhoto, type PickedPhoto } from './addPhoto';
import { forgetCameraTrip, rememberCameraTrip } from './cameraPhotoRecovery';

function toPicked(
  result: ImagePicker.ImagePickerResult,
  source: PickedPhoto['source'],
): PickedPhoto | null {
  const asset = result.canceled ? undefined : result.assets[0];
  return asset ? { uri: asset.uri, exif: asset.exif ?? null, source } : null;
}

// Adding a photo to a trip: choose camera or gallery, then write a caption and save.
// `pending` is the picked photo waiting for its caption.
export function useAddPhoto(tripId: string | null, points: TrackPoint[], onAdded?: () => void) {
  const db = useSQLiteContext();
  const [pending, setPending] = useState<PickedPhoto | null>(null);
  const [saving, setSaving] = useState(false);

  async function takePhoto() {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          'Přístup k fotoaparátu není povolený',
          'Povolte ho v nastavení telefonu, nebo vyberte fotku z galerie.',
          [
            { text: 'Zavřít', style: 'cancel' },
            { text: 'Otevřít nastavení', onPress: () => void Linking.openSettings() },
          ],
        );
        return;
      }
      if (tripId) {
        rememberCameraTrip(tripId);
      }
      try {
        const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], exif: true });
        setPending(toPicked(result, 'camera'));
      } finally {
        // The app wasn't closed, so the photo came back here.
        forgetCameraTrip();
      }
    } catch (e) {
      console.warn('Taking a photo failed', e);
      Alert.alert('Fotoaparát se nepodařilo otevřít', 'Zkuste to prosím znovu.');
    }
  }

  async function pickFromGallery() {
    try {
      // Android's photo picker needs no permission.
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        exif: true,
      });
      setPending(toPicked(result, 'gallery'));
    } catch (e) {
      console.warn('Picking a photo failed', e);
      Alert.alert('Galerii se nepodařilo otevřít', 'Zkuste to prosím znovu.');
    }
  }

  function choose() {
    Alert.alert('Přidat fotku', undefined, [
      { text: 'Vyfotit', onPress: () => void takePhoto() },
      { text: 'Z galerie', onPress: () => void pickFromGallery() },
      { text: 'Zrušit', style: 'cancel' },
    ]);
  }

  async function save(caption: string) {
    if (!pending || !tripId) {
      return;
    }
    setSaving(true);
    try {
      await addPhoto(db, { tripId, picked: pending, caption, points, now: Date.now() });
      setPending(null);
      onAdded?.();
    } catch (e) {
      console.warn('Saving the photo failed', e);
      Alert.alert('Fotku se nepodařilo uložit', 'Zkuste to prosím znovu.');
    } finally {
      setSaving(false);
    }
  }

  return {
    pending,
    saving,
    choose,
    takePhoto,
    pickFromGallery,
    save,
    cancel: () => setPending(null),
  };
}
