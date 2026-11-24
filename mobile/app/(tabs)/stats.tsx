import { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BarChart } from '@/features/stats/components/BarChart';
import { distanceByActivity, distanceByWeek, getTotals } from '@/features/stats/stats';
import { activityLabels } from '@/features/trips/labels';
import { useTrips } from '@/features/trips/useTrips';
import { formatDistance, formatDuration } from '@/shared/ui/format';
import { colors, radius, spacing, typography } from '@/shared/ui/theme';

export default function StatsScreen() {
  const { trips, loading, error } = useTrips();
  const [now] = useState(Date.now);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (error || trips.length === 0) {
    return (
      <View style={styles.center}>
        <Text style={styles.message}>{error ?? 'Statistiky se ukážou po prvním výletu.'}</Text>
      </View>
    );
  }

  const totals = getTotals(trips);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.grid}>
        <Tile label="Výlety" value={String(totals.count)} />
        <Tile label="Vzdálenost" value={formatDistance(totals.distanceMeters)} />
        <Tile label="Čas" value={formatDuration(totals.durationMs)} />
        <Tile label="Nejdelší" value={formatDistance(totals.longestMeters)} />
      </View>
      <BarChart title="Posledních 6 týdnů" bars={distanceByWeek(trips, now, 6)} />
      <BarChart title="Podle aktivity" bars={distanceByActivity(trips, activityLabels)} />
    </ScrollView>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.tile}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    backgroundColor: colors.background,
  },
  message: {
    ...typography.body,
    color: colors.textMuted,
    textAlign: 'center',
  },
  container: {
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.background,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  tile: {
    flexBasis: '45%',
    flexGrow: 1,
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  label: {
    ...typography.caption,
    color: colors.textMuted,
  },
  value: {
    ...typography.heading,
    color: colors.text,
  },
});
