# Stopa – mobile app

Expo SDK 58 with Expo Router and strict TypeScript. Android builds run in the cloud on
EAS Build, so no local Android SDK is needed.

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

## Build profiles (`eas.json`)

| Profile       | Output                  | Use                                   |
| ------------- | ----------------------- | ------------------------------------- |
| `development` | APK with the dev client | Everyday development with `npm start` |
| `preview`     | Standalone APK          | Release-like testing, sharing the app |
| `production`  | AAB                     | Google Play (not used yet)            |

```sh
npx eas-cli build --profile preview --platform android
```

## Structure

- `app/` – screens and navigation (Expo Router)
- `src/features/` – app features, one folder per feature
- `src/shared/` – shared types, database, geo calculations and UI
- `assets/source/` – SVG sources of the icon and splash image
