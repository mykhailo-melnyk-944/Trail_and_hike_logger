# Icon sources

SVG sources of the app icon and the splash image. The PNG files in `assets/` are rendered from
them with a one-off tool, so nothing is added to `package.json` (run from `mobile/`):

```sh
npx sharp-cli@6.1.0 -i assets/source/icon.svg -o assets/icon.png removeAlpha
npx sharp-cli@6.1.0 -i assets/source/android-icon-foreground.svg -o assets/android-icon-foreground.png
npx sharp-cli@6.1.0 -i assets/source/android-icon-monochrome.svg -o assets/android-icon-monochrome.png
npx sharp-cli@6.1.0 -i assets/source/splash-icon.svg -o assets/splash-icon.png
```

- `icon.svg`: full square icon for iOS and older Android, without transparency.
- `android-icon-foreground.svg`: adaptive icon foreground. The motif stays inside the central
  safe zone (about 61 % of the canvas) because launchers crop the edges into different shapes.
  The background color is set in `app.json`.
- `android-icon-monochrome.svg`: single-color layer for themed icons on Android 13+.
- `splash-icon.svg`: splash image, clipped to a circle because Android 12+ masks it that way.

The trail segments are exact multiples of the dot spacing (48), so a dot lands on every turn.
