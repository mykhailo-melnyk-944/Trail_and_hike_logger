use std::collections::HashSet;
use std::time::{SystemTime, UNIX_EPOCH};

use axum::Json;
use axum::extract::State;
use axum::http::{HeaderMap, StatusCode};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use sqlx::SqlitePool;

use crate::auth::{internal, user_id};

#[derive(Deserialize)]
pub struct SyncRequest {
    // `now` from the previous sync, 0 the first time.
    since: i64,
    // Trips changed on the phone since then, each with its track points.
    trips: Vec<Value>,
}

#[derive(Serialize)]
pub struct SyncResponse {
    // Trips changed on the server since `since`, e.g. from another phone.
    trips: Vec<Value>,
    now: i64,
}

pub async fn sync(
    State(db): State<SqlitePool>,
    headers: HeaderMap,
    Json(body): Json<SyncRequest>,
) -> Result<Json<SyncResponse>, StatusCode> {
    let user_id = user_id(&db, &headers).await?;
    // Server time, so a phone with a wrong clock can't miss changes.
    let now = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap()
        .as_millis() as i64;

    let mut sent = HashSet::new();
    for trip in &body.trips {
        let id = trip["id"].as_str().ok_or(StatusCode::BAD_REQUEST)?;
        let updated_at = trip["updatedAt"].as_i64().ok_or(StatusCode::BAD_REQUEST)?;
        sent.insert(id.to_string());

        // A trip already on the server is replaced only by a newer version.
        sqlx::query(
            "INSERT INTO trips (id, user_id, updated_at, synced_at, data) VALUES (?, ?, ?, ?, ?)
             ON CONFLICT (id) DO UPDATE SET
               updated_at = excluded.updated_at, synced_at = excluded.synced_at, data = excluded.data
             WHERE trips.user_id = excluded.user_id AND trips.updated_at < excluded.updated_at",
        )
        .bind(id)
        .bind(user_id)
        .bind(updated_at)
        .bind(now)
        .bind(trip.to_string())
        .execute(&db)
        .await
        .map_err(internal)?;
    }

    let rows: Vec<(String, String)> =
        sqlx::query_as("SELECT id, data FROM trips WHERE user_id = ? AND synced_at > ?")
            .bind(user_id)
            .bind(body.since)
            .fetch_all(&db)
            .await
            .map_err(internal)?;

    // The phone already has the trips it just sent.
    let trips = rows
        .into_iter()
        .filter(|(id, _)| !sent.contains(id))
        .map(|(_, data)| serde_json::from_str(&data).map_err(internal))
        .collect::<Result<_, _>>()?;

    Ok(Json(SyncResponse { trips, now }))
}
