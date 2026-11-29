import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { FriendMarkers } from '@/features/group/components/FriendMarkers';
import { useGroupMembers } from '@/features/group/useGroupMembers';
import { LiveRouteMap } from '@/features/map/components/LiveRouteMap';
import { PhotoCaptionModal } from '@/features/photos/components/PhotoCaptionModal';
import { PhotoGalleryModal } from '@/features/photos/components/PhotoGalleryModal';
import { PhotoMarkers } from '@/features/photos/components/PhotoMarkers';
import { PhotoPreviewModal } from '@/features/photos/components/PhotoPreviewModal';
import { useAddPhoto } from '@/features/photos/useAddPhoto';
import { useTripPhotos } from '@/features/photos/useTripPhotos';
import { ActivityPicker } from '@/features/tracking/components/ActivityPicker';
import { BatteryWarning } from '@/features/tracking/components/BatteryWarning';
import { PermissionPrompt } from '@/features/tracking/components/PermissionPrompt';
import { RecordingStats } from '@/features/tracking/components/RecordingStats';
import { useBatteryWarning } from '@/features/tracking/useBatteryWarning';
import { useLocationPermission } from '@/features/tracking/useLocationPermission';
import { useRecording } from '@/features/tracking/useRecording';
import { WeatherCard } from '@/features/weather/components/WeatherCard';
import { Button } from '@/shared/ui/Button';
import { colors, spacing, typography } from '@/shared/ui/theme';

export default function RecordScreen() {
  const recording = useRecording();
  const permission = useLocationPermission(recording.startOrResume);
  const busy = recording.busy || permission.busy;
  const battery = useBatteryWarning();
  const tripPhotos = useTripPhotos(recording.tripId);
  const photo = useAddPhoto(
    recording.tripId,
    recording.routePoints,
    () => void tripPhotos.reload(),
  );
  const group = useGroupMembers(recording.routePoints.at(-1), recording.status !== 'idle');

  if (permission.step) {
    return <PermissionPrompt step={permission.step} permission={permission} />;
  }

  if (recording.loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (recording.status === 'idle') {
    return (
      // Scrolls when the battery warning and a large font don't fit on a small phone.
      <ScrollView style={styles.screen} contentContainerStyle={styles.idle}>
        {recording.loadError !== null && <Text style={styles.warning}>{recording.loadError}</Text>}
        <Text style={styles.title}>Připraveno k nahrávání</Text>
        <Text style={styles.message}>
          Trasa se zaznamenává i se zhasnutým displejem, telefon můžete dát do kapsy.
        </Text>
        {battery.visible && (
          <BatteryWarning onOpenSettings={battery.openSettings} onDismiss={battery.dismiss} />
        )}
        <ActivityPicker
          value={recording.activity}
          onChange={recording.setActivity}
          disabled={busy}
        />
        <View style={styles.start}>
          <Button
            title="Start"
            size="large"
            onPress={permission.check}
            disabled={busy}
            accessibilityLabel="Spustit nahrávání"
          />
        </View>
      </ScrollView>
    );
  }

  const running = recording.status === 'recording';
  // Weather where the trip started.
  const start = recording.routePoints.at(0);
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.status, !running && styles.statusPaused]}>
          {running ? 'Nahrává se' : 'Pozastaveno'}
        </Text>
        {recording.activityLabel !== null && (
          <Text style={styles.hint}>{recording.activityLabel}</Text>
        )}
      </View>
      {recording.loadError !== null && <Text style={styles.warning}>{recording.loadError}</Text>}
      {recording.locationOff && (
        <Text style={styles.warning}>
          Poloha v telefonu je vypnutá, trasa se teď nezaznamenává.
        </Text>
      )}
      {!recording.locationOff && recording.waitingForGps && (
        <Text style={styles.hint}>Čekám na signál GPS…</Text>
      )}
      <RecordingStats {...recording.stats} />
      {start && <WeatherCard latitude={start.latitude} longitude={start.longitude} />}
      {group.error !== null && <Text style={styles.warning}>{group.error}</Text>}
      <LiveRouteMap points={recording.routePoints}>
        <FriendMarkers members={group.members} />
        <PhotoMarkers
          photos={tripPhotos.photos}
          onSelect={tripPhotos.select}
          onOpenGallery={tripPhotos.openGallery}
        />
      </LiveRouteMap>
      <View style={styles.actions}>
        <View style={styles.action}>
          {running ? (
            <Button
              title="Pauza"
              variant="secondary"
              size="large"
              onPress={recording.pause}
              disabled={busy}
              accessibilityLabel="Pozastavit nahrávání"
            />
          ) : (
            <Button
              title="Pokračovat"
              size="large"
              onPress={permission.check}
              disabled={busy}
              accessibilityLabel="Pokračovat v nahrávání"
            />
          )}
        </View>
        <View style={styles.action}>
          <Button
            title="Fotka"
            variant="secondary"
            size="large"
            onPress={photo.choose}
            disabled={busy}
            accessibilityLabel="Přidat fotku k výletu"
          />
        </View>
        <View style={styles.action}>
          <Button
            title="Stop"
            variant="danger"
            size="large"
            onPress={recording.stop}
            disabled={busy}
            accessibilityLabel="Zastavit nahrávání"
          />
        </View>
      </View>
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
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    backgroundColor: colors.background,
  },
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  // Centered while it fits, scrolling when it doesn't.
  idle: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.lg,
  },
  container: {
    flex: 1,
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.background,
  },
  title: {
    ...typography.heading,
    color: colors.text,
  },
  message: {
    ...typography.body,
    color: colors.textMuted,
    textAlign: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  status: {
    ...typography.heading,
    color: colors.primary,
  },
  statusPaused: {
    color: colors.textMuted,
  },
  // Wide enough to hit without looking closely.
  start: {
    alignSelf: 'stretch',
  },
  // Side by side, so the map gets the height of one more button.
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  action: {
    flex: 1,
  },
  hint: {
    ...typography.body,
    color: colors.textMuted,
  },
  warning: {
    ...typography.body,
    color: colors.danger,
  },
});
