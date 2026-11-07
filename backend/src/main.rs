#[tokio::main]
async fn main() {
    // Port from the PORT variable, 3000 by default.
    let port = std::env::var("PORT").unwrap_or("3000".to_string());
    let addr = format!("0.0.0.0:{port}");

    let listener = tokio::net::TcpListener::bind(&addr).await.unwrap();
    println!("listening on {addr}");
    axum::serve(listener, stopa_backend::app()).await.unwrap();
}
