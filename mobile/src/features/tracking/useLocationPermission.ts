import { useState } from 'react';
import { Alert, Linking } from 'react-native';

import {
  askForNotifications,
  findPermissionProblem,
  type PermissionProblem,
  requestBackgroundPermission,
} from './locationPermissions';

// The screens of the permission flow (see PermissionPrompt).
export type PermissionStep = PermissionProblem | 'backgroundDenied';

export type LocationPermission = ReturnType<typeof useLocationPermission>;

// Runs the permission flow before a recording starts. onReady starts the recording
// and handles its own errors.
export function useLocationPermission(onReady: () => Promise<void>) {
  const [step, setStep] = useState<PermissionStep | null>(null);
  // Disables the buttons while something runs, so a double tap can't start two recordings.
  const [busy, setBusy] = useState(false);

  async function guarded(action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
    } catch (e) {
      console.warn('Location permission flow failed', e);
      Alert.alert('Oprávnění k poloze se nepodařilo ověřit', 'Zkuste to prosím znovu.');
    } finally {
      setBusy(false);
    }
  }

  async function ready() {
    setStep(null);
    await askForNotifications();
    await onReady();
  }

  // The Start button and "Zkusit znovu".
  function check() {
    return guarded(async () => {
      const problem = await findPermissionProblem();
      if (problem) {
        setStep(problem);
      } else {
        await ready();
      }
    });
  }

  function allowBackground() {
    return guarded(async () => {
      if (await requestBackgroundPermission()) {
        await ready();
      } else {
        setStep('backgroundDenied');
      }
    });
  }

  function startWithoutBackground() {
    return guarded(ready);
  }

  function dismiss() {
    setStep(null);
  }

  function openSettings() {
    Linking.openSettings().catch((e: unknown) => console.warn('Opening settings failed', e));
  }

  return { step, busy, check, allowBackground, startWithoutBackground, dismiss, openSettings };
}
