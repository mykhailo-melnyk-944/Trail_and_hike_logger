import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Alert } from 'react-native';

import { getPhotosByTrip, updatePhotoCaption } from '@/shared/db/photosRepository';
import type { Photo } from '@/shared/types';

import { normalizeCaption } from './addPhoto';
import { deletePhoto } from './deletePhoto';

// Photos of a trip for the map, and the one opened in the preview.
export function useTripPhotos(tripId: string | null) {
  const db = useSQLiteContext();
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [selected, setSelected] = useState<Photo | null>(null);
  // Photos of a cluster that zooming can't split, shown as a gallery.
  const [gallery, setGallery] = useState<Photo[] | null>(null);
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async () => {
    if (!tripId) {
      setPhotos([]);
      return;
    }
    try {
      setPhotos(await getPhotosByTrip(db, tripId));
    } catch (e) {
      console.warn('Loading photos failed', e);
      Alert.alert('Fotky se nepodařilo načíst', 'Zkuste obrazovku otevřít znovu.');
    }
  }, [db, tripId]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  async function saveCaption(caption: string) {
    if (!selected) {
      return;
    }
    setBusy(true);
    try {
      const normalized = normalizeCaption(caption);
      await updatePhotoCaption(db, selected.id, normalized);
      setSelected({ ...selected, caption: normalized });
      await reload();
    } catch (e) {
      console.warn('Saving the caption failed', e);
      Alert.alert('Poznámku se nepodařilo uložit', 'Zkuste to prosím znovu.');
    } finally {
      setBusy(false);
    }
  }

  async function removeSelected() {
    if (!selected) {
      return;
    }
    setBusy(true);
    try {
      const { fileRemoved } = await deletePhoto(db, selected);
      setSelected(null);
      await reload();
      if (!fileRemoved) {
        Alert.alert('Fotka je smazaná', 'Soubor fotky se ale nepodařilo odstranit z telefonu.');
      }
    } catch (e) {
      console.warn('Deleting the photo failed', e);
      Alert.alert('Fotku se nepodařilo smazat', 'Zkuste to prosím znovu.');
    } finally {
      setBusy(false);
    }
  }

  function confirmDelete() {
    Alert.alert('Smazat fotku?', 'Fotka se odstraní z výletu i z úložiště aplikace.', [
      { text: 'Zrušit', style: 'cancel' },
      { text: 'Smazat', style: 'destructive', onPress: () => void removeSelected() },
    ]);
  }

  // The gallery closes first, so only one window is open at a time.
  function select(photo: Photo) {
    setGallery(null);
    setSelected(photo);
  }

  return {
    photos,
    reload,
    selected,
    gallery,
    busy,
    select,
    close: () => setSelected(null),
    openGallery: setGallery,
    closeGallery: () => setGallery(null),
    saveCaption,
    confirmDelete,
  };
}
