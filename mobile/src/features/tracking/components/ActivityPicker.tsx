import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { activityIcons } from '@/features/trips/labels';
import { colors, radius, spacing, typography } from '@/shared/ui/theme';

import { ACTIVITY_PROFILES, RECORDED_ACTIVITIES, type RecordedActivity } from '../activityProfiles';

type Props = {
  value: RecordedActivity;
  onChange: (activity: RecordedActivity) => void;
  disabled?: boolean;
};

// Three buttons side by side, one of them chosen.
export function ActivityPicker({ value, onChange, disabled }: Props) {
  return (
    <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel="Typ aktivity">
      {RECORDED_ACTIVITIES.map((activity) => {
        const selected = activity === value;
        const color = selected ? colors.onPrimary : colors.text;
        return (
          <Pressable
            key={activity}
            style={[styles.option, selected && styles.selected]}
            onPress={() => onChange(activity)}
            disabled={disabled}
            accessibilityRole="radio"
            // Without it the icon's font glyph would become part of the name.
            accessibilityLabel={ACTIVITY_PROFILES[activity].label}
            accessibilityState={{ checked: selected, disabled }}
          >
            <MaterialCommunityIcons name={activityIcons[activity]} size={24} color={color} />
            <Text style={[styles.label, { color }]}>{ACTIVITY_PROFILES[activity].label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignSelf: 'stretch',
  },
  option: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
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
    ...typography.body,
    fontWeight: '600',
  },
});
