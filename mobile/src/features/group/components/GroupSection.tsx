import { useState } from 'react';
import { StyleSheet, Text, TextInput } from 'react-native';

import { createGroup } from '@/features/sync/api';
import { Button } from '@/shared/ui/Button';
import { colors, radius, spacing, typography } from '@/shared/ui/theme';

import { leaveGroup, loadGroupCode, saveGroupCode } from '../group';

type Props = {
  token: string;
};

// Group trip in the settings: create a group or join one with a code.
export function GroupSection({ token }: Props) {
  const [code, setCode] = useState(loadGroupCode);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const create = async () => {
    setBusy(true);
    setError(null);
    try {
      const newCode = await createGroup(token);
      saveGroupCode(newCode);
      setCode(newCode);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Skupinu se nepodařilo založit.');
    } finally {
      setBusy(false);
    }
  };

  const join = () => {
    saveGroupCode(input);
    setCode(loadGroupCode());
    setInput('');
  };

  const leave = () => {
    leaveGroup();
    setCode(null);
  };

  if (code) {
    return (
      <>
        <Text style={styles.title}>Skupinový výlet</Text>
        <Text style={styles.code}>{code}</Text>
        <Text style={styles.text}>
          Řekněte kód ostatním. Během nahrávání uvidíte na mapě, kde jsou.
        </Text>
        <Button title="Opustit skupinu" variant="secondary" onPress={leave} />
      </>
    );
  }

  return (
    <>
      <Text style={styles.title}>Skupinový výlet</Text>
      <Button title="Založit skupinu" onPress={() => void create()} disabled={busy} />
      <TextInput
        style={styles.input}
        value={input}
        onChangeText={setInput}
        placeholder="Kód skupiny"
        accessibilityLabel="Kód skupiny"
        autoCapitalize="characters"
        autoCorrect={false}
      />
      <Button
        title="Připojit se"
        variant="secondary"
        onPress={join}
        disabled={input.trim() === ''}
      />
      {error && <Text style={styles.text}>{error}</Text>}
    </>
  );
}

const styles = StyleSheet.create({
  title: {
    ...typography.heading,
    color: colors.text,
    marginTop: spacing.sm,
  },
  code: {
    ...typography.title,
    color: colors.primary,
    letterSpacing: 4,
  },
  text: {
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
    backgroundColor: colors.background,
  },
});
