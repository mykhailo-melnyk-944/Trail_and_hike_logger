import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ExportGpxButton } from '@/features/gpx/components/ExportGpxButton';
import { TripRouteMap } from '@/features/map/components/TripRouteMap';
import { PhotoCaptionModal } from '@/features/photos/components/PhotoCaptionModal';
import { PhotoGalleryModal } from '@/features/photos/components/PhotoGalleryModal';
import { PhotoMarkers } from '@/features/photos/components/PhotoMarkers';
import { PhotoPreviewModal } from '@/features/photos/components/PhotoPreviewModal';
import { PhotoStrip } from '@/features/photos/components/PhotoStrip';
import { useAddPhoto } from '@/features/photos/useAddPhoto';
import { useTripPhotos } from '@/features/photos/useTripPhotos';
import { DeleteTripButton } from '@/features/trips/components/DeleteTripButton';
import { TripForm } from '@/features/trips/components/TripForm';
import { TripSummary } from '@/features/trips/components/TripSummary';
import { useTrip } from '@/features/trips/useTrip';
import { colors, radius, spacing, typography } from '@/shared/ui/theme';

export default function TripDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { trip, points, pointCount, stats, loading, error, reload } = useTrip(id);
  const [editing, setEditing] = useState(false);
  const insets = useSafeAreaInsets();
  const tripPhotos = useTripPhotos(id);
  const photo = useAddPhoto(trip?.id ?? null, points, () => void tripPhotos.reload());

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

  if (!trip || !stats) {
    return (
      <View style={styles.center}>
        <Text style={styles.message}>Výlet nebyl nalezen. Možná byl mezitím smazán.</Text>
      </View>
    );
  }

  return (
    // The app draws behind the Android navigation bar (edge-to-edge), so the last button needs
    // extra space below it: a few px with gestures, the whole bar with three buttons.
    <ScrollView
      contentContainerStyle={[styles.content, { paddingBottom: spacing.md + insets.bottom }]}
      keyboardShouldPersistTaps="handled"
    >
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
          {points.length > 0 ? (
            <View style={styles.map}>
              <TripRouteMap points={points}>
                <PhotoMarkers
                  photos={tripPhotos.photos}
                  onSelect={tripPhotos.select}
                  onOpenGallery={tripPhotos.openGallery}
                />
              </TripRouteMap>
            </View>
          ) : (
            <Text style={styles.message}>Výlet nemá zaznamenanou trasu.</Text>
          )}
          {points.length > 1 && (
            <Pressable
              style={styles.button}
              onPress={() => router.push({ pathname: '/trip/3d/[id]', params: { id: trip.id } })}
              accessibilityRole="button"
            >
              <Text style={styles.buttonText}>Zobrazit ve 3D</Text>
            </Pressable>
          )}
          <TripSummary trip={trip} pointCount={pointCount} stats={stats} />
          <PhotoStrip photos={tripPhotos.photos} onSelect={tripPhotos.select} />
          <Pressable style={styles.button} onPress={photo.choose} accessibilityRole="button">
            <Text style={styles.buttonText}>Přidat fotku</Text>
          </Pressable>
          <Pressable
            style={styles.button}
            onPress={() => setEditing(true)}
            accessibilityRole="button"
          >
            <Text style={styles.buttonText}>Upravit název a poznámku</Text>
          </Pressable>
          <ExportGpxButton trip={trip} points={points} />
          <DeleteTripButton trip={trip} />
        </>
      )}
      {photo.pending && (
        <PhotoCaptionModal
          imageUri={photo.pending.uri}
          saving={photo.saving}
          onSave={photo.save}
          onCancel={photo.cancel}
        />
      )}
      {tripPhotos.gallery && (
        <PhotoGalleryModal
          photos={tripPhotos.gallery}
          onSelect={tripPhotos.select}
          onClose={tripPhotos.closeGallery}
        />
      )}
      {tripPhotos.selected && (
        <PhotoPreviewModal
          key={tripPhotos.selected.id}
          photo={tripPhotos.selected}
          busy={tripPhotos.busy}
          onSaveCaption={tripPhotos.saveCaption}
          onDelete={tripPhotos.confirmDelete}
          onClose={tripPhotos.close}
        />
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
  // A fixed height: inside a ScrollView a map has no height of its own.
  map: {
    height: 320,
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
