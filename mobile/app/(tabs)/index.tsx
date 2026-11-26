import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { ActivityFilterBar } from '@/features/trips/components/ActivityFilterBar';
import { TripListItem } from '@/features/trips/components/TripListItem';
import { useTrips } from '@/features/trips/useTrips';
import { colors, radius, spacing, typography } from '@/shared/ui/theme';

export default function TripsScreen() {
  const { trips, hasTrips, filter, setFilter, loading, refreshing, error, refresh, addSampleTrip } =
    useTrips();

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.message}>{error}</Text>
        <Pressable style={styles.button} onPress={refresh} accessibilityRole="button">
          <Text style={styles.buttonText}>Zkusit znovu</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <FlatList
      data={trips}
      keyExtractor={(trip) => trip.id}
      renderItem={({ item }) => <TripListItem trip={item} />}
      onRefresh={refresh}
      refreshing={refreshing}
      contentContainerStyle={trips.length === 0 ? styles.emptyContainer : styles.list}
      ListHeaderComponent={
        <View style={styles.header}>
          {__DEV__ && (
            <Pressable style={styles.devButton} onPress={addSampleTrip} accessibilityRole="button">
              <Text style={styles.devButtonText}>Vložit ukázkový výlet (dev)</Text>
            </Pressable>
          )}
          {hasTrips && <ActivityFilterBar value={filter} onChange={setFilter} />}
        </View>
      }
      ListEmptyComponent={
        hasTrips ? (
          <View style={styles.center}>
            <Text style={styles.message}>Žádný výlet s touto aktivitou.</Text>
          </View>
        ) : (
          <View style={styles.center}>
            <Text style={styles.emptyTitle}>Zatím žádné výlety</Text>
            <Text style={styles.message}>Nahrajte svůj první výlet na kartě Nahrávání.</Text>
          </View>
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.sm,
    padding: spacing.md,
  },
  // flexGrow lets the empty state fill the screen, so it can be centered and pulled to refresh.
  emptyContainer: {
    flexGrow: 1,
    padding: spacing.md,
  },
  header: {
    gap: spacing.sm,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.lg,
  },
  emptyTitle: {
    ...typography.heading,
    color: colors.text,
  },
  message: {
    ...typography.body,
    color: colors.textMuted,
    textAlign: 'center',
  },
  button: {
    paddingVertical: spacing.sm + spacing.xs,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
  },
  devButton: {
    alignItems: 'center',
    padding: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.textMuted,
  },
  devButtonText: {
    ...typography.caption,
    color: colors.textMuted,
  },
  buttonText: {
    ...typography.body,
    fontWeight: '600',
    color: colors.onPrimary,
  },
});
