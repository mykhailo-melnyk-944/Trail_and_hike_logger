use axum::Router;
use axum::body::Body;
use axum::http::{Request, StatusCode};
use http_body_util::BodyExt;
use serde_json::{Value, json};
use tower::ServiceExt;

async fn new_app() -> Router {
    stopa_backend::app(stopa_backend::connect("sqlite::memory:").await)
}

// Sends a JSON request, returns the status and the JSON answer (null when there is none).
async fn call(app: &Router, path: &str, token: Option<&str>, body: Value) -> (StatusCode, Value) {
    let mut req = Request::post(path).header("content-type", "application/json");
    if let Some(token) = token {
        req = req.header("authorization", format!("Bearer {token}"));
    }
    let res = app
        .clone()
        .oneshot(req.body(Body::from(body.to_string())).unwrap())
        .await
        .unwrap();

    let status = res.status();
    let bytes = res.into_body().collect().await.unwrap().to_bytes();
    (
        status,
        serde_json::from_slice(&bytes).unwrap_or(Value::Null),
    )
}

async fn register(app: &Router, email: &str) -> String {
    let (status, body) = call(
        app,
        "/register",
        None,
        json!({ "email": email, "password": "heslo1234" }),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    body["token"].as_str().unwrap().to_string()
}

fn trip(id: &str, name: &str, updated_at: i64) -> Value {
    json!({ "id": id, "name": name, "updatedAt": updated_at, "points": [] })
}

#[tokio::test]
async fn health_returns_ok() {
    let res = new_app()
        .await
        .oneshot(Request::get("/health").body(Body::empty()).unwrap())
        .await
        .unwrap();

    assert_eq!(res.status(), StatusCode::OK);
    let body = res.into_body().collect().await.unwrap().to_bytes();
    assert_eq!(&body[..], b"ok");
}

#[tokio::test]
async fn register_and_login() {
    let app = new_app().await;
    register(&app, "david@example.com").await;

    let login = json!({ "email": "David@example.com", "password": "heslo1234" });
    let (status, body) = call(&app, "/login", None, login).await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(body["token"].as_str().unwrap().len(), 64);

    let wrong = json!({ "email": "david@example.com", "password": "spatne-heslo" });
    let (status, _) = call(&app, "/login", None, wrong).await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);
}

#[tokio::test]
async fn register_checks_input() {
    let app = new_app().await;
    register(&app, "david@example.com").await;

    let taken = json!({ "email": "david@example.com", "password": "heslo1234" });
    assert_eq!(
        call(&app, "/register", None, taken).await.0,
        StatusCode::CONFLICT
    );

    let short = json!({ "email": "misa@example.com", "password": "kratke" });
    assert_eq!(
        call(&app, "/register", None, short).await.0,
        StatusCode::BAD_REQUEST
    );
}

#[tokio::test]
async fn sync_needs_login() {
    let app = new_app().await;
    let body = json!({ "since": 0, "trips": [] });

    assert_eq!(
        call(&app, "/sync", None, body.clone()).await.0,
        StatusCode::UNAUTHORIZED
    );
    assert_eq!(
        call(&app, "/sync", Some("bad-token"), body).await.0,
        StatusCode::UNAUTHORIZED
    );
}

#[tokio::test]
async fn sync_moves_trips_between_phones() {
    let app = new_app().await;
    let token = register(&app, "david@example.com").await;

    // The first phone uploads a trip and doesn't get it back.
    let upload = json!({ "since": 0, "trips": [trip("a", "Sněžka", 100)] });
    let (status, body) = call(&app, "/sync", Some(&token), upload).await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(body["trips"], json!([]));

    // The second phone gets it.
    let (_, body) = call(
        &app,
        "/sync",
        Some(&token),
        json!({ "since": 0, "trips": [] }),
    )
    .await;
    assert_eq!(body["trips"], json!([trip("a", "Sněžka", 100)]));

    // Nothing new after that.
    let since = body["now"].as_i64().unwrap();
    let (_, body) = call(
        &app,
        "/sync",
        Some(&token),
        json!({ "since": since, "trips": [] }),
    )
    .await;
    assert_eq!(body["trips"], json!([]));
}

#[tokio::test]
async fn sync_keeps_the_newer_version() {
    let app = new_app().await;
    let token = register(&app, "david@example.com").await;

    let newer = json!({ "since": 0, "trips": [trip("a", "Nový název", 200)] });
    call(&app, "/sync", Some(&token), newer).await;
    let older = json!({ "since": 0, "trips": [trip("a", "Starý název", 100)] });
    call(&app, "/sync", Some(&token), older).await;

    let (_, body) = call(
        &app,
        "/sync",
        Some(&token),
        json!({ "since": 0, "trips": [] }),
    )
    .await;
    assert_eq!(body["trips"], json!([trip("a", "Nový název", 200)]));
}

#[tokio::test]
async fn users_dont_see_each_others_trips() {
    let app = new_app().await;
    let david = register(&app, "david@example.com").await;
    let misa = register(&app, "misa@example.com").await;

    let upload = json!({ "since": 0, "trips": [trip("a", "Sněžka", 100)] });
    call(&app, "/sync", Some(&david), upload).await;

    let (_, body) = call(
        &app,
        "/sync",
        Some(&misa),
        json!({ "since": 0, "trips": [] }),
    )
    .await;
    assert_eq!(body["trips"], json!([]));
}
