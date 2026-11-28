use argon2::password_hash::SaltString;
use argon2::{Argon2, PasswordHash, PasswordHasher, PasswordVerifier};
use axum::Json;
use axum::extract::State;
use axum::http::{HeaderMap, StatusCode};
use rand_core::{OsRng, RngCore};
use serde::{Deserialize, Serialize};
use sqlx::SqlitePool;

#[derive(Deserialize)]
pub struct Credentials {
    email: String,
    password: String,
}

#[derive(Serialize)]
pub struct Session {
    token: String,
}

pub async fn register(
    State(db): State<SqlitePool>,
    Json(body): Json<Credentials>,
) -> Result<Json<Session>, StatusCode> {
    let email = body.email.trim().to_lowercase();
    if !email.contains('@') || body.password.len() < 8 {
        return Err(StatusCode::BAD_REQUEST);
    }

    let salt = SaltString::generate(&mut OsRng);
    let hash = Argon2::default()
        .hash_password(body.password.as_bytes(), &salt)
        .map_err(internal)?
        .to_string();

    let result = sqlx::query("INSERT INTO users (email, password_hash) VALUES (?, ?)")
        .bind(&email)
        .bind(&hash)
        .execute(&db)
        .await;
    let user_id = match result {
        Ok(done) => done.last_insert_rowid(),
        Err(e) if is_duplicate(&e) => return Err(StatusCode::CONFLICT),
        Err(e) => return Err(internal(e)),
    };

    new_session(&db, user_id).await
}

pub async fn login(
    State(db): State<SqlitePool>,
    Json(body): Json<Credentials>,
) -> Result<Json<Session>, StatusCode> {
    let email = body.email.trim().to_lowercase();
    let user: Option<(i64, String)> =
        sqlx::query_as("SELECT id, password_hash FROM users WHERE email = ?")
            .bind(&email)
            .fetch_optional(&db)
            .await
            .map_err(internal)?;

    let Some((user_id, hash)) = user else {
        return Err(StatusCode::UNAUTHORIZED);
    };
    let hash = PasswordHash::new(&hash).map_err(internal)?;
    if Argon2::default()
        .verify_password(body.password.as_bytes(), &hash)
        .is_err()
    {
        return Err(StatusCode::UNAUTHORIZED);
    }

    new_session(&db, user_id).await
}

// The user from the "Authorization: Bearer <token>" header.
pub async fn user_id(db: &SqlitePool, headers: &HeaderMap) -> Result<i64, StatusCode> {
    let token = headers
        .get("authorization")
        .and_then(|value| value.to_str().ok())
        .and_then(|value| value.strip_prefix("Bearer "))
        .ok_or(StatusCode::UNAUTHORIZED)?;

    let session: Option<(i64,)> = sqlx::query_as("SELECT user_id FROM sessions WHERE token = ?")
        .bind(token)
        .fetch_optional(db)
        .await
        .map_err(internal)?;
    session.map(|(id,)| id).ok_or(StatusCode::UNAUTHORIZED)
}

pub fn internal(e: impl std::fmt::Display) -> StatusCode {
    eprintln!("{e}");
    StatusCode::INTERNAL_SERVER_ERROR
}

async fn new_session(db: &SqlitePool, user_id: i64) -> Result<Json<Session>, StatusCode> {
    let mut bytes = [0u8; 32];
    OsRng.fill_bytes(&mut bytes);
    let token: String = bytes.iter().map(|b| format!("{b:02x}")).collect();

    sqlx::query("INSERT INTO sessions (token, user_id) VALUES (?, ?)")
        .bind(&token)
        .bind(user_id)
        .execute(db)
        .await
        .map_err(internal)?;

    Ok(Json(Session { token }))
}

fn is_duplicate(e: &sqlx::Error) -> bool {
    e.as_database_error()
        .is_some_and(|e| e.is_unique_violation())
}
