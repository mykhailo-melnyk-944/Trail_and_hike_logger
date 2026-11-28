-- A group trip, people join it with the code.
CREATE TABLE trip_groups (code TEXT PRIMARY KEY);

-- The last known position of each member.
CREATE TABLE positions (
    code TEXT NOT NULL REFERENCES trip_groups (code),
    user_id INTEGER NOT NULL REFERENCES users (id),
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (code, user_id)
);
