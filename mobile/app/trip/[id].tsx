import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { DeleteTripButton } from '@/features/trips/components/DeleteTripButton';
import { TripForm } from '@/features/trips/components/TripForm';
import { TripSummary } from '@/features/trips/components/TripSummary';
import { useTrip } from '@/features/trips/useTrip';
import { colors, radius, spacing, typography } from '@/shared/ui/theme';

export default function TripDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { trip, pointCount, loading, error, reload } = useTrip(id);
  const [editing, setEditing] = useState(false);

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
        <Pressable style={styles.button} onPress={reload} accessibilityRole="button">
          <Text style={styles.buttonText}>Zkusit znovu</Text>
        </Pressable>
      </View>
    );
  }

  if (!trip) {
    return (
      <View style={styles.center}>
        <Text style={styles.message}>Výlet nebyl nalezen. Možná byl mezitím smazán.</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {editing ? (
        <TripForm
          trip={trip}
          onSaved={() => {
            setEditing(false);
            void reload();
          }}
          onCancel={() => setEditing(false)}
        />
      ) : (
        <>
          <TripSummary trip={trip} pointCount={pointCount} />
          <Pressable
            style={styles.button}
            onPress={() => setEditing(true)}
            accessibilityRole="button"
          >
            <Text style={styles.buttonText}>Upravit název a poznámku</Text>
          </Pressable>
          <DeleteTripButton trip={trip} />
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.md,
    padding: spacing.md,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.lg,
  },
  message: {
    ...typography.body,
    color: colors.textMuted,
    textAlign: 'center',
  },
  button: {
    alignItems: 'center',
    paddingVertical: spacing.sm + spacing.xs,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
  },
  buttonText: {
    ...typography.body,
    fontWeight: '600',
    color: colors.onPrimary,
  },
});
