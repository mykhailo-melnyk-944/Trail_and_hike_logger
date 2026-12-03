# Stopa – mobile app

Expo SDK 58 with Expo Router and strict TypeScript. Android builds run in the cloud on
EAS Build, so no local Android SDK is needed. iOS builds need a Mac with Xcode.

## What the app does

- Records a trip with GPS, also with the screen off (Android foreground service, iOS background
  location). Three modes:
  on foot (pace in min/km), bike and car (speed in km/h); each records the GPS at its own rate.
- Saves every point to SQLite as it comes, so a recording survives the app being closed. On the
  next start the app offers to save or continue it.
- Shows the route on a map (MapLibre, OpenFreeMap tiles without an API key), live while recording
  and on the trip detail, plus a 3D view over the terrain.
- Photos from the camera or the gallery are attached to the nearest point of the route and shown
  on the map, grouped when they are close together.
- Parts of the map can be downloaded for use without the internet.
- Warns before Start when Android battery saving could stop the recording.
- Shows the weather where the recording started (Open-Meteo), can be turned off in the settings.
- Statistics: totals, distance by activity and by week.
- Exports a trip as a GPX file.
- Account and sync of trips with the server in `backend/`, so trips move between phones.
- Group trip: people join a group with a code and see each other on the map while recording.

## Setup

```sh
cd mobile
npm install
```

## Scripts

| Command             | What it does                                    |
| ------------------- | ----------------------------------------------- |
| `npm start`         | Starts Metro for the development build          |
| `npm run lint`      | ESLint, including the Prettier formatting check |
| `npm run typecheck` | TypeScript check                                |
| `npm test`          | Jest tests                                      |
| `npm run format`    | Formats all files with Prettier                 |

## Running on an Android phone

The app runs in its own development build, not in Expo Go.

1. Build the development APK (again only after adding or updating a native package):
   `npx eas-cli build --profile development --platform android`
2. Open the build link on the phone and install the APK.
3. Run `npm start` on the computer and open Stopa on the phone. The phone has to be on the
   same Wi-Fi; if the network blocks it, use `npx expo start --tunnel`.

## Running on an iPhone

Needs a Mac with Xcode.

- Simulator: `npx expo run:ios` builds the development app and opens it in the simulator, then
  `npm start`.
- Own iPhone with a free Apple ID:
  1. Connect the iPhone with a cable and turn on Settings › Privacy & Security › Developer Mode.
  2. Add the Apple ID in Xcode › Settings › Accounts.
  3. `npx expo prebuild -p ios`, open `ios/Stopa.xcworkspace` and pick the team in Signing &
     Capabilities.
  4. `npx expo run:ios --device --configuration Release`. The Release build has the JavaScript
     inside, so it runs without the computer.
  5. On the iPhone trust the developer in Settings › General › VPN & Device Management.

  With a free Apple ID the app works for 7 days, then it has to be installed again.

## Sync and group trips

Both need the server from `backend/` running on a computer on the same Wi-Fi. In the settings
enter its address, e.g. `http://192.168.1.10:3000`, create an account and tap Synchronizovat.

## Build profiles (`eas.json`)

| Profile       | Output                  | Use                                   |
| ------------- | ----------------------- | ------------------------------------- |
| `development` | APK with the dev client | Everyday development with `npm start` |
| `preview`     | Standalone APK          | Release-like testing, sharing the app |
| `production`  | AAB                     | Google Play (not used yet)            |

```sh
npx eas-cli build --profile preview --platform android
```

## Installing the preview APK

1. Build it: `npx eas-cli build --profile preview --platform android` (about 10 minutes).
2. Open the build link on the phone, download the APK and allow installing from the browser.
3. On the first Start allow the location "all the time" and notifications, otherwise the
   recording stops when the screen goes off.

## Structure

- `app/` – screens and navigation (Expo Router)
- `src/features/` – app features, one folder per feature:
  - `tracking/` – recording: background location task, recording state, activity profiles,
    recovery of an interrupted recording, battery warning
  - `map/` – map components, route simplification, photo clusters, offline maps, 3D view
  - `trips/` – trip list, detail, editing and deleting
  - `photos/` – taking and attaching photos, their files
  - `weather/` – weather at the start of the recording
  - `stats/` – statistics and the bar chart
  - `gpx/` – GPX export
  - `settings/` – stored settings
  - `sync/` – server API, login and trip sync
  - `group/` – group trip: group code and friends on the map
- `src/shared/` – shared types, database (SQLite repositories and migrations), geo calculations
  (distance, elevation, pace, speed, GPS filtering, simplification) and UI
- `modules/` – the app's own native Android modules (Kotlin), linked automatically:
  - `map-http-client` – gives MapLibre an HTTP client with at most 4 requests at once and the
    app's User-Agent, as the OpenFreeMap terms ask for offline downloads
  - `battery-optimization` – tells whether Android battery saving applies to the app
- `__tests__/` – screen tests, `test-utils/` – mocks of native modules for Jest
- `assets/source/` – SVG sources of the icon and splash image

## Tests

Jest with React Native Testing Library. The database tests run real SQL on an in-memory SQLite in
Node (`test-utils/expoSqliteMock.ts`), screen tests render the real Expo Router screens. Native
modules (location, camera, map) are mocked in `jest.setup.ts`. CI runs lint, typecheck and tests
on every push to `main` and on pull requests.

Kotlin in `modules/` is compiled only on EAS. Before a build its syntax can be checked with
[ktlint](https://github.com/pinterest/ktlint): `java -jar ktlint "modules/**/*.kt"`.
