import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { Photo } from '@/shared/types';
import { colors, radius, spacing, typography } from '@/shared/ui/theme';

type Props = {
  photos: Photo[];
  onSelect: (photo: Photo) => void;
};

// All photos of the trip in a row. Also reaches photos without a place on the map, e.g. ones
// picked from the gallery that had neither a matching time nor a position.
export function PhotoStrip({ photos, onSelect }: Props) {
  if (photos.length === 0) {
    return null;
  }
  const withoutPlace = photos.filter((photo) => photo.latitude === null).length;
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Fotky ({photos.length})</Text>
      <ScrollView horizontal contentContainerStyle={styles.row}>
        {photos.map((photo) => (
          <Pressable
            key={photo.id}
            onPress={() => onSelect(photo)}
            accessibilityRole="imagebutton"
            accessibilityLabel={photo.caption ?? 'Fotka'}
          >
            <Image source={{ uri: photo.uri }} style={styles.thumbnail} />
          </Pressable>
        ))}
      </ScrollView>
      {withoutPlace > 0 && (
        <Text style={styles.hint}>Bez místa na trase (není na mapě): {withoutPlace}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  title: {
    ...typography.heading,
    color: colors.text,
  },
  row: {
    gap: spacing.sm,
  },
  thumbnail: {
    width: 88,
    height: 88,
    borderRadius: radius.sm,
    backgroundColor: colors.border,
  },
  hint: {
    ...typography.caption,
    color: colors.textMuted,
  },
});
