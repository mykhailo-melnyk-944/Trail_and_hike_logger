import type { LocationObject } from 'expo-location';

import { initDatabase } from '@/shared/db/database';
import { getPointsByTrip, insertPoints } from '@/shared/db/pointsRepository';
import { insertRecordingTrip, pauseTripRecording } from '@/shared/db/recordingRepository';
import type { ActivityType } from '@/shared/types';

import { makePoint } from '../../../test-utils/fixtures';
import { createTestDb, type TestDb } from '../../../test-utils/testDb';
import { saveLocations, toTrackPoint } from './saveLocations';

const START = 1_700_000_000_000;
const METERS_PER_DEGREE_LATITUDE = 111_195;

let db: TestDb;

beforeEach(async () => {
  db = createTestDb();
  await initDatabase(db);
});

afterEach(() => {
  db.close();
});

// A fix `meters` north of the start, `seconds` after the recording started.
function fix(meters: number, seconds: number, accuracy: number | null = 5): LocationObject {
  return {
    coords: {
      latitude: 50 + meters / METERS_PER_DEGREE_LATITUDE,
      longitude: 14,
      altitude: 300,
      accuracy,
      altitudeAccuracy: null,
      heading: null,
      speed: 1.2,
    },
    timestamp: START + seconds * 1000,
  };
}

async function startRecording(activityType: ActivityType = 'hike') {
  await insertRecordingTrip(db, {
    id: 'rec',
    name: 'Výlet',
    activityType,
    startedAt: START,
  });
}

test('converts a fix from expo-location to a track point', () => {
  expect(toTrackPoint('rec', fix(0, 1))).toEqual({
    tripId: 'rec',
    latitude: 50,
    longitude: 14,
    altitude: 300,
    accuracy: 5,
    speed: 1.2,
    timestamp: START + 1000,
  });
});

test('saves the fixes of a running recording as track points', async () => {
  await startRecording();

  await saveLocations(db, [fix(0, 1), fix(5, 4)]);
  await saveLocations(db, [fix(10, 8)]);

  const points = await getPointsByTrip(db, 'rec');
  expect(points.map((point) => point.timestamp)).toEqual([
    START + 1000,
    START + 4000,
    START + 8000,
  ]);
});

test('leaves out inaccurate fixes and jumps', async () => {
  await startRecording();

  // The jump is 600 m in 3 s after the first fix.
  await saveLocations(db, [fix(0, 1), fix(5, 4, 80), fix(600, 4), fix(10, 8)]);

  const points = await getPointsByTrip(db, 'rec');
  expect(points.map((point) => point.timestamp)).toEqual([START + 1000, START + 8000]);
});

test('compares new fixes with the point saved before', async () => {
  await startRecording();
  await insertPoints(db, [
    makePoint({ tripId: 'rec', latitude: 50, longitude: 14, timestamp: START }),
  ]);

  // 600 m in 2 s from the saved point is a jump.
  await saveLocations(db, [fix(600, 2), fix(3, 4)]);

  const points = await getPointsByTrip(db, 'rec');
  expect(points.map((point) => point.timestamp)).toEqual([START, START + 4000]);
});

test.each([
  ['hike', [START + 1000]],
  ['car', [START + 1000, START + 6000]],
] as const)('uses the speed limit of the activity (%s)', async (activity, saved) => {
  await startRecording(activity);

  // 100 m in 5 s is 72 km/h: a GPS jump on foot, normal in a car.
  await saveLocations(db, [fix(0, 1), fix(100, 6)]);

  const points = await getPointsByTrip(db, 'rec');
  expect(points.map((point) => point.timestamp)).toEqual(saved);
});

test('ignores fixes while the recording is paused', async () => {
  await startRecording();
  await pauseTripRecording(db, 'rec', START + 1000);

  await saveLocations(db, [fix(0, 2)]);

  expect(await getPointsByTrip(db, 'rec')).toEqual([]);
});

test('ignores fixes when nothing is being recorded', async () => {
  await saveLocations(db, [fix(0, 1)]);

  const row = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) AS count FROM track_points',
    [],
  );
  expect(row?.count).toBe(0);
});
