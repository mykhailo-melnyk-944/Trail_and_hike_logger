import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing, typography } from '@/shared/ui/theme';

export default function HomeScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.tagline}>Deník výletů a túr</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
    backgroundColor: colors.background,
  },
  tagline: {
    ...typography.heading,
    color: colors.primary,
  },
});
