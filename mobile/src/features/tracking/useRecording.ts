import * as Location from 'expo-location';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useRef, useState } from 'react';
import { Alert } from 'react-native';

import { getPointsAfter } from '@/shared/db/pointsRepository';
import { type ActiveRecording, getActiveRecording } from '@/shared/db/recordingRepository';
import { averagePace } from '@/shared/geo/pace';
import { averageSpeed } from '@/shared/geo/speed';
import type { TrackPoint } from '@/shared/types';

import { activityProfile, type RecordedActivity } from './activityProfiles';
import {
  confirmRecordingPaused,
  confirmRecordingStarted,
  confirmRecordingStopped,
} from './haptics';
import { elapsedTime, emptyTrack, extendTrack, type LiveTrack } from './liveStats';
import { newestResultGate } from './newestResult';
import { pauseRecording, resumeRecording, startRecording } from './recording';

const REFRESH_INTERVAL_MS = 1000;
// One shared empty array, so the map doesn't redraw while there is no route yet.
const NO_POINTS: TrackPoint[] = [];

export type RecordingStatus = 'idle' | 'recording' | 'paused';

type Snapshot = {
  recording: ActiveRecording | null;
  track: LiveTrack | null;
  locationOn: boolean;
  now: number;
};

function statusOf(recording: ActiveRecording | null): RecordingStatus {
  if (!recording) {
    return 'idle';
  }
  return recording.trip.status === 'recording' ? 'recording' : 'paused';
}

// State of the recording screen. The background task saves the points to the database and this hook
// reads them every second, so the screen is right even after it was closed in the meantime.
export function useRecording() {
  const db = useSQLiteContext();
  // Null until the first read from the database.
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Chosen before Start; a running recording keeps the activity it was started with.
  const [activity, setActivity] = useState<RecordedActivity>('hike');
  // The route read so far. A ref, because each refresh continues from the previous one.
  const trackRef = useRef<LiveTrack | null>(null);
  // A refresh can take longer than the interval, e.g. on a slow phone; a late one is dropped.
  const [gate] = useState(newestResultGate);

  const refresh = useCallback(async () => {
    const ticket = gate.start();
    try {
      const recording = await getActiveRecording(db);
      let track: LiveTrack | null = null;
      let locationOn = true;
      if (recording) {
        // A new recording starts from an empty route.
        const known =
          trackRef.current?.tripId === recording.trip.id
            ? trackRef.current
            : emptyTrack(recording.trip.id);
        const after = known.lastPoint?.timestamp ?? 0;
        track = extendTrack(known, await getPointsAfter(db, recording.trip.id, after));
        locationOn = await Location.hasServicesEnabledAsync();
      }
      if (!gate.show(ticket)) {
        return;
      }
      trackRef.current = track;
      setSnapshot({ recording, track, locationOn, now: Date.now() });
      setLoadError(null);
    } catch (e) {
      console.warn('Loading the recording failed', e);
      if (!gate.show(ticket)) {
        return;
      }
      setLoadError('Stav nahrávání se nepodařilo načíst.');
    }
  }, [db, gate]);

  // Refreshes only while the screen is shown; the recording itself doesn't need the screen.
  useFocusEffect(
    useCallback(() => {
      void refresh();
      const timer = setInterval(() => void refresh(), REFRESH_INTERVAL_MS);
      return () => clearInterval(timer);
    }, [refresh]),
  );

  const recording = snapshot?.recording ?? null;

  // Start and Pokračovat need the same permissions, so the screen runs both through the permission
  // flow. Errors are shown here, as useLocationPermission expects.
  async function startOrResume() {
    setBusy(true);
    try {
      if (recording?.trip.status === 'paused') {
        await resumeRecording(db, recording.trip);
      } else {
        await startRecording(db, activity);
      }
      confirmRecordingStarted();
    } catch (e) {
      console.warn('Starting the recording failed', e);
      Alert.alert('Nahrávání se nepodařilo spustit', 'Zkuste to prosím znovu.');
    } finally {
      setBusy(false);
    }
    await refresh();
  }

  async function pause() {
    if (!recording) {
      return;
    }
    setBusy(true);
    try {
      await pauseRecording(db, recording.trip.id);
      confirmRecordingPaused();
    } catch (e) {
      console.warn('Pausing the recording failed', e);
      Alert.alert('Nahrávání se nepodařilo pozastavit', 'Zkuste to prosím znovu.');
    } finally {
      setBusy(false);
    }
    await refresh();
  }

  // Stop is a pause plus the summary: until the trip is saved there, the recording can continue.
  async function stop() {
    if (!recording) {
      return;
    }
    setBusy(true);
    try {
      if (recording.trip.status === 'recording') {
        await pauseRecording(db, recording.trip.id);
      }
      confirmRecordingStopped();
      router.push('/recording-summary');
    } catch (e) {
      console.warn('Stopping the recording failed', e);
      Alert.alert('Nahrávání se nepodařilo zastavit', 'Zkuste to prosím znovu.');
    } finally {
      setBusy(false);
    }
    await refresh();
  }

  const status = statusOf(recording);
  const elapsedMs = recording && snapshot ? elapsedTime(recording, snapshot.now) : 0;
  const distanceMeters = snapshot?.track?.distanceMeters ?? 0;
  const lastPoint = snapshot?.track?.lastPoint ?? null;
  const routePoints = snapshot?.track?.points ?? NO_POINTS;

  return {
    loading: snapshot === null && loadError === null,
    loadError,
    status,
    busy,
    activity,
    setActivity,
    // The activity of the running or paused recording, for the screen to show.
    activityLabel: recording ? activityProfile(recording.trip.activityType).label : null,
    stats: {
      measure: recording ? activityProfile(recording.trip.activityType).measure : 'pace',
      elapsedMs,
      distanceMeters,
      paceSecondsPerKm: averagePace(distanceMeters, elapsedMs),
      averageSpeedMps: averageSpeed(distanceMeters, elapsedMs),
      maxSpeedMps: snapshot?.track?.maxSpeedMps ?? null,
      altitude: lastPoint?.altitude ?? null,
    },
    routePoints,
    tripId: recording?.trip.id ?? null,
    // No fix has arrived since Start or the last Pokračovat.
    waitingForGps:
      recording !== null &&
      recording.resumedAt !== null &&
      (lastPoint === null || lastPoint.timestamp < recording.resumedAt),
    locationOff: status === 'recording' && snapshot?.locationOn === false,
    startOrResume,
    pause,
    stop,
  };
}
