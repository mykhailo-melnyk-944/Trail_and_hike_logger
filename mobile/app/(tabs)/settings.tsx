import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { loadShowWeather, saveShowWeather } from '@/features/settings/settings';
import { AccountCard } from '@/features/sync/components/AccountCard';
import { Button } from '@/shared/ui/Button';
import { colors, radius, spacing, typography } from '@/shared/ui/theme';

export default function SettingsScreen() {
  const [showWeather, setShowWeather] = useState(loadShowWeather);

  const toggleWeather = (value: boolean) => {
    saveShowWeather(value);
    setShowWeather(value);
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.card}>
        <View style={styles.row}>
          <Text style={styles.label}>Počasí při nahrávání</Text>
          <Switch
            value={showWeather}
            onValueChange={toggleWeather}
            trackColor={{ true: colors.primary }}
            accessibilityLabel="Počasí při nahrávání"
          />
        </View>
      </View>
      <AccountCard />
      <Button title="Offline mapy" onPress={() => router.push('/offline-maps')} />
      <Text style={styles.version}>Stopa {Constants.expoConfig?.version}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
    padding: spacing.md,
  },
  card: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  label: {
    ...typography.body,
    color: colors.text,
  },
  version: {
    ...typography.caption,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
