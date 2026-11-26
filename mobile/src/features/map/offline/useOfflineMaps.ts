import type { LngLatBounds } from '@maplibre/maplibre-react-native';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert } from 'react-native';

import { formatBytes, formatDate } from '@/shared/ui/format';

import { canDownloadOffline } from './mapHttpClient';
import { type AreaCheck, checkArea, MAX_BYTES, MAX_TILES } from './offlineArea';
import {
  deleteArea,
  type DownloadListeners,
  downloadArea,
  listAreas,
  type OfflineArea,
  resumeArea,
  stopListening,
} from './offlinePacks';

// Why the visible part of the map can't be downloaded, in words for the user.
export function areaProblemText(check: AreaCheck): string | null {
  switch (check.problem) {
    case 'tooManyTiles':
      return `Výřez je příliš velký (${check.tiles} dlaždic, najednou jde stáhnout ${MAX_TILES}). Přibližte mapu.`;
    case 'tooLarge':
      return `Odhad ${formatBytes(check.estimatedBytes)} je nad limitem ${formatBytes(MAX_BYTES)}. Přibližte mapu.`;
    default:
      return null;
  }
}

export const DOWNLOADS_OFF_TEXT =
  'Stahování oblastí teď nejde: aplikaci se nepodařilo připravit připojení k mapovému serveru. Mapy a už stažené oblasti fungují dál.';

// The offline maps screen: the part of the map to download, the download running now, and the
// areas downloaded before.
export function useOfflineMaps() {
  // Set once when the app starts, so it is read once.
  const [downloadsAllowed] = useState(canDownloadOffline);
  const [areas, setAreas] = useState<OfflineArea[]>([]);
  const [loading, setLoading] = useState(true);
  const [bounds, setBounds] = useState<LngLatBounds | null>(null);
  const [name, setName] = useState(() => `Oblast ${formatDate(Date.now())}`);
  const [starting, setStarting] = useState(false);
  // The area this screen follows while it downloads.
  const [activeId, setActiveId] = useState<string | null>(null);
  const activeIdRef = useRef<string | null>(null);

  const check = useMemo(() => (bounds ? checkArea(bounds) : null), [bounds]);

  const reload = useCallback(async () => {
    try {
      setAreas(await listAreas());
    } catch (e) {
      console.warn('Loading offline areas failed', e);
      Alert.alert('Stažené oblasti se nepodařilo načíst', 'Zkuste obrazovku otevřít znovu.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  // MapLibre goes on downloading without the screen; only the progress updates stop.
  useEffect(
    () => () => {
      if (activeIdRef.current) {
        stopListening(activeIdRef.current);
      }
    },
    [],
  );

  function follow(id: string | null) {
    activeIdRef.current = id;
    setActiveId(id);
  }

  const listeners: DownloadListeners = {
    onProgress: (area) => {
      follow(area.state === 'downloading' ? area.id : null);
      setAreas((current) =>
        current.some((a) => a.id === area.id)
          ? current.map((a) => (a.id === area.id ? area : a))
          : [area, ...current],
      );
    },
    onError: (message) => {
      follow(null);
      Alert.alert('Stahování se nepodařilo', message);
      void reload();
    },
  };

  async function download() {
    const trimmed = name.trim();
    if (!downloadsAllowed || !bounds || !check || check.problem !== null) {
      return;
    }
    if (trimmed === '') {
      Alert.alert('Chybí název oblasti', 'Pojmenujte oblast, ať ji v seznamu poznáte.');
      return;
    }
    setStarting(true);
    try {
      await downloadArea(trimmed, bounds, listeners);
      await reload();
    } catch (e) {
      console.warn('Starting the offline download failed', e);
      Alert.alert(
        'Stahování se nepodařilo spustit',
        'Zkontrolujte připojení k internetu a zkuste to znovu.',
      );
    } finally {
      setStarting(false);
    }
  }

  async function resume(area: OfflineArea) {
    if (!downloadsAllowed) {
      return;
    }
    try {
      follow(area.id);
      await resumeArea(area.id, listeners);
    } catch (e) {
      follow(null);
      console.warn('Resuming the offline download failed', e);
      Alert.alert('Stahování se nepodařilo obnovit', 'Zkuste to prosím znovu.');
    }
  }

  async function remove(area: OfflineArea) {
    try {
      if (activeIdRef.current === area.id) {
        follow(null);
      }
      await deleteArea(area.id);
      await reload();
    } catch (e) {
      console.warn('Deleting the offline area failed', e);
      Alert.alert('Oblast se nepodařilo smazat', 'Zkuste to prosím znovu.');
    }
  }

  function confirmDelete(area: OfflineArea) {
    Alert.alert('Smazat oblast?', `„${area.name}“ už nebude bez internetu k dispozici.`, [
      { text: 'Zrušit', style: 'cancel' },
      { text: 'Smazat', style: 'destructive', onPress: () => void remove(area) },
    ]);
  }

  // One download at a time, so OpenFreeMap gets at most 4 requests at once from this phone.
  const busy = starting || activeId !== null || areas.some((area) => area.state === 'downloading');

  return {
    areas,
    loading,
    check,
    downloadsAllowed,
    problemText: check ? areaProblemText(check) : null,
    setBounds,
    name,
    setName,
    busy,
    canStart: downloadsAllowed && !busy,
    activeArea: areas.find((area) => area.id === activeId) ?? null,
    download,
    resume,
    confirmDelete,
  };
}
