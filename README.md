# Stopa

<img src="mobile/assets/icon.png" alt="Stopa" width="120">

Mobilní aplikace pro záznam výletů a túr. Zaznamenává trasu přes GPS, ukazuje ji na mapě, ukládá
fotky z cesty a funguje i offline.

Semestrální projekt do předmětu AP5PM.

## Technologie

- Expo + React Native (TypeScript), jeden kód pro Android i iOS
- buildy přes EAS Build v cloudu, není potřeba Android Studio
- backend v Rustu (účty a synchronizace)
- počasí z Open-Meteo

## Struktura

- `mobile/` – mobilní aplikace, návod ke spuštění je v [mobile/README.md](mobile/README.md)
- `backend/` – server v Rustu, návod je v [backend/README.md](backend/README.md)

## Rozdělení práce

Mykhailo dělá React Native a Android, David React Native, Rust a iOS.

### Mykhailo Melnyk – Android a jádro aplikace

- Fáze 0: kostra aplikace
- Fáze 1: databáze a seznam výletů
- Fáze 2: záznam GPS
- Fáze 3: mapa a fotky
- Fáze 4: režimy a offline mapy
- Fáze 5: testy a Android build
- Fáze 6: opravy a odevzdání

### David Pipal – iOS, backend a data

- backend a CI
- počasí (Open-Meteo)
- grafy a statistiky
- účty a synchronizace
- nastavení a export GPX
- multitracking (volitelné)
- iOS build a testy
- README a finál

## Domluvy

- Výlety a fotky mají UUID generované v telefonu. Výlet jde založit offline a při synchronizaci
  se ID nepotkají.
- Časy jsou Unix ms (`number`), stejně jako je vrací expo-location.
- `updatedAt` používá synchronizace k poznání novější verze výletu.
- Když má výlet po restartu aplikace stav `recording`, záznam byl přerušený.
- Sdílené typy jsou v `mobile/src/shared/types`.
