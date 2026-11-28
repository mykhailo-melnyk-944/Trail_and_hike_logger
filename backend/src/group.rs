use axum::Json;
use axum::extract::{Path, State};
use axum::http::{HeaderMap, StatusCode};
use rand_core::{OsRng, RngCore};
use serde::{Deserialize, Serialize};
use sqlx::SqlitePool;

use crate::auth::{internal, user_id};
use crate::now_ms;

// Older positions are not shown, that member probably stopped recording.
const MAX_AGE_MS: i64 = 10 * 60 * 1000;

// No 0/O and 1/I, so the code is easy to read out loud.
const CODE_LETTERS: &[u8] = b"ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

#[derive(Serialize)]
pub struct Group {
    code: String,
}

#[derive(Deserialize)]
pub struct Position {
    latitude: f64,
    longitude: f64,
}

#[derive(Serialize, sqlx::FromRow)]
#[serde(rename_all = "camelCase")]
pub struct Member {
    email: String,
    latitude: f64,
    longitude: f64,
    updated_at: i64,
}

pub async fn create(
    State(db): State<SqlitePool>,
    headers: HeaderMap,
) -> Result<Json<Group>, StatusCode> {
    user_id(&db, &headers).await?;

    let mut bytes = [0u8; 6];
    OsRng.fill_bytes(&mut bytes);
    let code: String = bytes
        .iter()
        .map(|b| CODE_LETTERS[*b as usize % CODE_LETTERS.len()] as char)
        .collect();

    sqlx::query("INSERT INTO trip_groups (code) VALUES (?)")
        .bind(&code)
        .execute(&db)
        .await
        .map_err(internal)?;
    Ok(Json(Group { code }))
}

// Saves my position and returns where the others are.
pub async fn position(
    State(db): State<SqlitePool>,
    Path(code): Path<String>,
    headers: HeaderMap,
    Json(body): Json<Position>,
) -> Result<Json<Vec<Member>>, StatusCode> {
    let user_id = user_id(&db, &headers).await?;
    let code = code.to_uppercase();
    let now = now_ms();

    let group: Option<(String,)> = sqlx::query_as("SELECT code FROM trip_groups WHERE code = ?")
        .bind(&code)
        .fetch_optional(&db)
        .await
        .map_err(internal)?;
    if group.is_none() {
        return Err(StatusCode::NOT_FOUND);
    }

    sqlx::query(
        "INSERT INTO positions (code, user_id, latitude, longitude, updated_at) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT (code, user_id) DO UPDATE SET
           latitude = excluded.latitude, longitude = excluded.longitude, updated_at = excluded.updated_at",
    )
    .bind(&code)
    .bind(user_id)
    .bind(body.latitude)
    .bind(body.longitude)
    .bind(now)
    .execute(&db)
    .await
    .map_err(internal)?;

    let members = sqlx::query_as(
        "SELECT users.email, latitude, longitude, updated_at FROM positions
         JOIN users ON users.id = positions.user_id
         WHERE code = ? AND user_id != ? AND updated_at > ?",
    )
    .bind(&code)
    .bind(user_id)
    .bind(now - MAX_AGE_MS)
    .fetch_all(&db)
    .await
    .map_err(internal)?;
    Ok(Json(members))
}
