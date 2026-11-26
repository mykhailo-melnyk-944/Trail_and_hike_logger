import * as Location from 'expo-location';

import { initDatabase } from '@/shared/db/database';
import { getActiveRecording } from '@/shared/db/recordingRepository';

import { mockLocationAllowed } from '../../../test-utils/location';
import { createTestDb, type TestDb } from '../../../test-utils/testDb';
import { LOCATION_TASK } from './locationTask';
import { pauseRecording, resumeRecording, startRecording } from './recording';

const NOW = new Date(2026, 10, 1, 10, 0).getTime();
const MINUTE = 60_000;

let db: TestDb;

beforeEach(async () => {
  jest.clearAllMocks();
  mockLocationAllowed();
  db = createTestDb();
  await initDatabase(db);
});

afterEach(() => {
  db.close();
});

async function activeTripId(): Promise<string> {
  const recording = await getActiveRecording(db);
  if (!recording) throw new Error('No active recording');
  return recording.trip.id;
}

test('starting creates a running trip and starts location updates with a notification', async () => {
  await startRecording(db, 'hike', NOW);

  expect((await getActiveRecording(db))?.trip).toMatchObject({
    name: 'Výlet 1. 11. 2026',
    activityType: 'hike',
    status: 'recording',
    startedAt: NOW,
  });
  expect(Location.startLocationUpdatesAsync).toHaveBeenCalledWith(
    LOCATION_TASK,
    expect.objectContaining({
      foregroundService: expect.objectContaining({
        notificationTitle: 'Stopa nahrává trasu · Pěšky',
        notificationBody: expect.stringContaining('Pauza a Stop jsou v aplikaci'),
      }),
    }),
  );
});

test('starting saves the chosen activity and uses its GPS settings', async () => {
  await startRecording(db, 'bike', NOW);

  expect((await getActiveRecording(db))?.trip.activityType).toBe('bike');
  expect(Location.startLocationUpdatesAsync).toHaveBeenCalledWith(
    LOCATION_TASK,
    expect.objectContaining({ timeInterval: 2000, distanceInterval: 10 }),
  );
});

test('continuing uses the GPS settings of the activity the trip was started with', async () => {
  await startRecording(db, 'car', NOW);
  const id = await activeTripId();
  await pauseRecording(db, id, NOW + MINUTE);

  await resumeRecording(db, { id, activityType: 'car' }, NOW + 5 * MINUTE);

  expect(Location.startLocationUpdatesAsync).toHaveBeenLastCalledWith(
    LOCATION_TASK,
    expect.objectContaining({ timeInterval: 1000, distanceInterval: 20 }),
  );
});

test('a recording that gets no location updates is removed again', async () => {
  jest.mocked(Location.startLocationUpdatesAsync).mockRejectedValue(new Error('not allowed'));

  await expect(startRecording(db, 'hike', NOW)).rejects.toThrow('not allowed');

  expect(await getActiveRecording(db)).toBeNull();
});

test('pausing stops the location updates and the clock', async () => {
  await startRecording(db, 'hike', NOW);
  jest.mocked(Location.hasStartedLocationUpdatesAsync).mockResolvedValue(true);

  await pauseRecording(db, await activeTripId(), NOW + MINUTE);

  expect(Location.stopLocationUpdatesAsync).toHaveBeenCalledWith(LOCATION_TASK);
  expect((await getActiveRecording(db))?.trip).toMatchObject({
    status: 'paused',
    durationMs: MINUTE,
  });
});

test('continuing starts the location updates again', async () => {
  await startRecording(db, 'hike', NOW);
  const id = await activeTripId();
  await pauseRecording(db, id, NOW + MINUTE);

  await resumeRecording(db, { id, activityType: 'hike' }, NOW + 5 * MINUTE);

  expect(Location.startLocationUpdatesAsync).toHaveBeenCalledTimes(2);
  expect(await getActiveRecording(db)).toMatchObject({
    trip: { status: 'recording' },
    resumedAt: NOW + 5 * MINUTE,
  });
});

test('when continuing fails, the recording stays paused without extra time', async () => {
  await startRecording(db, 'hike', NOW);
  const id = await activeTripId();
  await pauseRecording(db, id, NOW + MINUTE);
  jest.mocked(Location.startLocationUpdatesAsync).mockRejectedValue(new Error('not allowed'));

  await expect(resumeRecording(db, { id, activityType: 'hike' }, NOW + 5 * MINUTE)).rejects.toThrow(
    'not allowed',
  );

  expect((await getActiveRecording(db))?.trip).toMatchObject({
    status: 'paused',
    durationMs: MINUTE,
  });
});

test('the notification names the activity being recorded', async () => {
  await startRecording(db, 'car', NOW);

  expect(Location.startLocationUpdatesAsync).toHaveBeenCalledWith(
    LOCATION_TASK,
    expect.objectContaining({
      foregroundService: expect.objectContaining({
        notificationTitle: 'Stopa nahrává trasu · Auto',
      }),
    }),
  );
});
