use axum::{Router, routing::get};

// All API routes.
pub fn app() -> Router {
    Router::new().route("/health", get(health))
}

// Lets the app check that the server is running.
async fn health() -> &'static str {
    "ok"
}
