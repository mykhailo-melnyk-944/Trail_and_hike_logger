import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RouteSummaryCard } from '@/features/tracking/components/RouteSummaryCard';
import { useRecordingSummary } from '@/features/tracking/useRecordingSummary';
import { Button } from '@/shared/ui/Button';
import { colors, radius, spacing, typography } from '@/shared/ui/theme';

export default function RecordingSummaryScreen() {
  const {
    loading,
    loadError,
    recorded,
    measure,
    name,
    setName,
    nameError,
    busy,
    save,
    confirmDiscard,
  } = useRecordingSummary();
  const insets = useSafeAreaInsets();

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (!recorded) {
    return (
      <View style={styles.center}>
        <Text style={styles.message}>
          {loadError ?? 'Není tu žádný zastavený záznam, který by šlo uložit.'}
        </Text>
      </View>
    );
  }

  return (
    // Keeps the buttons above the Android navigation bar (see the trip detail screen).
    <ScrollView
      contentContainerStyle={[styles.container, { paddingBottom: spacing.md + insets.bottom }]}
      keyboardShouldPersistTaps="handled"
    >
      <RouteSummaryCard
        measure={measure}
        durationMs={recorded.trip.durationMs}
        summary={recorded.summary}
      />
      {recorded.summary.pointCount === 0 && (
        <Text style={styles.hint}>Záznam neobsahuje žádné body trasy.</Text>
      )}

      <View style={styles.field}>
        <Text style={styles.label}>Název výletu</Text>
        <TextInput
          style={[styles.input, nameError !== null && styles.inputInvalid]}
          value={name}
          onChangeText={setName}
          accessibilityLabel="Název výletu"
          returnKeyType="done"
          onSubmitEditing={save}
        />
        {nameError !== null && <Text style={styles.error}>{nameError}</Text>}
      </View>

      <Button title="Uložit výlet" onPress={save} disabled={busy} />
      <Button title="Zahodit záznam" variant="danger" onPress={confirmDiscard} disabled={busy} />
    </ScrollView>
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
  container: {
    gap: spacing.md,
    padding: spacing.md,
  },
  message: {
    ...typography.body,
    color: colors.textMuted,
    textAlign: 'center',
  },
  hint: {
    ...typography.body,
    color: colors.warning,
  },
  field: {
    gap: spacing.xs,
  },
  label: {
    ...typography.body,
    color: colors.textMuted,
  },
  input: {
    ...typography.body,
    color: colors.text,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm + spacing.xs,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  inputInvalid: {
    borderColor: colors.danger,
  },
  error: {
    ...typography.caption,
    color: colors.danger,
  },
});
