import { Camera, UserLocation } from '@maplibre/maplibre-react-native';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TripMap } from '@/features/map/components/TripMap';
import { OfflineAreaItem } from '@/features/map/offline/components/OfflineAreaItem';
import { DOWNLOADS_OFF_TEXT, useOfflineMaps } from '@/features/map/offline/useOfflineMaps';
import { Button } from '@/shared/ui/Button';
import { formatBytes } from '@/shared/ui/format';
import { colors, radius, spacing, typography } from '@/shared/ui/theme';

// The whole of Czechia; the user zooms in on the area they want.
const START_VIEW = { center: [15.4, 49.8] as [number, number], zoom: 6.5 };

export default function OfflineMapsScreen() {
  const offline = useOfflineMaps();
  const insets = useSafeAreaInsets();

  return (
    // Keeps the last area above the Android navigation bar (see the trip detail screen).
    <ScrollView
      contentContainerStyle={[styles.content, { paddingBottom: spacing.md + insets.bottom }]}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.hint}>
        Stáhne se část mapy, která je vidět. Posuňte a přibližte mapu na místo výletu.
      </Text>
      <View style={styles.map}>
        <TripMap onViewChange={offline.setBounds}>
          <Camera initialViewState={START_VIEW} />
          <UserLocation />
        </TripMap>
      </View>

      {!offline.downloadsAllowed && <Text style={styles.problem}>{DOWNLOADS_OFF_TEXT}</Text>}
      {offline.downloadsAllowed && offline.check && (
        <Text style={offline.problemText ? styles.problem : styles.hint}>
          {offline.problemText ??
            `Přibližně ${formatBytes(offline.check.estimatedBytes)} (${offline.check.tiles} dlaždic). Ve městech může být víc.`}
        </Text>
      )}
      <View style={styles.field}>
        <Text style={styles.label}>Název oblasti</Text>
        <TextInput
          style={styles.input}
          value={offline.name}
          onChangeText={offline.setName}
          accessibilityLabel="Název oblasti"
          returnKeyType="done"
        />
      </View>
      <Button
        title={offline.busy ? 'Stahuje se…' : 'Stáhnout oblast'}
        onPress={() => void offline.download()}
        disabled={!offline.canStart || offline.check === null || offline.problemText !== null}
      />

      <Text style={styles.heading}>Stažené oblasti</Text>
      {offline.loading ? (
        <ActivityIndicator color={colors.primary} />
      ) : offline.areas.length === 0 ? (
        <Text style={styles.hint}>Zatím žádné. Stažená oblast se zobrazí i bez internetu.</Text>
      ) : (
        offline.areas.map((area) => (
          <OfflineAreaItem
            key={area.id}
            area={area}
            canResume={offline.canStart}
            onResume={() => void offline.resume(area)}
            onDelete={() => offline.confirmDelete(area)}
          />
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.md,
    padding: spacing.md,
  },
  // A fixed height: inside a ScrollView a map has no height of its own.
  map: {
    height: 320,
  },
  heading: {
    ...typography.heading,
    color: colors.text,
    paddingTop: spacing.sm,
  },
  hint: {
    ...typography.body,
    color: colors.textMuted,
  },
  problem: {
    ...typography.body,
    color: colors.danger,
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
});
