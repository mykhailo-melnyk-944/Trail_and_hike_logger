import * as Haptics from 'expo-haptics';

// A short vibration confirms that Start, Pauza, Pokračovat or Stop really happened, for when the
// screen is hard to read: in the sun, with gloves, or with the phone going back into a pocket.
// Given only after the action succeeded. A phone without a vibration motor just stays still.

export function confirmRecordingStarted(): void {
  buzz(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
}

export function confirmRecordingPaused(): void {
  buzz(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium));
}

export function confirmRecordingStopped(): void {
  buzz(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy));
}

function buzz(vibrate: () => Promise<void>): void {
  vibrate().catch((e: unknown) => console.warn('Haptic feedback failed', e));
}
