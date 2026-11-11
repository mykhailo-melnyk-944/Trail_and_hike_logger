import * as Location from 'expo-location';
import { PermissionsAndroid, Platform } from 'react-native';

// Why a recording can't start right away; each one gets its own screen (see PermissionPrompt).
// 'explainBackground' doesn't block recording: the app explains it, asks, and records either way,
// because the foreground service may use the location with the "while using the app" permission.
export type PermissionProblem = 'foregroundDenied' | 'locationOff' | 'explainBackground';

export async function findPermissionProblem(): Promise<PermissionProblem | null> {
  if (!(await ensurePreciseLocation())) {
    return 'foregroundDenied';
  }
  if (!(await ensureLocationOn())) {
    return 'locationOff';
  }
  const background = await Location.getBackgroundPermissionsAsync();
  return background.granted ? null : 'explainBackground';
}

export async function requestBackgroundPermission(): Promise<boolean> {
  const answer = await Location.requestBackgroundPermissionsAsync();
  return answer.granted;
}

// Android 13+ doesn't show the recording's persistent notification until notifications are allowed.
// Recording works either way, so the answer doesn't matter and a failure only gets logged.
export async function askForNotifications(): Promise<void> {
  if (Platform.OS !== 'android' || Platform.Version < 33) {
    return;
  }
  try {
    await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
  } catch (e) {
    console.warn('Asking for notifications failed', e);
  }
}

// Android 12+ lets the user share only an approximate location (to about 2 km). The point filter
// would throw away every such fix, so recording needs the precise one.
function isPrecise(permission: Location.LocationPermissionResponse): boolean {
  return permission.granted && permission.android?.accuracy !== 'coarse';
}

async function ensurePreciseLocation(): Promise<boolean> {
  const current = await Location.getForegroundPermissionsAsync();
  if (isPrecise(current)) {
    return true;
  }
  // After "don't ask again" the system shows no dialog; only the settings can change it.
  if (!current.canAskAgain) {
    return false;
  }
  return isPrecise(await Location.requestForegroundPermissionsAsync());
}

async function ensureLocationOn(): Promise<boolean> {
  if (await Location.hasServicesEnabledAsync()) {
    return true;
  }
  try {
    // Android shows the system dialog that turns the location on with one tap.
    await Location.enableNetworkProviderAsync();
    return true;
  } catch {
    // Rejected when the user says no in the dialog.
    return false;
  }
}
