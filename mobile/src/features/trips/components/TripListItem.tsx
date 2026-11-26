import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Trip } from '@/shared/types';
import { formatDate, formatDistance, formatDuration } from '@/shared/ui/format';
import { colors, radius, spacing, typography } from '@/shared/ui/theme';

import { activityIcons, activityLabels } from '../labels';

type Props = {
  trip: Trip;
};

export function TripListItem({ trip }: Props) {
  return (
    <Link href={{ pathname: '/trip/[id]', params: { id: trip.id } }} asChild>
      <Pressable style={styles.card} accessibilityRole="button">
        <View style={styles.title}>
          <MaterialCommunityIcons
            name={activityIcons[trip.activityType]}
            size={20}
            color={colors.primary}
            accessibilityLabel={activityLabels[trip.activityType]}
          />
          <Text style={styles.name} numberOfLines={1}>
            {trip.name}
          </Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.meta}>{formatDate(trip.startedAt)}</Text>
          <Text style={styles.meta}>{formatDistance(trip.distanceMeters)}</Text>
          <Text style={styles.meta}>{formatDuration(trip.durationMs)}</Text>
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  title: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  name: {
    ...typography.heading,
    color: colors.text,
    flexShrink: 1,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  // Body size rather than caption: the list is also read outdoors.
  meta: {
    ...typography.body,
    color: colors.textMuted,
  },
});
