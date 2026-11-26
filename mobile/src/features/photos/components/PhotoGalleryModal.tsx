import { FlatList, Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Photo } from '@/shared/types';
import { Button } from '@/shared/ui/Button';
import { colors, radius, spacing, typography } from '@/shared/ui/theme';

type Props = {
  photos: Photo[];
  onSelect: (photo: Photo) => void;
  onClose: () => void;
};

// Photos taken at one place, which zooming in on the map can't pull apart.
export function PhotoGalleryModal({ photos, onSelect, onClose }: Props) {
  const insets = useSafeAreaInsets();

  return (
    // Drawn behind both system bars on every Android version; the insets keep the content clear of them.
    <Modal
      visible
      animationType="slide"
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
        <Text style={styles.title}>Fotky z jednoho místa ({photos.length})</Text>
        <FlatList
          data={photos}
          keyExtractor={(photo) => photo.id}
          numColumns={3}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.grid}
          renderItem={({ item }) => (
            <Pressable
              style={styles.cell}
              onPress={() => onSelect(item)}
              accessibilityRole="button"
              accessibilityLabel={item.caption ?? 'Fotka'}
            >
              <Image source={{ uri: item.uri }} style={styles.image} />
            </Pressable>
          )}
        />
        <Button title="Zavřít" variant="secondary" onPress={onClose} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.background,
  },
  title: {
    ...typography.heading,
    color: colors.text,
  },
  grid: {
    gap: spacing.sm,
  },
  row: {
    gap: spacing.sm,
  },
  // A third of the row each; the grid keeps the gaps between them.
  cell: {
    flex: 1 / 3,
    aspectRatio: 1,
    overflow: 'hidden',
    borderRadius: radius.sm,
    backgroundColor: colors.border,
  },
  image: {
    width: '100%',
    height: '100%',
  },
});
