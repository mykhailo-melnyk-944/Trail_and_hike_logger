# Stopa – backend

Server pro účty a synchronizaci výletů. Rust + axum.

## Spuštění

```sh
cd backend
cargo run
```

Server běží na `http://localhost:3000`, port jde změnit přes `PORT`.

## Příkazy

| Příkaz         | Co dělá         |
| -------------- | --------------- |
| `cargo run`    | spustí server   |
| `cargo test`   | testy           |
| `cargo fmt`    | naformátuje kód |
| `cargo clippy` | kontrola kódu   |

## Endpointy

| Metoda | Cesta     | Co vrací |
| ------ | --------- | -------- |
| GET    | `/health` | `ok`     |
