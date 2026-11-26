import { Pressable, StyleSheet, Text, View } from 'react-native';

import { RECORDED_ACTIVITIES } from '@/features/tracking/activityProfiles';
import { colors, radius, spacing, typography } from '@/shared/ui/theme';

import type { ActivityFilter } from '../filterTrips';
import { activityLabels } from '../labels';

const OPTIONS: { value: ActivityFilter; label: string }[] = [
  { value: 'all', label: 'Vše' },
  ...RECORDED_ACTIVITIES.map((activity) => ({ value: activity, label: activityLabels[activity] })),
];

type Props = {
  value: ActivityFilter;
  onChange: (filter: ActivityFilter) => void;
};

// A row of chips above the trip list; one is always chosen.
export function ActivityFilterBar({ value, onChange }: Props) {
  return (
    <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel="Filtr aktivity">
      {OPTIONS.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            style={[styles.chip, selected && styles.selected]}
            onPress={() => onChange(option.value)}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityState={{ checked: selected }}
          >
            <Text style={[styles.label, selected && styles.selectedLabel]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  selected: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  label: {
    ...typography.caption,
    color: colors.text,
  },
  selectedLabel: {
    color: colors.onPrimary,
  },
});
