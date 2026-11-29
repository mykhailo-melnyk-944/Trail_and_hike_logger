# Stopa – backend

Server pro účty a synchronizaci výletů. Rust + axum.

## Spuštění

```sh
cd backend
cargo run
```

Server běží na `http://localhost:3000`, port jde změnit přes `PORT`. Data ukládá do SQLite
souboru `stopa.db`, jinou databázi jde nastavit přes `DATABASE_URL`.

## Příkazy

| Příkaz         | Co dělá         |
| -------------- | --------------- |
| `cargo run`    | spustí server   |
| `cargo test`   | testy           |
| `cargo fmt`    | naformátuje kód |
| `cargo clippy` | kontrola kódu   |

## Endpointy

| Metoda | Cesta                     | Co dělá                                                          |
| ------ | ------------------------- | ---------------------------------------------------------------- |
| GET    | `/health`                 | vrací `ok`                                                       |
| POST   | `/register`               | `{ email, password }` → `{ token }`, heslo aspoň 8 znaků         |
| POST   | `/login`                  | `{ email, password }` → `{ token }`                              |
| POST   | `/sync`                   | `{ since, trips }` → `{ trips, now }`, s `Bearer` tokenem        |
| POST   | `/groups`                 | založí skupinový výlet → `{ code }`, s `Bearer` tokenem          |
| POST   | `/groups/{code}/position` | `{ latitude, longitude }` → poloha ostatních, s `Bearer` tokenem |

## Synchronizace

Telefon pošle výlety změněné od minulé synchronizace (i s body trasy) a `since`, tedy `now`
z minulé odpovědi (poprvé 0). Server je uloží a vrátí výlety, které se u něj od `since`
změnily, třeba z jiného telefonu. Když výlet už na serveru je, nahradí ho jen novější verze
podle `updatedAt`.

## Skupinový výlet

Jeden člen založí skupinu a ostatním řekne šestimístný kód. Během nahrávání každý telefon
posílá svoji polohu na `/groups/{code}/position` a dostane zpět polohy ostatních členů.
Polohy starší než 10 minut server nevrací.
