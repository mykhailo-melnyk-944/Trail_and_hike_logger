import { requireOptionalNativeModule } from 'expo';
import { Linking, Platform } from 'react-native';

import { isBatteryOptimized, openBatterySettings } from './batteryOptimization';

jest.mock('expo', () => ({ requireOptionalNativeModule: jest.fn() }));

const requireModule = jest.mocked(requireOptionalNativeModule);

beforeEach(() => {
  jest.replaceProperty(Platform, 'OS', 'android');
});

afterEach(() => {
  jest.restoreAllMocks();
});

test('asks the native module on Android', () => {
  requireModule.mockReturnValue({ isOptimized: () => true });
  expect(isBatteryOptimized()).toBe(true);

  requireModule.mockReturnValue({ isOptimized: () => false });
  expect(isBatteryOptimized()).toBe(false);
});

test('does not warn when it can not be known', () => {
  requireModule.mockReturnValue(null);
  expect(isBatteryOptimized()).toBe(false);

  jest.replaceProperty(Platform, 'OS', 'ios');
  requireModule.mockReturnValue({ isOptimized: () => true });
  expect(isBatteryOptimized()).toBe(false);
});

test('opens the battery optimization list, or the app settings without one', async () => {
  const sendIntent = jest.spyOn(Linking, 'sendIntent').mockResolvedValueOnce(undefined);
  const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined);

  await openBatterySettings();
  expect(sendIntent).toHaveBeenCalledWith('android.settings.IGNORE_BATTERY_OPTIMIZATION_SETTINGS');
  expect(openSettings).not.toHaveBeenCalled();

  sendIntent.mockRejectedValueOnce(new Error('No activity'));
  await openBatterySettings();
  expect(openSettings).toHaveBeenCalledTimes(1);
});
