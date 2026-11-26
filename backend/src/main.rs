#[tokio::main]
async fn main() {
    // Port from the PORT variable, 3000 by default.
    let port = std::env::var("PORT").unwrap_or("3000".to_string());
    let addr = format!("0.0.0.0:{port}");
    // SQLite file next to the server, created on the first start.
    let db_url = std::env::var("DATABASE_URL").unwrap_or("sqlite:stopa.db?mode=rwc".to_string());

    let db = stopa_backend::connect(&db_url).await;
    let listener = tokio::net::TcpListener::bind(&addr).await.unwrap();
    println!("listening on {addr}");
    axum::serve(listener, stopa_backend::app(db)).await.unwrap();
}
