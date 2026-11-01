import { makeTrip } from '../../../test-utils/fixtures';
import { createTestDb, type TestDb } from '../../../test-utils/testDb';
import { initDatabase } from './database';
import {
  finishTripRecording,
  getActiveRecording,
  insertRecordingTrip,
  pauseTripRecording,
  resumeTripRecording,
} from './recordingRepository';
import { getTripById, insertTrip } from './tripsRepository';

const START = 1_700_000_000_000;
const MINUTE = 60_000;

let db: TestDb;

beforeEach(async () => {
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

test('there is no active recording when all trips are finished', async () => {
  await insertTrip(db, makeTrip());

  expect(await getActiveRecording(db)).toBeNull();
});

test('a new recording runs from its start, with no distance or duration yet', async () => {
  await startRecording();

  expect(await getActiveRecording(db)).toEqual({
    trip: {
      id: 'rec',
      name: 'Výlet',
      activityType: 'hike',
      status: 'recording',
      startedAt: START,
      endedAt: null,
      distanceMeters: 0,
      durationMs: 0,
      note: null,
      updatedAt: START,
    },
    resumedAt: START,
  });
});

test('pausing adds the running time to the duration', async () => {
  await startRecording();

  await pauseTripRecording(db, 'rec', START + MINUTE);

  const recording = await getActiveRecording(db);
  expect(recording?.resumedAt).toBeNull();
  expect(recording?.trip).toMatchObject({
    status: 'paused',
    durationMs: MINUTE,
    endedAt: START + MINUTE,
  });
});

test('time spent paused is not counted', async () => {
  await startRecording();
  await pauseTripRecording(db, 'rec', START + MINUTE);

  await resumeTripRecording(db, 'rec', START + 10 * MINUTE);

  const resumed = await getActiveRecording(db);
  expect(resumed?.resumedAt).toBe(START + 10 * MINUTE);
  expect(resumed?.trip).toMatchObject({ status: 'recording', endedAt: null });

  await pauseTripRecording(db, 'rec', START + 12 * MINUTE);

  expect((await getActiveRecording(db))?.trip.durationMs).toBe(3 * MINUTE);
});

test('pausing or resuming a second time changes nothing', async () => {
  await startRecording();
  await pauseTripRecording(db, 'rec', START + MINUTE);
  await pauseTripRecording(db, 'rec', START + 2 * MINUTE);

  expect((await getActiveRecording(db))?.trip).toMatchObject({
    durationMs: MINUTE,
    endedAt: START + MINUTE,
  });

  await resumeTripRecording(db, 'rec', START + 3 * MINUTE);
  await resumeTripRecording(db, 'rec', START + 4 * MINUTE);

  expect((await getActiveRecording(db))?.resumedAt).toBe(START + 3 * MINUTE);
});

test('finishing saves the name and distance and ends the recording', async () => {
  await startRecording();
  await pauseTripRecording(db, 'rec', START + MINUTE);

  await finishTripRecording(
    db,
    'rec',
    { name: 'Sněžka', distanceMeters: 5400 },
    START + 2 * MINUTE,
  );

  expect(await getActiveRecording(db)).toBeNull();
  expect(await getTripById(db, 'rec')).toMatchObject({
    name: 'Sněžka',
    status: 'finished',
    distanceMeters: 5400,
    durationMs: MINUTE,
    endedAt: START + MINUTE,
    updatedAt: START + 2 * MINUTE,
  });
});

test('a recording that is still running cannot be finished', async () => {
  await startRecording();

  await finishTripRecording(db, 'rec', { name: 'Sněžka', distanceMeters: 5400 });

  expect((await getActiveRecording(db))?.trip.status).toBe('recording');
});
