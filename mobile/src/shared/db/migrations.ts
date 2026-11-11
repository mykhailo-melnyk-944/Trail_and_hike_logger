// Each entry moves the schema one version up. Never edit an entry that has shipped:
// phones that already ran it would not run it again. Add a new entry instead.
export const migrations: string[] = [
  // Version 1: initial schema.
  `
  CREATE TABLE trips (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    activity_type TEXT NOT NULL,
    status TEXT NOT NULL,
    started_at INTEGER NOT NULL,
    ended_at INTEGER,
    distance_meters REAL NOT NULL DEFAULT 0,
    duration_ms INTEGER NOT NULL DEFAULT 0,
    note TEXT,
    updated_at INTEGER NOT NULL
  );

  CREATE TABLE track_points (
    id INTEGER PRIMARY KEY,
    trip_id TEXT NOT NULL REFERENCES trips (id) ON DELETE CASCADE,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    altitude REAL,
    accuracy REAL,
    speed REAL,
    timestamp INTEGER NOT NULL
  );
  CREATE INDEX track_points_trip_id ON track_points (trip_id, timestamp);

  CREATE TABLE photos (
    id TEXT PRIMARY KEY NOT NULL,
    trip_id TEXT NOT NULL REFERENCES trips (id) ON DELETE CASCADE,
    uri TEXT NOT NULL,
    latitude REAL,
    longitude REAL,
    taken_at INTEGER NOT NULL,
    caption TEXT
  );
  CREATE INDEX photos_trip_id ON photos (trip_id);
  `,

  // Version 2: when the running part of a recording started (null while paused or finished),
  // so the recorded time survives the app being closed.
  `
  ALTER TABLE trips ADD COLUMN resumed_at INTEGER;
  `,
];
