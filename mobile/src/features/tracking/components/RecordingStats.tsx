import { StyleSheet, Text, View } from 'react-native';

import {
  formatAltitude,
  formatClock,
  formatDistance,
  formatPace,
  formatSpeed,
} from '@/shared/ui/format';
import { colors, radius, spacing, typography } from '@/shared/ui/theme';

import type { ActivityProfile } from '../activityProfiles';

type Props = {
  measure: ActivityProfile['measure'];
  elapsedMs: number;
  distanceMeters: number;
  paceSecondsPerKm: number | null;
  averageSpeedMps: number | null;
  maxSpeedMps: number | null;
  altitude: number | null;
};

export function RecordingStats({
  measure,
  elapsedMs,
  distanceMeters,
  paceSecondsPerKm,
  averageSpeedMps,
  maxSpeedMps,
  altitude,
}: Props) {
  return (
    <View style={styles.grid}>
      <Stat label="Čas" value={formatClock(elapsedMs)} />
      <Stat label="Vzdálenost" value={formatDistance(distanceMeters)} />
      {measure === 'speed' ? (
        <>
          <Stat label="Ø rychlost" value={formatSpeed(averageSpeedMps)} />
          {/* On a bike and in a car the speed matters more than the height. */}
          <Stat label="Max. rychlost" value={formatSpeed(maxSpeedMps)} />
        </>
      ) : (
        <>
          <Stat label="Tempo" value={formatPace(paceSecondsPerKm)} />
          {/* GPS height. Android measures it from the WGS84 ellipsoid, which in Czechia lies about
              45 m below sea level, so it reads that much higher than the heights on maps. */}
          <Stat label="Výška" value={formatAltitude(altitude)} />
        </>
      )}
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.tile}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  // Two tiles per row.
  tile: {
    flexBasis: '45%',
    flexGrow: 1,
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  label: {
    ...typography.caption,
    color: colors.textMuted,
  },
  value: {
    ...typography.heading,
    color: colors.text,
    // Digits of equal width, so the running clock doesn't jiggle.
    fontVariant: ['tabular-nums'],
  },
});
