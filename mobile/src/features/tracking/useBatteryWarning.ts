import { useFocusEffect } from 'expo-router';
import Storage from 'expo-sqlite/kv-store';
import { useCallback, useState } from 'react';
import { AppState } from 'react-native';

import { isBatteryOptimized, openBatterySettings } from './batteryOptimization';

const DISMISSED_KEY = 'batteryWarningDismissed';

// The warning before Start that battery saving may stop a recording. Checked again whenever the
// screen is shown and when the user comes back from the settings.
export function useBatteryWarning() {
  const [optimized, setOptimized] = useState(isBatteryOptimized);
  // "Nepřipomínat": the user knows and keeps the optimization on.
  const [dismissed, setDismissed] = useState(() => Storage.getItemSync(DISMISSED_KEY) === 'true');

  useFocusEffect(
    useCallback(() => {
      setOptimized(isBatteryOptimized());
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') {
          setOptimized(isBatteryOptimized());
        }
      });
      return () => subscription.remove();
    }, []),
  );

  return {
    visible: optimized && !dismissed,
    openSettings: () => {
      openBatterySettings().catch((e: unknown) =>
        console.warn('Opening battery settings failed', e),
      );
    },
    dismiss: () => {
      Storage.setItemSync(DISMISSED_KEY, 'true');
      setDismissed(true);
    },
  };
}
