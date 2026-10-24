import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';

import { PlaceholderScreen } from '@/shared/ui/PlaceholderScreen';
import { colors, radius, spacing, typography } from '@/shared/ui/theme';

export default function TripsScreen() {
  return (
    <PlaceholderScreen description="Tady bude seznam uložených výletů.">
      {/* Temporary until the trip list exists, so the detail screen can be opened. */}
      <Link href="/trip/demo" asChild>
        <Pressable style={styles.button} accessibilityRole="button">
          <Text style={styles.buttonText}>Ukázkový detail výletu</Text>
        </Pressable>
      </Link>
    </PlaceholderScreen>
  );
}

const styles = StyleSheet.create({
  button: {
    paddingVertical: spacing.sm + spacing.xs,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
  },
  buttonText: {
    ...typography.body,
    fontWeight: '600',
    color: colors.onPrimary,
  },
});
