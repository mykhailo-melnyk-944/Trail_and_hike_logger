import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Trip } from '@/shared/types';
import { formatDate, formatDistance, formatDuration } from '@/shared/ui/format';
import { colors, radius, spacing, typography } from '@/shared/ui/theme';

type Props = {
  trip: Trip;
};

export function TripListItem({ trip }: Props) {
  return (
    <Link href={{ pathname: '/trip/[id]', params: { id: trip.id } }} asChild>
      <Pressable style={styles.card} accessibilityRole="button">
        <Text style={styles.name} numberOfLines={1}>
          {trip.name}
        </Text>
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
  name: {
    ...typography.heading,
    color: colors.text,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  meta: {
    ...typography.caption,
    color: colors.textMuted,
  },
});
