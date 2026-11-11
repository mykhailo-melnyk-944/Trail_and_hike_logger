import * as Location from 'expo-location';

import { initDatabase } from '@/shared/db/database';
import { insertPoints } from '@/shared/db/pointsRepository';
import {
  getActiveRecording,
  insertRecordingTrip,
  pauseTripRecording,
  resumeTripRecording,
} from '@/shared/db/recordingRepository';

import { makePoint } from '../../../test-utils/fixtures';
import { mockLocationAllowed } from '../../../test-utils/location';
import { createTestDb, type TestDb } from '../../../test-utils/testDb';
import { claimStartupCheck, interruptLeftoverRecording, setFreshStart } from './recovery';

const START = 1_700_000_000_000;
const MINUTE = 60_000;

let db: TestDb;

beforeEach(async () => {
  jest.clearAllMocks();
  mockLocationAllowed();
  jest.mocked(Location.hasStartedLocationUpdatesAsync).mockResolvedValue(true);
  db = createTestDb();
  await initDatabase(db);
});

afterEach(() => {
  db.close();
});

async function startRecording() {
  await insertRecordingTrip(db, {
    id: 'rec',
    name: 'Výlet',
    activityType: 'hike',
    startedAt: START,
  });
}

test('a recording left running is paused at its last saved point', async () => {
  await startRecording();
  await insertPoints(db, [
    makePoint({ tripId: 'rec', timestamp: START + MINUTE }),
    makePoint({ tripId: 'rec', timestamp: START + 5 * MINUTE }),
  ]);

  expect(await interruptLeftoverRecording(db)).toBe(true);

  expect(Location.stopLocationUpdatesAsync).toHaveBeenCalledTimes(1);
  expect((await getActiveRecording(db))?.trip).toMatchObject({
    status: 'paused',
    durationMs: 5 * MINUTE,
    endedAt: START + 5 * MINUTE,
  });
});

test('with no point saved since the last Pokračovat, no more time is counted', async () => {
  await startRecording();
  await insertPoints(db, [makePoint({ tripId: 'rec', timestamp: START + MINUTE })]);
  await pauseTripRecording(db, 'rec', START + 2 * MINUTE);
  await resumeTripRecording(db, 'rec', START + 10 * MINUTE);

  await interruptLeftoverRecording(db);

  expect((await getActiveRecording(db))?.trip).toMatchObject({
    status: 'paused',
    durationMs: 2 * MINUTE,
  });
});

test('a paused recording stays as it was', async () => {
  await startRecording();
  await pauseTripRecording(db, 'rec', START + 3 * MINUTE);

  expect(await interruptLeftoverRecording(db)).toBe(true);

  expect((await getActiveRecording(db))?.trip).toMatchObject({
    status: 'paused',
    durationMs: 3 * MINUTE,
  });
});

test('without a recording, only stray location updates are stopped', async () => {
  expect(await interruptLeftoverRecording(db)).toBe(false);

  expect(Location.stopLocationUpdatesAsync).toHaveBeenCalledTimes(1);
});

test('the startup check runs once per start of the app', () => {
  setFreshStart(true);

  expect(claimStartupCheck()).toBe(true);
  expect(claimStartupCheck()).toBe(false);
});
