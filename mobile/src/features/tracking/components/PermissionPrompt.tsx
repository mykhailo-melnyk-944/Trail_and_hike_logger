import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/shared/ui/Button';
import { colors, spacing, typography } from '@/shared/ui/theme';

import type { LocationPermission, PermissionStep } from '../useLocationPermission';

const SETTINGS_PATH = 'Nastavení → Aplikace → Stopa → Oprávnění → Poloha';

const texts: Record<PermissionStep, { title: string; text: string }> = {
  explainBackground: {
    title: 'Nahrávání se zhasnutým displejem',
    text:
      'Stopa nahrává trasu i v kapse, dokud je vidět její trvalá notifikace. Když jí povolíte ' +
      'polohu vždy, nejen při používání aplikace, může záznam pokračovat, i když systém aplikaci ' +
      'na pozadí ukončí. Na další obrazovce proto zvolte povolení polohy vždy.',
  },
  backgroundDenied: {
    title: 'Poloha na pozadí není povolená',
    text: `Nahrávat můžete i tak. Povolit ji jde kdykoli: ${SETTINGS_PATH}, kde zvolte povolení vždy.`,
  },
  foregroundDenied: {
    title: 'Přístup k poloze není povolený',
    text: `Bez polohy nejde trasa nahrávat. Povolte ji v nastavení: ${SETTINGS_PATH}. Zapněte také přesnou polohu.`,
  },
  locationOff: {
    title: 'Poloha v telefonu je vypnutá',
    text: 'Zapněte polohu, například v rychlém nastavení po stažení horní lišty, a zkuste to znovu.',
  },
};

type Props = {
  step: PermissionStep;
  permission: LocationPermission;
};

export function PermissionPrompt({ step, permission }: Props) {
  const { busy } = permission;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{texts[step].title}</Text>
      <Text style={styles.text}>{texts[step].text}</Text>
      <View style={styles.buttons}>
        {step === 'explainBackground' && (
          <>
            <Button title="Pokračovat" onPress={permission.allowBackground} disabled={busy} />
            <Button
              title="Teď ne"
              variant="secondary"
              onPress={permission.startWithoutBackground}
              disabled={busy}
            />
          </>
        )}
        {step === 'backgroundDenied' && (
          <>
            <Button title="Otevřít nastavení" onPress={permission.openSettings} />
            <Button
              title="Spustit nahrávání"
              variant="secondary"
              onPress={permission.startWithoutBackground}
              disabled={busy}
            />
          </>
        )}
        {step === 'foregroundDenied' && (
          <>
            <Button title="Otevřít nastavení" onPress={permission.openSettings} />
            <Button title="Zpět" variant="secondary" onPress={permission.dismiss} />
          </>
        )}
        {step === 'locationOff' && (
          <>
            <Button title="Zkusit znovu" onPress={permission.check} disabled={busy} />
            <Button title="Zpět" variant="secondary" onPress={permission.dismiss} />
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    backgroundColor: colors.background,
  },
  title: {
    ...typography.heading,
    color: colors.text,
  },
  text: {
    ...typography.body,
    color: colors.text,
  },
  buttons: {
    gap: spacing.sm,
    marginTop: spacing.md,
  },
});
