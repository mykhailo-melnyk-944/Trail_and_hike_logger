import { StyleSheet, Text, View } from 'react-native';

import { formatAltitude, formatDistance, formatDuration, formatPace } from '@/shared/ui/format';
import { colors, radius, spacing, typography } from '@/shared/ui/theme';

import type { RouteSummary } from '../routeSummary';

type Props = {
  durationMs: number;
  summary: RouteSummary;
};

export function RouteSummaryCard({ durationMs, summary }: Props) {
  return (
    <View style={styles.card}>
      <Row label="Čas" value={formatDuration(durationMs)} />
      <Row label="Vzdálenost" value={formatDistance(summary.distanceMeters)} />
      <Row label="Tempo" value={formatPace(summary.paceSecondsPerKm)} />
      <Row label="Stoupání" value={formatAltitude(summary.elevationGain)} />
      <Row label="Klesání" value={formatAltitude(summary.elevationLoss)} />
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
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  label: {
    ...typography.body,
    color: colors.textMuted,
  },
  value: {
    ...typography.body,
    color: colors.text,
  },
});
