import { useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TerrainView } from '@/features/map/terrain/components/TerrainView';
import { useTrip } from '@/features/trips/useTrip';
import { colors, spacing, typography } from '@/shared/ui/theme';

export default function Trip3dScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { trip, points, loading, error } = useTrip(id);
  const insets = useSafeAreaInsets();

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (error || !trip) {
    return (
      <View style={styles.center}>
        <Text style={styles.message}>
          {error ?? 'Výlet nebyl nalezen. Možná byl mezitím smazán.'}
        </Text>
      </View>
    );
  }

  return (
    // Edge-to-edge: the map attribution must stay above the Android navigation bar.
    <View style={[styles.container, { paddingBottom: insets.bottom }]}>
      <TerrainView points={points} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  message: {
    ...typography.body,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
