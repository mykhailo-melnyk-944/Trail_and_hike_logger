// Test-only helpers for the expo-location mock registered in jest.setup.ts.
import * as Location from 'expo-location';

export function permission(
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

// Everything allowed and turned on; location updates start and stop without errors.
export function mockLocationAllowed(): void {
  jest.mocked(Location.getForegroundPermissionsAsync).mockResolvedValue(permission(true));
  jest.mocked(Location.requestForegroundPermissionsAsync).mockResolvedValue(permission(true));
  jest.mocked(Location.hasServicesEnabledAsync).mockResolvedValue(true);
  jest.mocked(Location.enableNetworkProviderAsync).mockResolvedValue();
  jest.mocked(Location.getBackgroundPermissionsAsync).mockResolvedValue(permission(true));
  jest.mocked(Location.requestBackgroundPermissionsAsync).mockResolvedValue(permission(true));
  jest.mocked(Location.startLocationUpdatesAsync).mockResolvedValue();
  jest.mocked(Location.stopLocationUpdatesAsync).mockResolvedValue();
  jest.mocked(Location.hasStartedLocationUpdatesAsync).mockResolvedValue(false);
}
