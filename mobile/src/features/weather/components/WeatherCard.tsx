import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, typography } from '@/shared/ui/theme';

import { useWeather } from '../useWeather';

type Props = {
  latitude: number;
  longitude: number;
};

export function WeatherCard({ latitude, longitude }: Props) {
  const { weather, error } = useWeather(latitude, longitude);

  let text = 'Načítám počasí…';
  if (error) {
    text = error;
  }
  if (weather) {
    text = `${weather.description}, ${Math.round(weather.temperature)} °C, vítr ${Math.round(weather.windSpeed)} km/h`;
  }

  return (
    <View style={styles.card}>
      <Text style={styles.label}>Počasí</Text>
      <Text style={styles.value}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  label: {
    ...typography.caption,
    color: colors.textMuted,
  },
  value: {
    ...typography.body,
    color: colors.text,
  },
});
