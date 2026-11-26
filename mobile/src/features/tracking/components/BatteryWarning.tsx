import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/shared/ui/Button';
import { colors, radius, spacing, typography } from '@/shared/ui/theme';

type Props = {
  onOpenSettings: () => void;
  onDismiss: () => void;
};

export function BatteryWarning({ onOpenSettings, onDismiss }: Props) {
  return (
    <View style={styles.card} accessibilityRole="alert">
      <Text style={styles.title}>Úspora baterie může záznam ukončit</Text>
      <Text style={styles.text}>
        Některé telefony při úspoře baterie po čase zastaví nahrávání na pozadí. V nastavení vyberte
        u aplikace Stopa „Neomezovat“ (nebo „Bez omezení“).
      </Text>
      <Button title="Otevřít nastavení baterie" onPress={onOpenSettings} />
      <Button title="Nepřipomínat" variant="secondary" onPress={onDismiss} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignSelf: 'stretch',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.warning,
    backgroundColor: colors.surface,
  },
  title: {
    ...typography.body,
    fontWeight: '600',
    color: colors.warning,
  },
  text: {
    ...typography.body,
    color: colors.text,
  },
});
