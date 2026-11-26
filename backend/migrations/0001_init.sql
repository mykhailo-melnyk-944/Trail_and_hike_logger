CREATE TABLE users (
    id INTEGER PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL
);

CREATE TABLE sessions (
    token TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users (id)
);

-- A trip with its track points, stored as the JSON the app sent.
CREATE TABLE trips (
    id TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users (id),
    updated_at INTEGER NOT NULL,
    synced_at INTEGER NOT NULL,
    data TEXT NOT NULL
);
CREATE INDEX trips_user_synced ON trips (user_id, synced_at);
