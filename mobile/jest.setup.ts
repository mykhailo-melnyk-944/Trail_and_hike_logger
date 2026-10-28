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

// expo-crypto's randomUUID is native; Node's built-in one gives the same kind of v4 UUID.
jest.mock('expo-crypto', () => ({
  randomUUID: () => require('node:crypto').randomUUID(),
}));
