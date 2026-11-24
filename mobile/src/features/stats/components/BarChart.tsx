import { StyleSheet, Text, View } from 'react-native';

import { formatDistance } from '@/shared/ui/format';
import { colors, radius, spacing, typography } from '@/shared/ui/theme';

import type { Bar } from '../stats';

type Props = {
  title: string;
  bars: Bar[];
};

// Horizontal bars, the longest one fills the whole width.
export function BarChart({ title, bars }: Props) {
  const max = Math.max(...bars.map((bar) => bar.value), 1);

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{title}</Text>
      {bars.map((bar) => (
        <View key={bar.label} style={styles.row}>
          <Text style={styles.label}>{bar.label}</Text>
          <View style={styles.track}>
            <View style={[styles.bar, { width: `${(bar.value / max) * 100}%` }]} />
          </View>
          <Text style={styles.value}>{formatDistance(bar.value)}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  title: {
    ...typography.body,
    fontWeight: '600',
    color: colors.text,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  label: {
    ...typography.caption,
    width: 72,
    color: colors.textMuted,
  },
  track: {
    flex: 1,
    height: 12,
    borderRadius: radius.sm,
    backgroundColor: colors.background,
    overflow: 'hidden',
  },
  bar: {
    height: '100%',
    backgroundColor: colors.primary,
  },
  value: {
    ...typography.caption,
    width: 64,
    textAlign: 'right',
    color: colors.text,
  },
});
