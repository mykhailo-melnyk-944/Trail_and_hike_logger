// Jest has no asset registry, so icon fonts can't be loaded there; treat them as already loaded.
jest.mock('expo-font', () => ({
  ...jest.requireActual<typeof import('expo-font')>('expo-font'),
  isLoaded: () => true,
  loadAsync: () => Promise.resolve(),
}));

// expo-sqlite is a native module; tests get an in-memory SQLite running in Node instead.
jest.mock('expo-sqlite', () => require('./test-utils/expoSqliteMock'));

afterEach(() => {
  require('./test-utils/expoSqliteMock').setMockDbSeed(null);
});

// Settings are stored in expo-sqlite's key-value store; tests keep them in memory.
jest.mock('expo-sqlite/kv-store', () => {
  const values = new Map<string, string>();
  return {
    __esModule: true,
    default: {
      getItemSync: (key: string) => values.get(key) ?? null,
      setItemSync: (key: string, value: string) => values.set(key, value),
      removeItemSync: (key: string) => values.delete(key),
    },
  };
});

// expo-location and expo-task-manager talk to native code. Their functions become jest.fn() and each
// test sets the answers it needs, e.g. jest.mocked(Location.hasServicesEnabledAsync).mockResolvedValue(true).
jest.mock('expo-location', () => ({
  ...jest.requireActual<typeof import('expo-location')>('expo-location'),
  getForegroundPermissionsAsync: jest.fn(),
  requestForegroundPermissionsAsync: jest.fn(),
  getBackgroundPermissionsAsync: jest.fn(),
  requestBackgroundPermissionsAsync: jest.fn(),
  hasServicesEnabledAsync: jest.fn(),
  enableNetworkProviderAsync: jest.fn(),
  startLocationUpdatesAsync: jest.fn(),
  stopLocationUpdatesAsync: jest.fn(),
  hasStartedLocationUpdatesAsync: jest.fn(),
}));

jest.mock('expo-task-manager', () => ({
  defineTask: jest.fn(),
}));

jest.mock('@maplibre/maplibre-react-native', () => require('./test-utils/maplibreMock'));

jest.mock('react-native-webview', () => require('./test-utils/webviewMock'));

// The native MapHttpClient module is not in tests; tests act as if it set the client.
jest.mock('./src/features/map/offline/mapHttpClient', () => ({
  canDownloadOffline: jest.fn(() => true),
}));

// Vibrations are native; tests check which one was asked for.
jest.mock('expo-haptics', () => ({
  notificationAsync: jest.fn(() => Promise.resolve()),
  impactAsync: jest.fn(() => Promise.resolve()),
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
}));

// The camera and the gallery are native screens; tests set what the user "picked".
jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
  // Null: Android didn't close the app while the camera was open.
  getPendingResultAsync: jest.fn(() => Promise.resolve(null)),
}));

// expo-crypto's randomUUID is native; Node's built-in one gives the same kind of v4 UUID.
jest.mock('expo-crypto', () => ({
  randomUUID: () => require('node:crypto').randomUUID(),
}));

// The app checks whether the map server answers; tests never go to the network. By default the
// server answers, a test can make it fail with jest.mocked(fetch).mockRejectedValue(...).
global.fetch = jest.fn(() => Promise.resolve({ ok: true } as Response));
