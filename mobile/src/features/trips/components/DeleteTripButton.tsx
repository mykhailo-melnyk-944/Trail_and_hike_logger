import { Pressable, StyleSheet, Text } from 'react-native';

import type { Trip } from '@/shared/types';
import { colors, radius, spacing, typography } from '@/shared/ui/theme';

import { useDeleteTrip } from '../useDeleteTrip';

type Props = {
  trip: Trip;
};

export function DeleteTripButton({ trip }: Props) {
  const { confirmDelete, deleting } = useDeleteTrip(trip);

  return (
    <Pressable
      style={[styles.button, deleting && styles.buttonDisabled]}
      onPress={confirmDelete}
      disabled={deleting}
      accessibilityRole="button"
    >
      <Text style={styles.text}>{deleting ? 'Mažu…' : 'Smazat výlet'}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    paddingVertical: spacing.sm + spacing.xs,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.danger,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  text: {
    ...typography.body,
    fontWeight: '600',
    color: colors.danger,
  },
});
