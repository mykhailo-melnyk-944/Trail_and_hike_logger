mod auth;
mod group;
mod sync;

use std::time::{SystemTime, UNIX_EPOCH};

use axum::Router;
use axum::routing::{get, post};
use sqlx::SqlitePool;
use sqlx::sqlite::SqlitePoolOptions;

pub async fn connect(url: &str) -> SqlitePool {
    // One connection is enough here, and an in-memory database (tests) only lives in one.
    let db = SqlitePoolOptions::new()
        .max_connections(1)
        .idle_timeout(None)
        .max_lifetime(None)
        .connect(url)
        .await
        .unwrap();
    sqlx::migrate!().run(&db).await.unwrap();
    db
}

// All API routes.
pub fn app(db: SqlitePool) -> Router {
    Router::new()
        .route("/health", get(health))
        .route("/register", post(auth::register))
        .route("/login", post(auth::login))
        .route("/sync", post(sync::sync))
        .route("/groups", post(group::create))
        .route("/groups/{code}/position", post(group::position))
        .with_state(db)
}

// Lets the app check that the server is running.
async fn health() -> &'static str {
    "ok"
}

// Server time in milliseconds, like Date.now() in the app.
fn now_ms() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap()
        .as_millis() as i64
}
