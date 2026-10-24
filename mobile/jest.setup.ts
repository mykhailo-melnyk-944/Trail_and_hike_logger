// Jest has no asset registry, so icon fonts can't be loaded there; treat them as already loaded.
jest.mock('expo-font', () => ({
  ...jest.requireActual<typeof import('expo-font')>('expo-font'),
  isLoaded: () => true,
  loadAsync: () => Promise.resolve(),
}));
