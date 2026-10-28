import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import type { Trip } from '@/shared/types';
import { colors, radius, spacing, typography } from '@/shared/ui/theme';

import { useTripForm } from '../useTripForm';
import { MAX_NOTE_LENGTH } from '../validateTripForm';

type Props = {
  trip: Trip;
  onSaved: () => void;
  onCancel: () => void;
};

export function TripForm({ trip, onSaved, onCancel }: Props) {
  const { values, errors, saving, saveError, setField, submit } = useTripForm(trip, onSaved);

  return (
    <View style={styles.card}>
      <View style={styles.field}>
        <Text style={styles.label}>Název</Text>
        <TextInput
          style={[styles.input, errors.name && styles.inputInvalid]}
          value={values.name}
          onChangeText={(text) => setField('name', text)}
          accessibilityLabel="Název"
          returnKeyType="next"
        />
        {errors.name && <Text style={styles.error}>{errors.name}</Text>}
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Poznámka</Text>
        <TextInput
          style={[styles.input, styles.noteInput, errors.note && styles.inputInvalid]}
          value={values.note}
          onChangeText={(text) => setField('note', text)}
          accessibilityLabel="Poznámka"
          multiline
          textAlignVertical="top"
        />
        <Text style={styles.counter}>
          {values.note.trim().length} / {MAX_NOTE_LENGTH}
        </Text>
        {errors.note && <Text style={styles.error}>{errors.note}</Text>}
      </View>

      {saveError && <Text style={styles.error}>{saveError}</Text>}

      <View style={styles.buttons}>
        <Pressable
          style={[styles.button, styles.secondaryButton]}
          onPress={onCancel}
          disabled={saving}
          accessibilityRole="button"
        >
          <Text style={styles.secondaryButtonText}>Zrušit</Text>
        </Pressable>
        <Pressable
          style={[styles.button, saving && styles.buttonDisabled]}
          onPress={submit}
          disabled={saving}
          accessibilityRole="button"
        >
          <Text style={styles.buttonText}>{saving ? 'Ukládám…' : 'Uložit'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    backgroundColor: colors.surface,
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
    backgroundColor: colors.background,
  },
  noteInput: {
    minHeight: 120,
  },
  inputInvalid: {
    borderColor: colors.danger,
  },
  counter: {
    ...typography.caption,
    color: colors.textMuted,
    alignSelf: 'flex-end',
  },
  error: {
    ...typography.caption,
    color: colors.danger,
  },
  buttons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
  },
  button: {
    paddingVertical: spacing.sm + spacing.xs,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    ...typography.body,
    fontWeight: '600',
    color: colors.onPrimary,
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: colors.border,
  },
  secondaryButtonText: {
    ...typography.body,
    fontWeight: '600',
    color: colors.text,
  },
});
