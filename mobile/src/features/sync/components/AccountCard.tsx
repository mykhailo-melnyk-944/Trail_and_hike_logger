import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { GroupSection } from '@/features/group/components/GroupSection';
import { leaveGroup } from '@/features/group/group';
import { Button } from '@/shared/ui/Button';
import { colors, radius, spacing, typography } from '@/shared/ui/theme';

import { loadAccount, loadServerUrl, logout, saveServerUrl, signIn } from '../api';
import { resetSync, syncTrips } from '../syncTrips';

// Login and sync in the settings.
export function AccountCard() {
  const db = useSQLiteContext();
  const [account, setAccount] = useState(loadAccount);
  const [server, setServer] = useState(loadServerUrl);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  // Runs a server call, shows its result or error.
  const run = async (task: () => Promise<string>) => {
    setBusy(true);
    setMessage(null);
    try {
      setMessage(await task());
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Něco se nepovedlo.');
    } finally {
      setBusy(false);
    }
  };

  const submit = (mode: 'login' | 'register') =>
    run(async () => {
      saveServerUrl(server);
      setAccount(await signIn(mode, email, password));
      setPassword('');
      return mode === 'login' ? 'Přihlášeno.' : 'Účet je vytvořený.';
    });

  const sync = (token: string) =>
    run(async () => {
      const count = await syncTrips(db, token);
      return `Synchronizováno, ze serveru přišlo výletů: ${count}.`;
    });

  const signOut = () => {
    logout();
    resetSync();
    leaveGroup();
    setAccount(null);
    setMessage(null);
  };

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Účet a synchronizace</Text>

      {account ? (
        <>
          <Text style={styles.text}>Přihlášen: {account.email}</Text>
          <Button title="Synchronizovat" onPress={() => sync(account.token)} disabled={busy} />
          <Button title="Odhlásit" variant="secondary" onPress={signOut} disabled={busy} />
          <GroupSection token={account.token} />
        </>
      ) : (
        <>
          <TextInput
            style={styles.input}
            value={server}
            onChangeText={setServer}
            placeholder="Adresa serveru, např. http://192.168.1.10:3000"
            accessibilityLabel="Adresa serveru"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
          />
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="E-mail"
            accessibilityLabel="E-mail"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
          />
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            placeholder="Heslo"
            accessibilityLabel="Heslo"
            secureTextEntry
          />
          <Button title="Přihlásit" onPress={() => submit('login')} disabled={busy} />
          <Button
            title="Vytvořit účet"
            variant="secondary"
            onPress={() => submit('register')}
            disabled={busy}
          />
        </>
      )}

      {message && <Text style={styles.text}>{message}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  title: {
    ...typography.heading,
    color: colors.text,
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
