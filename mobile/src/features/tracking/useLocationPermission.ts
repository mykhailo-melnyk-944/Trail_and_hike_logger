import { useRef, useState } from 'react';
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
  // The background location is explained and asked for once while the screen lives (in practice
  // once per app run), not again before every Pokračovat.
  const backgroundAnswered = useRef(false);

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
      if (problem === null || (problem === 'explainBackground' && backgroundAnswered.current)) {
        await ready();
      } else {
        setStep(problem);
      }
    });
  }

  function allowBackground() {
    backgroundAnswered.current = true;
    return guarded(async () => {
      if (await requestBackgroundPermission()) {
        await ready();
      } else {
        setStep('backgroundDenied');
      }
    });
  }

  function startWithoutBackground() {
    backgroundAnswered.current = true;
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
