import * as Location from 'expo-location';
import { PermissionsAndroid, Platform } from 'react-native';

import {
  askForNotifications,
  findPermissionProblem,
  requestBackgroundPermission,
} from './locationPermissions';

function permission(
  granted: boolean,
  overrides: Partial<Location.LocationPermissionResponse> = {},
): Location.LocationPermissionResponse {
  return {
    granted,
    status: granted ? Location.PermissionStatus.GRANTED : Location.PermissionStatus.DENIED,
    canAskAgain: true,
    expires: 'never',
    ...overrides,
  };
}

const coarse = permission(true, { android: { accuracy: 'coarse' } });

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(Location.getForegroundPermissionsAsync).mockResolvedValue(permission(true));
  jest.mocked(Location.requestForegroundPermissionsAsync).mockResolvedValue(permission(true));
  jest.mocked(Location.hasServicesEnabledAsync).mockResolvedValue(true);
  jest.mocked(Location.enableNetworkProviderAsync).mockResolvedValue();
  jest.mocked(Location.getBackgroundPermissionsAsync).mockResolvedValue(permission(true));
  jest.mocked(Location.requestBackgroundPermissionsAsync).mockResolvedValue(permission(true));
});

describe('findPermissionProblem', () => {
  test('finds nothing when everything is allowed, without asking', async () => {
    expect(await findPermissionProblem()).toBeNull();
    expect(Location.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
    expect(Location.requestBackgroundPermissionsAsync).not.toHaveBeenCalled();
  });

  test('asks for the location when it is not allowed yet', async () => {
    jest.mocked(Location.getForegroundPermissionsAsync).mockResolvedValue(permission(false));

    expect(await findPermissionProblem()).toBeNull();
    expect(Location.requestForegroundPermissionsAsync).toHaveBeenCalledTimes(1);
  });

  test('reports a location the user did not allow', async () => {
    jest.mocked(Location.getForegroundPermissionsAsync).mockResolvedValue(permission(false));
    jest.mocked(Location.requestForegroundPermissionsAsync).mockResolvedValue(permission(false));

    expect(await findPermissionProblem()).toBe('foregroundDenied');
  });

  test('does not ask again when the system would not show the dialog', async () => {
    jest
      .mocked(Location.getForegroundPermissionsAsync)
      .mockResolvedValue(permission(false, { canAskAgain: false }));

    expect(await findPermissionProblem()).toBe('foregroundDenied');
    expect(Location.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
  });

  test('asks to change an approximate location to a precise one', async () => {
    jest.mocked(Location.getForegroundPermissionsAsync).mockResolvedValue(coarse);

    expect(await findPermissionProblem()).toBeNull();
    expect(Location.requestForegroundPermissionsAsync).toHaveBeenCalledTimes(1);
  });

  test('an approximate location is not enough', async () => {
    jest.mocked(Location.getForegroundPermissionsAsync).mockResolvedValue(coarse);
    jest.mocked(Location.requestForegroundPermissionsAsync).mockResolvedValue(coarse);

    expect(await findPermissionProblem()).toBe('foregroundDenied');
  });

  test('turns the location on through the system dialog', async () => {
    jest.mocked(Location.hasServicesEnabledAsync).mockResolvedValue(false);

    expect(await findPermissionProblem()).toBeNull();
    expect(Location.enableNetworkProviderAsync).toHaveBeenCalledTimes(1);
  });

  test('reports the location turned off when the user refuses the dialog', async () => {
    jest.mocked(Location.hasServicesEnabledAsync).mockResolvedValue(false);
    jest.mocked(Location.enableNetworkProviderAsync).mockRejectedValue(new Error('refused'));

    expect(await findPermissionProblem()).toBe('locationOff');
  });

  test('explains the background location before asking for it', async () => {
    jest.mocked(Location.getBackgroundPermissionsAsync).mockResolvedValue(permission(false));

    expect(await findPermissionProblem()).toBe('explainBackground');
    expect(Location.requestBackgroundPermissionsAsync).not.toHaveBeenCalled();
  });
});

test('requestBackgroundPermission tells whether the user allowed it', async () => {
  expect(await requestBackgroundPermission()).toBe(true);

  jest.mocked(Location.requestBackgroundPermissionsAsync).mockResolvedValue(permission(false));

  expect(await requestBackgroundPermission()).toBe(false);
});

describe('askForNotifications', () => {
  test('asks on Android 13 and newer', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    jest.spyOn(Platform, 'Version', 'get').mockReturnValue(33);
    const request = jest.spyOn(PermissionsAndroid, 'request').mockResolvedValue('granted');

    await askForNotifications();

    expect(request).toHaveBeenCalledWith(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
  });

  test('does not ask on older Android, where notifications need no permission', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    jest.spyOn(Platform, 'Version', 'get').mockReturnValue(32);
    const request = jest.spyOn(PermissionsAndroid, 'request');

    await askForNotifications();

    expect(request).not.toHaveBeenCalled();
  });
});
