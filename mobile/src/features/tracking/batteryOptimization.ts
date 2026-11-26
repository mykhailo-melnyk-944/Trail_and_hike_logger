import { requireOptionalNativeModule } from 'expo';
import { Linking, Platform } from 'react-native';

type BatteryOptimizationModule = { isOptimized(): boolean };

// Whether Android may limit the app to save battery (modules/battery-optimization). Some phones,
// e.g. from Xiaomi, Huawei or Samsung, then stop a recording in the background after a while.
// False where it can't be known: outside Android or in a build without the module.
export function isBatteryOptimized(): boolean {
  if (Platform.OS !== 'android') {
    return false;
  }
  const module = requireOptionalNativeModule<BatteryOptimizationModule>('BatteryOptimization');
  return module?.isOptimized() ?? false;
}

// The system list of apps and their battery optimization, where the user can turn it off for
// Stopa. Asking directly with a system dialog would need a permission Google Play restricts.
export async function openBatterySettings(): Promise<void> {
  try {
    await Linking.sendIntent('android.settings.IGNORE_BATTERY_OPTIMIZATION_SETTINGS');
  } catch {
    // Some phones don't have that screen; the app's own settings have a battery section.
    await Linking.openSettings();
  }
}
