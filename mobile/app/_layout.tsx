import { type ErrorBoundaryProps, Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { Suspense } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { OfflineBadge } from '@/features/map/components/OfflineBadge';
import { OnlineStatusProvider } from '@/features/map/useOnlineStatus';
import { DATABASE_NAME, initDatabase } from '@/shared/db/database';
import { colors, radius, spacing, typography } from '@/shared/ui/theme';

// Expo Router shows this instead of the layout when it throws, e.g. when the database can't be opened.
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return (
    <View style={styles.error}>
      <Text style={styles.errorTitle}>Něco se pokazilo</Text>
      <Text style={styles.errorText}>
        Aplikaci se nepodařilo spustit. Zkuste to znovu, případně aplikaci restartujte.
      </Text>
      <Text style={styles.errorDetail}>{error.message}</Text>
      <Pressable style={styles.button} onPress={retry} accessibilityRole="button">
        <Text style={styles.buttonText}>Zkusit znovu</Text>
      </Pressable>
    </View>
  );
}

export default function RootLayout() {
  return (
    // useSuspense makes the screens wait until migrations finish; if they fail,
    // the error goes to Expo Router's error screen instead of a half-working app.
    <Suspense fallback={null}>
      <SQLiteProvider databaseName={DATABASE_NAME} onInit={initDatabase} useSuspense>
        <OnlineStatusProvider>
          <Stack
            screenOptions={{
              headerTintColor: colors.text,
              contentStyle: { backgroundColor: colors.background },
              headerRight: () => <OfflineBadge />,
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="trip/[id]" options={{ title: 'Detail výletu' }} />
            <Stack.Screen name="trip/3d/[id]" options={{ title: 'Trasa ve 3D' }} />
            <Stack.Screen name="recording-summary" options={{ title: 'Shrnutí výletu' }} />
            <Stack.Screen name="offline-maps" options={{ title: 'Offline mapy' }} />
          </Stack>
        </OnlineStatusProvider>
      </SQLiteProvider>
      <StatusBar style="dark" />
    </Suspense>
  );
}

const styles = StyleSheet.create({
  error: {
    flex: 1,
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    backgroundColor: colors.background,
  },
  errorTitle: {
    ...typography.heading,
    color: colors.text,
  },
  errorText: {
    ...typography.body,
    color: colors.text,
  },
  errorDetail: {
    ...typography.caption,
    color: colors.textMuted,
  },
  button: {
    alignSelf: 'flex-start',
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
