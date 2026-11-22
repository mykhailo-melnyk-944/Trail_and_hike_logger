import { useState } from 'react';
import { Image, Modal, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Photo } from '@/shared/types';
import { Button } from '@/shared/ui/Button';
import { colors, radius, spacing, typography } from '@/shared/ui/theme';

import { CAPTION_MAX_LENGTH } from '../addPhoto';

type Props = {
  photo: Photo;
  busy: boolean;
  onSaveCaption: (caption: string) => void;
  onDelete: () => void;
  onClose: () => void;
};

// A photo opened from the map: the image, its caption that can be changed, and deleting.
export function PhotoPreviewModal({ photo, busy, onSaveCaption, onDelete, onClose }: Props) {
  const [caption, setCaption] = useState(photo.caption ?? '');
  const changed = caption.trim() !== (photo.caption ?? '');
  const insets = useSafeAreaInsets();

  return (
    // Drawn behind both system bars on every Android version; the insets keep the content clear of them.
    <Modal
      visible
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.container,
          { paddingTop: spacing.md + insets.top, paddingBottom: spacing.md + insets.bottom },
        ]}
      >
        <Image source={{ uri: photo.uri }} style={styles.image} resizeMode="contain" />
        <Text style={styles.time}>
          {new Date(photo.takenAt).toLocaleString('cs-CZ', {
            day: 'numeric',
            month: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
          })}
        </Text>
        <TextInput
          style={styles.input}
          value={caption}
          onChangeText={setCaption}
          accessibilityLabel="Poznámka k fotce"
          placeholder="Bez poznámky"
          maxLength={CAPTION_MAX_LENGTH}
          multiline
          textAlignVertical="top"
        />
        {changed && (
          <Button title="Uložit poznámku" onPress={() => onSaveCaption(caption)} disabled={busy} />
        )}
        <View style={styles.buttons}>
          <View style={styles.button}>
            <Button title="Smazat fotku" variant="danger" onPress={onDelete} disabled={busy} />
          </View>
          <View style={styles.button}>
            <Button title="Zavřít" variant="secondary" onPress={onClose} disabled={busy} />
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
  time: {
    ...typography.caption,
    color: colors.textMuted,
  },
  input: {
    ...typography.body,
    minHeight: 64,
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
