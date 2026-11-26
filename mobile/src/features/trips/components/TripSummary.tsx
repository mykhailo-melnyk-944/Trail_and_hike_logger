import { StyleSheet, Text, View } from 'react-native';

import type { Trip } from '@/shared/types';
import {
  formatDate,
  formatDistance,
  formatDuration,
  formatPace,
  formatSpeed,
  formatTime,
} from '@/shared/ui/format';
import { colors, radius, spacing, typography } from '@/shared/ui/theme';

import { activityLabels } from '../labels';
import type { TripStats } from '../tripStats';

type Props = {
  trip: Trip;
  pointCount: number;
  stats: TripStats;
};

export function TripSummary({ trip, pointCount, stats }: Props) {
  const time =
    trip.endedAt === null
      ? `od ${formatTime(trip.startedAt)}`
      : `${formatTime(trip.startedAt)} – ${formatTime(trip.endedAt)}`;

  return (
    <View style={styles.card}>
      <Text style={styles.name}>{trip.name}</Text>
      {trip.status !== 'finished' && (
        <Text style={styles.warning}>Záznam tohoto výletu nebyl dokončen.</Text>
      )}
      <Row label="Datum" value={formatDate(trip.startedAt)} />
      <Row label="Čas" value={time} />
      <Row label="Aktivita" value={activityLabels[trip.activityType]} />
      <Row label="Vzdálenost" value={formatDistance(trip.distanceMeters)} />
      <Row label="Doba" value={formatDuration(trip.durationMs)} />
      {stats.measure === 'speed' ? (
        <>
          <Row label="Ø rychlost" value={formatSpeed(stats.averageSpeedMps)} />
          <Row label="Max. rychlost" value={formatSpeed(stats.maxSpeedMps)} />
        </>
      ) : (
        <Row label="Tempo" value={formatPace(stats.paceSecondsPerKm)} />
      )}
      <Row label="Body trasy" value={String(pointCount)} />
      {trip.note !== null && (
        <View style={styles.note}>
          <Text style={styles.label}>Poznámka</Text>
          <Text style={styles.value}>{trip.note}</Text>
        </View>
      )}
    </View>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  name: {
    ...typography.title,
    color: colors.text,
  },
  warning: {
    ...typography.body,
    color: colors.warning,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  note: {
    gap: spacing.xs,
    paddingTop: spacing.sm,
  },
  label: {
    ...typography.body,
    color: colors.textMuted,
  },
  value: {
    ...typography.body,
    color: colors.text,
    flexShrink: 1,
  },
});
