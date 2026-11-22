import { router } from 'expo-router';

import { Button } from '@/shared/ui/Button';
import { PlaceholderScreen } from '@/shared/ui/PlaceholderScreen';

export default function SettingsScreen() {
  return (
    <PlaceholderScreen description="Tady bude nastavení aplikace.">
      <Button title="Offline mapy" onPress={() => router.push('/offline-maps')} />
    </PlaceholderScreen>
  );
}
