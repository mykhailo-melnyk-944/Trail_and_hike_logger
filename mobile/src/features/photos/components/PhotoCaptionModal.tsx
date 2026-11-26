import { useState } from 'react';
import { Image, Modal, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/shared/ui/Button';
import { colors, radius, spacing, typography } from '@/shared/ui/theme';

import { CAPTION_MAX_LENGTH } from '../addPhoto';

type Props = {
  imageUri: string;
  saving: boolean;
  onSave: (caption: string) => void;
  onCancel: () => void;
};

// Preview of the picked photo with a field for its caption. Rendered only while a photo is picked,
// so each photo starts with an empty caption.
export function PhotoCaptionModal({ imageUri, saving, onSave, onCancel }: Props) {
  const [caption, setCaption] = useState('');
  const insets = useSafeAreaInsets();

  return (
    // Drawn behind both system bars on every Android version; the insets keep the content clear of them.
    <Modal
      testID="photo-caption-modal"
      visible
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      // The Android back button closes the window like Zrušit, but not while the photo is being
      // saved: the save would go on unseen and the user could start adding another photo.
      onRequestClose={() => {
        if (!saving) {
          onCancel();
        }
      }}
    >
      <View
        style={[
          styles.container,
          { paddingTop: spacing.md + insets.top, paddingBottom: spacing.md + insets.bottom },
        ]}
      >
        <Image source={{ uri: imageUri }} style={styles.image} resizeMode="contain" />
        <Text style={styles.label}>Poznámka k fotce</Text>
        <TextInput
          style={styles.input}
          value={caption}
          onChangeText={setCaption}
          accessibilityLabel="Poznámka k fotce"
          placeholder="Nepovinné"
          maxLength={CAPTION_MAX_LENGTH}
          multiline
          textAlignVertical="top"
        />
        <View style={styles.buttons}>
          <View style={styles.button}>
            <Button title="Zrušit" variant="secondary" onPress={onCancel} disabled={saving} />
          </View>
          <View style={styles.button}>
            <Button
              title={saving ? 'Ukládám…' : 'Uložit fotku'}
              onPress={() => onSave(caption)}
              disabled={saving}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.background,
  },
  image: {
    flex: 1,
    borderRadius: radius.md,
    backgroundColor: colors.border,
  },
  label: {
    ...typography.body,
    color: colors.textMuted,
  },
  input: {
    ...typography.body,
    minHeight: 80,
    color: colors.text,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm + spacing.xs,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  buttons: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  button: {
    flex: 1,
  },
});
