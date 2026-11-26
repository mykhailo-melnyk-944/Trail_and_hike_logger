import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/shared/ui/Button';
import { formatBytes, formatDate } from '@/shared/ui/format';
import { colors, radius, spacing, typography } from '@/shared/ui/theme';

import type { OfflineArea } from '../offlinePacks';

type Props = {
  area: OfflineArea;
  // Continuing is offered only while no other download runs.
  canResume: boolean;
  onResume: () => void;
  onDelete: () => void;
};

function stateText(area: OfflineArea): string {
  switch (area.state) {
    case 'complete':
      return `Staženo · ${formatBytes(area.bytes)}`;
    case 'downloading':
      return `Stahuje se · ${area.percentage} %`;
    default:
      return `Přerušeno · ${area.percentage} %`;
  }
}

export function OfflineAreaItem({ area, canResume, onResume, onDelete }: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.text}>
        <Text style={styles.name} numberOfLines={1}>
          {area.name}
        </Text>
        <Text style={styles.meta}>
          {formatDate(area.createdAt)} · {stateText(area)}
        </Text>
        {area.state !== 'complete' && (
          <View style={styles.track}>
            <View style={[styles.bar, { width: `${area.percentage}%` }]} />
          </View>
        )}
      </View>
      <View style={styles.actions}>
        {area.state === 'stopped' && canResume && (
          <Button title="Pokračovat" variant="secondary" onPress={onResume} />
        )}
        <Button title="Smazat" variant="danger" onPress={onDelete} />
      </View>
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
  text: {
    gap: spacing.xs,
  },
  name: {
    ...typography.heading,
    color: colors.text,
  },
  meta: {
    ...typography.caption,
    color: colors.textMuted,
  },
  track: {
    height: 6,
    overflow: 'hidden',
    borderRadius: 3,
    backgroundColor: colors.border,
  },
  bar: {
    height: '100%',
    backgroundColor: colors.primary,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
  },
});
