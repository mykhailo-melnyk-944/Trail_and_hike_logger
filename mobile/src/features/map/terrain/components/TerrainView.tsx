import type { ReactNode } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';

import type { Coordinates } from '@/shared/geo/distance';
import { colors, radius, spacing, typography } from '@/shared/ui/theme';

import { useTerrainView } from '../useTerrainView';

type Props = {
  points: Coordinates[];
};

// The route over 3D relief. Drag to move, two fingers to rotate and tilt.
export function TerrainView({ points }: Props) {
  const terrain = useTerrainView(points);

  if (!terrain.html) {
    return <Message text="Výlet nemá zaznamenanou trasu." />;
  }

  if (terrain.offline) {
    return (
      <Message text="3D pohled potřebuje internet: stahuje mapu a výšková data. Trasa ve 2D funguje i offline." />
    );
  }

  if (terrain.state === 'failed') {
    return (
      <Message text="3D mapu se nepodařilo načíst. Zkontrolujte připojení k internetu.">
        <Pressable style={styles.button} onPress={terrain.retry} accessibilityRole="button">
          <Text style={styles.buttonText}>Zkusit znovu</Text>
        </Pressable>
      </Message>
    );
  }

  return (
    <View style={styles.container}>
      <WebView
        key={terrain.attempt}
        testID="terrain-webview"
        style={styles.container}
        source={{ html: terrain.html }}
        originWhitelist={['*']}
        onMessage={(event) => terrain.onMessage(event.nativeEvent.data)}
        onError={(event) => terrain.onLoadError(event.nativeEvent.description)}
        // Links in the map attribution open in the browser, not inside the map.
        onOpenWindow={(event) => void Linking.openURL(event.nativeEvent.targetUrl)}
      />
      {terrain.state === 'loading' && (
        <View style={styles.overlay} pointerEvents="none">
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.message}>Načítám 3D mapu…</Text>
        </View>
      )}
      {terrain.partial && (
        <Text style={styles.banner}>Část mapy se nenačetla. Zkontrolujte připojení.</Text>
      )}
    </View>
  );
}

function Message({ text, children }: { text: string; children?: ReactNode }) {
  return (
    <View style={styles.center}>
      <Text style={styles.message}>{text}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.lg,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.background,
  },
  message: {
    ...typography.body,
    color: colors.textMuted,
    textAlign: 'center',
  },
  banner: {
    ...typography.caption,
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    right: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    color: colors.danger,
    textAlign: 'center',
  },
  button: {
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
