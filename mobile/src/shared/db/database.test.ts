import { createTestDb, type TestDb } from '../../../test-utils/testDb';
import { initDatabase, migrate } from './database';
import { migrations } from './migrations';

let db: TestDb;

beforeEach(() => {
  db = createTestDb();
});

afterEach(() => {
  db.close();
});

async function tableNames(): Promise<string[]> {
  const rows = await db.getAllAsync<{ name: string }>(
    "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name",
    [],
  );
  return rows.map((row) => row.name);
}

test('creates all tables and stores the schema version', async () => {
  await initDatabase(db);

  expect(await tableNames()).toEqual(['photos', 'track_points', 'trips']);
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version', []);
  expect(row?.user_version).toBe(migrations.length);
});

test('running migrations again keeps existing data', async () => {
  await migrate(db);
  await db.runAsync(
    `INSERT INTO trips (id, name, activity_type, status, started_at, updated_at)
     VALUES ('t1', 'Sněžka', 'hike', 'finished', 0, 0)`,
    [],
  );

  await migrate(db);

  const row = await db.getFirstAsync<{ count: number }>('SELECT COUNT(*) AS count FROM trips', []);
  expect(row?.count).toBe(1);
});

test('upgrades a version 1 database without losing trips', async () => {
  await db.execAsync(migrations[0]);
  await db.execAsync('PRAGMA user_version = 1');
  await db.runAsync(
    `INSERT INTO trips (id, name, activity_type, status, started_at, updated_at)
     VALUES ('t1', 'Sněžka', 'hike', 'finished', 0, 0)`,
    [],
  );

  await migrate(db);

  const row = await db.getFirstAsync<{ name: string; resumed_at: number | null }>(
    "SELECT name, resumed_at FROM trips WHERE id = 't1'",
    [],
  );
  expect(row).toEqual({ name: 'Sněžka', resumed_at: null });
});

test('enables foreign keys so deleting a trip deletes its points', async () => {
  await initDatabase(db);
  await db.runAsync(
    `INSERT INTO trips (id, name, activity_type, status, started_at, updated_at)
     VALUES ('t1', 'Sněžka', 'hike', 'finished', 0, 0)`,
    [],
  );
  await db.runAsync(
    `INSERT INTO track_points (trip_id, latitude, longitude, timestamp) VALUES ('t1', 50.7, 15.7, 0)`,
    [],
  );

  await db.runAsync("DELETE FROM trips WHERE id = 't1'", []);

  const row = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) AS count FROM track_points',
    [],
  );
  expect(row?.count).toBe(0);
});
