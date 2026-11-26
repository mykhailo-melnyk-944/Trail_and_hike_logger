import { requireOptionalNativeModule } from 'expo';

jest.mock('expo', () => ({ requireOptionalNativeModule: jest.fn() }));

// jest.setup mocks this file for the screens; here the real one is tested.
const { canDownloadOffline } =
  jest.requireActual<typeof import('./mapHttpClient')>('./mapHttpClient');

const requireModule = jest.mocked(requireOptionalNativeModule);

test('allows downloads when the native module set the client', () => {
  requireModule.mockReturnValue({ isInstalled: () => true });
  expect(canDownloadOffline()).toBe(true);
});

test('refuses downloads when setting the client failed', () => {
  requireModule.mockReturnValue({ isInstalled: () => false });
  expect(canDownloadOffline()).toBe(false);
});

test('refuses downloads in a build without the module', () => {
  requireModule.mockReturnValue(null);
  expect(canDownloadOffline()).toBe(false);
});
