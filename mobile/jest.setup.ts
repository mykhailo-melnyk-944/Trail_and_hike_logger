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

// The camera and the gallery are native screens; tests set what the user "picked".
jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));

// expo-crypto's randomUUID is native; Node's built-in one gives the same kind of v4 UUID.
jest.mock('expo-crypto', () => ({
  randomUUID: () => require('node:crypto').randomUUID(),
}));
