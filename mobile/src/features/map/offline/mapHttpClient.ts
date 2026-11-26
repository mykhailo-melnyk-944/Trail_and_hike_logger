import { requireOptionalNativeModule } from 'expo';

type MapHttpClientModule = { isInstalled(): boolean };

// Whether MapLibre downloads with the app's own HTTP client (modules/map-http-client): at most 4
// requests at once to one server and a User-Agent naming the app. OpenFreeMap allows offline
// downloads only with both. Without it (setting it up failed, or a build without the module, such
// as iOS for now) the app downloads no areas; maps and downloaded areas work either way.
export function canDownloadOffline(): boolean {
  const module = requireOptionalNativeModule<MapHttpClientModule>('MapHttpClient');
  return module?.isInstalled() ?? false;
}
