use axum::Router;
use axum::routing::get;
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
    Router::new().route("/health", get(health)).with_state(db)
}

// Lets the app check that the server is running.
async fn health() -> &'static str {
    "ok"
}
