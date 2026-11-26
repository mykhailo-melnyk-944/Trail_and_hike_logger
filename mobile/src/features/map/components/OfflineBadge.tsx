import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, typography } from '@/shared/ui/theme';

import { useOnlineStatus } from '../useOnlineStatus';

// Shown in the screen header while the map server can't be reached. Nothing is shown while online
// or before the first check, so a slow start doesn't flash "Offline".
export function OfflineBadge() {
  const online = useOnlineStatus();
  if (online !== false) {
    return null;
  }
  return (
    <View
      style={styles.badge}
      accessibilityRole="text"
      accessibilityLabel="Offline: mapa ukazuje jen stažené a dříve zobrazené oblasti"
    >
      <MaterialCommunityIcons name="cloud-off-outline" size={16} color={colors.onPrimary} />
      <Text style={styles.text}>Offline</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginRight: spacing.md,
    paddingVertical: 2,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.sm,
    backgroundColor: colors.textMuted,
  },
  text: {
    ...typography.caption,
    color: colors.onPrimary,
    fontWeight: '600',
  },
});
